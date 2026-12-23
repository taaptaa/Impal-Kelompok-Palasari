import type { VenueId } from '../data/campus-venues';

type Vertex = [number, number, number];
type Footprint = number[][];
type Project = (point: number[], height?: number) => number[];

/** A small landmark model used for the Tokong Nanas location pin. */
export const tokongNanasFootprint: Footprint = [[-34, -24], [34, -24], [34, 24], [-34, 24]];

export function paintTokongNanas(
  context: CanvasRenderingContext2D,
  footprint: Footprint,
  project: Project,
  selected: boolean,
): Path2D[] {
  const hits: Path2D[] = [];
  const paint = (vertices: Vertex[], fill: string, stroke = '#728078', width = .8) => {
    const shape = new Path2D();
    vertices.forEach(([x, y, z], index) => {
      const [px, py] = project([x, y], z);
      if (index) shape.lineTo(px, py); else shape.moveTo(px, py);
    });
    shape.closePath();
    context.fillStyle = fill;
    context.fill(shape);
    context.strokeStyle = stroke;
    context.lineWidth = width;
    context.stroke(shape);
    hits.push(shape);
  };
  const [left, top, right, bottom] = [
    Math.min(...footprint.map(point => point[0])),
    Math.min(...footprint.map(point => point[1])),
    Math.max(...footprint.map(point => point[0])),
    Math.max(...footprint.map(point => point[1])),
  ];
  const wallHeight = 17;
  paint(elevation(footprint, 0), '#8d9690', selected ? '#9c1830' : '#6e7971', 1.5);
  footprint.forEach((a, index) => {
    const b = footprint[(index + 1) % footprint.length];
    paint([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], wallHeight], [a[0], a[1], wallHeight]],
      index % 2 ? '#d6d9d1' : '#c2cbc3', selected ? '#9c1830' : '#8b958e', 1);
  });
  paint([[left, top, wallHeight], [right, top, wallHeight], [right, bottom, wallHeight], [left, bottom, wallHeight]],
    selected ? '#e7b8bf' : '#e5e9e1', selected ? '#9c1830' : '#7d8880', 1.2);
  // A raised central roof gives the otherwise simple footprint a readable 3D silhouette.
  const roof = [[left + 5, top + 4, wallHeight], [right - 5, top + 4, wallHeight], [right - 5, bottom - 4, wallHeight], [left + 5, bottom - 4, wallHeight]];
  const ridge = [[left + 5, (top + bottom) / 2, wallHeight + 7], [right - 5, (top + bottom) / 2, wallHeight + 7]];
  paint([roof[0], roof[1], ridge[1], ridge[0]], selected ? '#a51c37' : '#9b5548', selected ? '#9c1830' : '#764239');
  paint([roof[1], roof[2], ridge[1]], selected ? '#8e1730' : '#7e423a', selected ? '#9c1830' : '#6d3834');
  paint([roof[2], roof[3], ridge[0], ridge[1]], selected ? '#a51c37' : '#8f4a40', selected ? '#9c1830' : '#703b35');
  paint([roof[3], roof[0], ridge[0]], selected ? '#b96154' : '#a35c4e', selected ? '#9c1830' : '#7a443b');
  return hits;
}

function elevation(points: Footprint, height: number): Vertex[] {
  return points.map(([x, y]) => [x, y, height]);
}

function extent(points: Footprint, measure: (p: number[]) => number) {
  const values = points.map(measure);
  return [Math.min(...values), Math.max(...values)];
}

function clip(points: Footprint, distance: (p: number[]) => number): Footprint {
  return points.flatMap((b, index) => {
    const a = points[(index + points.length - 1) % points.length];
    const before = distance(a), after = distance(b);
    const intersection = (before < 0) !== (after < 0)
      ? [a[0] + (b[0] - a[0]) * before / (before - after), a[1] + (b[1] - a[1]) * before / (before - after)]
      : null;
    return [...(intersection ? [intersection] : []), ...(after >= 0 ? [b] : [])];
  });
}

