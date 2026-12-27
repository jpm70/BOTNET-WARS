import { geoNaturalEarth1, geoPath, GeoProjection } from 'd3-geo';
import { feature } from 'topojson-client';
import type { FeatureCollection, Geometry } from 'geojson';
import worldAtlas from 'world-atlas/countries-110m.json';
import { TerritoryId } from './types';

export interface GeoTerritoryShape {
  id: TerritoryId;
  /** Real projected SVG path(s) for this territory */
  paths: string[];
  /** Optional SVG clipPath polygon `d` string when a country is split across regions (USA/Canada/Russia/Australia) */
  clipPathD?: string;
  /** Computed geographic center for circular bot badge */
  cx: number;
  cy: number;
}

export interface RealGeoMapData {
  width: number;
  height: number;
  graticuleOutlineD: string;
  allLandPaths: string[];
  territories: Record<TerritoryId, GeoTerritoryShape>;
  seaCablePaths: {
    id: string;
    from: TerritoryId;
    to: TerritoryId;
    paths: string[];
  }[];
  continentLabels: {
    id: 'north_america' | 'south_america' | 'europe' | 'africa' | 'asia' | 'oceania';
    x: number;
    y: number;
  }[];
}

const WIDTH = 1200;
const HEIGHT = 620;

interface LonLatBox {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
}

type Coord = [number, number];

function clipEdge(
  poly: Coord[],
  inside: (p: Coord) => boolean,
  intersect: (a: Coord, b: Coord) => Coord
): Coord[] {
  const out: Coord[] = [];
  if (poly.length === 0) return out;
  let prev = poly[poly.length - 1];
  let prevIn = inside(prev);
  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const currIn = inside(curr);
    if (currIn) {
      if (!prevIn) out.push(intersect(prev, curr));
      out.push(curr);
    } else if (prevIn) {
      out.push(intersect(prev, curr));
    }
    prev = curr;
    prevIn = currIn;
  }
  return out;
}

function clipRingToBox(ring: Coord[], box: LonLatBox): Coord[] {
  // Drop closing duplicate vertex for Sutherland-Hodgman
  let pts =
    ring.length > 1 &&
    ring[0][0] === ring[ring.length - 1][0] &&
    ring[0][1] === ring[ring.length - 1][1]
      ? ring.slice(0, -1)
      : [...ring];
  if (pts.length < 3) return [];

  pts = clipEdge(
    pts,
    (p) => p[0] >= box.minLon,
    (a, b) => [box.minLon, a[1] + ((b[1] - a[1]) * (box.minLon - a[0])) / (b[0] - a[0] || 1e-9)]
  );
  pts = clipEdge(
    pts,
    (p) => p[0] <= box.maxLon,
    (a, b) => [box.maxLon, a[1] + ((b[1] - a[1]) * (box.maxLon - a[0])) / (b[0] - a[0] || 1e-9)]
  );
  pts = clipEdge(
    pts,
    (p) => p[1] >= box.minLat,
    (a, b) => [a[0] + ((b[0] - a[0]) * (box.minLat - a[1])) / (b[1] - a[1] || 1e-9), box.minLat]
  );
  pts = clipEdge(
    pts,
    (p) => p[1] <= box.maxLat,
    (a, b) => [a[0] + ((b[0] - a[0]) * (box.maxLat - a[1])) / (b[1] - a[1] || 1e-9), box.maxLat]
  );
  if (pts.length < 3) return [];
  // Close polygon ring
  pts.push([pts[0][0], pts[0][1]]);
  return pts;
}

/**
 * Splits a Polygon or MultiPolygon feature into clipped SVG path strings
 * directly in projected screen space (zero SVG <clipPath> overhead).
 * Automatically drops any projected jump spanning >250px across the antimeridian.
 */
