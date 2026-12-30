export const TILE_SIZE = 32;

export const CIVILIAN_SPRITE_KEYS = [
  'char_aldeano_01',
  'char_aldeano_02',
  'char_aldeano_03',
  'char_aldeano_04',
] as const;

export const ROLE_SPRITE_KEYS = [
  'char_lobizon',
  'char_lobizon_alfa',
  'char_pombero',
  'char_comisario',
  'char_curandera',
  'char_baqueano',
  'char_intendente',
  'char_cura',
  'char_primo_juan',
  'char_lider_umbanda',
] as const;

export const ALL_CHAR_SPRITE_KEYS = [
  ...CIVILIAN_SPRITE_KEYS,
  ...ROLE_SPRITE_KEYS,
] as const;

export const VFX_SPRITE_KEYS = [
  'vfx_huellas',
  'vfx_aura_curandera',
  'vfx_agua_bendita',
  'vfx_ritual_umbanda',
] as const;

export type CivilianSpriteKey = (typeof CIVILIAN_SPRITE_KEYS)[number];
export type RoleSpriteKey = (typeof ROLE_SPRITE_KEYS)[number];
export type CharSpriteKey = (typeof ALL_CHAR_SPRITE_KEYS)[number];
export type VfxSpriteKey = (typeof VFX_SPRITE_KEYS)[number];

export const CHAR_ANIM_TAGS = [
  'idle',
  'walk_down',
  'walk_up',
  'walk_side',
  'dead',
] as const;

export type CharAnimTag = (typeof CHAR_ANIM_TAGS)[number];

export const MAP_LAYERS = {
  SUELO: 'suelo',
  OBJETOS_BAJOS: 'objetos_bajos',
  COLISIONES: 'colisiones',
  OBJETOS_ALTOS: 'objetos_altos',
  TECHOS: 'techos',
  ZONAS: 'zonas',
  SPAWNS: 'spawns',
} as const;

export const ZONE_IDS = [
  'plaza',
  'iglesia',
  'municipio',
  'comisaria',
  'bar',
  'cementerio',
  'cancha_rugby',
  'casa_1',
  'casa_2',
  'casa_3',
] as const;

export type ZoneId = (typeof ZONE_IDS)[number];

export const INDOOR_ROOF_ZONES: ReadonlySet<ZoneId> = new Set<ZoneId>([
  'iglesia',
  'municipio',
  'comisaria',
  'bar',
  'casa_1',
  'casa_2',
  'casa_3',
]);

export const ZONE_LABELS: Record<ZoneId, string> = {
  plaza: 'Plaza Central',
  iglesia: 'Iglesia',
  municipio: 'Municipio',
  comisaria: 'Comisaría',
  bar: 'Bar del Pueblo',
  cementerio: 'Cementerio',
  cancha_rugby: 'Cancha de Rugby',
  casa_1: 'Casa Oeste',
  casa_2: 'Casa Sur',
  casa_3: 'Casa del Este',
};

export const SPAWN_TYPES = {
  NIGHT_SPAWN: 'night_spawn',
  PLAZA_GATHER: 'plaza_gather',
  RITUAL_ALTAR: 'ritual_altar',
  TASK_POINT: 'task_point',
} as const;

export const ASSET_PATHS = {
  charImage: (key: CharSpriteKey) => `/assets/sprites/chars/${key}.png`,
  charData: (key: CharSpriteKey) => `/assets/sprites/chars/${key}.json`,
  vfxImage: (key: VfxSpriteKey) => `/assets/sprites/vfx/${key}.png`,
  vfxData: (key: VfxSpriteKey) => `/assets/sprites/vfx/${key}.json`,
  mapJson: '/assets/maps/san_jaime.json',
  tilesetImage: '/assets/maps/tileset_san_jaime.png',
  uiIcon: (key: string) => `/assets/ui/${key}.png`,
} as const;
