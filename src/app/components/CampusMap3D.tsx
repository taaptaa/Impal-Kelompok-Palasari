import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { campusLandmarks, campusVenues, type VenueId } from '../data/campus-venues';
import { paintTokongNanas, paintVenue, tokongNanasFootprint } from './campus-building-models';
import { drawBandungContext, loadBandungContext } from './campus-context';
import geometry from '../data/tuch-map-geometry.json';

const overview = { x: 5, y: -105, angle: -.27, zoom: 1.55, tilt: .68 };
const bandungOverview = { x: -450, y: -4750, angle: 0, zoom: .09, tilt: .68 };
const venuesByOsmId = new Map(campusVenues.map(venue => [venue.osmId, venue.id]));
const maxZoom = 10;
const minZoom = 1.15;
const campusPinPosition = [88, -125];
// Approximate location from the campus map reference supplied for Gedung Tokong Nanas.
// Clearing west of Gedung Bangkit, between Sport Center and Damar.
const tokongNanasPosition: [number, number] = [83, -38];
const tokongNanasPinHeight = 25;
export type MapSelectionId = VenueId | 'tokongnanas';
const campusTrees: Array<[number, number, number]> = [
  [-35, -2, 11], [5, -26, 10], [72, -8, 12], [86, 54, 9],
  [-22, 72, 10], [10, 115, 12], [186, 92, 10], [204, 242, 11],
];
const entranceViewAngle = Math.PI - .48;
const keyboardPan: Record<string, [number, number]> = {
  ArrowUp: [0,34], ArrowDown: [0,-34], ArrowLeft: [34,0], ArrowRight: [-34,0],
};

export interface CampusCameraCommand {
  venue: MapSelectionId | null;
  revision: number;
  view?: 'bandung';
}

interface Props {
  cameraCommand: CampusCameraCommand;
  onSelect: (id: MapSelectionId) => void;
  onCampusOverview: () => void;
}

function focus(command: CampusCameraCommand, angle: number) {
  if (command.venue === 'tokongnanas') {
    return { x: tokongNanasPosition[0], y: tokongNanasPosition[1] - tokongNanasPinHeight * .42, angle,
      zoom: 3.25, tilt: .68 };
  }
  const venue = campusVenues.find(entry => entry.id === command.venue);
  if (!venue) return command.view === 'bandung' ? bandungOverview : overview;
  const [x, y] = venue.position;
  return { x, y: y - venue.pinHeight * .42, angle: venue.id === 'tuch' ? entranceViewAngle : angle,
    zoom: venue.id === 'tult' ? 3.1 : 3.25, tilt: .68 };
}