function clipFeatureToPaths(
  geometry: Geometry,
  projection: ReturnType<typeof geoNaturalEarth1>,
  box: LonLatBox
): string[] {
  const polygons: Coord[][][] =
    geometry.type === 'Polygon'
      ? [geometry.coordinates as Coord[][]]
      : geometry.type === 'MultiPolygon'
        ? (geometry.coordinates as Coord[][][])
        : [];

  const paths: string[] = [];
  for (const rings of polygons) {
    if (rings.length === 0) continue;
    const clippedRings: string[] = [];
    for (const rawRing of rings) {
      const clipped = clipRingToBox(rawRing, box);
      if (clipped.length < 4) continue;
      // Convert clipped ring directly to projected SVG sub-path (avoids d3 spherical winding inversion)
      const cmds: string[] = [];
      let prevX: number | null = null;
      let badJump = false;
      for (let i = 0; i < clipped.length; i++) {
        const pt = projection(clipped[i]);
        if (!pt) continue;
        if (prevX !== null && Math.abs(pt[0] - prevX) > 250) {
          badJump = true;
          break;
        }
        prevX = pt[0];
        cmds.push(`${cmds.length === 0 ? 'M' : 'L'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`);
      }
      if (!badJump && cmds.length >= 3) {
        clippedRings.push(cmds.join(' ') + ' Z');
      }
    }
    if (clippedRings.length > 0) {
      paths.push(clippedRings.join(' '));
    }
  }
  return paths;
}

/**
 * Unwraps Russia's antimeridian-crossing polygons (Chukotka & Wrangel Island)
 * by splitting any ring crossing +-180 lon into clean east (+0..+180) and wrapped (-180..-160) parts
 * so zero horizontal lines ever streak across the Arctic.
 */
function splitRussiaAntimeridian(geometry: Geometry): { east: Geometry; wrapped: Geometry } {
  const polygons: Coord[][][] =
    geometry.type === 'MultiPolygon'
      ? (geometry.coordinates as Coord[][][])
      : geometry.type === 'Polygon'
        ? [geometry.coordinates as Coord[][]]
        : [];
  const eastPolys: Coord[][][] = [];
  const wrappedPolys: Coord[][][] = [];

  for (const poly of polygons) {
    const outer = poly[0] ?? [];
    if (outer.length === 0) continue;
    let minLon = Infinity;
    let maxLon = -Infinity;
    for (const p of outer) {
      if (p[0] < minLon) minLon = p[0];
      if (p[0] > maxLon) maxLon = p[0];
    }
    if (maxLon - minLon > 180) {
      // Unwrap negative longitudes (< -100) to > 180 for east clip, and wrap positive longitudes (> 100) to < -180 for west tip
      const unwrappedEast = poly.map((ring) =>
        ring.map(([lon, lat]): Coord => [lon < -100 ? lon + 360 : lon, lat])
      );
      const unwrappedWest = poly.map((ring) =>
        ring.map(([lon, lat]): Coord => [lon > 100 ? lon - 360 : lon, lat])
      );
      eastPolys.push(unwrappedEast);
      wrappedPolys.push(unwrappedWest);
    } else {
      const avgLon = outer.reduce((s, p) => s + p[0], 0) / outer.length;
      if (avgLon < -100) wrappedPolys.push(poly);
      else eastPolys.push(poly);
    }
  }
  return {
    east: { type: 'MultiPolygon', coordinates: eastPolys },
    wrapped: { type: 'MultiPolygon', coordinates: wrappedPolys },
  };
}

function stripAntimeridianPolygons(geometry: Geometry): Geometry {
  if (geometry.type !== 'MultiPolygon') return geometry;
  const clean = (geometry.coordinates as Coord[][][]).filter((poly) => {
    const outer = poly[0] ?? [];
    if (outer.length === 0) return false;
    let minLon = Infinity;
    let maxLon = -Infinity;
    for (const p of outer) {
      if (p[0] < minLon) minLon = p[0];
      if (p[0] > maxLon) maxLon = p[0];
    }
    return maxLon - minLon <= 180;
  });
  return { type: 'MultiPolygon', coordinates: clean };
}

