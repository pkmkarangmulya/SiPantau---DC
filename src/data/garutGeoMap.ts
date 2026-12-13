export interface GeoCoord {
  lon: number;
  lat: number;
}

export interface GarutMountainPeak {
  name: string;
  elevationLabel: string;
  lon: number;
  lat: number;
  height: number;
  radius: number;
}

export interface GarutKecamatanGeo {
  kecamatanId: string;
  name: string;
  lon: number;
  lat: number;
  zone: 'Utara' | 'Tengah' | 'Selatan';
}

export const GARUT_GEO_BOUNDS = {
  minLon: 107.42,
  maxLon: 108.16,
  minLat: -7.73,
  maxLat: -6.93,
  centerLon: 107.79,
  centerLat: -7.33,
};

// Map scale: 1 degree ~ 18 world units so Garut spans ~13.3 (X) by ~14.4 (Z) world units
export const GARUT_WORLD_SCALE = 18.0;

export function lonLatToWorldXZ(lon: number, lat: number): [number, number] {
  const cosLat = Math.cos((GARUT_GEO_BOUNDS.centerLat * Math.PI) / 180);
  const x = (lon - GARUT_GEO_BOUNDS.centerLon) * GARUT_WORLD_SCALE * cosLat;
  const z = -(lat - GARUT_GEO_BOUNDS.centerLat) * GARUT_WORLD_SCALE;
  return [x, z];
}

export function worldXZToLonLat(wx: number, wz: number): GeoCoord {
  const cosLat = Math.cos((GARUT_GEO_BOUNDS.centerLat * Math.PI) / 180);
  const lon = wx / (GARUT_WORLD_SCALE * cosLat) + GARUT_GEO_BOUNDS.centerLon;
  const lat = -wz / GARUT_WORLD_SCALE + GARUT_GEO_BOUNDS.centerLat;
  return { lon, lat };
}

/**
 * Authentic geographic outline polygon of Kabupaten Garut (clockwise [lon, lat]).
 */
export const GARUT_BOUNDARY_POLYGON: GeoCoord[] = [
  { lon: 107.48, lat: -7.28 },
  { lon: 107.54, lat: -7.25 },
  { lon: 107.61, lat: -7.21 },
  { lon: 107.71, lat: -7.17 },
  { lon: 107.80, lat: -7.13 },
  { lon: 107.85, lat: -7.06 },
  { lon: 107.90, lat: -7.01 },
  { lon: 107.97, lat: -6.97 },
  { lon: 108.03, lat: -6.94 },
  { lon: 108.08, lat: -6.99 },
  { lon: 108.13, lat: -7.05 },
  { lon: 108.13, lat: -7.12 },
  { lon: 108.09, lat: -7.18 },
  { lon: 108.04, lat: -7.24 },
  { lon: 107.99, lat: -7.31 },
  { lon: 107.94, lat: -7.39 },
  { lon: 107.95, lat: -7.47 },
  { lon: 107.92, lat: -7.56 },
  { lon: 107.90, lat: -7.66 },
  { lon: 107.84, lat: -7.71 },
  { lon: 107.74, lat: -7.70 },
  { lon: 107.66, lat: -7.67 },
  { lon: 107.58, lat: -7.63 },
  { lon: 107.52, lat: -7.58 },
  { lon: 107.45, lat: -7.53 },
  { lon: 107.44, lat: -7.45 },
  { lon: 107.44, lat: -7.36 },
];

export const GARUT_WORLD_BOUNDARY: [number, number][] =
  GARUT_BOUNDARY_POLYGON.map((pt) => lonLatToWorldXZ(pt.lon, pt.lat));

