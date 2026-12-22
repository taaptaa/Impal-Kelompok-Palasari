"""Export the two Bandung map layers from OpenFreeMap vector tiles."""
import concurrent.futures
import gzip
import json
import math
import subprocess
from pathlib import Path


GROUPS = ('green', 'built', 'water', 'rivers', 'major', 'roads', 'rail', 'buildings', 'labels')
COVERAGE = {
    'city': (12, 107.516, -7.023, 107.744, -6.833, 12),
    'local': (14, 107.605, -6.998, 107.654, -6.946, 3),
}
LAYERS = {
    'landcover': 'green', 'park': 'green', 'landuse': 'built', 'water': 'water',
    'waterway': 'rivers', 'place': 'labels', 'building': 'buildings',
}
MAJOR = {'motorway', 'trunk', 'primary', 'secondary'}
MINOR = {'tertiary', 'minor', 'service'}


def fetch(url):
    return subprocess.check_output(['curl.exe', '-fLsS', '--retry', '2', '--max-time', '14', url])


def tile(lon, lat, zoom):
    return (int((lon + 180) / 360 * 2**zoom),
            int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2**zoom))


def project(tx, ty, x, y, extent, zoom, grid):
    lon = (tx + x / extent) / 2**zoom * 360 - 180
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (ty + y / extent) / 2**zoom))))
    return [grid * round((lon - 107.629) * 110500 / grid),
            grid * round((-6.9734 - lat) * 110600 / grid)]


def paths(geometry):
    kind, coordinates = geometry['type'], geometry['coordinates']
    if kind == 'LineString':
        yield coordinates
    elif kind in ('MultiLineString', 'Polygon'):
        yield from coordinates
    elif kind == 'MultiPolygon':
        for polygon in coordinates:
            yield from polygon


def select_group(layer, kind, regional):
    if layer == 'transportation':
        return 'major' if kind in MAJOR else 'roads' if kind in MINOR else 'rail' if kind == 'rail' else None
    if layer == 'landcover' and kind not in {'wood', 'grass', 'farmland'}:
        return None
    if layer == 'landuse' and kind not in {'residential', 'industrial', 'commercial'}:
        return None
    if layer == 'waterway' and kind not in ({'river'} if regional else {'river', 'canal', 'stream'}):
        return None
    if layer == 'place' and kind not in ({'city','town','suburb'} if regional else {'town','village','suburb','quarter','neighbourhood'}):
        return None
    if layer == 'building' and regional:
        return None
    return LAYERS.get(layer)


def load(template, mode, zoom, tx, ty, grid):
    from mapbox_vector_tile import decode

    raw = fetch(template.format(z=zoom, x=tx, y=ty))
    if raw.startswith(bytes([31, 139])):
        raw = gzip.decompress(raw)
    layers = decode(raw, default_options={'y_coord_down': True})
    result = {group: [] for group in GROUPS}
    regional = mode == 'city'
    for layer, data in layers.items():
        def world(coords):
            return project(tx, ty, *coords[:2], data['extent'], zoom, grid)

        for feature in data['features']:
            props, geometry = feature['properties'], feature['geometry']
            kind = props.get('class', '')
            group = select_group(layer, kind, regional)
            if group is None:
                continue
            if group == 'labels':
                title = props.get('name') or props.get('name:latin')
                if title and geometry['type'] == 'Point':
                    x, y = world(geometry['coordinates'])
                    if abs(x) < 11000 and -14500 < y < 5400:
                        result[group].append([title, x, y, kind])
                continue
            for path in paths(geometry):
                points = [world(vertex) for vertex in path]
                points = [vertex for index, vertex in enumerate(points) if index == 0 or vertex != points[index - 1]]
                polygon = group in {'built', 'green', 'water', 'buildings'}
                if len(points) < (3 if polygon else 2):
                    continue
                if group == 'buildings':
                    x, y = points[0]
                    if abs(x) > 1550 or abs(y) > 1500:
                        continue
                if polygon:
                    area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))) / 2
                    min_area = 78 if group == 'buildings' else 2100 if regional else 240
                    if area < min_area:
                        continue
                result[group].append(points)
    return mode, result


def simplify(path, tolerance):
    if len(path) < 3:
        return path
    kept = {0, len(path) - 1}
    pending = [(0, len(path) - 1)]
    while pending:
        lo, hi = pending.pop()
        ax, ay = path[lo]
        dx, dy = path[hi][0] - ax, path[hi][1] - ay
        denominator = dx*dx + dy*dy
        limit, index = tolerance*tolerance, lo
        for i in range(lo + 1, hi):
            px, py = path[i][0] - ax, path[i][1] - ay
            factor = max(0, min(1, (px*dx + py*dy) / denominator)) if denominator else 0
            distance = (px - factor*dx)**2 + (py - factor*dy)**2
            if distance > limit:
                limit, index = distance, i
        if index != lo:
            kept.add(index)
            pending.extend(((lo, index), (index, hi)))
    return [p for i, p in enumerate(path) if i in kept]


def compact_geometry(output):
    for mode, data in output.items():
        regional = mode == 'city'
        for group in GROUPS:
            if group == 'labels':
                continue
            seen = set()
            kept = []
            for path in data[group]:
                if not regional and not any(abs(x) < 2260 and abs(y) < 2350 for x, y in path):
                    continue
                if group == 'roads':
                    length = sum(math.dist(a, b) for a, b in zip(path, path[1:]))
                    if length < (225 if regional else 24):
                        continue
                if group == 'buildings':
                    area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(path, path[1:] + path[:1]))) / 2
                    if area < 125:
                        continue
                else:
                    tolerance = (49 if group in {'green','built','water'} else 22) if regional else 5
                    path = simplify(path, tolerance)
                    if group in {'green','built','water'} and len(path) < 4:
                        continue
                key = tuple(map(tuple, path))
                if key not in seen:
                    kept.append(path)
                    seen.add(key)
            data[group] = kept


def main():
    template = json.loads(fetch('https://tiles.openfreemap.org/planet'))['tiles'][0]
    print(template, flush=True)
    jobs = []
    for mode, (zoom, west, south, east, north, grid) in COVERAGE.items():
        left, top = tile(west, north, zoom)
        right, bottom = tile(east, south, zoom)
        jobs.extend((template, mode, zoom, x, y, grid)
                    for x in range(left, right + 1) for y in range(top, bottom + 1))
    output = {mode: {group: [] for group in GROUPS} for mode in COVERAGE}
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        for mode, sample in pool.map(lambda job: load(*job), jobs):
            for key, features in sample.items():
                output[mode][key].extend(features)
    compact_geometry(output)
    for mode, data in output.items():
        data['labels'] = list({row[0]: row for row in data['labels']}.values())
        print(mode, {key: len(values) for key, values in data.items()}, flush=True)
    asset = Path(__file__).resolve().parents[1] / 'src' / 'app' / 'data' / 'bandung-map-context.json'
    asset.write_text(json.dumps(output, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(jobs), 'tiles,', asset.stat().st_size, 'bytes', flush=True)


if __name__ == '__main__':
    main()
