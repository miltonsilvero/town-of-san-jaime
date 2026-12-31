import {
  MAP_LAYERS,
  MAP_LAYOUT_IDS,
  SPAWN_TYPES,
  TILE_SIZE,
  ZONE_IDS,
  type MapLayoutId,
  type ZoneId,
} from './contract.ts';

export interface TiledProperty {
  name: string;
  type: 'string' | 'bool' | 'int' | 'float';
  value: string | boolean | number;
}

export interface TiledObject {
  id: number;
  name: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  point?: boolean;
  properties?: TiledProperty[];
}

export interface TiledTileLayer {
  id: number;
  name: string;
  type: 'tilelayer';
  width: number;
  height: number;
  x: number;
  y: number;
  opacity: number;
  visible: boolean;
  data: number[];
}

export interface TiledObjectLayer {
  id: number;
  name: string;
  type: 'objectgroup';
  x: number;
  y: number;
  opacity: number;
  visible: boolean;
  draworder: 'topdown';
  objects: TiledObject[];
}

export interface TiledMapJson {
  compressionlevel: number;
  height: number;
  width: number;
  infinite: boolean;
  orientation: 'orthogonal';
  renderorder: 'right-down';
  tiledversion: string;
  tileheight: number;
  tilewidth: number;
  type: 'map';
  version: string;
  nextlayerid: number;
  nextobjectid: number;
  tilesets: Array<{
    columns: number;
    firstgid: number;
    image: string;
    imageheight: number;
    imagewidth: number;
    margin: number;
    name: string;
    spacing: number;
    tilecount: number;
    tileheight: number;
    tilewidth: number;
    tiles?: Array<{ id: number; properties: TiledProperty[] }>;
  }>;
  layers: Array<TiledTileLayer | TiledObjectLayer>;
}