/** ISO numeric ID (or name) mapping for single-territory countries */
const COUNTRY_TO_TERRITORY: Record<string, TerritoryId> = {
  // North America
  '304': 'greenland',
  '484': 'central_america',
  '320': 'central_america',
  '084': 'central_america',
  '222': 'central_america',
  '340': 'central_america',
  '558': 'central_america',
  '188': 'central_america',
  '591': 'central_america',
  '192': 'central_america',
  '332': 'central_america',
  '214': 'central_america',
  '388': 'central_america',
  '630': 'central_america',
  '044': 'central_america',
  '780': 'central_america',

  // South America
  '862': 'venezuela',
  '170': 'venezuela',
  '328': 'venezuela',
  '740': 'venezuela',
  '604': 'peru',
  '218': 'peru',
  '068': 'peru',
  '076': 'brazil',
  '600': 'brazil',
  '858': 'brazil',
  '032': 'argentina',
  '152': 'argentina',
  '238': 'argentina',

  // Europe
  '352': 'iceland',
  '826': 'great_britain',
  '372': 'great_britain',
  '578': 'scandinavia',
  '752': 'scandinavia',
  '246': 'scandinavia',
  '208': 'northern_europe',
  '276': 'northern_europe',
  '528': 'northern_europe',
  '056': 'northern_europe',
  '442': 'northern_europe',
  '616': 'northern_europe',
  '203': 'northern_europe',
  '703': 'northern_europe',
  '040': 'northern_europe',
  '756': 'northern_europe',
  '348': 'northern_europe',
  '250': 'western_europe',
  '724': 'western_europe',
  '620': 'western_europe',
  '380': 'southern_europe',
  '300': 'southern_europe',
  '191': 'southern_europe',
  '705': 'southern_europe',
  '070': 'southern_europe',
  '688': 'southern_europe',
  '499': 'southern_europe',
  '008': 'southern_europe',
  '807': 'southern_europe',
  '100': 'southern_europe',
  '642': 'southern_europe',
  '196': 'southern_europe',
  '804': 'ukraine',
  '112': 'ukraine',
  '498': 'ukraine',
  '440': 'ukraine',
  '428': 'ukraine',
  '233': 'ukraine',

  // Africa
  '504': 'north_africa',
  '732': 'north_africa',
  '012': 'north_africa',
  '788': 'north_africa',
  '478': 'north_africa',
  '466': 'north_africa',
  '562': 'north_africa',
  '686': 'north_africa',
  '270': 'north_africa',
  '624': 'north_africa',
  '324': 'north_africa',
  '694': 'north_africa',
  '430': 'north_africa',
  '384': 'north_africa',
  '854': 'north_africa',
  '288': 'north_africa',
  '768': 'north_africa',
  '204': 'north_africa',
  '566': 'north_africa',
  '148': 'north_africa',
  '818': 'egypt',
  '434': 'egypt',
  '729': 'east_africa',
  '728': 'east_africa',
  '232': 'east_africa',
  '262': 'east_africa',
  '231': 'east_africa',
  '706': 'east_africa',
  '404': 'east_africa',
  '800': 'east_africa',
  '834': 'east_africa',
  '646': 'east_africa',
  '108': 'east_africa',
  '508': 'east_africa',
  '454': 'east_africa',
  '120': 'congo',
  '140': 'congo',
  '178': 'congo',
  '180': 'congo',
  '266': 'congo',
  '226': 'congo',
  '024': 'congo',
  '894': 'congo',
  '516': 'south_africa',
  '072': 'south_africa',
  '716': 'south_africa',
  '710': 'south_africa',
  '426': 'south_africa',
  '748': 'south_africa',
  '450': 'madagascar',

  // Asia
  '792': 'middle_east',
  '760': 'middle_east',
  '422': 'middle_east',
  '376': 'middle_east',
  '275': 'middle_east',
  '400': 'middle_east',
  '368': 'middle_east',
  '414': 'middle_east',
  '682': 'middle_east',
  '887': 'middle_east',
  '512': 'middle_east',
  '784': 'middle_east',
  '634': 'middle_east',
  '364': 'middle_east',
  '268': 'middle_east',
  '051': 'middle_east',
  '031': 'middle_east',
  '398': 'ural',
  '004': 'afghanistan',
  '860': 'afghanistan',
  '795': 'afghanistan',
  '762': 'afghanistan',
  '417': 'afghanistan',
  '356': 'india',
  '586': 'india',
  '524': 'india',
  '064': 'india',
  '050': 'india',
  '144': 'india',
  '156': 'china',
  '158': 'china',
  '408': 'china',
  '410': 'china',
  '496': 'mongolia',
  '392': 'japan',
  '104': 'siam',
  '764': 'siam',
  '418': 'siam',
  '116': 'siam',
  '704': 'siam',
  '458': 'siam',

  // Oceania
  '360': 'indonesia',
  '626': 'indonesia',
  '096': 'indonesia',
  '608': 'indonesia',
  '598': 'new_guinea',
  '090': 'new_guinea',
  '548': 'new_guinea',
  '540': 'new_guinea',
  '242': 'new_guinea',
  '554': 'eastern_australia',
};

