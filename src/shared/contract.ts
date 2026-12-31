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

export const CORE_VFX_SPRITE_KEYS = [
  'vfx_huellas',
  'vfx_aura_curandera',
  'vfx_agua_bendita',
  'vfx_ritual_umbanda',
] as const;

export const OPTIONAL_VFX_SPRITE_KEYS = [
  // Prioridad 1: VFX de habilidades de roles
  'vfx_zarpazo',
  'vfx_furia_luna_llena',
  'vfx_transformacion_lobizon',
  'vfx_punalada_primo',
  'vfx_rezo_cura',
  'vfx_cadena_umbanda',
  'vfx_sello_intendente',
  'vfx_recado_punto',
  'vfx_silbido_pombero',
  'vfx_escaneo_baqueano',
  'vfx_herida_lobizon',
  'vfx_rango_objetivo',
  'vfx_celda_candado',
  'vfx_polvo_pasos',
  // Prioridad 1.4: 20 sprites animados de recados nocturnos específicos + tumba Umbanda
  'vfx_task_progreso',
  'prop_tumba_umbanda',
  'prop_task_cirios',
  'prop_task_campana',
  'prop_task_confesionario',
  'prop_task_actas',
  'prop_task_archivero',
  'prop_task_bandera',
  'prop_task_barriles',
  'prop_task_cafetera',
  'prop_task_truco',
  'prop_task_postigos',
  'prop_task_pava',
  'prop_task_farol',
  'prop_task_biblioteca',
  'prop_task_lena',
  'prop_task_alacena',
  'prop_task_rugby',
  'prop_task_marcador',
  'prop_task_fuente',
  'prop_task_flores',
  'prop_task_bomba',
  // Prioridad 2: Luces, escenario de día, Luna Llena y ambiente
  'vfx_luz_farol',
  'vfx_bichos_luz',
  'vfx_luciernagas',
  'vfx_niebla_cementerio',
  'vfx_fuente_agua',
  'vfx_hojas_dia',
  'vfx_luna_llena_polvo',
  'vfx_ventanas_luz',
] as const;

export const VFX_SPRITE_KEYS = [
  ...CORE_VFX_SPRITE_KEYS,
  ...OPTIONAL_VFX_SPRITE_KEYS,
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

export const MAP_LAYOUT_IDS = [
  'san_jaime_clasico',
  'san_jaime_costanera',
  'san_jaime_estacion',
] as const;

export type MapLayoutId = (typeof MAP_LAYOUT_IDS)[number];

export const MAP_LAYOUT_LABELS: Record<MapLayoutId, { name: string; subtitle: string }> = {
  san_jaime_clasico: {
    name: 'Centro Histórico',
    subtitle: 'Plaza central, callejones laterales y cementerio laberíntico al este',
  },
  san_jaime_costanera: {
    name: 'Barrio del Arroyo',
    subtitle: 'Monte denso con senderos estrechos, cementerio al norte y barrio sur intrincado',
  },
  san_jaime_estacion: {
    name: 'Anillo Ferroviario',
    subtitle: 'Circuito perimetral con edificios en cruz y patios intercomunicados',
  },
};

export const ASSET_PATHS = {
  charImage: (key: CharSpriteKey) => `/assets/sprites/chars/${key}.png`,
  charData: (key: CharSpriteKey) => `/assets/sprites/chars/${key}.json`,
  vfxImage: (key: VfxSpriteKey) => `/assets/sprites/vfx/${key}.png`,
  vfxData: (key: VfxSpriteKey) => `/assets/sprites/vfx/${key}.json`,
  mapJson: '/assets/maps/san_jaime.json',
  mapLayoutJson: (layoutId: MapLayoutId) => `/assets/maps/${layoutId}.json`,
  tilesetImage: '/assets/maps/tileset_san_jaime.png',
  uiIcon: (key: string) => `/assets/ui/${key}.png`,
} as const;