export interface ZoneRect {
  zoneId: ZoneId;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpawnPoint {
  x: number;
  y: number;
  type: string;
  taskId?: string;
  name?: string;
}

export interface MapMetadata {
  widthTiles: number;
  heightTiles: number;
  tileSize: number;
  widthPx: number;
  heightPx: number;
  collisionGrid: boolean[];
  zones: ZoneRect[];
  nightSpawns: SpawnPoint[];
  plazaGathers: SpawnPoint[];
  ritualAltar: SpawnPoint;
  taskPoints: SpawnPoint[];
}

/**
 * Tile GIDs (1-indexed for Tiled) matching tileset_san_jaime.png (8 cols x 4 rows = 32 tiles).
 */
export const FALLBACK_TILES = {
  EMPTY: 0,
  GRASS: 1,
  GRASS_ALT: 2,
  DIRT_ROAD: 3,
  SIDEWALK: 4,
  PLAZA_TILE: 5,
  WOOD_FLOOR: 6,
  CHURCH_FLOOR: 7,
  RUGBY_GRASS: 8,
  RUGBY_LINE: 9,
  GRAVEL: 10,
  WALL_BRICK: 11,
  WALL_WHITE: 12,
  WALL_POLICE: 13,
  FENCE_IRON: 14,
  TREE_TRUNK: 15,
  WATER_FOUNTAIN: 16,
  BENCH: 17,
  GRAVE: 18,
  PEW: 19,
  TABLE: 20,
  DESK: 21,
  ALTAR_BASE: 22,
  RUGBY_POST: 23,
  TREE_CANOPY: 24,
  LAMP_TOP: 25,
  ROOF_TERRACOTTA: 26,
  ROOF_SLATE: 27,
  ROOF_CHURCH: 28,
  ROOF_POLICE: 29,
  CELL_BARS: 30,
  DOOR_MAT: 31,
  FLOWERS: 32,
} as const;

export const COLLIDING_TILE_IDS: ReadonlySet<number> = new Set([
  FALLBACK_TILES.WALL_BRICK,
  FALLBACK_TILES.WALL_WHITE,
  FALLBACK_TILES.WALL_POLICE,
  FALLBACK_TILES.FENCE_IRON,
  FALLBACK_TILES.TREE_TRUNK,
  FALLBACK_TILES.WATER_FOUNTAIN,
  FALLBACK_TILES.CELL_BARS,
]);

// Larger Polus-scale town grid: 72 x 54 tiles (2304 x 1728 px)
const MAP_W = 72;
const MAP_H = 54;

interface RectSpec {
  x: number;
  y: number;
  w: number;
  h: number;
}

type DoorSide = 'south' | 'north' | 'east' | 'west';

interface BuildingConfig extends RectSpec {
  zoneId: ZoneId;
  floorTile: number;
  wallTile: number;
  roofTile: number;
  doors: DoorSide[];
}

interface LayoutBlueprint {
  id: MapLayoutId;
  plaza: RectSpec;
  cementerio: RectSpec & { gateSide: DoorSide; backDoorSide?: DoorSide };
  rugby: RectSpec;
  buildings: BuildingConfig[];
  roads: RectSpec[];
  groves: Array<RectSpec & { gapX?: number; gapY?: number }>;
  extraFences?: Array<{ x1: number; y1: number; x2: number; y2: number; gapAt?: number }>;
}

const LAYOUT_BLUEPRINTS: Record<MapLayoutId, LayoutBlueprint> = {
  // 1. CENTRO HISTÓRICO — Plaza central, manzanas intrincadas, callejones y cementerio laberíntico al este
  san_jaime_clasico: {
    id: 'san_jaime_clasico',
    plaza: { x: 27, y: 20, w: 16, h: 12 },
    cementerio: { x: 52, y: 18, w: 16, h: 14, gateSide: 'west', backDoorSide: 'south' },
    rugby: { x: 48, y: 37, w: 20, h: 12 },
    buildings: [
      {
        zoneId: 'municipio',
        x: 5, y: 4, w: 14, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_WHITE,
        roofTile: FALLBACK_TILES.ROOF_SLATE,
        doors: ['south', 'east'],
      },
      {
        zoneId: 'iglesia',
        x: 27, y: 3, w: 16, h: 11,
        floorTile: FALLBACK_TILES.CHURCH_FLOOR,
        wallTile: FALLBACK_TILES.WALL_WHITE,
        roofTile: FALLBACK_TILES.ROOF_CHURCH,
        doors: ['south', 'west'],
      },
      {
        zoneId: 'comisaria',
        x: 52, y: 4, w: 15, h: 10,
        floorTile: FALLBACK_TILES.SIDEWALK,
        wallTile: FALLBACK_TILES.WALL_POLICE,
        roofTile: FALLBACK_TILES.ROOF_POLICE,
        doors: ['south'],
      },
      {
        zoneId: 'bar',
        x: 5, y: 20, w: 14, h: 11,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_BRICK,
        roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
        doors: ['east', 'south'],
      },
      {
        zoneId: 'casa_1',
        x: 5, y: 38, w: 12, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_BRICK,
        roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
        doors: ['north', 'east'],
      },
      {
        zoneId: 'casa_2',
        x: 21, y: 38, w: 11, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_WHITE,
        roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
        doors: ['north'],
      },
      {
        zoneId: 'casa_3',
        x: 35, y: 38, w: 10, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_BRICK,
        roofTile: FALLBACK_TILES.ROOF_SLATE,
        doors: ['north', 'west'],
      },
    ],
    roads: [
      // Main east-west avenues
      { x: 2, y: 16, w: 68, h: 3 },
      { x: 2, y: 33, w: 68, h: 3 },
      // Secondary perimeter alleys (Polus-style wrap-around flanking)
      { x: 2, y: 49, w: 45, h: 2 },
      // Vertical avenues & winding side alleys
      { x: 21, y: 2, w: 3, h: 34 },
      { x: 46, y: 2, w: 3, h: 49 },
      { x: 18, y: 35, w: 2, h: 15 },
      { x: 33, y: 35, w: 2, h: 15 },
      { x: 69, y: 15, w: 2, h: 21 },
    ],
    groves: [
      { x: 20, y: 19, w: 5, h: 12, gapY: 25 },
      { x: 44, y: 20, w: 6, h: 11, gapY: 25 },
      { x: 20, y: 4, w: 5, h: 10, gapY: 9 },
    ],
  },

  // 2. BARRIO DEL ARROYO — Plaza al oeste, monte central con atajos angostos, cementerio al norte y rugby al noreste
  san_jaime_costanera: {
    id: 'san_jaime_costanera',
    plaza: { x: 8, y: 20, w: 16, h: 12 },
    cementerio: { x: 28, y: 3, w: 16, h: 13, gateSide: 'south', backDoorSide: 'west' },
    rugby: { x: 49, y: 4, w: 19, h: 12 },
    buildings: [
      {
        zoneId: 'iglesia',
        x: 6, y: 3, w: 16, h: 11,
        floorTile: FALLBACK_TILES.CHURCH_FLOOR,
        wallTile: FALLBACK_TILES.WALL_WHITE,
        roofTile: FALLBACK_TILES.ROOF_CHURCH,
        doors: ['south', 'east'],
      },
      {
        zoneId: 'municipio',
        x: 29, y: 21, w: 14, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_WHITE,
        roofTile: FALLBACK_TILES.ROOF_SLATE,
        doors: ['west', 'south'],
      },
      {
        zoneId: 'bar',
        x: 52, y: 21, w: 14, h: 11,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_BRICK,
        roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
        doors: ['west', 'south'],
      },
      {
        zoneId: 'comisaria',
        x: 5, y: 38, w: 15, h: 10,
        floorTile: FALLBACK_TILES.SIDEWALK,
        wallTile: FALLBACK_TILES.WALL_POLICE,
        roofTile: FALLBACK_TILES.ROOF_POLICE,
        doors: ['north'],
      },
      {
        zoneId: 'casa_1',
        x: 24, y: 38, w: 12, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_BRICK,
        roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
        doors: ['north', 'east'],
      },
      {
        zoneId: 'casa_2',
        x: 40, y: 38, w: 11, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_WHITE,
        roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
        doors: ['north', 'west'],
      },
      {
        zoneId: 'casa_3',
        x: 55, y: 38, w: 12, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_BRICK,
        roofTile: FALLBACK_TILES.ROOF_SLATE,
        doors: ['north', 'west'],
      },
    ],
    roads: [
      { x: 2, y: 16, w: 68, h: 3 },
      { x: 2, y: 34, w: 68, h: 3 },
      { x: 3, y: 2, w: 2, h: 49 },
      { x: 25, y: 2, w: 3, h: 34 },
      { x: 46, y: 16, w: 3, h: 35 },
      { x: 68, y: 16, w: 2, h: 34 },
      { x: 21, y: 36, w: 2, h: 14 },
      { x: 37, y: 36, w: 2, h: 14 },
      { x: 52, y: 36, w: 2, h: 14 },
    ],
    groves: [
      // Dense Polus-style wooded divider between Municipio and Bar with narrow flanking trails
      { x: 44, y: 20, w: 6, h: 12, gapY: 26 },
      { x: 45, y: 4, w: 3, h: 11, gapY: 9 },
      { x: 22, y: 49, w: 24, h: 3, gapX: 34 },
    ],
  },

  // 3. ANILLO FERROVIARIO — Plaza central rodeada en cruz, circuito perimetral y cementerio oculto al suroeste
  san_jaime_estacion: {
    id: 'san_jaime_estacion',
    plaza: { x: 28, y: 21, w: 16, h: 12 },
    cementerio: { x: 5, y: 36, w: 16, h: 14, gateSide: 'east', backDoorSide: 'north' },
    rugby: { x: 49, y: 4, w: 19, h: 12 },
    buildings: [
      {
        zoneId: 'comisaria',
        x: 28, y: 4, w: 15, h: 10,
        floorTile: FALLBACK_TILES.SIDEWALK,
        wallTile: FALLBACK_TILES.WALL_POLICE,
        roofTile: FALLBACK_TILES.ROOF_POLICE,
        doors: ['south'],
      },
      {
        zoneId: 'municipio',
        x: 5, y: 19, w: 14, h: 11,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_WHITE,
        roofTile: FALLBACK_TILES.ROOF_SLATE,
        doors: ['east', 'south'],
      },
      {
        zoneId: 'iglesia',
        x: 51, y: 20, w: 16, h: 12,
        floorTile: FALLBACK_TILES.CHURCH_FLOOR,
        wallTile: FALLBACK_TILES.WALL_WHITE,
        roofTile: FALLBACK_TILES.ROOF_CHURCH,
        doors: ['west', 'south'],
      },
      {
        zoneId: 'bar',
        x: 28, y: 38, w: 16, h: 11,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_BRICK,
        roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
        doors: ['north', 'east'],
      },
      {
        zoneId: 'casa_1',
        x: 5, y: 4, w: 12, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_BRICK,
        roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
        doors: ['south', 'east'],
      },
      {
        zoneId: 'casa_2',
        x: 48, y: 38, w: 10, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_WHITE,
        roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
        doors: ['north', 'west'],
      },
      {
        zoneId: 'casa_3',
        x: 60, y: 38, w: 9, h: 10,
        floorTile: FALLBACK_TILES.WOOD_FLOOR,
        wallTile: FALLBACK_TILES.WALL_BRICK,
        roofTile: FALLBACK_TILES.ROOF_SLATE,
        doors: ['north'],
      },
    ],
    roads: [
      // Outer ring road + central cross corridors
      { x: 2, y: 15, w: 68, h: 3 },
      { x: 2, y: 34, w: 68, h: 3 },
      { x: 22, y: 2, w: 3, h: 49 },
      { x: 45, y: 2, w: 3, h: 49 },
      { x: 2, y: 2, w: 2, h: 49 },
      { x: 69, y: 15, w: 2, h: 35 },
      { x: 22, y: 50, w: 48, h: 2 },
    ],
    groves: [
      { x: 18, y: 4, w: 4, h: 10, gapY: 9 },
      { x: 20, y: 21, w: 6, h: 11, gapY: 26 },
      { x: 46, y: 21, w: 4, h: 11, gapY: 26 },
    ],
  },
};

function idx(x: number, y: number): number {
  return y * MAP_W + x;
}

function inBounds(x: number, y: number): boolean {
  return x >= 0 && x < MAP_W && y >= 0 && y < MAP_H;
}

function fillRect(layer: number[], x: number, y: number, w: number, h: number, gid: number): void {
  for (let ty = y; ty < y + h; ty++) {
    for (let tx = x; tx < x + w; tx++) {
      if (inBounds(tx, ty)) {
        layer[idx(tx, ty)] = gid;
      }
    }
  }
}

function furnishBuildingInterior(
  b: BuildingConfig,
  suelo: number[],
  objetosBajos: number[],
  colisiones: number[],
): void {
  const ix0 = b.x + 1;
  const iy0 = b.y + 1;
  const ix1 = b.x + b.w - 2;
  const iy1 = b.y + b.h - 2;
  const cx = Math.floor((ix0 + ix1) / 2);
  const cy = Math.floor((iy0 + iy1) / 2);

  if (b.zoneId === 'iglesia') {
    // Central aisle carpet + altar dais + 4 rows of wooden pews + side chapel desks
    fillRect(suelo, cx - 1, iy0 + 1, 2, b.h - 3, FALLBACK_TILES.DIRT_ROAD);
    objetosBajos[idx(cx - 1, iy0 + 1)] = FALLBACK_TILES.ALTAR_BASE;
    objetosBajos[idx(cx, iy0 + 1)] = FALLBACK_TILES.ALTAR_BASE;
    objetosBajos[idx(cx - 2, iy0 + 1)] = FALLBACK_TILES.FLOWERS;
    objetosBajos[idx(cx + 1, iy0 + 1)] = FALLBACK_TILES.FLOWERS;
    for (let row = iy0 + 3; row <= iy1 - 1; row += 2) {
      for (let px = ix0 + 1; px <= cx - 3; px++) objetosBajos[idx(px, row)] = FALLBACK_TILES.PEW;
      for (let px = cx + 2; px <= ix1 - 1; px++) objetosBajos[idx(px, row)] = FALLBACK_TILES.PEW;
    }
    objetosBajos[idx(ix0 + 1, iy0 + 1)] = FALLBACK_TILES.DESK;
    objetosBajos[idx(ix1 - 1, iy0 + 1)] = FALLBACK_TILES.BENCH;
    return;
  }

  if (b.zoneId === 'comisaria') {
    // Reception desk, commissioner office, and double holding cell with iron bars
    objetosBajos[idx(ix0 + 1, iy0 + 1)] = FALLBACK_TILES.DESK;
    objetosBajos[idx(ix0 + 2, iy0 + 1)] = FALLBACK_TILES.DESK;
    objetosBajos[idx(ix0 + 1, iy1 - 1)] = FALLBACK_TILES.TABLE;
    objetosBajos[idx(ix0 + 3, iy1 - 1)] = FALLBACK_TILES.BENCH;
    // Holding cells in back-right corner
    const cellX = ix1 - 4;
    for (let ty = iy0; ty <= iy0 + 3; ty++) colisiones[idx(cellX, ty)] = FALLBACK_TILES.CELL_BARS;
    for (let tx = cellX; tx <= ix1; tx++) colisiones[idx(tx, iy0 + 4)] = FALLBACK_TILES.CELL_BARS;
    // Internal cell divider + beds
    objetosBajos[idx(ix1 - 1, iy0 + 1)] = FALLBACK_TILES.BENCH;
    objetosBajos[idx(ix1 - 3, iy0 + 1)] = FALLBACK_TILES.BENCH;
    objetosBajos[idx(cx - 1, cy + 1)] = FALLBACK_TILES.DESK;
    return;
  }

  if (b.zoneId === 'municipio') {
    // Grand council table + Mayor's desk + reception counter + dividing partition
    fillRect(suelo, cx - 2, cy - 1, 5, 3, FALLBACK_TILES.PLAZA_TILE);
    objetosBajos[idx(cx - 1, iy0 + 1)] = FALLBACK_TILES.DESK;
    objetosBajos[idx(cx, iy0 + 1)] = FALLBACK_TILES.DESK;
    objetosBajos[idx(cx + 1, iy0 + 1)] = FALLBACK_TILES.DESK;
    objetosBajos[idx(ix0 + 1, cy)] = FALLBACK_TILES.TABLE;
    objetosBajos[idx(ix0 + 2, cy)] = FALLBACK_TILES.TABLE;
    objetosBajos[idx(ix1 - 1, cy)] = FALLBACK_TILES.TABLE;
    objetosBajos[idx(ix0 + 1, iy1 - 1)] = FALLBACK_TILES.BENCH;
    objetosBajos[idx(ix1 - 1, iy1 - 1)] = FALLBACK_TILES.BENCH;
    objetosBajos[idx(ix0 + 1, iy0 + 1)] = FALLBACK_TILES.FLOWERS;
    objetosBajos[idx(ix1 - 1, iy0 + 1)] = FALLBACK_TILES.FLOWERS;
    // Short interior partition wall (leaves wide walkways around it)
    colisiones[idx(cx - 3, iy0 + 1)] = FALLBACK_TILES.WALL_WHITE;
    colisiones[idx(cx - 3, iy0 + 2)] = FALLBACK_TILES.WALL_WHITE;
    return;
  }

  if (b.zoneId === 'bar') {
    // L-shaped bar counter, barrels, truco tables, back storage corner
    for (let tx = ix0 + 1; tx <= ix0 + 5; tx++) objetosBajos[idx(tx, iy0 + 1)] = FALLBACK_TILES.DESK;
    objetosBajos[idx(ix0 + 1, iy0 + 2)] = FALLBACK_TILES.DESK;
    objetosBajos[idx(ix0 + 1, iy0 + 3)] = FALLBACK_TILES.DESK;
    // Tables scattered around tavern floor
    objetosBajos[idx(ix0 + 2, iy1 - 2)] = FALLBACK_TILES.TABLE;
    objetosBajos[idx(cx + 1, iy0 + 2)] = FALLBACK_TILES.TABLE;
    objetosBajos[idx(cx + 1, iy1 - 2)] = FALLBACK_TILES.TABLE;
    objetosBajos[idx(ix1 - 1, cy)] = FALLBACK_TILES.TABLE;
    objetosBajos[idx(ix1 - 1, iy0 + 1)] = FALLBACK_TILES.ALTAR_BASE; // Barrels/counter
    objetosBajos[idx(ix1 - 2, iy0 + 1)] = FALLBACK_TILES.BENCH;
    // Interior half-wall separating storage alcove
    colisiones[idx(ix1 - 3, iy0 + 1)] = FALLBACK_TILES.WALL_BRICK;
    colisiones[idx(ix1 - 3, iy0 + 2)] = FALLBACK_TILES.WALL_BRICK;
    return;
  }

  // Rich residential interiors for casa_1, casa_2, casa_3 (living room + bedroom partition)
  fillRect(suelo, ix0 + 1, iy0 + 1, 3, 2, FALLBACK_TILES.PLAZA_TILE);
  objetosBajos[idx(ix0 + 1, iy0 + 1)] = FALLBACK_TILES.TABLE;
  objetosBajos[idx(ix0 + 2, iy0 + 1)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(ix1 - 1, iy0 + 1)] = FALLBACK_TILES.DESK;
  objetosBajos[idx(ix1 - 1, iy1 - 1)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(ix0 + 1, iy1 - 1)] = FALLBACK_TILES.FLOWERS;
  if (b.w >= 11) {
    // Partial bedroom divider
    colisiones[idx(cx, iy0 + 1)] = b.wallTile;
    colisiones[idx(cx, iy0 + 2)] = b.wallTile;
  }
}

function buildMapFromBlueprint(bp: LayoutBlueprint): TiledMapJson {
  const size = MAP_W * MAP_H;
  const suelo = new Array<number>(size).fill(FALLBACK_TILES.GRASS);
  const objetosBajos = new Array<number>(size).fill(0);
  const colisiones = new Array<number>(size).fill(0);
  const objetosAltos = new Array<number>(size).fill(0);
  const techos = new Array<number>(size).fill(0);

  // Varied organic grass meadow
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if ((x * 7 + y * 13) % 5 === 0 || (x * 3 + y * 11) % 7 === 0) {
        suelo[idx(x, y)] = FALLBACK_TILES.GRASS_ALT;
      }
      if ((x * 17 + y * 29) % 41 === 0) {
        objetosBajos[idx(x, y)] = FALLBACK_TILES.FLOWERS;
      }
    }
  }

  // Dense perimeter forest border (solid trunks + overhanging canopies)
  for (let x = 0; x < MAP_W; x++) {
    colisiones[idx(x, 0)] = FALLBACK_TILES.TREE_TRUNK;
    objetosAltos[idx(x, 0)] = FALLBACK_TILES.TREE_CANOPY;
    colisiones[idx(x, MAP_H - 1)] = FALLBACK_TILES.TREE_TRUNK;
    objetosAltos[idx(x, MAP_H - 1)] = FALLBACK_TILES.TREE_CANOPY;
  }
  for (let y = 1; y < MAP_H - 1; y++) {
    colisiones[idx(0, y)] = FALLBACK_TILES.TREE_TRUNK;
    objetosAltos[idx(0, y)] = FALLBACK_TILES.TREE_CANOPY;
    colisiones[idx(MAP_W - 1, y)] = FALLBACK_TILES.TREE_TRUNK;
    objetosAltos[idx(MAP_W - 1, y)] = FALLBACK_TILES.TREE_CANOPY;
  }

  // 1. Roads & Polus-style flanking alleys
  for (const r of bp.roads) {
    fillRect(suelo, r.x, r.y, r.w, r.h, FALLBACK_TILES.DIRT_ROAD);
  }

  // 2. Central Plaza
  const pl = bp.plaza;
  fillRect(suelo, pl.x, pl.y, pl.w, pl.h, FALLBACK_TILES.SIDEWALK);
  fillRect(suelo, pl.x + 1, pl.y + 1, pl.w - 2, pl.h - 2, FALLBACK_TILES.PLAZA_TILE);
  // 4 green garden quadrants inside Plaza
  fillRect(suelo, pl.x + 2, pl.y + 2, 4, 2, FALLBACK_TILES.GRASS);
  fillRect(suelo, pl.x + pl.w - 6, pl.y + 2, 4, 2, FALLBACK_TILES.GRASS);
  fillRect(suelo, pl.x + 2, pl.y + pl.h - 4, 4, 2, FALLBACK_TILES.GRASS);
  fillRect(suelo, pl.x + pl.w - 6, pl.y + pl.h - 4, 4, 2, FALLBACK_TILES.GRASS);
  // Central 2x2 water fountain
  const pMidX = pl.x + Math.floor(pl.w / 2);
  const pMidY = pl.y + Math.floor(pl.h / 2);
  colisiones[idx(pMidX - 1, pMidY - 1)] = FALLBACK_TILES.WATER_FOUNTAIN;
  colisiones[idx(pMidX, pMidY - 1)] = FALLBACK_TILES.WATER_FOUNTAIN;
  colisiones[idx(pMidX - 1, pMidY)] = FALLBACK_TILES.WATER_FOUNTAIN;
  colisiones[idx(pMidX, pMidY)] = FALLBACK_TILES.WATER_FOUNTAIN;
  // Plaza benches, flowers, and 4 corner lamps
  objetosBajos[idx(pl.x + 3, pl.y + 1)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(pl.x + pl.w - 4, pl.y + 1)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(pl.x + 3, pl.y + pl.h - 2)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(pl.x + pl.w - 4, pl.y + pl.h - 2)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(pl.x + 2, pl.y + 2)] = FALLBACK_TILES.FLOWERS;
  objetosBajos[idx(pl.x + pl.w - 3, pl.y + pl.h - 3)] = FALLBACK_TILES.FLOWERS;
  objetosAltos[idx(pl.x + 1, pl.y + 1)] = FALLBACK_TILES.LAMP_TOP;
  objetosAltos[idx(pl.x + pl.w - 2, pl.y + 1)] = FALLBACK_TILES.LAMP_TOP;
  objetosAltos[idx(pl.x + 1, pl.y + pl.h - 2)] = FALLBACK_TILES.LAMP_TOP;
  objetosAltos[idx(pl.x + pl.w - 2, pl.y + pl.h - 2)] = FALLBACK_TILES.LAMP_TOP;

  // 3. Buildings with 3/4 EXPOSED FRONT FACADE (roof stops above front wall so building structure is visible!)
  for (const b of bp.buildings) {
    // Sidewalk apron
    fillRect(suelo, b.x - 1, b.y - 1, b.w + 2, b.h + 2, FALLBACK_TILES.SIDEWALK);
    // Interior floor
    fillRect(suelo, b.x, b.y, b.w, b.h, b.floorTile);

    // 3/4 Perspective Roof: covers top & interior rows ONLY (leaves bottom front wall row y + h - 1 exposed!)
    fillRect(techos, b.x, b.y, b.w, Math.max(2, b.h - 1), b.roofTile);

    // Perimeter walls
    for (let tx = b.x; tx < b.x + b.w; tx++) {
      colisiones[idx(tx, b.y)] = b.wallTile;
      colisiones[idx(tx, b.y + b.h - 1)] = b.wallTile;
    }
    for (let ty = b.y; ty < b.y + b.h; ty++) {
      colisiones[idx(b.x, ty)] = b.wallTile;
      colisiones[idx(b.x + b.w - 1, ty)] = b.wallTile;
    }

    // Open all configured doors (2-tile wide) + notch roof + welcome porch + flanking lamps
    const midX = b.x + Math.floor(b.w / 2) - 1;
    const midY = b.y + Math.floor(b.h / 2) - 1;
    for (const side of b.doors) {
      if (side === 'south') {
        colisiones[idx(midX, b.y + b.h - 1)] = 0;
        colisiones[idx(midX + 1, b.y + b.h - 1)] = 0;
        techos[idx(midX, b.y + b.h - 1)] = 0;
        techos[idx(midX + 1, b.y + b.h - 1)] = 0;
        objetosBajos[idx(midX, b.y + b.h - 1)] = FALLBACK_TILES.DOOR_MAT;
        objetosBajos[idx(midX + 1, b.y + b.h - 1)] = FALLBACK_TILES.DOOR_MAT;
        suelo[idx(midX, b.y + b.h)] = FALLBACK_TILES.PLAZA_TILE;
        suelo[idx(midX + 1, b.y + b.h)] = FALLBACK_TILES.PLAZA_TILE;
        objetosAltos[idx(midX - 1, b.y + b.h)] = FALLBACK_TILES.LAMP_TOP;
        objetosAltos[idx(midX + 2, b.y + b.h)] = FALLBACK_TILES.LAMP_TOP;
      } else if (side === 'north') {
        colisiones[idx(midX, b.y)] = 0;
        colisiones[idx(midX + 1, b.y)] = 0;
        techos[idx(midX, b.y)] = 0;
        techos[idx(midX + 1, b.y)] = 0;
        objetosBajos[idx(midX, b.y)] = FALLBACK_TILES.DOOR_MAT;
        objetosBajos[idx(midX + 1, b.y)] = FALLBACK_TILES.DOOR_MAT;
        suelo[idx(midX, b.y - 1)] = FALLBACK_TILES.PLAZA_TILE;
        suelo[idx(midX + 1, b.y - 1)] = FALLBACK_TILES.PLAZA_TILE;
        objetosAltos[idx(midX - 1, b.y - 1)] = FALLBACK_TILES.LAMP_TOP;
        objetosAltos[idx(midX + 2, b.y - 1)] = FALLBACK_TILES.LAMP_TOP;
      } else if (side === 'east') {
        colisiones[idx(b.x + b.w - 1, midY)] = 0;
        colisiones[idx(b.x + b.w - 1, midY + 1)] = 0;
        techos[idx(b.x + b.w - 1, midY)] = 0;
        techos[idx(b.x + b.w - 1, midY + 1)] = 0;
        objetosBajos[idx(b.x + b.w - 1, midY)] = FALLBACK_TILES.DOOR_MAT;
        objetosBajos[idx(b.x + b.w - 1, midY + 1)] = FALLBACK_TILES.DOOR_MAT;
        suelo[idx(b.x + b.w, midY)] = FALLBACK_TILES.PLAZA_TILE;
        suelo[idx(b.x + b.w, midY + 1)] = FALLBACK_TILES.PLAZA_TILE;
        objetosAltos[idx(b.x + b.w, midY - 1)] = FALLBACK_TILES.LAMP_TOP;
        objetosAltos[idx(b.x + b.w, midY + 2)] = FALLBACK_TILES.LAMP_TOP;
      } else if (side === 'west') {
        colisiones[idx(b.x, midY)] = 0;
        colisiones[idx(b.x, midY + 1)] = 0;
        techos[idx(b.x, midY)] = 0;
        techos[idx(b.x, midY + 1)] = 0;
        objetosBajos[idx(b.x, midY)] = FALLBACK_TILES.DOOR_MAT;
        objetosBajos[idx(b.x, midY + 1)] = FALLBACK_TILES.DOOR_MAT;
        suelo[idx(b.x - 1, midY)] = FALLBACK_TILES.PLAZA_TILE;
        suelo[idx(b.x - 1, midY + 1)] = FALLBACK_TILES.PLAZA_TILE;
        objetosAltos[idx(b.x - 1, midY - 1)] = FALLBACK_TILES.LAMP_TOP;
        objetosAltos[idx(b.x - 1, midY + 2)] = FALLBACK_TILES.LAMP_TOP;
      }
    }

    // Rich custom interior furniture & dividing walls
    furnishBuildingInterior(b, suelo, objetosBajos, colisiones);
  }

  // 4. Cementerio (labyrinthine gravestones, cypresses, main gate + optional back breach, ritual altar)
  const cm = bp.cementerio;
  fillRect(suelo, cm.x, cm.y, cm.w, cm.h, FALLBACK_TILES.GRAVEL);
  const cmMidX = cm.x + Math.floor(cm.w / 2);
  const cmMidY = cm.y + Math.floor(cm.h / 2);
  // Stone cross paths inside cemetery
  fillRect(suelo, cm.x + 1, cmMidY - 1, cm.w - 2, 2, FALLBACK_TILES.SIDEWALK);
  fillRect(suelo, cmMidX - 1, cm.y + 1, 2, cm.h - 2, FALLBACK_TILES.SIDEWALK);

  for (let tx = cm.x; tx < cm.x + cm.w; tx++) {
    colisiones[idx(tx, cm.y)] = FALLBACK_TILES.FENCE_IRON;
    colisiones[idx(tx, cm.y + cm.h - 1)] = FALLBACK_TILES.FENCE_IRON;
  }
  for (let ty = cm.y; ty < cm.y + cm.h; ty++) {
    colisiones[idx(cm.x, ty)] = FALLBACK_TILES.FENCE_IRON;
    colisiones[idx(cm.x + cm.w - 1, ty)] = FALLBACK_TILES.FENCE_IRON;
  }

  const openCemGate = (side: DoorSide) => {
    if (side === 'west') {
      colisiones[idx(cm.x, cmMidY - 1)] = 0;
      colisiones[idx(cm.x, cmMidY)] = 0;
      objetosBajos[idx(cm.x, cmMidY - 1)] = FALLBACK_TILES.DOOR_MAT;
      objetosBajos[idx(cm.x, cmMidY)] = FALLBACK_TILES.DOOR_MAT;
      objetosAltos[idx(cm.x - 1, cmMidY - 2)] = FALLBACK_TILES.LAMP_TOP;
      objetosAltos[idx(cm.x - 1, cmMidY + 1)] = FALLBACK_TILES.LAMP_TOP;
    } else if (side === 'east') {
      colisiones[idx(cm.x + cm.w - 1, cmMidY - 1)] = 0;
      colisiones[idx(cm.x + cm.w - 1, cmMidY)] = 0;
      objetosBajos[idx(cm.x + cm.w - 1, cmMidY - 1)] = FALLBACK_TILES.DOOR_MAT;
      objetosBajos[idx(cm.x + cm.w - 1, cmMidY)] = FALLBACK_TILES.DOOR_MAT;
      objetosAltos[idx(cm.x + cm.w, cmMidY - 2)] = FALLBACK_TILES.LAMP_TOP;
      objetosAltos[idx(cm.x + cm.w, cmMidY + 1)] = FALLBACK_TILES.LAMP_TOP;
    } else if (side === 'south') {
      colisiones[idx(cmMidX - 1, cm.y + cm.h - 1)] = 0;
      colisiones[idx(cmMidX, cm.y + cm.h - 1)] = 0;
      objetosBajos[idx(cmMidX - 1, cm.y + cm.h - 1)] = FALLBACK_TILES.DOOR_MAT;
      objetosBajos[idx(cmMidX, cm.y + cm.h - 1)] = FALLBACK_TILES.DOOR_MAT;
      objetosAltos[idx(cmMidX - 2, cm.y + cm.h)] = FALLBACK_TILES.LAMP_TOP;
      objetosAltos[idx(cmMidX + 1, cm.y + cm.h)] = FALLBACK_TILES.LAMP_TOP;
    } else if (side === 'north') {
      colisiones[idx(cmMidX - 1, cm.y)] = 0;
      colisiones[idx(cmMidX, cm.y)] = 0;
      objetosBajos[idx(cmMidX - 1, cm.y)] = FALLBACK_TILES.DOOR_MAT;
      objetosBajos[idx(cmMidX, cm.y)] = FALLBACK_TILES.DOOR_MAT;
      objetosAltos[idx(cmMidX - 2, cm.y - 1)] = FALLBACK_TILES.LAMP_TOP;
      objetosAltos[idx(cmMidX + 1, cm.y - 1)] = FALLBACK_TILES.LAMP_TOP;
    }
  };
  openCemGate(cm.gateSide);
  if (cm.backDoorSide) openCemGate(cm.backDoorSide);

  // Rich cemetery graves + cypress corners + inner mausoleum pillars
  for (let gx = cm.x + 2; gx <= cm.x + cm.w - 3; gx += 2) {
    if (Math.abs(gx - cmMidX) <= 1) continue;
    objetosBajos[idx(gx, cm.y + 2)] = FALLBACK_TILES.GRAVE;
    objetosBajos[idx(gx, cm.y + 4)] = FALLBACK_TILES.GRAVE;
    objetosBajos[idx(gx, cm.y + cm.h - 3)] = FALLBACK_TILES.GRAVE;
    objetosBajos[idx(gx, cm.y + cm.h - 5)] = FALLBACK_TILES.GRAVE;
  }
  // Cypress trees in corners
  const cemCorners: Array<[number, number]> = [
    [cm.x + 1, cm.y + 1],
    [cm.x + cm.w - 2, cm.y + 1],
    [cm.x + 1, cm.y + cm.h - 2],
    [cm.x + cm.w - 2, cm.y + cm.h - 2],
  ];
  for (const [cx, cy] of cemCorners) {
    colisiones[idx(cx, cy)] = FALLBACK_TILES.TREE_TRUNK;
    objetosAltos[idx(cx, cy)] = FALLBACK_TILES.TREE_CANOPY;
    if (cy > 1) objetosAltos[idx(cx, cy - 1)] = FALLBACK_TILES.TREE_CANOPY;
  }
  // Ritual altar pedestal at center of cemetery
  objetosBajos[idx(cmMidX, cmMidY)] = FALLBACK_TILES.ALTAR_BASE;

  // 5. Cancha de Rugby — Clean mowed grass stripes (NO clunky '+' line tiles; crisp 2px lines rendered in Phaser!)
  const rg = bp.rugby;
  for (let ty = rg.y; ty < rg.y + rg.h; ty++) {
    for (let tx = rg.x; tx < rg.x + rg.w; tx++) {
      suelo[idx(tx, ty)] = Math.floor((tx - rg.x) / 2) % 2 === 0
        ? FALLBACK_TILES.RUGBY_GRASS
        : FALLBACK_TILES.GRASS_ALT;
    }
  }
  // Clean H-posts at left & right try lines + team benches along north touchline
  const rgMidY = rg.y + Math.floor(rg.h / 2);
  objetosBajos[idx(rg.x + 2, rgMidY - 1)] = FALLBACK_TILES.RUGBY_POST;
  objetosBajos[idx(rg.x + 2, rgMidY)] = FALLBACK_TILES.RUGBY_POST;
  objetosBajos[idx(rg.x + rg.w - 3, rgMidY - 1)] = FALLBACK_TILES.RUGBY_POST;
  objetosBajos[idx(rg.x + rg.w - 3, rgMidY)] = FALLBACK_TILES.RUGBY_POST;
  objetosBajos[idx(rg.x + 5, rg.y)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(rg.x + rg.w - 6, rg.y)] = FALLBACK_TILES.BENCH;

  // 6. Intricate wooded groves & sightline-breaking tree clusters (Polus corridors)
  for (const g of bp.groves) {
    for (let ty = g.y; ty < g.y + g.h; ty += 2) {
      for (let tx = g.x; tx < g.x + g.w; tx += 2) {
        if (!inBounds(tx, ty)) continue;
        // Leave narrow winding dirt trails through groves
        if (typeof g.gapY === 'number' && Math.abs(ty - g.gapY) <= 1) {
          suelo[idx(tx, ty)] = FALLBACK_TILES.DIRT_ROAD;
          continue;
        }
        if (typeof g.gapX === 'number' && Math.abs(tx - g.gapX) <= 1) {
          suelo[idx(tx, ty)] = FALLBACK_TILES.DIRT_ROAD;
          continue;
        }
        // Only plant if tile is open grass (never block roads or buildings)
        if (
          (suelo[idx(tx, ty)] === FALLBACK_TILES.GRASS || suelo[idx(tx, ty)] === FALLBACK_TILES.GRASS_ALT) &&
          colisiones[idx(tx, ty)] === 0 &&
          techos[idx(tx, ty)] === 0
        ) {
          colisiones[idx(tx, ty)] = FALLBACK_TILES.TREE_TRUNK;
          objetosAltos[idx(tx, ty)] = FALLBACK_TILES.TREE_CANOPY;
          if (ty > 1 && techos[idx(tx, ty - 1)] === 0) {
            objetosAltos[idx(tx, ty - 1)] = FALLBACK_TILES.TREE_CANOPY;
          }
        }
      }
    }
  }

  // Street lamps along major intersections
  for (let i = 0; i < bp.roads.length; i++) {
    const r = bp.roads[i];
    if (r.w > 20) {
      for (let lx = r.x + 6; lx < r.x + r.w - 4; lx += 14) {
        if (inBounds(lx, r.y - 1) && colisiones[idx(lx, r.y - 1)] === 0 && techos[idx(lx, r.y - 1)] === 0) {
          objetosAltos[idx(lx, r.y - 1)] = FALLBACK_TILES.LAMP_TOP;
        }
      }
    }
  }

  // 7. Zones Object Layer (all 10 mandatory zone_id values)
  let nextObjId = 1;
  const makeZone = (zoneId: ZoneId, r: RectSpec): TiledObject => ({
    id: nextObjId++,
    name: zoneId,
    type: 'zone',
    x: r.x * TILE_SIZE,
    y: r.y * TILE_SIZE,
    width: r.w * TILE_SIZE,
    height: r.h * TILE_SIZE,
    properties: [{ name: 'zone_id', type: 'string', value: zoneId }],
  });

  const zoneObjects: TiledObject[] = [
    makeZone('plaza', bp.plaza),
    makeZone('cementerio', bp.cementerio),
    makeZone('cancha_rugby', bp.rugby),
    ...bp.buildings.map((b) => makeZone(b.zoneId, b)),
  ];

  // Helper to guarantee every spawn/task point lands on a strictly non-colliding tile
  const findSafeTileNear = (tx: number, ty: number, avoidComisaria = true): [number, number] => {
    const com = bp.buildings.find((b) => b.zoneId === 'comisaria');
    const inCom = (x: number, y: number) =>
      avoidComisaria &&
      com &&
      x >= com.x - 1 &&
      x <= com.x + com.w &&
      y >= com.y - 1 &&
      y <= com.y + com.h;

    for (let radius = 0; radius <= 6; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const cx = tx + dx;
          const cy = ty + dy;
          if (cx < 2 || cy < 2 || cx >= MAP_W - 2 || cy >= MAP_H - 2) continue;
          if (colisiones[idx(cx, cy)] !== 0) continue;
          if (inCom(cx, cy)) continue;
          return [cx, cy];
        }
      }
    }
    return [pMidX, pl.y + 1];
  };

  const makeSpawn = (
    type: string,
    tx: number,
    ty: number,
    name: string,
    extraProps: TiledProperty[] = [],
  ): TiledObject => ({
    id: nextObjId++,
    name,
    type,
    point: true,
    x: tx * TILE_SIZE + TILE_SIZE / 2,
    y: ty * TILE_SIZE + TILE_SIZE / 2,
    width: 0,
    height: 0,
    properties: [{ name: 'type', type: 'string', value: type }, ...extraProps],
  });

  // 18 well-separated night_spawn points across the whole 72x54 map
  const nightSpawnCandidates: Array<[number, number]> = [];
  for (const r of bp.roads) {
    if (r.w >= r.h) {
      const steps = Math.max(2, Math.floor(r.w / 14));
      for (let s = 0; s <= steps; s++) {
        const sx = Math.min(r.x + r.w - 2, r.x + 2 + Math.floor((s * (r.w - 4)) / steps));
        const sy = r.y + Math.floor(r.h / 2);
        nightSpawnCandidates.push([sx, sy]);
      }
    } else {
      const steps = Math.max(2, Math.floor(r.h / 14));
      for (let s = 0; s <= steps; s++) {
        const sx = r.x + Math.floor(r.w / 2);
        const sy = Math.min(r.y + r.h - 2, r.y + 2 + Math.floor((s * (r.h - 4)) / steps));
        nightSpawnCandidates.push([sx, sy]);
      }
    }
  }
  // Pick 18 maximally spaced valid tiles
  const chosenSpawns: Array<[number, number]> = [];
  for (const [cx, cy] of nightSpawnCandidates) {
    const [sx, sy] = findSafeTileNear(cx, cy, true);
    if (chosenSpawns.every(([ox, oy]) => Math.hypot(ox - sx, oy - sy) >= 8)) {
      chosenSpawns.push([sx, sy]);
      if (chosenSpawns.length >= 18) break;
    }
  }
  // Fallback padding if fewer than 16 found
  for (let gx = 4; chosenSpawns.length < 16 && gx < MAP_W - 4; gx += 7) {
    for (let gy = 4; chosenSpawns.length < 16 && gy < MAP_H - 4; gy += 7) {
      const [sx, sy] = findSafeTileNear(gx, gy, true);
      if (chosenSpawns.every(([ox, oy]) => Math.hypot(ox - sx, oy - sy) >= 6)) {
        chosenSpawns.push([sx, sy]);
      }
    }
  }

  const spawnObjects: TiledObject[] = chosenSpawns.map(([tx, ty], i) =>
    makeSpawn(SPAWN_TYPES.NIGHT_SPAWN, tx, ty, `night_spawn_${i + 1}`),
  );

  // 15 plaza_gather points arranged in a clean circle around Plaza fountain
  const plazaCenterX = pMidX * TILE_SIZE;
  const plazaCenterY = pMidY * TILE_SIZE;
  const circleRadius = 3.5 * TILE_SIZE;
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * Math.PI * 2 - Math.PI / 2;
    spawnObjects.push({
      id: nextObjId++,
      name: `plaza_gather_${i + 1}`,
      type: SPAWN_TYPES.PLAZA_GATHER,
      point: true,
      x: Math.round(plazaCenterX + Math.cos(angle) * circleRadius),
      y: Math.round(plazaCenterY + Math.sin(angle) * circleRadius),
      width: 0,
      height: 0,
      properties: [{ name: 'type', type: 'string', value: SPAWN_TYPES.PLAZA_GATHER }],
    });
  }

  // 1 ritual_altar point inside cementerio
  spawnObjects.push(makeSpawn(SPAWN_TYPES.RITUAL_ALTAR, cmMidX, cmMidY, 'ritual_altar'));

  // 20 object-specific task_point locations anchored to concrete interior & exterior objects
  const getBuildingSpot = (zId: ZoneId, relX: number, relY: number): [number, number] => {
    const b = bp.buildings.find((x) => x.zoneId === zId);
    if (!b) return [pMidX, pl.y + 1];
    const tx = Math.max(b.x + 1, Math.min(b.x + b.w - 2, b.x + relX));
    const ty = Math.max(b.y + 1, Math.min(b.y + b.h - 2, b.y + relY));
    return findSafeTileNear(tx, ty, true);
  };

  const taskDefs: Array<{ coords: [number, number]; taskId: string; label: string }> = [
    // Iglesia (3 specific objects)
    { coords: getBuildingSpot('iglesia', 7, 2), taskId: 'encender_cirios_iglesia', label: 'Encender cirios en el altar de la Iglesia' },
    { coords: getBuildingSpot('iglesia', 2, 2), taskId: 'asegurar_campana_iglesia', label: 'Asegurar la cuerda del campanario (Iglesia)' },
    { coords: getBuildingSpot('iglesia', 13, 3), taskId: 'ordenar_confesionario_iglesia', label: 'Acomodar el confesionario lateral (Iglesia)' },
    // Municipio (3 specific objects)
    { coords: getBuildingSpot('municipio', 6, 2), taskId: 'revisar_actas_municipio', label: 'Sellar actas en la mesa de entradas (Municipio)' },
    { coords: getBuildingSpot('municipio', 2, 5), taskId: 'ordenar_archivero_municipio', label: 'Ordenar el archivero de oficina (Municipio)' },
    { coords: getBuildingSpot('municipio', 11, 2), taskId: 'acomodar_bandera_municipio', label: 'Acomodar la bandera de ceremonia (Municipio)' },
    // Bar del Pueblo (3 specific objects)
    { coords: getBuildingSpot('bar', 12, 2), taskId: 'cerrar_barriles_bar', label: 'Asegurar barriles en el depósito del Bar' },
    { coords: getBuildingSpot('bar', 3, 2), taskId: 'limpiar_cafetera_bar', label: 'Limpiar la barra y cafetera del Bar' },
    { coords: getBuildingSpot('bar', 8, 7), taskId: 'juntar_cartas_truco_bar', label: 'Juntar mazo en la mesa de truco del Bar' },
    // Casa 1 / Oeste (2 specific objects)
    { coords: getBuildingSpot('casa_1', 2, 7), taskId: 'trabar_postigos_casa1', label: 'Trabar postigos en la ventana de Casa Oeste' },
    { coords: getBuildingSpot('casa_1', 3, 2), taskId: 'revisar_pava_casa1', label: 'Apagar brasas y pava en la mesa de Casa Oeste' },
    // Casa 2 / Sur (2 specific objects)
    { coords: getBuildingSpot('casa_2', 2, 2), taskId: 'revisar_farol_casa2', label: 'Ajustar mecha del farol en la mesa de Casa Sur' },
    { coords: getBuildingSpot('casa_2', 8, 2), taskId: 'ordenar_biblioteca_casa2', label: 'Ordenar la biblioteca en el escritorio de Casa Sur' },
    // Casa 3 / Este (2 specific objects)
    { coords: getBuildingSpot('casa_3', 2, 7), taskId: 'juntar_lena_casa3', label: 'Apilar leña junto al hogar de Casa del Este' },
    { coords: getBuildingSpot('casa_3', 7, 2), taskId: 'cerrar_alacena_casa3', label: 'Asegurar la alacena de Casa del Este' },
    // Cancha de Rugby (2 specific objects)
    {
      coords: findSafeTileNear(rg.x + 5, rg.y + 1, true),
      taskId: 'ordenar_pelotas_rugby',
      label: 'Guardar pelotas en el banco de suplentes (Rugby)',
    },
    {
      coords: findSafeTileNear(rg.x + rg.w - 4, rgMidY, true),
      taskId: 'ajustar_marcador_rugby',
      label: 'Acomodar el tablero junto al arco este (Rugby)',
    },
    // Plaza Central (1 specific object: central fountain valve)
    {
      coords: findSafeTileNear(pMidX, pMidY + 2, true),
      taskId: 'revisar_fuente_plaza',
      label: 'Destapar válvula de la Fuente Central (Plaza)',
    },
    // Cementerio (1 specific object: west pantheon flowers)
    {
      coords: findSafeTileNear(cm.x + 3, cm.y + 3, true),
      taskId: 'dejar_flores_cementerio',
      label: 'Dejar flores frescas en el panteón oeste (Cementerio)',
    },
    // Avenida (1 specific object: corner water pump)
    {
      coords: findSafeTileNear(bp.roads[0].x + 12, bp.roads[0].y + 1, true),
      taskId: 'revisar_bomba_agua',
      label: 'Bombear y revisar la bomba de agua de la esquina',
    },
  ];

  for (const t of taskDefs) {
    spawnObjects.push(
      makeSpawn(SPAWN_TYPES.TASK_POINT, t.coords[0], t.coords[1], t.label, [
        { name: 'task_id', type: 'string', value: t.taskId },
      ]),
    );
  }

  const tileProperties: Array<{ id: number; properties: TiledProperty[] }> = Array.from(
    COLLIDING_TILE_IDS,
  ).map((gid) => ({
    id: gid - 1,
    properties: [{ name: 'collides', type: 'bool', value: true }],
  }));

  return {
    compressionlevel: -1,
    height: MAP_H,
    width: MAP_W,
    infinite: false,
    orientation: 'orthogonal',
    renderorder: 'right-down',
    tiledversion: '1.11.0',
    tileheight: TILE_SIZE,
    tilewidth: TILE_SIZE,
    type: 'map',
    version: '1.10',
    nextlayerid: 8,
    nextobjectid: nextObjId,
    tilesets: [
      {
        columns: 8,
        firstgid: 1,
        image: 'tileset_san_jaime.png',
        imageheight: 128,
        imagewidth: 256,
        margin: 0,
        name: 'tileset_san_jaime',
        spacing: 0,
        tilecount: 32,
        tileheight: TILE_SIZE,
        tilewidth: TILE_SIZE,
        tiles: tileProperties,
      },
    ],
    layers: [
      {
        id: 1,
        name: MAP_LAYERS.SUELO,
        type: 'tilelayer',
        width: MAP_W,
        height: MAP_H,
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        data: suelo,
      },
      {
        id: 2,
        name: MAP_LAYERS.OBJETOS_BAJOS,
        type: 'tilelayer',
        width: MAP_W,
        height: MAP_H,
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        data: objetosBajos,
      },
      {
        id: 3,
        name: MAP_LAYERS.COLISIONES,
        type: 'tilelayer',
        width: MAP_W,
        height: MAP_H,
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        data: colisiones,
      },
      {
        id: 4,
        name: MAP_LAYERS.OBJETOS_ALTOS,
        type: 'tilelayer',
        width: MAP_W,
        height: MAP_H,
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        data: objetosAltos,
      },
      {
        id: 5,
        name: MAP_LAYERS.TECHOS,
        type: 'tilelayer',
        width: MAP_W,
        height: MAP_H,
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        data: techos,
      },
      {
        id: 6,
        name: MAP_LAYERS.ZONAS,
        type: 'objectgroup',
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        draworder: 'topdown',
        objects: zoneObjects,
      },
      {
        id: 7,
        name: MAP_LAYERS.SPAWNS,
        type: 'objectgroup',
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        draworder: 'topdown',
        objects: spawnObjects,
      },
    ],
  };
}

