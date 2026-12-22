import bandungContextUrl from '../data/bandung-map-context.json?url';

const fills = ['built', 'green', 'water', 'buildings'] as const;
const lines = ['roads', 'rivers', 'major', 'rail'] as const;
type Group = typeof fills[number] | typeof lines[number];
type Geography = Record<Group, number[][][]> & { labels: [string, number, number, string][] };
type BandungContext = { city: Geography; local: Geography };

interface View {
  width: number;
  height: number;
  scale: number;
  cos: number;
  sin: number;
  originX: number;
  originY: number;
  zoom: number;
  depthScale: number;
}

const names = new Set(['Bandung', 'Sukapura', 'Dayeuhkolot', 'Bojongsoang', 'Citeureup', 'Ciganitri', 'Buahbatu', 'Batununggal']);

function buildPaths(data: Geography) {
  const groups = {} as Record<Group, Path2D>;
  for (const key of [...fills, ...lines]) {
    const path = new Path2D();
    for (const [[x, y], ...points] of data[key]) {
      path.moveTo(x, y);
      for (const [px, py] of points) path.lineTo(px, py);
      if ((fills as readonly string[]).includes(key)) path.closePath();
    }
    groups[key] = path;
  }
  return groups;
}

let paths: { city: ReturnType<typeof buildPaths>; local: ReturnType<typeof buildPaths> } | undefined;
let geography: BandungContext | null = null;
let loading: Promise<void> | null = null;

export function loadBandungContext() {
  loading ??= fetch(bandungContextUrl).then(async response => {
    if (!response.ok) throw Error('Peta sekitar kampus belum dapat dimuat.');
    geography = await response.json();
  }).catch(() => { loading = null; });
  return loading;
}

export function drawBandungContext(canvas: CanvasRenderingContext2D, view: View) {
  const { width, height, scale, cos, sin, originX, originY, zoom, depthScale } = view;
  canvas.fillStyle = '#ebeae1';
  canvas.fillRect(0, 0, width, height);
  if (!geography) return;
  paths ??= { city: buildPaths(geography.city), local: buildPaths(geography.local) };
  const local = zoom >= .36;
  const { city, local: nearby } = paths;

  canvas.save();
  canvas.transform(cos * scale, sin * scale * depthScale, -sin * scale, cos * scale * depthScale, originX, originY);
  canvas.lineJoin = 'round';
  canvas.lineCap = 'round';
  const fill = (path: Path2D, color: string) => {
    canvas.fillStyle = color;
    canvas.fill(path);
  };
  const stroke = (path: Path2D, color: string, metres: number, minimum: number) => {
    canvas.strokeStyle = color;
    canvas.lineWidth = Math.max(metres, minimum / scale);
    canvas.stroke(path);
  };

  fill(city.built, '#e1dcd0');
  fill(city.green, '#d5e2c9');
  fill(city.water, '#a9ced4');
  if (local) {
    fill(nearby.built, '#e1dcd0');
    fill(nearby.green, '#cdddbe');
    fill(nearby.water, '#a9ced4');
    if (zoom >= .55) fill(nearby.buildings, '#c1b9a9');
  }
  stroke(city.rivers, '#a0c9d2', 18, .9);
  stroke(city.roads, '#f7f5ee', 6, .62);
  stroke(city.major, '#cfb995', 19, 2);
  stroke(city.major, '#fff3d4', 13, 1.25);
  stroke(city.rail, '#b2a498', 5, .8);
  if (local) {
    stroke(nearby.rivers, '#a0c9d2', 7, .85);
    stroke(nearby.roads, '#fcfaf3', 7, .85);
    stroke(nearby.major, '#ceba93', 18, 2);
    stroke(nearby.major, '#fff2d1', 12, 1.35);
    stroke(nearby.rail, '#aa998c', 6, .95);
  }
  canvas.restore();

  const labels = (local ? geography.local.labels : geography.city.labels).filter(([name, , , kind]) =>
    typeof name === 'string' && (names.has(name) || (!local && (kind === 'city' || kind === 'town'))));
  labels.sort((a, b) => Number(b[3] === 'city') - Number(a[3] === 'city'));
  const occupied: {x: number; y: number; width: number}[] = [];
  canvas.textAlign = 'center';
  for (const [name, lx, ly, kind] of labels) {
    const x = originX + (Number(lx) * cos - Number(ly) * sin) * scale;
    const y = originY + (Number(lx) * sin + Number(ly) * cos) * scale * depthScale;
    if (y < 30 || y > height - 58) continue;
    const isCity = kind === 'city';
    canvas.font = (isCity ? '750 17px' : '650 11px') + ' system-ui';
    const span = canvas.measureText(String(name)).width + 12;
    if (x < span / 2 || x > width - span / 2 || occupied.some(label => Math.abs(label.y - y) < 20 && Math.abs(label.x - x) < (label.width + span) / 2)) continue;
    occupied.push({x, y, width: span});
    canvas.lineWidth = 4;
    canvas.strokeStyle = '#f9f8f0';
    canvas.strokeText(String(name), x, y);
    canvas.fillStyle = isCity ? '#364943' : '#555e51';
    canvas.fillText(String(name), x, y);
  }
}