const NAME_FALLBACK: Record<string, TerritoryId> = {
  Kosovo: 'southern_europe',
  'N. Cyprus': 'middle_east',
  Somaliland: 'east_africa',
};

/** Hand-tuned real lon/lat anchor points for crisp, non-overlapping circular troop badges */
const BADGE_LON_LAT: Record<TerritoryId, [number, number]> = {
  alaska: [-151, 63.5],
  northwest_territory: [-107, 65],
  greenland: [-42, 72],
  alberta: [-115, 54],
  ontario: [-90, 50],
  quebec: [-68, 52],
  western_us: [-111, 40],
  eastern_us: [-82, 37],
  central_america: [-101, 22],

  venezuela: [-68, 6.5],
  peru: [-73, -11.5],
  brazil: [-51, -11],
  argentina: [-66, -37],

  iceland: [-19, 65.5],
  great_britain: [-5.5, 55.5],
  scandinavia: [16, 65.5],
  northern_europe: [13, 52.5],
  western_europe: [-3, 43],
  southern_europe: [19, 41.5],
  ukraine: [38, 54],

  north_africa: [3, 21],
  egypt: [26, 26.5],
  east_africa: [37, 2],
  congo: [21, -2],
  south_africa: [24, -26.5],
  madagascar: [46.8, -19.5],

  ural: [65, 56],
  siberia: [93, 61],
  yakutsk: [124, 65],
  kamchatka: [154, 62],
  irkutsk: [122, 54],
  mongolia: [104, 46.5],
  japan: [139, 36.5],
  afghanistan: [64, 37.5],
  china: [106, 33],
  middle_east: [44, 27],
  india: [78, 21],
  siam: [101, 14.5],

  indonesia: [115, -3],
  new_guinea: [146, -6],
  western_australia: [122, -25.5],
  eastern_australia: [143, -25.5],
};

let cachedGeoData: RealGeoMapData | null = null;