const cachedMaps = new Map<MapLayoutId, TiledMapJson>();

export function getFallbackTiledMap(layoutId: MapLayoutId = 'san_jaime_clasico'): TiledMapJson {
  let cached = cachedMaps.get(layoutId);
  if (!cached) {
    const bp = LAYOUT_BLUEPRINTS[layoutId] ?? LAYOUT_BLUEPRINTS.san_jaime_clasico;
    cached = buildMapFromBlueprint(bp);
    cachedMaps.set(layoutId, cached);
  }
  return cached;
}

export function pickRandomMapLayout(): MapLayoutId {
  return MAP_LAYOUT_IDS[Math.floor(Math.random() * MAP_LAYOUT_IDS.length)];
}

function readProp(props: TiledProperty[] | undefined, name: string): string | boolean | number | undefined {
  return props?.find((p) => p.name === name)?.value;
}

/**
 * Extracts collision grid, zones, and spawns from ANY Tiled JSON adhering to SHARED_CONTRACT.md
 * (both our 3 Polus-style layouts and PC 2's final Tiled maps).
 */
export function extractMapMetadata(mapJson: TiledMapJson): MapMetadata {
  const widthTiles = mapJson.width;
  const heightTiles = mapJson.height;
  const tileSize = mapJson.tilewidth || TILE_SIZE;
  const collisionGrid = new Array<boolean>(widthTiles * heightTiles).fill(false);

  const explicitCollidingGids = new Set<number>();
  for (const ts of mapJson.tilesets ?? []) {
    for (const tile of ts.tiles ?? []) {
      const collides = readProp(tile.properties, 'collides');
      if (collides === true) {
        explicitCollidingGids.add((ts.firstgid ?? 1) + tile.id);
      }
    }
  }

  const colLayer = mapJson.layers.find(
    (l): l is TiledTileLayer => l.type === 'tilelayer' && l.name === MAP_LAYERS.COLISIONES,
  );
  if (colLayer && Array.isArray(colLayer.data)) {
    for (let i = 0; i < colLayer.data.length; i++) {
      const gid = colLayer.data[i] & 0x1fffffff;
      if (gid > 0 && (explicitCollidingGids.size === 0 || explicitCollidingGids.has(gid))) {
        collisionGrid[i] = true;
      }
    }
  }

  const zones: ZoneRect[] = [];
  const zonasLayer = mapJson.layers.find(
    (l): l is TiledObjectLayer => l.type === 'objectgroup' && l.name === MAP_LAYERS.ZONAS,
  );
  if (zonasLayer) {
    for (const obj of zonasLayer.objects) {
      const zId = (readProp(obj.properties, 'zone_id') ?? obj.name) as ZoneId;
      if ((ZONE_IDS as readonly string[]).includes(zId)) {
        zones.push({
          zoneId: zId,
          x: obj.x,
          y: obj.y,
          width: obj.width,
          height: obj.height,
        });
      }
    }
  }

  const nightSpawns: SpawnPoint[] = [];
  const plazaGathers: SpawnPoint[] = [];
  const taskPoints: SpawnPoint[] = [];
  let ritualAltar: SpawnPoint = { x: 47 * tileSize, y: 20 * tileSize, type: SPAWN_TYPES.RITUAL_ALTAR };

  const spawnsLayer = mapJson.layers.find(
    (l): l is TiledObjectLayer => l.type === 'objectgroup' && l.name === MAP_LAYERS.SPAWNS,
  );
  if (spawnsLayer) {
    for (const obj of spawnsLayer.objects) {
      const sType = String(readProp(obj.properties, 'type') ?? obj.type ?? '');
      const taskId = readProp(obj.properties, 'task_id');
      const pt: SpawnPoint = {
        x: obj.x,
        y: obj.y,
        type: sType,
        name: obj.name || undefined,
        taskId: typeof taskId === 'string' ? taskId : undefined,
      };
      if (sType === SPAWN_TYPES.NIGHT_SPAWN) {
        nightSpawns.push(pt);
      } else if (sType === SPAWN_TYPES.PLAZA_GATHER) {
        plazaGathers.push(pt);
      } else if (sType === SPAWN_TYPES.RITUAL_ALTAR) {
        ritualAltar = pt;
      } else if (sType === SPAWN_TYPES.TASK_POINT) {
        taskPoints.push(pt);
      }
    }
  }

  return {
    widthTiles,
    heightTiles,
    tileSize,
    widthPx: widthTiles * tileSize,
    heightPx: heightTiles * tileSize,
    collisionGrid,
    zones,
    nightSpawns,
    plazaGathers,
    ritualAltar,
    taskPoints,
  };
}