export function isWorldPointInGarut(wx: number, wz: number): boolean {
  let inside = false;
  for (
    let i = 0, j = GARUT_WORLD_BOUNDARY.length - 1;
    i < GARUT_WORLD_BOUNDARY.length;
    j = i++
  ) {
    const [xi, zi] = GARUT_WORLD_BOUNDARY[i];
    const [xj, zj] = GARUT_WORLD_BOUNDARY[j];
    const intersect =
      zi > wz !== zj > wz &&
      wx < ((xj - xi) * (wz - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distToGarutBoundaryWorld(wx: number, wz: number): number {
  let minSq = Infinity;
  for (
    let i = 0, j = GARUT_WORLD_BOUNDARY.length - 1;
    i < GARUT_WORLD_BOUNDARY.length;
    j = i++
  ) {
    const [ax, az] = GARUT_WORLD_BOUNDARY[j];
    const [bx, bz] = GARUT_WORLD_BOUNDARY[i];
    const abx = bx - ax;
    const abz = bz - az;
    const apx = wx - ax;
    const apz = wz - az;
    const lenSq = abx * abx + abz * abz;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, (apx * abx + apz * abz) / lenSq)) : 0;
    const cx = ax + t * abx;
    const cz = az + t * abz;
    const dSq = (wx - cx) * (wx - cx) + (wz - cz) * (wz - cz);
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
}

// Deterministic 2D value noise & multi-octave fBm for realistic Garut topography & satellite texture
function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbmNoise2D(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i += 1) {
    value += amp * valueNoise2D(x * freq, z * freq);
    freq *= 2.05;
    amp *= 0.5;
  }
  return value;
}

export const GARUT_MOUNTAIN_PEAKS: GarutMountainPeak[] = [
  {
    name: 'Gunung Cikuray',
    elevationLabel: '2.821 mdpl',
    lon: 107.86,
    lat: -7.322,
    height: 1.25,
    radius: 1.45,
  },
  {
    name: 'Gunung Papandayan',
    elevationLabel: '2.665 mdpl',
    lon: 107.73,
    lat: -7.32,
    height: 1.16,
    radius: 1.55,
  },
  {
    name: 'Gunung Guntur',
    elevationLabel: '2.249 mdpl',
    lon: 107.84,
    lat: -7.143,
    height: 0.94,
    radius: 1.2,
  },
  {
    name: 'Gunung Talaga Bodas',
    elevationLabel: '2.201 mdpl',
    lon: 108.065,
    lat: -7.208,
    height: 0.86,
    radius: 1.15,
  },
  {
    name: 'Pegunungan Selatan',
    elevationLabel: '1.150 mdpl',
    lon: 107.64,
    lat: -7.42,
    height: 0.55,
    radius: 1.45,
  },
  {
    name: 'Bukit Cisewu-Talegong',
    elevationLabel: '1.320 mdpl',
    lon: 107.53,
    lat: -7.35,
    height: 0.62,
    radius: 1.25,
  },
];

const PEAK_WORLD_POS = GARUT_MOUNTAIN_PEAKS.map((p) => {
  const [wx, wz] = lonLatToWorldXZ(p.lon, p.lat);
  return { ...p, wx, wz };
});

// Basin center (Garut Kota / Tarogong / Banyuresmi) is relatively flat alluvial valley
const [BASIN_X, BASIN_Z] = lonLatToWorldXZ(107.905, -7.195);

/**
 * Shared ground heightfield Y(wx, wz) used both by the 3D terrain mesh AND Puskesmas marker dots.
 */
export function garutElevationAt(wx: number, wz: number): number {
  const inside = isWorldPointInGarut(wx, wz);
  const edgeDist = distToGarutBoundaryWorld(wx, wz);
  const { lat } = worldXZToLonLat(wx, wz);

  // Southern Indian Ocean shelf (outside coast)
  if (!inside && lat < -7.50) {
    const seaDrop = Math.min(1, edgeDist / 0.8);
    return -0.04 * seaDrop;
  }

  // Base terrain roll
  const n1 = fbmNoise2D(wx * 0.45 + 11.3, wz * 0.45 + 7.9, 4);
  const ridge = 1 - Math.abs(fbmNoise2D(wx * 0.68 + 3.1, wz * 0.68 + 19.4, 3) * 2 - 1);

  let elev = 0.14 + n1 * 0.18 + ridge * 0.08;

  // Coastal slope tapering toward southern beach
  if (lat < -7.54) {
    const coastFactor = Math.max(0, Math.min(1, (-lat - 7.54) / 0.16));
    elev = elev * (1 - coastFactor * 0.72) + 0.04 * coastFactor;
  }

  // Flatten Garut alluvial basin slightly for realistic valley settlement feel
  const basinDistSq = (wx - BASIN_X) ** 2 + (wz - BASIN_Z) ** 2;
  const basinBlend = Math.exp(-basinDistSq / 2.2);
  elev = elev * (1 - basinBlend * 0.45) + 0.22 * (basinBlend * 0.45);

  // Add volcanic mountain massifs with eroded ridge noise
  for (const peak of PEAK_WORLD_POS) {
    const dx = wx - peak.wx;
    const dz = wz - peak.wz;
    const r2 = dx * dx + dz * dz;
    const sigma2 = (peak.radius * 0.68) ** 2;
    const cone = Math.exp(-r2 / sigma2);
    if (cone > 0.01) {
      const gully = 0.8 + 0.35 * ridge;
      elev += peak.height * Math.pow(cone, 0.85) * gully;
    }
  }

  // Slightly step/highlight Garut landmass relative to bordering regencies
  if (!inside) {
    const outsideFalloff = Math.min(1, edgeDist / 1.4);
    elev = elev * (1 - 0.38 * outsideFalloff);
  } else {
    const innerLift = Math.min(1, edgeDist / 0.35);
    elev += 0.04 * innerLift;
  }

  return elev;
}

export const GARUT_CIMANUK_RIVER: GeoCoord[] = [
  { lon: 107.79, lat: -7.35 },
  { lon: 107.84, lat: -7.27 },
  { lon: 107.89, lat: -7.22 },
  { lon: 107.93, lat: -7.16 },
  { lon: 107.96, lat: -7.10 },
  { lon: 108.01, lat: -7.02 },
];

// Major arterial roads for Google Earth/Maps hybrid realism
export const GARUT_HIGHWAY_CORRIDORS: GeoCoord[][] = [
  // Nagreg - Kadungora - Leles - Tarogong - Garut Kota - Cilawu - Tasikmalaya
  [
    { lon: 107.89, lat: -7.02 },
    { lon: 107.90, lat: -7.07 },
    { lon: 107.898, lat: -7.116 },
    { lon: 107.875, lat: -7.178 },
    { lon: 107.902, lat: -7.216 },
    { lon: 107.926, lat: -7.278 },
    { lon: 107.96, lat: -7.31 },
  ],
  // Garut - Bayongbong - Cisurupan - Cikajang - Cisompet - Pameungpeuk
  [
    { lon: 107.895, lat: -7.215 },
    { lon: 107.838, lat: -7.272 },
    { lon: 107.788, lat: -7.302 },
    { lon: 107.796, lat: -7.362 },
    { lon: 107.782, lat: -7.562 },
    { lon: 107.694, lat: -7.652 },
  ],
  // Jalur Lintas Selatan (Rancabuaya - Mekarmukti - Cikelet - Pameungpeuk - Cibalong)
  [
    { lon: 107.482, lat: -7.508 },
    { lon: 107.552, lat: -7.556 },
    { lon: 107.628, lat: -7.622 },
    { lon: 107.694, lat: -7.652 },
    { lon: 107.796, lat: -7.666 },
    { lon: 107.86, lat: -7.66 },
  ],
  // Jalur Barat (Cikajang - Bungbulang - Cisewu - Talegong)
  [
    { lon: 107.796, lat: -7.362 },
    { lon: 107.674, lat: -7.464 },
    { lon: 107.586, lat: -7.466 },
    { lon: 107.486, lat: -7.392 },
    { lon: 107.518, lat: -7.326 },
  ],
  // Jalur Timur-Utara (Garut - Karangpawitan - Wanaraja - Cibatu - Limbangan - Malangbong)
  [
    { lon: 107.902, lat: -7.216 },
    { lon: 107.958, lat: -7.210 },
    { lon: 108.006, lat: -7.176 },
    { lon: 108.018, lat: -7.136 },
    { lon: 107.988, lat: -7.094 },
    { lon: 107.988, lat: -7.028 },
    { lon: 108.082, lat: -7.058 },
  ],
];

export const GARUT_KECAMATAN_GEO: GarutKecamatanGeo[] = [
  { kecamatanId: 'kec-320501', name: 'Garut Kota', lon: 107.902, lat: -7.216, zone: 'Tengah' },
  { kecamatanId: 'kec-320502', name: 'Karangpawitan', lon: 107.958, lat: -7.210, zone: 'Tengah' },
  { kecamatanId: 'kec-320503', name: 'Wanaraja', lon: 108.006, lat: -7.176, zone: 'Tengah' },
  { kecamatanId: 'kec-320504', name: 'Tarogong Kaler', lon: 107.874, lat: -7.176, zone: 'Tengah' },
  { kecamatanId: 'kec-320505', name: 'Tarogong Kidul', lon: 107.889, lat: -7.212, zone: 'Tengah' },
  { kecamatanId: 'kec-320506', name: 'Banyuresmi', lon: 107.949, lat: -7.144, zone: 'Utara' },
  { kecamatanId: 'kec-320507', name: 'Samarang', lon: 107.826, lat: -7.212, zone: 'Tengah' },
  { kecamatanId: 'kec-320508', name: 'Pasirwangi', lon: 107.800, lat: -7.240, zone: 'Tengah' },
  { kecamatanId: 'kec-320509', name: 'Leles', lon: 107.892, lat: -7.114, zone: 'Utara' },
  { kecamatanId: 'kec-320510', name: 'Kadungora', lon: 107.900, lat: -7.068, zone: 'Utara' },
  { kecamatanId: 'kec-320511', name: 'Leuwigoong', lon: 107.958, lat: -7.096, zone: 'Utara' },
  { kecamatanId: 'kec-320512', name: 'Cibatu', lon: 107.988, lat: -7.094, zone: 'Utara' },
  { kecamatanId: 'kec-320513', name: 'Kersamanah', lon: 108.020, lat: -7.062, zone: 'Utara' },
  { kecamatanId: 'kec-320514', name: 'Malangbong', lon: 108.084, lat: -7.062, zone: 'Utara' },
  { kecamatanId: 'kec-320515', name: 'Sukawening', lon: 108.018, lat: -7.136, zone: 'Utara' },
  { kecamatanId: 'kec-320516', name: 'Karangtengah', lon: 108.056, lat: -7.152, zone: 'Tengah' },
  { kecamatanId: 'kec-320517', name: 'Bayongbong', lon: 107.834, lat: -7.274, zone: 'Tengah' },
  { kecamatanId: 'kec-320518', name: 'Cigedug', lon: 107.848, lat: -7.314, zone: 'Tengah' },
  { kecamatanId: 'kec-320519', name: 'Cilawu', lon: 107.930, lat: -7.282, zone: 'Tengah' },
  { kecamatanId: 'kec-320520', name: 'Cisurupan', lon: 107.782, lat: -7.306, zone: 'Tengah' },
  { kecamatanId: 'kec-320521', name: 'Sukaresmi', lon: 107.766, lat: -7.274, zone: 'Tengah' },
  { kecamatanId: 'kec-320522', name: 'Cikajang', lon: 107.796, lat: -7.362, zone: 'Selatan' },
  { kecamatanId: 'kec-320523', name: 'Banjarwangi', lon: 107.878, lat: -7.404, zone: 'Selatan' },
  { kecamatanId: 'kec-320524', name: 'Singajaya', lon: 107.902, lat: -7.468, zone: 'Selatan' },
  { kecamatanId: 'kec-320525', name: 'Cihurip', lon: 107.846, lat: -7.482, zone: 'Selatan' },
  { kecamatanId: 'kec-320526', name: 'Peundeuy', lon: 107.868, lat: -7.526, zone: 'Selatan' },
  { kecamatanId: 'kec-320527', name: 'Pameungpeuk', lon: 107.694, lat: -7.652, zone: 'Selatan' },
  { kecamatanId: 'kec-320528', name: 'Cisompet', lon: 107.782, lat: -7.562, zone: 'Selatan' },
  { kecamatanId: 'kec-320529', name: 'Cibalong', lon: 107.816, lat: -7.664, zone: 'Selatan' },
  { kecamatanId: 'kec-320530', name: 'Cikelet', lon: 107.634, lat: -7.614, zone: 'Selatan' },
  { kecamatanId: 'kec-320531', name: 'Bungbulang', lon: 107.586, lat: -7.466, zone: 'Selatan' },
  { kecamatanId: 'kec-320532', name: 'Mekarmukti', lon: 107.552, lat: -7.556, zone: 'Selatan' },
  { kecamatanId: 'kec-320533', name: 'Pakenjeng', lon: 107.680, lat: -7.468, zone: 'Selatan' },
  { kecamatanId: 'kec-320534', name: 'Pamulihan', lon: 107.654, lat: -7.388, zone: 'Selatan' },
  { kecamatanId: 'kec-320535', name: 'Cisewu', lon: 107.486, lat: -7.392, zone: 'Selatan' },
  { kecamatanId: 'kec-320536', name: 'Caringin', lon: 107.482, lat: -7.508, zone: 'Selatan' },
  { kecamatanId: 'kec-320537', name: 'Talegong', lon: 107.518, lat: -7.326, zone: 'Selatan' },
  { kecamatanId: 'kec-320538', name: 'Balubur Limbangan', lon: 107.988, lat: -7.028, zone: 'Utara' },
  { kecamatanId: 'kec-320539', name: 'Selaawi', lon: 108.022, lat: -6.976, zone: 'Utara' },
  { kecamatanId: 'kec-320540', name: 'Cibiuk', lon: 107.946, lat: -7.036, zone: 'Utara' },
  { kecamatanId: 'kec-320541', name: 'Pangatikan', lon: 107.984, lat: -7.158, zone: 'Tengah' },
  { kecamatanId: 'kec-320542', name: 'Sucinaraja', lon: 108.004, lat: -7.206, zone: 'Tengah' },
];

export const GARUT_KECAMATAN_GEO_MAP = new Map<string, GarutKecamatanGeo>(
  GARUT_KECAMATAN_GEO.map((g) => [g.kecamatanId, g])
);

export const GARUT_PUSKESMAS_COORDS: Record<string, GeoCoord> = {
  'pkm-garut-1030607': { lon: 107.486, lat: -7.392 },
  'pkm-garut-1030608': { lon: 107.482, lat: -7.508 },
  'pkm-garut-1030609': { lon: 107.518, lat: -7.326 },
  'pkm-garut-1030610': { lon: 107.586, lat: -7.466 },
  'pkm-garut-1030611': { lon: 107.552, lat: -7.556 },
  'pkm-garut-1030612': { lon: 107.642, lat: -7.374 },
  'pkm-garut-1030613': { lon: 107.668, lat: -7.404 },
  'pkm-garut-1030614': { lon: 107.666, lat: -7.454 },
  'pkm-garut-1033660': { lon: 107.698, lat: -7.488 },
  'pkm-garut-1030615': { lon: 107.624, lat: -7.624 },
  'pkm-garut-1030616': { lon: 107.648, lat: -7.594 },
  'pkm-garut-1030617': { lon: 107.694, lat: -7.652 },
  'pkm-garut-1030618': { lon: 107.796, lat: -7.666 },
  'pkm-garut-1030619': { lon: 107.854, lat: -7.656 },
  'pkm-garut-1030620': { lon: 107.782, lat: -7.562 },
  'pkm-garut-1030621': { lon: 107.868, lat: -7.526 },
  'pkm-garut-1030622': { lon: 107.902, lat: -7.468 },
  'pkm-garut-1030623': { lon: 107.846, lat: -7.482 },
  'pkm-garut-1030624': { lon: 107.796, lat: -7.362 },
  'pkm-garut-1030625': { lon: 107.878, lat: -7.404 },
  'pkm-garut-1030626': { lon: 107.920, lat: -7.268 },
  'pkm-garut-1030627': { lon: 107.944, lat: -7.298 },
  'pkm-garut-1030628': { lon: 107.840, lat: -7.268 },
  'pkm-garut-1030629': { lon: 107.822, lat: -7.290 },
  'pkm-garut-1030630': { lon: 107.848, lat: -7.314 },
  'pkm-garut-1030631': { lon: 107.788, lat: -7.302 },
  'pkm-garut-1030632': { lon: 107.768, lat: -7.318 },
  'pkm-garut-1030633': { lon: 107.766, lat: -7.274 },
  'pkm-garut-1030634': { lon: 107.834, lat: -7.214 },
  'pkm-garut-1030635': { lon: 107.808, lat: -7.202 },
  'pkm-garut-1030636': { lon: 107.792, lat: -7.232 },
  'pkm-garut-1030637': { lon: 107.812, lat: -7.246 },
  'pkm-garut-1030638': { lon: 107.898, lat: -7.199 },
  'pkm-garut-1030639': { lon: 107.878, lat: -7.226 },
  'pkm-garut-1030640': { lon: 107.887, lat: -7.211 },
  'pkm-garut-1030641': { lon: 107.868, lat: -7.177 },
  'pkm-garut-1030642': { lon: 107.854, lat: -7.161 },
  'pkm-garut-1030643': { lon: 107.890, lat: -7.186 },
  'pkm-garut-1030644': { lon: 107.909, lat: -7.216 },
  'pkm-garut-1030645': { lon: 107.902, lat: -7.206 },
  'pkm-garut-1030646': { lon: 107.893, lat: -7.224 },
  'pkm-garut-1030647': { lon: 107.960, lat: -7.202 },
  'pkm-garut-1030648': { lon: 107.978, lat: -7.214 },
  'pkm-garut-1030649': { lon: 107.940, lat: -7.219 },
  'pkm-garut-1030650': { lon: 108.006, lat: -7.176 },
  'pkm-garut-1030651': { lon: 108.004, lat: -7.206 },
  'pkm-garut-1030652': { lon: 107.984, lat: -7.158 },
  'pkm-garut-1030653': { lon: 108.018, lat: -7.136 },
  'pkm-garut-1030654': { lon: 108.036, lat: -7.124 },
  'pkm-garut-1030655': { lon: 108.000, lat: -7.142 },
  'pkm-garut-1030656': { lon: 108.056, lat: -7.152 },
  'pkm-garut-1030657': { lon: 107.938, lat: -7.157 },
  'pkm-garut-1030658': { lon: 107.949, lat: -7.141 },
  'pkm-garut-1030659': { lon: 107.964, lat: -7.130 },
  'pkm-garut-1030660': { lon: 107.898, lat: -7.116 },
  'pkm-garut-1030661': { lon: 107.878, lat: -7.107 },
  'pkm-garut-1030662': { lon: 107.952, lat: -7.092 },
  'pkm-garut-1033659': { lon: 107.968, lat: -7.105 },
  'pkm-garut-1030663': { lon: 107.988, lat: -7.094 },
  'pkm-garut-1030664': { lon: 108.020, lat: -7.062 },
  'pkm-garut-1030665': { lon: 107.946, lat: -7.036 },
  'pkm-garut-1030666': { lon: 107.888, lat: -7.078 },
  'pkm-garut-1030667': { lon: 107.910, lat: -7.060 },
  'pkm-garut-1030668': { lon: 107.988, lat: -7.028 },
  'pkm-garut-1030669': { lon: 108.022, lat: -6.976 },
  'pkm-garut-1030670': { lon: 108.076, lat: -7.058 },
  'pkm-garut-1030671': { lon: 108.105, lat: -7.074 },
};

export function resolvePuskesmasCoord(
  puskesmasId: string,
  kecamatanId: string,
  fallbackIndex = 0
): GeoCoord {
  if (GARUT_PUSKESMAS_COORDS[puskesmasId]) {
    return GARUT_PUSKESMAS_COORDS[puskesmasId];
  }
  const kecGeo = GARUT_KECAMATAN_GEO_MAP.get(kecamatanId);
  if (kecGeo) {
    const angle = (fallbackIndex * 137.5 * Math.PI) / 180;
    const radius = 0.012;
    return {
      lon: kecGeo.lon + Math.cos(angle) * radius,
      lat: kecGeo.lat + Math.sin(angle) * radius,
    };
  }
  return { lon: GARUT_GEO_BOUNDS.centerLon, lat: GARUT_GEO_BOUNDS.centerLat };
}