export function getRealGeoMapData(): RealGeoMapData {
  if (cachedGeoData) return cachedGeoData;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const topo = worldAtlas as any;
  const countriesFC = feature(topo, topo.objects.countries) as unknown as FeatureCollection<
    Geometry,
    { name?: string }
  >;

  const habitable: FeatureCollection<Geometry> = {
    type: 'FeatureCollection',
    features: countriesFC.features.filter(
      (f) => String(f.id) !== '010' && String(f.id) !== '260'
    ),
  };

  const projection = geoNaturalEarth1().fitExtent(
    [
      [14, 18],
      [WIDTH - 14, HEIGHT - 18],
    ],
    habitable
  );
  const pathGen = geoPath(projection);

  const graticuleOutlineD = pathGen({ type: 'Sphere' }) || '';

  const allLandPaths: string[] = [];
  const buckets: Record<TerritoryId, string[]> = {
    alaska: [],
    northwest_territory: [],
    greenland: [],
    alberta: [],
    ontario: [],
    quebec: [],
    western_us: [],
    eastern_us: [],
    central_america: [],
    venezuela: [],
    peru: [],
    brazil: [],
    argentina: [],
    iceland: [],
    great_britain: [],
    scandinavia: [],
    northern_europe: [],
    western_europe: [],
    southern_europe: [],
    ukraine: [],
    north_africa: [],
    egypt: [],
    east_africa: [],
    congo: [],
    south_africa: [],
    madagascar: [],
    ural: [],
    siberia: [],
    yakutsk: [],
    kamchatka: [],
    irkutsk: [],
    mongolia: [],
    japan: [],
    afghanistan: [],
    china: [],
    middle_east: [],
    india: [],
    siam: [],
    indonesia: [],
    new_guinea: [],
    western_australia: [],
    eastern_australia: [],
  };

  // Multi-territory countries are split cleanly using projected geographic clip boxes
  const clipDefs: Partial<Record<TerritoryId, LonLatBox>> = {
    alaska: { minLon: -179.5, maxLon: -130, minLat: 51, maxLat: 73 },
    western_us: { minLon: -130, maxLon: -96, minLat: 24, maxLat: 50 },
    eastern_us: { minLon: -96, maxLon: -65, minLat: 24, maxLat: 50 },

    northwest_territory: { minLon: -141, maxLon: -75, minLat: 60, maxLat: 84 },
    alberta: { minLon: -141, maxLon: -102, minLat: 48.5, maxLat: 60 },
    ontario: { minLon: -102, maxLon: -79, minLat: 41, maxLat: 60 },
    quebec: { minLon: -79, maxLon: -50, minLat: 43, maxLat: 65 },

    ukraine: { minLon: 20, maxLon: 56, minLat: 41, maxLat: 72 },
    ural: { minLon: 56, maxLon: 80, minLat: 49, maxLat: 76 },
    siberia: { minLon: 80, maxLon: 108, minLat: 49, maxLat: 80 },
    yakutsk: { minLon: 108, maxLon: 140, minLat: 60, maxLat: 80 },
    irkutsk: { minLon: 108, maxLon: 140, minLat: 49, maxLat: 60 },
    kamchatka: { minLon: 140, maxLon: 179.9, minLat: 48, maxLat: 76 },

    western_australia: { minLon: 110, maxLon: 132, minLat: -45, maxLat: -10 },
    eastern_australia: { minLon: 132, maxLon: 179, minLat: -48, maxLat: -10 },
  };

  for (const f of habitable.features) {
    const d = pathGen(f);
    if (!d) continue;
    allLandPaths.push(d);

    const id = String(f.id ?? '');
    const name = String(f.properties?.name ?? '');

    if (id === '840') {
      // USA split into Alaska, Western US, Eastern US (mathematically clipped — zero SVG clipPath)
      buckets.alaska.push(...clipFeatureToPaths(f.geometry, projection, clipDefs.alaska!));
      buckets.western_us.push(...clipFeatureToPaths(f.geometry, projection, clipDefs.western_us!));
      buckets.eastern_us.push(...clipFeatureToPaths(f.geometry, projection, clipDefs.eastern_us!));
      continue;
    }
    if (id === '124') {
      // Canada split into NT, Alberta, Ontario, Quebec
      buckets.northwest_territory.push(
        ...clipFeatureToPaths(f.geometry, projection, clipDefs.northwest_territory!)
      );
      buckets.alberta.push(...clipFeatureToPaths(f.geometry, projection, clipDefs.alberta!));
      buckets.ontario.push(...clipFeatureToPaths(f.geometry, projection, clipDefs.ontario!));
      buckets.quebec.push(...clipFeatureToPaths(f.geometry, projection, clipDefs.quebec!));
      continue;
    }
    if (id === '643') {
      // Russia split across Ukraine/E. Europe, Ural, Siberia, Yakutsk, Irkutsk, Kamchatka
      const { east } = splitRussiaAntimeridian(f.geometry);
      buckets.ukraine.push(...clipFeatureToPaths(east, projection, clipDefs.ukraine!));
      buckets.ural.push(...clipFeatureToPaths(east, projection, clipDefs.ural!));
      buckets.siberia.push(...clipFeatureToPaths(east, projection, clipDefs.siberia!));
      buckets.yakutsk.push(...clipFeatureToPaths(east, projection, clipDefs.yakutsk!));
      buckets.irkutsk.push(...clipFeatureToPaths(east, projection, clipDefs.irkutsk!));
      buckets.kamchatka.push(...clipFeatureToPaths(east, projection, clipDefs.kamchatka!));
      continue;
    }
    if (id === '242') {
      // Fiji: drop antimeridian-crossing polygon to avoid cross-map horizontal line
      const fijiSafe = stripAntimeridianPolygons(f.geometry);
      const fijiD = pathGen(fijiSafe);
      if (fijiD) buckets.new_guinea.push(fijiD);
      continue;
    }
    if (id === '036') {
      // Australia split into Western & Eastern
      buckets.western_australia.push(
        ...clipFeatureToPaths(f.geometry, projection, clipDefs.western_australia!)
      );
      buckets.eastern_australia.push(
        ...clipFeatureToPaths(f.geometry, projection, clipDefs.eastern_australia!)
      );
      continue;
    }

    const mapped = COUNTRY_TO_TERRITORY[id] ?? NAME_FALLBACK[name];
    if (mapped) {
      buckets[mapped].push(d);
    }
  }

  // Helper to project lon/lat into SVG coordinates
  const proj = (lon: number, lat: number): [number, number] => {
    const pt = projection([lon, lat]);
    return pt ? [pt[0], pt[1]] : [WIDTH / 2, HEIGHT / 2];
  };

  const territories = {} as Record<TerritoryId, GeoTerritoryShape>;
  (Object.keys(buckets) as TerritoryId[]).forEach((tid) => {
    const [cx, cy] = proj(BADGE_LON_LAT[tid][0], BADGE_LON_LAT[tid][1]);
    territories[tid] = {
      id: tid,
      paths: buckets[tid],
      cx,
      cy,
    };
  });

  // Crisp submarine fiber optic cables (two-point segments render cleanly & fast with dashes)
  const makeCurve = (lon1: number, lat1: number, lon2: number, lat2: number, _arch = -18): string => {
    const [x1, y1] = proj(lon1, lat1);
    const [x2, y2] = proj(lon2, lat2);
    return `M ${x1.toFixed(1)},${y1.toFixed(1)} L ${x2.toFixed(1)},${y2.toFixed(1)}`;
  };

  const [akX, akY] = proj(-164, 65);
  const [kmX, kmY] = proj(174, 65);

  const seaCablePaths: RealGeoMapData['seaCablePaths'] = [
    {
      id: 'alaska-kamchatka',
      from: 'alaska',
      to: 'kamchatka',
      paths: [
        `M ${akX.toFixed(1)},${akY.toFixed(1)} L 12,${akY.toFixed(1)}`,
        `M ${kmX.toFixed(1)},${kmY.toFixed(1)} L ${WIDTH - 12},${kmY.toFixed(1)}`,
      ],
    },
    { id: 'nwt-greenland', from: 'northwest_territory', to: 'greenland', paths: [makeCurve(-78, 69, -56, 70, -10)] },
    { id: 'quebec-greenland', from: 'quebec', to: 'greenland', paths: [makeCurve(-63, 59, -47, 62, -12)] },
    { id: 'ontario-greenland', from: 'ontario', to: 'greenland', paths: [makeCurve(-82, 56, -50, 64, -18)] },
    { id: 'greenland-iceland', from: 'greenland', to: 'iceland', paths: [makeCurve(-30, 67, -21, 65, -8)] },
    { id: 'iceland-gb', from: 'iceland', to: 'great_britain', paths: [makeCurve(-15, 64, -5, 58, -6)] },
    { id: 'iceland-scand', from: 'iceland', to: 'scandinavia', paths: [makeCurve(-13, 65, 8, 63, -10)] },
    { id: 'gb-scand', from: 'great_britain', to: 'scandinavia', paths: [makeCurve(0, 56.5, 9, 59.5, -6)] },
    { id: 'gb-ne', from: 'great_britain', to: 'northern_europe', paths: [makeCurve(1.5, 52.5, 6, 52.5, -4)] },
    { id: 'gb-we', from: 'great_britain', to: 'western_europe', paths: [makeCurve(-1, 50.5, -1, 48.5, 2)] },
    { id: 'we-na', from: 'western_europe', to: 'north_africa', paths: [makeCurve(-5.5, 36.2, -5.5, 34, 4)] },
    { id: 'se-na', from: 'southern_europe', to: 'north_africa', paths: [makeCurve(12.5, 38, 10, 35, 6)] },
    { id: 'se-egypt', from: 'southern_europe', to: 'egypt', paths: [makeCurve(22, 36, 29, 31.5, 6)] },
    { id: 'brazil-na', from: 'brazil', to: 'north_africa', paths: [makeCurve(-35.5, -6, -16, 13, -12)] },
    { id: 'ea-madagascar', from: 'east_africa', to: 'madagascar', paths: [makeCurve(40.5, -15, 45, -17, -6)] },
    { id: 'za-madagascar', from: 'south_africa', to: 'madagascar', paths: [makeCurve(33, -26, 44.5, -24.5, 6)] },
    { id: 'japan-kamchatka', from: 'japan', to: 'kamchatka', paths: [makeCurve(144, 43, 156, 52, -10)] },
    { id: 'japan-mongolia', from: 'japan', to: 'mongolia', paths: [makeCurve(131, 37, 118, 45, -8)] },
    { id: 'siam-indonesia', from: 'siam', to: 'indonesia', paths: [makeCurve(103, 2, 106, -4, 6)] },
    { id: 'indonesia-ng', from: 'indonesia', to: 'new_guinea', paths: [makeCurve(131, -4, 138, -4.5, -6)] },
    { id: 'indonesia-wa', from: 'indonesia', to: 'western_australia', paths: [makeCurve(116, -9, 120, -18, -6)] },
    { id: 'ng-wa', from: 'new_guinea', to: 'western_australia', paths: [makeCurve(137, -7, 129, -15, 6)] },
    { id: 'ng-ea', from: 'new_guinea', to: 'eastern_australia', paths: [makeCurve(146, -9.5, 145, -16, 4)] },
  ];

  const continentLabels: RealGeoMapData['continentLabels'] = [
    { id: 'north_america', x: proj(-108, 82)[0], y: proj(-108, 82)[1] },
    { id: 'south_america', x: proj(-53, -53)[0], y: proj(-53, -53)[1] },
    { id: 'europe', x: proj(16, 75)[0], y: proj(16, 75)[1] },
    { id: 'africa', x: proj(20, -40)[0], y: proj(20, -40)[1] },
    { id: 'asia', x: proj(98, 79.5)[0], y: proj(98, 79.5)[1] },
    { id: 'oceania', x: proj(136, -45.5)[0], y: proj(136, -45.5)[1] },
  ];

  cachedGeoData = {
    width: WIDTH,
    height: HEIGHT,
    graticuleOutlineD,
    allLandPaths,
    territories,
    seaCablePaths,
    continentLabels,
  };
  return cachedGeoData;
}
