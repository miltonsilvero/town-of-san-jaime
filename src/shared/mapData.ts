import {
  MAP_LAYERS,
  SPAWN_TYPES,
  TILE_SIZE,
  ZONE_IDS,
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
 * Tile GIDs (1-indexed for Tiled) matching our procedural fallback tileset (8 cols x 4 rows = 32 tiles).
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

const MAP_W = 56;
const MAP_H = 42;

function idx(x: number, y: number): number {
  return y * MAP_W + x;
}

function fillRect(layer: number[], x: number, y: number, w: number, h: number, gid: number): void {
  for (let ty = y; ty < y + h; ty++) {
    for (let tx = x; tx < x + w; tx++) {
      if (tx >= 0 && tx < MAP_W && ty >= 0 && ty < MAP_H) {
        layer[idx(tx, ty)] = gid;
      }
    }
  }
}

interface BuildingSpec {
  zoneId: ZoneId;
  x: number;
  y: number;
  w: number;
  h: number;
  floorTile: number;
  wallTile: number;
  roofTile: number;
  doorSide: 'south' | 'north' | 'east' | 'west';
  doorOffset?: number;
}

function buildFallbackTiledMap(): TiledMapJson {
  const size = MAP_W * MAP_H;
  const suelo = new Array<number>(size).fill(FALLBACK_TILES.GRASS);
  const objetosBajos = new Array<number>(size).fill(0);
  const colisiones = new Array<number>(size).fill(0);
  const objetosAltos = new Array<number>(size).fill(0);
  const techos = new Array<number>(size).fill(0);

  // Subtle grass variation
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if ((x * 7 + y * 13) % 5 === 0) {
        suelo[idx(x, y)] = FALLBACK_TILES.GRASS_ALT;
      }
    }
  }

  // Perimeter tree/fence border (solid)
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

  // Main arterial roads (Litoral dirt/paved streets)
  // Horizontal avenues
  fillRect(suelo, 2, 13, MAP_W - 4, 3, FALLBACK_TILES.DIRT_ROAD);
  fillRect(suelo, 2, 26, MAP_W - 4, 3, FALLBACK_TILES.DIRT_ROAD);
  // Vertical avenues
  fillRect(suelo, 16, 2, 3, MAP_H - 4, FALLBACK_TILES.DIRT_ROAD);
  fillRect(suelo, 35, 2, 3, MAP_H - 4, FALLBACK_TILES.DIRT_ROAD);

  // Central Plaza (x: 19..34, y: 16..25) => 16x10 tiles
  fillRect(suelo, 19, 16, 16, 10, FALLBACK_TILES.SIDEWALK);
  fillRect(suelo, 20, 17, 14, 8, FALLBACK_TILES.PLAZA_TILE);
  // Plaza cross paths & green corners
  fillRect(suelo, 21, 18, 4, 2, FALLBACK_TILES.GRASS);
  fillRect(suelo, 29, 18, 4, 2, FALLBACK_TILES.GRASS);
  fillRect(suelo, 21, 22, 4, 2, FALLBACK_TILES.GRASS);
  fillRect(suelo, 29, 22, 4, 2, FALLBACK_TILES.GRASS);
  // Center monument (2x2 fountain)
  colisiones[idx(26, 20)] = FALLBACK_TILES.WATER_FOUNTAIN;
  colisiones[idx(27, 20)] = FALLBACK_TILES.WATER_FOUNTAIN;
  colisiones[idx(26, 21)] = FALLBACK_TILES.WATER_FOUNTAIN;
  colisiones[idx(27, 21)] = FALLBACK_TILES.WATER_FOUNTAIN;
  // Plaza benches & flowers & lamps
  objetosBajos[idx(22, 17)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(31, 17)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(22, 24)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(31, 24)] = FALLBACK_TILES.BENCH;
  objetosBajos[idx(21, 18)] = FALLBACK_TILES.FLOWERS;
  objetosBajos[idx(32, 23)] = FALLBACK_TILES.FLOWERS;
  objetosAltos[idx(20, 17)] = FALLBACK_TILES.LAMP_TOP;
  objetosAltos[idx(33, 17)] = FALLBACK_TILES.LAMP_TOP;
  objetosAltos[idx(20, 24)] = FALLBACK_TILES.LAMP_TOP;
  objetosAltos[idx(33, 24)] = FALLBACK_TILES.LAMP_TOP;

  // Buildings with playable interiors + roofs in `techos`
  const buildings: BuildingSpec[] = [
    {
      zoneId: 'municipio',
      x: 4,
      y: 3,
      w: 10,
      h: 8,
      floorTile: FALLBACK_TILES.WOOD_FLOOR,
      wallTile: FALLBACK_TILES.WALL_WHITE,
      roofTile: FALLBACK_TILES.ROOF_SLATE,
      doorSide: 'south',
    },
    {
      zoneId: 'iglesia',
      x: 21,
      y: 2,
      w: 12,
      h: 9,
      floorTile: FALLBACK_TILES.CHURCH_FLOOR,
      wallTile: FALLBACK_TILES.WALL_WHITE,
      roofTile: FALLBACK_TILES.ROOF_CHURCH,
      doorSide: 'south',
    },
    {
      zoneId: 'comisaria',
      x: 40,
      y: 3,
      w: 11,
      h: 8,
      floorTile: FALLBACK_TILES.SIDEWALK,
      wallTile: FALLBACK_TILES.WALL_POLICE,
      roofTile: FALLBACK_TILES.ROOF_POLICE,
      doorSide: 'south',
    },
    {
      zoneId: 'bar',
      x: 4,
      y: 17,
      w: 10,
      h: 8,
      floorTile: FALLBACK_TILES.WOOD_FLOOR,
      wallTile: FALLBACK_TILES.WALL_BRICK,
      roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
      doorSide: 'east',
    },
    {
      zoneId: 'casa_1',
      x: 4,
      y: 31,
      w: 9,
      h: 7,
      floorTile: FALLBACK_TILES.WOOD_FLOOR,
      wallTile: FALLBACK_TILES.WALL_BRICK,
      roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
      doorSide: 'north',
    },
    {
      zoneId: 'casa_2',
      x: 20,
      y: 31,
      w: 9,
      h: 7,
      floorTile: FALLBACK_TILES.WOOD_FLOOR,
      wallTile: FALLBACK_TILES.WALL_WHITE,
      roofTile: FALLBACK_TILES.ROOF_TERRACOTTA,
      doorSide: 'north',
    },
    {
      zoneId: 'casa_3',
      x: 31,
      y: 31,
      w: 8,
      h: 7,
      floorTile: FALLBACK_TILES.WOOD_FLOOR,
      wallTile: FALLBACK_TILES.WALL_BRICK,
      roofTile: FALLBACK_TILES.ROOF_SLATE,
      doorSide: 'north',
    },
  ];

  for (const b of buildings) {
    // Sidewalk apron around building
    fillRect(suelo, b.x - 1, b.y - 1, b.w + 2, b.h + 2, FALLBACK_TILES.SIDEWALK);
    // Interior floor
    fillRect(suelo, b.x, b.y, b.w, b.h, b.floorTile);
    // Roof covers full footprint
    fillRect(techos, b.x, b.y, b.w, b.h, b.roofTile);

    // Walls on perimeter of building
    for (let tx = b.x; tx < b.x + b.w; tx++) {
      colisiones[idx(tx, b.y)] = b.wallTile;
      colisiones[idx(tx, b.y + b.h - 1)] = b.wallTile;
    }
    for (let ty = b.y; ty < b.y + b.h; ty++) {
      colisiones[idx(b.x, ty)] = b.wallTile;
      colisiones[idx(b.x + b.w - 1, ty)] = b.wallTile;
    }

    // 2-tile wide door opening: notch roof over entrance + clear porch tiles outside so doors stand out unmistakably!
    const midX = b.x + Math.floor(b.w / 2) - 1;
    const midY = b.y + Math.floor(b.h / 2) - 1;
    if (b.doorSide === 'south') {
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
    } else if (b.doorSide === 'north') {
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
    } else if (b.doorSide === 'east') {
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
    } else if (b.doorSide === 'west') {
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

  // Interior furniture details (walkable low objects or decorative desks)
  // Iglesia pews & altar
  objetosBajos[idx(26, 4)] = FALLBACK_TILES.ALTAR_BASE;
  objetosBajos[idx(27, 4)] = FALLBACK_TILES.ALTAR_BASE;
  for (let row = 6; row <= 8; row += 2) {
    objetosBajos[idx(23, row)] = FALLBACK_TILES.PEW;
    objetosBajos[idx(24, row)] = FALLBACK_TILES.PEW;
    objetosBajos[idx(29, row)] = FALLBACK_TILES.PEW;
    objetosBajos[idx(30, row)] = FALLBACK_TILES.PEW;
  }
  // Municipio desk
  objetosBajos[idx(8, 5)] = FALLBACK_TILES.DESK;
  objetosBajos[idx(9, 5)] = FALLBACK_TILES.DESK;
  // Comisaria holding cell bars in back corner + desk
  colisiones[idx(47, 4)] = FALLBACK_TILES.CELL_BARS;
  colisiones[idx(47, 5)] = FALLBACK_TILES.CELL_BARS;
  colisiones[idx(48, 6)] = FALLBACK_TILES.CELL_BARS;
  colisiones[idx(49, 6)] = FALLBACK_TILES.CELL_BARS;
  objetosBajos[idx(42, 6)] = FALLBACK_TILES.DESK;
  // Bar tables
  objetosBajos[idx(6, 19)] = FALLBACK_TILES.TABLE;
  objetosBajos[idx(6, 22)] = FALLBACK_TILES.TABLE;
  objetosBajos[idx(10, 22)] = FALLBACK_TILES.TABLE;
  // Houses tables
  objetosBajos[idx(8, 34)] = FALLBACK_TILES.TABLE;
  objetosBajos[idx(24, 34)] = FALLBACK_TILES.TABLE;
  objetosBajos[idx(34, 34)] = FALLBACK_TILES.TABLE;

  // Cementerio (East of Plaza: x: 40..53, y: 16..25)
  fillRect(suelo, 40, 16, 14, 10, FALLBACK_TILES.GRAVEL);
  for (let tx = 40; tx < 54; tx++) {
    colisiones[idx(tx, 16)] = FALLBACK_TILES.FENCE_IRON;
    colisiones[idx(tx, 25)] = FALLBACK_TILES.FENCE_IRON;
  }
  for (let ty = 16; ty < 26; ty++) {
    colisiones[idx(40, ty)] = FALLBACK_TILES.FENCE_IRON;
    colisiones[idx(53, ty)] = FALLBACK_TILES.FENCE_IRON;
  }
  // Cementerio entrance gate facing west road (flanked by lamps + threshold mat)
  colisiones[idx(40, 20)] = 0;
  colisiones[idx(40, 21)] = 0;
  objetosBajos[idx(40, 20)] = FALLBACK_TILES.DOOR_MAT;
  objetosBajos[idx(40, 21)] = FALLBACK_TILES.DOOR_MAT;
  suelo[idx(39, 20)] = FALLBACK_TILES.PLAZA_TILE;
  suelo[idx(39, 21)] = FALLBACK_TILES.PLAZA_TILE;
  objetosAltos[idx(39, 19)] = FALLBACK_TILES.LAMP_TOP;
  objetosAltos[idx(39, 22)] = FALLBACK_TILES.LAMP_TOP;
  // Graves & altar
  const graveCoords = [
    [43, 18], [45, 18], [49, 18], [51, 18],
    [43, 23], [45, 23], [49, 23], [51, 23],
  ];
  for (const [gx, gy] of graveCoords) {
    objetosBajos[idx(gx, gy)] = FALLBACK_TILES.GRAVE;
  }
  // Ritual altar pedestal in center-east of cementerio
  objetosBajos[idx(47, 20)] = FALLBACK_TILES.ALTAR_BASE;
  // Cypress trees in cemetery corners
  objetosAltos[idx(41, 17)] = FALLBACK_TILES.TREE_CANOPY;
  objetosAltos[idx(52, 17)] = FALLBACK_TILES.TREE_CANOPY;
  objetosAltos[idx(41, 24)] = FALLBACK_TILES.TREE_CANOPY;
  objetosAltos[idx(52, 24)] = FALLBACK_TILES.TREE_CANOPY;

  // Cancha de Rugby (Southeast: x: 41..53, y: 30..39)
  fillRect(suelo, 41, 30, 13, 10, FALLBACK_TILES.RUGBY_GRASS);
  for (let tx = 42; tx <= 52; tx++) {
    suelo[idx(tx, 31)] = FALLBACK_TILES.RUGBY_LINE;
    suelo[idx(tx, 38)] = FALLBACK_TILES.RUGBY_LINE;
  }
  for (let ty = 31; ty <= 38; ty++) {
    suelo[idx(42, ty)] = FALLBACK_TILES.RUGBY_LINE;
    suelo[idx(47, ty)] = FALLBACK_TILES.RUGBY_LINE;
    suelo[idx(52, ty)] = FALLBACK_TILES.RUGBY_LINE;
  }
  objetosBajos[idx(42, 34)] = FALLBACK_TILES.RUGBY_POST;
  objetosBajos[idx(42, 35)] = FALLBACK_TILES.RUGBY_POST;
  objetosBajos[idx(52, 34)] = FALLBACK_TILES.RUGBY_POST;
  objetosBajos[idx(52, 35)] = FALLBACK_TILES.RUGBY_POST;

  // Decorative trees along avenues (trunks solid, canopy high)
  const streetTrees = [
    [15, 6], [19, 6], [34, 6], [38, 6],
    [15, 19], [15, 23], [38, 18], [38, 24],
    [15, 34], [39, 34],
  ];
  for (const [tx, ty] of streetTrees) {
    colisiones[idx(tx, ty)] = FALLBACK_TILES.TREE_TRUNK;
    objetosAltos[idx(tx, ty - 1)] = FALLBACK_TILES.TREE_CANOPY;
    objetosAltos[idx(tx, ty)] = FALLBACK_TILES.TREE_CANOPY;
  }

  // Zones Object Layer (all 10 mandatory zone_id values)
  let nextObjId = 1;
  const makeZone = (zoneId: ZoneId, tx: number, ty: number, tw: number, th: number): TiledObject => ({
    id: nextObjId++,
    name: zoneId,
    type: 'zone',
    x: tx * TILE_SIZE,
    y: ty * TILE_SIZE,
    width: tw * TILE_SIZE,
    height: th * TILE_SIZE,
    properties: [{ name: 'zone_id', type: 'string', value: zoneId }],
  });

  const zoneObjects: TiledObject[] = [
    makeZone('plaza', 19, 16, 16, 10),
    makeZone('municipio', 4, 3, 10, 8),
    makeZone('iglesia', 21, 2, 12, 9),
    makeZone('comisaria', 40, 3, 11, 8),
    makeZone('bar', 4, 17, 10, 8),
    makeZone('cementerio', 40, 16, 14, 10),
    makeZone('cancha_rugby', 41, 30, 13, 10),
    makeZone('casa_1', 4, 31, 9, 7),
    makeZone('casa_2', 20, 31, 9, 7),
    makeZone('casa_3', 31, 31, 8, 7),
  ];

  // Spawns Object Layer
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

  // 16 well-separated night_spawn points on guaranteed walkable tiles
  const nightSpawnCoords: Array<[number, number]> = [
    [2, 14], [10, 14], [26, 14], [36, 14], [50, 14],
    [17, 4], [36, 4], [17, 21], [36, 21], [2, 27],
    [12, 27], [26, 27], [37, 27], [50, 27], [17, 36], [47, 35],
  ];

  const spawnObjects: TiledObject[] = nightSpawnCoords.map(([tx, ty], i) =>
    makeSpawn(SPAWN_TYPES.NIGHT_SPAWN, tx, ty, `night_spawn_${i + 1}`),
  );

  // 15 plaza_gather points arranged in a circle around center of Plaza (tile 27, 21)
  const centerX = 27 * TILE_SIZE;
  const centerY = 21 * TILE_SIZE;
  const circleRadius = 3.1 * TILE_SIZE;
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * Math.PI * 2 - Math.PI / 2;
    spawnObjects.push({
      id: nextObjId++,
      name: `plaza_gather_${i + 1}`,
      type: SPAWN_TYPES.PLAZA_GATHER,
      point: true,
      x: Math.round(centerX + Math.cos(angle) * circleRadius),
      y: Math.round(centerY + Math.sin(angle) * circleRadius),
      width: 0,
      height: 0,
      properties: [{ name: 'type', type: 'string', value: SPAWN_TYPES.PLAZA_GATHER }],
    });
  }

  // 1 ritual_altar point inside cementerio
  spawnObjects.push(
    makeSpawn(SPAWN_TYPES.RITUAL_ALTAR, 47, 20, 'ritual_altar'),
  );

  // 10 task_point locations in distinct buildings / zones
  const taskSpecs: Array<{ tx: number; ty: number; taskId: string; label: string }> = [
    { tx: 8, ty: 7, taskId: 'revisar_actas_municipio', label: 'Revisar actas en el Municipio' },
    { tx: 26, ty: 7, taskId: 'encender_cirios_iglesia', label: 'Encender cirios en la Iglesia' },
    { tx: 9, ty: 20, taskId: 'cerrar_barriles_bar', label: 'Asegurar barriles en el Bar' },
    { tx: 8, ty: 35, taskId: 'trabar_postigos_casa1', label: 'Trabar postigos en Casa Oeste' },
    { tx: 24, ty: 35, taskId: 'revisar_farol_casa2', label: 'Revisar farol en Casa Sur' },
    { tx: 35, ty: 35, taskId: 'juntar_lena_casa3', label: 'Juntar leña en Casa del Este' },
    { tx: 47, ty: 33, taskId: 'ordenar_pelotas_rugby', label: 'Guardar pelotas en Cancha de Rugby' },
    { tx: 24, ty: 17, taskId: 'limpiar_farol_plaza', label: 'Revisar faroles en la Plaza' },
    { tx: 43, ty: 21, taskId: 'dejar_flores_cementerio', label: 'Dejar flores en el Cementerio' },
    { tx: 17, ty: 14, taskId: 'revisar_bomba_agua', label: 'Revisar bomba de agua en la esquina' },
  ];

  for (const t of taskSpecs) {
    spawnObjects.push(
      makeSpawn(SPAWN_TYPES.TASK_POINT, t.tx, t.ty, t.label, [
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

let cachedFallbackMap: TiledMapJson | null = null;

export function getFallbackTiledMap(): TiledMapJson {
  if (!cachedFallbackMap) {
    cachedFallbackMap = buildFallbackTiledMap();
  }
  return cachedFallbackMap;
}

function readProp(props: TiledProperty[] | undefined, name: string): string | boolean | number | undefined {
  return props?.find((p) => p.name === name)?.value;
}

/**
 * Extracts collision grid, zones, and spawns from ANY Tiled JSON adhering to SHARED_CONTRACT.md
 * (both our procedural fallback and PC 2's final san_jaime.json).
 */
export function extractMapMetadata(mapJson: TiledMapJson): MapMetadata {
  const widthTiles = mapJson.width;
  const heightTiles = mapJson.height;
  const tileSize = mapJson.tilewidth || TILE_SIZE;
  const collisionGrid = new Array<boolean>(widthTiles * heightTiles).fill(false);

  // Collect tile GIDs explicitly marked collides: true in tilesets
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
  const dist = Math.hypot(bx - ax, by - ay);
  const steps = Math.max(1, Math.ceil(dist / 16));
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
  radius = 10,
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