export function getZoneAtPoint(meta: MapMetadata, x: number, y: number): ZoneId | null {
  for (const z of meta.zones) {
    if (x >= z.x && x <= z.x + z.width && y >= z.y && y <= z.y + z.height) {
      return z.zoneId;
    }
  }
  return null;
}

export function hasLineOfSight(
  meta: MapMetadata,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): boolean {
  const d = Math.hypot(bx - ax, by - ay);
  const steps = Math.max(1, Math.ceil(d / 16));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = ax + (bx - ax) * t;
    const sy = ay + (by - ay) * t;
    const tx = Math.floor(sx / meta.tileSize);
    const ty = Math.floor(sy / meta.tileSize);
    if (tx < 0 || ty < 0 || tx >= meta.widthTiles || ty >= meta.heightTiles) {
      return false;
    }
    if (meta.collisionGrid[ty * meta.widthTiles + tx]) {
      return false;
    }
  }
  return true;
}

export function isPointWalkable(
  meta: MapMetadata,
  x: number,
  y: number,
  canEnterComisaria: boolean,
  radius = 9,
): boolean {
  const samplePoints = [
    [x - radius, y - radius],
    [x + radius, y - radius],
    [x - radius, y + radius],
    [x + radius, y + radius],
  ];

  for (const [sx, sy] of samplePoints) {
    if (sx < 0 || sy < 0 || sx >= meta.widthPx || sy >= meta.heightPx) {
      return false;
    }
    const tx = Math.floor(sx / meta.tileSize);
    const ty = Math.floor(sy / meta.tileSize);
    if (meta.collisionGrid[ty * meta.widthTiles + tx]) {
      return false;
    }
    if (!canEnterComisaria) {
      const zone = getZoneAtPoint(meta, sx, sy);
      if (zone === 'comisaria') {
        return false;
      }
    }
  }
  return true;
}