export default function CampusMap3D({ cameraCommand, onSelect, onCampusOverview }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const markers = useRef<Partial<Record<VenueId, HTMLButtonElement | null>>>({});
  const tokongNanasMarker = useRef<HTMLButtonElement>(null);
  const campusMarker = useRef<HTMLButtonElement>(null);
  const hitTest = useRef<(x: number, y: number) => MapSelectionId | undefined>(() => undefined);
  const [camera, setCamera] = useState(() => focus(cameraCommand, overview.angle));
  const displayed = useRef(camera);
  const drag = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [unavailable, setUnavailable] = useState(false);
  const [contextLoaded, setContextLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    loadBandungContext().then(() => {
      if (active) setContextLoaded(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(surface);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setCamera(previous => focus(cameraCommand, previous.angle));
  }, [cameraCommand]);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface || !size.width || !size.height) return;
    const context = surface.getContext('2d');
    if (!context) {
      setUnavailable(true);
      return;
    }
    const { width, height } = size;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (surface.width !== Math.round(width * dpr)) surface.width = Math.round(width * dpr);
    if (surface.height !== Math.round(height * dpr)) surface.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const start = displayed.current;
    const started = performance.now();
    const crossCampus = Math.hypot(camera.x - start.x, camera.y - start.y) > 250;
    const duration = drag.current || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : crossCampus ? 400 : 320;
    const pullback = crossCampus ? Math.min(start.zoom, camera.zoom) * .3 : 0;
    const baseScale = Math.min(width / 1510, height / 1050);
    let frame = 0;

    function draw(now: number) {
      const progress = duration ? Math.min(1, (now - started) / duration) : 1;
      const fraction = 1 - (1 - Math.max(progress, 0)) ** 3;
      const current = {
        x: start.x + (camera.x - start.x) * fraction,
        y: start.y + (camera.y - start.y) * fraction,
        angle: start.angle + (camera.angle - start.angle) * fraction,
        zoom: start.zoom + (camera.zoom - start.zoom) * fraction - Math.sin(Math.PI * fraction) * pullback,
        tilt: start.tilt + (camera.tilt - start.tilt) * fraction,
      };
      displayed.current = current;
      const ctx = context!;
      const scale = baseScale * current.zoom;
      const cos = Math.cos(current.angle), sin = Math.sin(current.angle);
      const depth = (x: number, y: number) => (x - current.x) * sin + (y - current.y) * cos;
      const point = ([x,y]: number[], z = 0) => [
        width / 2 + ((x - current.x) * cos - (y - current.y) * sin) * scale,
        height / 2 + (depth(x,y) * current.tilt - z * Math.sqrt(1 - current.tilt ** 2)) * scale,
      ];
      const path = (points: number[][], z = 0) => {
        ctx.beginPath();
        points.forEach((p, index) => {
          const [x,y] = point(p, z);
          if (index) ctx.lineTo(x,y);
          else ctx.moveTo(x,y);
        });
      };
      const fill = (color: string) => {
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      };

      const [originX, originY] = point([0, 0]);
      drawBandungContext(ctx, {width, height, scale, cos, sin, originX, originY, zoom: current.zoom, depthScale: current.tilt});
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      geometry.boundary.forEach((p, index) => {
        const [x, y] = point(p);
        if (index) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(245, 246, 242, .48)';
      ctx.fill('evenodd');
      path(geometry.boundary); fill('#e0e8d9');
      const regionalView = current.zoom < .45;
      if (!regionalView) {
        for (const area of geometry.areas) {
          path(area.points);
          fill(area.kind === 'water' ? '#9dc4d1' : '#cbdcc1');
        }
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const kind of ['path','local','main']) {
          for (const road of geometry.roads) {
            if (road.kind !== kind) continue;
            path(road.points);
            ctx.strokeStyle = kind === 'path' ? '#b2baaa' : '#fefdf8';
            ctx.lineWidth = Math.max(.65, scale * (kind === 'main' ? 12 : kind === 'local' ? 6 : 2));
            ctx.stroke();
          }
        }
        const sorted = geometry.buildings.map(building => ({
          building,
          depth: building.points.reduce((sum,[x,y]) => sum + depth(x,y), 0) / building.points.length,
        })).sort((a,b) => a.depth - b.depth);
        const selectable: { id: MapSelectionId; paths: Path2D[] }[] = [];
        for (const { building } of sorted) {
          const { points, height } = building;
          const venue = venuesByOsmId.get(building.id);
          if (venue && venue !== 'kawalusu' && venue !== 'selaru') {
            const paths = paintVenue(ctx, venue, points, point, cameraCommand.venue === venue);
            selectable.push({ id: venue, paths });
            continue;
          }
          path(points);
          fill('#b8beae');
          for (let index = 0; index < points.length; index++) {
            const a = points[index], b = points[(index + 1) % points.length];
            const bottomA = point(a), bottomB = point(b), topA = point(a,height), topB = point(b,height);
            ctx.beginPath();
            ctx.moveTo(bottomA[0],bottomA[1]);
            ctx.lineTo(bottomB[0],bottomB[1]);
            ctx.lineTo(topB[0],topB[1]);
            ctx.lineTo(topA[0],topA[1]);
            fill(bottomB[1] > bottomA[1] ? '#b9beb4' : '#aab2a7');
          }
          path(points,height);
          fill(venue === 'selaru' ? (cameraCommand.venue === 'selaru' ? '#a73b43' : '#98665b') : '#f5f4ee');
          ctx.strokeStyle = '#979e92';
          ctx.lineWidth = .6;
          ctx.stroke();
          if (venue === 'kawalusu' || venue === 'selaru') {
            const hitShape = new Path2D();
            points.forEach(([x, y], index) => {
              const [px, py] = point([x, y]);
              if (index) hitShape.lineTo(px, py); else hitShape.moveTo(px, py);
            });
            hitShape.closePath();
            selectable.push({ id: venue, paths: [hitShape] });
          }
        }
        const tennisFootprint = [[80,425],[112,425],[112,463],[80,463]];
        selectable.push({ id: 'tennis', paths: paintVenue(ctx, 'tennis', tennisFootprint, point, cameraCommand.venue === 'tennis') });
        // Render the requested Tokong Nanas landmark and a restrained set of campus trees.
        for (const [x, y, size] of campusTrees) {
          const [baseX, baseY] = point([x, y]);
          const [topX, topY] = point([x, y], size * 1.25);
          const [sideX, sideY] = point([x + size, y], size * 1.25);
          const [crossX, crossY] = point([x, y + size * .7], size * 1.25);
          ctx.strokeStyle = '#76624d';
          ctx.lineWidth = Math.max(1.2, scale * 1.8);
          ctx.beginPath(); ctx.moveTo(baseX, baseY); ctx.lineTo(topX, topY); ctx.stroke();
          ctx.fillStyle = '#3f7e58';
          ctx.beginPath();
          ctx.ellipse(topX, topY, Math.max(4, Math.abs(sideX - topX)), Math.max(3, Math.abs(crossY - topY)), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#6fa16a';
          ctx.beginPath();
          ctx.ellipse(topX - Math.abs(sideX - topX) * .28, topY - Math.abs(crossY - topY) * .25,
            Math.max(2, Math.abs(sideX - topX) * .48), Math.max(2, Math.abs(crossY - topY) * .42), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        const tokongPaths = paintTokongNanas(ctx, tokongNanasFootprint.map(([x, y]) => [x + tokongNanasPosition[0], y + tokongNanasPosition[1]]), point,
          cameraCommand.venue === 'tokongnanas');
        selectable.push({ id: 'tokongnanas', paths: tokongPaths });
        ctx.font = '600 11px system-ui';
        ctx.textAlign = 'center';
        for (const label of campusLandmarks) {
          const [x,y] = point([label.x,label.y], label.height);
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#f6f7f2';
          ctx.strokeText(label.name,x,y - 7);
          ctx.fillStyle = '#394640';
          ctx.fillText(label.name,x,y - 7);
        }
        path(geometry.boundary);
        ctx.closePath();
        ctx.strokeStyle = '#a31b32';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        selectable.reverse();
        hitTest.current = (x, y) => selectable.find(venue =>
          venue.paths.some(shape => ctx.isPointInPath(shape, x * dpr, y * dpr)))?.id;
      } else {
        hitTest.current = () => undefined;
      }
      for (const venue of campusVenues) {
        const pin = markers.current[venue.id];
        if (!pin) continue;
        const [x,y] = point(venue.position, venue.pinHeight);
        pin.style.left = x + 'px';
        pin.style.top = y + 'px';
        pin.style.visibility = regionalView || x < 32 || x > width - 32 || y < 52 || y > height ? 'hidden' : 'visible';
      }
      const tokongMarker = tokongNanasMarker.current;
      if (tokongMarker) {
        const [x, y] = point(tokongNanasPosition, tokongNanasPinHeight);
        tokongMarker.style.left = x + 'px';
        tokongMarker.style.top = y + 'px';
        tokongMarker.style.visibility = regionalView || x < 32 || x > width - 32 || y < 52 || y > height ? 'hidden' : 'visible';
      }
      const pin = campusMarker.current;
      if (pin) {
        const [x,y] = point(campusPinPosition);
        pin.style.left = x + 'px';
        pin.style.top = y + 'px';
        pin.style.visibility = regionalView && x > 72 && x < width - 72 && y > 52 && y < height ? 'visible' : 'hidden';
      }
      if (progress < 1) frame = requestAnimationFrame(draw);
    }

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [camera, size, contextLoaded, cameraCommand.venue, cameraCommand.view]);

  function zoom(delta: number) {
    setCamera(previous => ({ ...previous, zoom: Math.max(minZoom, Math.min(maxZoom, previous.zoom * delta)) }));
  }

  function pan(dx: number, dy: number) {
    const scale = Math.min(size.width / 1510, size.height / 1050);
    if (!scale) return;
    setCamera(previous => {
      const horizontal = dx / (scale * previous.zoom);
      const vertical = dy / (scale * previous.zoom * previous.tilt);
      const cos = Math.cos(previous.angle), sin = Math.sin(previous.angle);
      return {
        ...previous,
        x: Math.max(-9500, Math.min(9500, previous.x - horizontal * cos - vertical * sin)),
        y: Math.max(-12800, Math.min(4500, previous.y + horizontal * sin - vertical * cos)),
      };
    });
  }

  if (unavailable) return <p className="sl-map-message" role="status">Peta 3D belum dapat ditampilkan. Daftar gedung tetap tersedia di panel.</p>;

  return <div className="sl-map-scene">
    <canvas ref={canvas} tabIndex={0} aria-label="Peta area Telkom University dan model 3D gedung kampus. Gunakan tombol panah untuk menggeser peta."
      onKeyDown={event => {
        const move = keyboardPan[event.key];
        if (move) {
          event.preventDefault();
          pan(move[0],move[1]);
        }
      }}
      onPointerDown={event => {
        if (event.button !== 0 || drag.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0 };
      }}
      onPointerMove={event => {
        const previous = drag.current;
        if (previous?.id !== event.pointerId) return;
        const dx = event.clientX - previous.x, dy = event.clientY - previous.y;
        const moved = previous.moved + Math.hypot(dx, dy);
        if (moved > 5) pan(dx, dy);
        drag.current = { ...previous, x: event.clientX, y: event.clientY, moved };
      }}
      onPointerUp={event => {
        const previous = drag.current;
        if (previous?.id !== event.pointerId || previous.moved > 5) return;
        const box = event.currentTarget.getBoundingClientRect();
        const venue = hitTest.current(event.clientX - box.left, event.clientY - box.top);
        if (venue) onSelect(venue);
      }}
      onLostPointerCapture={event => { if (drag.current?.id === event.pointerId) drag.current = null; }}
    />
    {campusVenues.map(venue => <button key={venue.id} ref={element => { markers.current[venue.id] = element; }}
      type="button" className="sl-map-pin" data-venue-pin={venue.id} onClick={() => onSelect(venue.id)}
      aria-pressed={cameraCommand.venue === venue.id} aria-label={'Pilih ' + venue.name + ', ' + venue.building} title={venue.name + ' · ' + venue.building}>
      {venue.abbreviation} <span aria-hidden="true">{cameraCommand.venue === venue.id ? '✓' : '↗'}</span>
    </button>)}
    <button ref={tokongNanasMarker} type="button" className="sl-map-pin sl-map-landmark-pin" data-venue-pin="tokongnanas"
      onClick={() => onSelect('tokongnanas')} aria-pressed={cameraCommand.venue === 'tokongnanas'}
      aria-label="Pilih Gedung Tokong Nanas Telkom University" title="Gedung Tokong Nanas Telkom University">
      Tokong Nanas <span aria-hidden="true">{cameraCommand.venue === 'tokongnanas' ? '✓' : '↗'}</span>
    </button>
    <button ref={campusMarker} type="button" className="sl-map-pin sl-map-campus-pin" data-campus-pin onClick={onCampusOverview}>
      Telkom University
    </button>
    <div className="sl-map-controls" aria-label="Kontrol peta" role="group">
      <button type="button" onClick={() => zoom(1.25)} disabled={camera.zoom >= maxZoom} aria-label="Perbesar peta"><Plus size={20} /></button>
      <button type="button" onClick={() => zoom(.8)} disabled={camera.zoom <= minZoom} aria-label="Perkecil peta"><Minus size={20} /></button>
      <button type="button" onClick={() => setCamera(previous => ({ ...previous, angle: previous.angle - Math.PI / 6 }))} aria-label="Putar ke kiri"><RotateCcw size={18} /></button>
      <button type="button" onClick={() => setCamera(previous => ({ ...previous, angle: previous.angle + Math.PI / 6 }))} aria-label="Putar ke kanan"><RotateCw size={18} /></button>
    </div>
    <span className="sl-map-north" title="Arah utara" aria-label="Arah utara">
      <span aria-hidden="true" style={{ transform: 'rotate(' + Math.atan2(Math.sin(camera.angle), camera.tilt * Math.cos(camera.angle)) + 'rad)' }}>↑</span> U
    </span>
  </div>;
}