export function paintVenue(
  context: CanvasRenderingContext2D,
  id: VenueId,
  footprint: Footprint,
  project: Project,
  selected: boolean,
): Path2D[] {
  const hits: Path2D[] = [];
  function paint(vertices: Vertex[], fill?: string, stroke?: string, width = .65) {
    if (vertices.length < 2) return;
    const path = new Path2D();
    vertices.forEach(([x, y, z], index) => {
      const [px, py] = project([x, y], z);
      if (index) path.lineTo(px, py);
      else path.moveTo(px, py);
    });
    if (fill) {
      path.closePath();
      context.fillStyle = fill;
      context.fill(path);
      hits.push(path);
    }
    if (stroke) {
      context.strokeStyle = stroke;
      context.lineWidth = width;
      context.stroke(path);
    }
  }

  function walls(points: Footprint, base: number, top: (p: number[]) => number, style: 'glass' | 'hall' | 'concrete' | 'crown') {
    // Projected winding identifies the near walls at every camera angle.
    const winding = points.reduce((sum, a, index) => {
      const b = points[(index + 1) % points.length];
      return sum + a[0] * b[1] - b[0] * a[1];
    }, 0);
    points.forEach((a, index) => {
      const b = points[(index + 1) % points.length];
      const [ax, ay] = project(a), [bx, by] = project(b);
      if ((bx - ax) * winding >= 0) return;
      const levels = style === 'glass' ? 13 : style === 'hall' ? 2 : style === 'crown' ? 5 : 0;
      const shade = by > ay;
      const color = style === 'glass' ? (shade ? '#3585a0' : '#1d5c75')
        : style === 'hall' ? (shade ? '#4e5a59' : '#354342')
        : shade ? '#dce1e0' : '#b0bcbe';
      const topA = top(a), topB = top(b);
      paint([[a[0], a[1], base], [b[0], b[1], base], [b[0], b[1], topB], [a[0], a[1], topA]], color);
      for (let level = 1; level <= levels; level++) {
        const ratio = level / (levels + 1);
        paint([[a[0], a[1], base + (topA - base) * ratio], [b[0], b[1], base + (topB - base) * ratio]], undefined,
          style === 'glass' ? '#a8e0ec8c' : style === 'crown' ? '#657f85' : '#9eb4ba');
      }
      if (style === 'glass' || style === 'hall') {
        paint([[a[0], a[1], base], [a[0], a[1], topA]], undefined, '#d0e4e785', .55);
      }
    });
  }

  paint(elevation(footprint, 0), '#a0aba5', selected ? '#a12039' : undefined, 2);

  if (id === 'studentcenter') {
    walls(footprint, 0, () => 12, 'concrete');
    paint(elevation(footprint, 12), '#d5d9d2', '#77948a', 1.3);
    const [left, right] = extent(footprint, point => point[0]);
    const [top, bottom] = extent(footprint, point => point[1]);
    for (let index = 1; index < 3; index++) {
      const x = left + (right - left) * index / 3;
      paint([[x,top,12.2],[x,bottom,12.2]], undefined, '#8da39a', 1);
    }
    return hits;
  }

  if (id === 'sport') {
    walls(footprint, 0, () => 9, 'concrete');
    paint(elevation(footprint, 9), '#d9ddd7', '#6d857c', 1.5);
    return hits;
  }

  if (id === 'tennis') {
    const [left, right] = extent(footprint, point => point[0]);
    const [top, bottom] = extent(footprint, point => point[1]);
    const count = 2;
    const step = (bottom - top) / count;
    paint([[left,top,0],[right,top,0],[right,top,2],[left,top,2]], '#aab3a7');
    paint([[right,top,0],[right,bottom,0],[right,bottom,2],[right,top,2]], '#8a9a8d');
    const courtColors = ['#4d9374','#4d9374'];
    for (const [index, color] of courtColors.entries()) {
      const y1 = top + index * step + 2, y2 = top + (index + 1) * step - 2;
      const x1 = left + 3, x2 = right - 3;
      paint([[x1,y1,2],[x2,y1,2],[x2,y2,2],[x1,y2,2]], color, '#f8f3df', 1.2);
      paint([[x1,(y1+y2)/2,2.1],[x2,(y1+y2)/2,2.1]], undefined, '#f8f3df', .9);
      const center = [project([(x1+x2)/2,(y1+y2)/2],2.1), project([(x1+x2)/2+5,(y1+y2)/2],2.1)];
      context.beginPath();
      context.arc(center[0][0], center[0][1], Math.max(2, Math.abs(center[1][0]-center[0][0])), 0, Math.PI * 2);
      context.strokeStyle = '#f8f3df'; context.lineWidth = .9; context.stroke();
    }
    return hits;
  }

  if (id === 'btp' || id === 'damar' || id === 'gsg') {
    const [minX, maxX] = extent(footprint, point => point[0]);
    const centerX = (minX + maxX) / 2;
    const roofBase = id === 'btp' ? 12 : 8;
    const height = (point: number[]) => roofBase + 4 * Math.max(0, 1 - Math.abs(point[0] - centerX) / Math.max(1, centerX - minX));
    const west = clip(footprint, point => centerX - point[0]);
    const east = clip(footprint, point => point[0] - centerX);
    walls(footprint, 0, () => roofBase, id === 'btp' ? 'glass' : 'concrete');
    for (const [side, tone] of [[west, '#b7654d'], [east, '#914735']] as const) {
      side.forEach((a, index) => {
        const b = side[(index + 1) % side.length];
        paint([[a[0], a[1], roofBase], [b[0], b[1], roofBase], [b[0], b[1], height(b)], [a[0], a[1], height(a)]], tone);
      });
      paint(side.map(([x, y]) => [x, y, height([x, y])]), tone, '#794334');
    }
    return hits;
  }

  if (id === 'tult') {
    const center = [-99, -494];
    const scaled = (ratio: number) => footprint.map(([x, y]) => [
      center[0] + (x - center[0]) * ratio,
      center[1] + (y - center[1]) * ratio,
    ]);
    const glass = scaled(.92);
    const cornice = scaled(.96);
    const crown = scaled(.56);
    walls(footprint, 0, () => 7, 'concrete');
    paint(elevation(footprint, 7), '#e2e3df', '#a1acae');
    walls(glass, 7, () => 57, 'glass');
    walls(cornice, 57, () => 60, 'concrete');
    paint(elevation(cornice, 60), '#e5e8e3', '#acb6b4');
    walls(crown, 60, () => 77, 'crown');
    paint(elevation(crown, 77), '#eef0ea', '#aeb9b4');
    const core = scaled(.23);
    walls(core, 77, () => 82, 'concrete');
    paint(elevation(core, 82), '#e2e8e4', '#b9c5c5');
    return hits;
  }

  // TUCH's metal vault follows its diagonal OSM footprint.
  const across = ([x, y]: number[]) => x * .8 + y * .6;
  const along = ([x, y]: number[]) => x * .6 - y * .8;
  const [low, high] = extent(footprint, across);
  const [front, back] = extent(footprint, along);
  const roof = (p: number[]) => {
    const cross = (across(p) - low) / (high - low);
    const length = (along(p) - front) / (back - front);
    return 7 + 21 * Math.sqrt(Math.max(0, 1 - (2 * cross - 1) ** 2)) * (.9 + .1 * Math.cos(length * Math.PI * 2));
  };
  const roofVertex = (p: number[]): Vertex => [p[0], p[1], roof(p)];
  walls(footprint, 0, roof, 'hall');

  // The main entrance is at the northeast end of the footprint.
  const sectionPoint = (u: number, station: number) => {
    const acrossAxis = low + (high - low) * u;
    return [acrossAxis * .8 + station * .6, acrossAxis * .6 - station * .8];
  };
  const frontVisible = project([.6, -.8])[1] > project([0, 0])[1];
  const frontVertex = (u: number, z: number, setback = 0): Vertex => {
    const p = sectionPoint(u, back - 5 - 7 * (2 * u - 1) ** 2 - setback);
    return [p[0], p[1], z];
  };
  const glassPoint = (u: number) => frontVertex(u, 0).slice(0, 2);
  const glassTop = (u: number) => roof(glassPoint(u)) - 1.25;
  const frontSize = Math.abs(project(glassPoint(.94))[0] - project(glassPoint(.06))[0]);
  const fine = frontSize > 85;
  // Match the rear wall to the footprint edge so its ends meet the side walls.
  const rearEdge = footprint
    .filter(p => along(p) <= front + (back - front) * .16)
    .map(p => ({ cross: across(p), station: along(p) }))
    .sort((a, b) => a.cross - b.cross);
  const rearStart = rearEdge[0].cross, rearEnd = rearEdge[rearEdge.length - 1].cross;
  const rearVertex = (u: number, height: number, setback = 0): Vertex => {
    const cross = rearStart + (rearEnd - rearStart) * u;
    const index = u === 1 ? rearEdge.length - 1 : Math.max(1, rearEdge.findIndex(p => p.cross >= cross));
    const a = rearEdge[index - 1], b = rearEdge[index];
    const fraction = (cross - a.cross) / (b.cross - a.cross);
    const station = a.station + (b.station - a.station) * fraction;
    const [x, y] = sectionPoint((cross - low) / (high - low), station + setback);
    return [x, y, height];
  };
  const rearRoof = (u: number) => roof(rearVertex(u, 0));
  const rearProfile = (height: (u: number) => number, setback = 0) => Array.from({ length: 27 }, (_, index) => {
    const u = index / 26;
    return rearVertex(u, height(u), setback);
  });
  const truss = (bottom: Vertex[], top: Vertex[], lower: string, upper: string) => {
    paint(bottom, undefined, lower, .95);
    paint(top, undefined, upper, 1.05);
    for (let index = 1; index < top.length; index++) {
      paint(index % 2 ? [bottom[index - 1], top[index]] : [top[index - 1], bottom[index]], undefined, upper, .65);
    }
  };
  if (frontVisible) {
    const bayCount = fine ? 21 : 12;
    for (let bay = 0; bay < bayCount; bay++) {
      const u = .03 + bay * .94 / bayCount, v = .03 + (bay + 1) * .94 / bayCount;
      const a = glassTop(u), b = glassTop(v);
      const endBay = bay < 2 || bay >= bayCount - 2;
      paint([frontVertex(u, 2.8), frontVertex(v, 2.8), frontVertex(v, b), frontVertex(u, a)],
        endBay ? '#8c9593' : ['#728f9c', '#466571', '#5d7f90', '#9ab2b7'][bay % 4], '#bac8c8', .44);
      paint([frontVertex(u, .5), frontVertex(v, .5), frontVertex(v, 2.8), frontVertex(u, 2.8)], '#aeb5b3');
      const step = endBay && fine ? 1 : 3.4;
      for (let z = 4.4; z < Math.min(a, b); z += step) {
        paint([frontVertex(u, z), frontVertex(v, z)], undefined, endBay ? '#586568' : '#c2cfcf', .42);
      }
    }
  } else {
    const plinth = rearProfile(() => 4.8);
    paint([...rearProfile(() => .2), ...plinth.slice().reverse()], '#d9dad3', '#a1a6a0');
    paint([...plinth, ...rearProfile(rearRoof).reverse()], '#747d7b', '#4f5855');
    for (let band = 0; band < 9; band++) {
      const level = 5.5 + band * 2.2;
      const section = rearProfile(() => level).filter((_, index) => level < rearRoof(index / 26));
      paint(section, undefined, band % 2 ? '#687472' : '#86908b', .55);
    }
    for (const u of [.13, .27, .42, .63, .77, .87]) {
      paint([rearVertex(u, 2.2, -.12), rearVertex(u + .032, 2.2, -.12), rearVertex(u + .032, 3.1, -.12), rearVertex(u, 3.1, -.12)],
        '#515b58', '#949c96', .45);
    }
    paint([rearVertex(.49, .22, -.14), rearVertex(.57, .22, -.14), rearVertex(.57, 3.6, -.14), rearVertex(.49, 3.6, -.14)], '#4d5552', '#b8bcb4');
  }

  const bands = 12;
  const panels = Array.from({ length: bands }, (_, index) => {
    const left = low + (high - low) * index / bands;
    const right = low + (high - low) * (index + 1) / bands;
    return clip(clip(footprint, p => across(p) - left), p => right - across(p));
  });
  const nearSide = project([.8, .6])[1] > project([0, 0])[1];
  if (!nearSide) panels.reverse();
  panels.forEach((panel, index) => {
    const illumination = 207 + Math.round(24 * Math.sin((index + 1) / (bands + 1) * Math.PI));
    paint(panel.map(roofVertex), 'rgb(' + (illumination + 6) + ' ' + (illumination + 3) + ' ' + illumination + ')', '#89939482', .52);
  });
  const section = (station: number) => clip(footprint, p => along(p) - station)
    .filter(p => Math.abs(along(p) - station) < .001)
    .sort((a, b) => across(a) - across(b));
  for (let rib = 1; rib < 7; rib++) {
    const station = front + (back - front) * rib / 7;
    const beam = section(station);
    if (beam.length < 2) continue;
    const a = beam[0], b = beam[beam.length - 1];
    const arch = Array.from({ length: 17 }, (_, index) => {
      const part = index / 16;
      return roofVertex([a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part]);
    });
    const raised = arch.map(([x, y, z]): Vertex => [x, y, z + 1.15]);
    if (fine) truss(arch, raised, '#898b7d', '#626e6b');
    else paint(raised, undefined, '#75807b', .72);

    if (!frontVisible) {
      // Return the visible arch to the ground at the side of the hall, with the shell swept toward the next rib.
      const side = nearSide ? 1 : -1;
      const post = nearSide ? arch[arch.length - 1] : arch[0];
      const sideVertex = (offset: number, fraction: number): Vertex => {
        const edge = section(station + offset);
        const point = (nearSide ? edge[edge.length - 1] : edge[0]) ?? post;
        return [point[0], point[1], roof(point) * fraction];
      };
      const end = sideVertex(5 * side, .06);
      const knee = sideVertex(2 * side, .56);
      const outer = ([x, y, z]: Vertex): Vertex => [x - .6 * 1.35 * side, y + .8 * 1.35 * side, z];
      paint([post, sideVertex(8, 1), sideVertex(2 * side + 5, .65), end, knee], '#ded9c6', '#899288', .62);
      truss([post, knee, end], [outer(post), outer(knee), outer(end)], '#687470', '#54625f');
    }
  }
  if (frontVisible) {
    const assembleArch = (raise: number) => Array.from({ length: 27 }, (_, index) => {
      const u = index / 26;
      return frontVertex(u, roof(glassPoint(u)) + raise, -2.5);
    });
    const bottomArch = assembleArch(-.2), topArch = assembleArch(1.9);
    truss(bottomArch, topArch, '#743d3a', '#713c39');

    const horizontal = (from: number, to: number, z: number, setback: number) =>
      Array.from({ length: 13 }, (_, index) => frontVertex(from + (to - from) * index / 12, z, setback));
    // Entry projection, slim columns, doors, and the original facade lettering.
    paint([...horizontal(.2, .8, 6.4, -6), ...horizontal(.8, .2, 6.4, 0)], '#e5e1ce', '#83918e', .8);
    paint(horizontal(.2, .8, 6.4, -6), undefined, '#c9cbc5', 1.2);
    for (let index = 0; index <= 6; index++) {
      const u = .22 + .56 * index / 6;
      paint([frontVertex(u, .4, -5.3), frontVertex(u, 6.4, -5.3)], undefined, '#deddd1', fine ? 1.5 : .9);
    }
    for (const [u, v] of [[.4,.459],[.47,.53],[.541,.6]]) {
      paint([frontVertex(u, .5, -.3), frontVertex(v, .5, -.3), frontVertex(v, 4.9, -.3), frontVertex(u, 4.9, -.3)],
        '#374b54', '#bfc4bf', .8);
    }
    if (fine) {
      const a = frontVertex(.13, 8.5, -.5), b = frontVertex(.87, 8.5, -.5);
      const [[x1, y1], [x2, y2]] = [project(a, a[2]), project(b, b[2])].sort((left, right) => left[0] - right[0]);
      context.save();
      context.translate((x1 + x2) / 2, (y1 + y2) / 2);
      context.rotate(Math.atan2(y2 - y1, x2 - x1));
      context.font = '750 ' + Math.max(7, Math.min(frontSize / 15, 14)) + 'px system-ui';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = '#20363d';
      context.strokeStyle = '#e0e5dd';
      context.lineWidth = 2;
      const label = 'Telkom University Convention Hall';
      const maxWidth = Math.hypot(x2 - x1, y2 - y1);
      context.strokeText(label, 0, 0, maxWidth);
      context.fillText(label, 0, 0, maxWidth);
      context.restore();
    }
  } else {
    truss(rearProfile(rearRoof), rearProfile(u => rearRoof(u) + 1.8, -.5), '#626d68', '#475453');
    paint([rearVertex(.45, 3.55), rearVertex(.61, 3.55), rearVertex(.61, 2.8, -6.5), rearVertex(.45, 2.8, -6.5)],
      '#e8e5d9', '#a4aaa2', .72);
    paint([rearVertex(.46, .2, -6.35), rearVertex(.46, 2.8, -6.35)], undefined, '#b7bdb4', 1);
    paint([rearVertex(.6, .2, -6.35), rearVertex(.6, 2.8, -6.35)], undefined, '#b7bdb4', 1);
  }
  return hits;
}
