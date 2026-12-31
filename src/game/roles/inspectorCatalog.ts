import type { CharAnimTag, CharSpriteKey, VfxSpriteKey } from '../../shared/contract.ts';
import type { RoleId } from '../../shared/types.ts';

export interface RoleActionSpec {
  id: string;
  label: string;
  phase: 'DÍA' | 'ANOCHECER' | 'NOCHE' | 'PASIVA';
  charKeyOverride?: CharSpriteKey;
  charAnim: CharAnimTag;
  flipX?: boolean;
  vfxKey?: VfxSpriteKey;
  vfxAnim?: string;
  whatItDoes: string;
  implementationStatus: 'IMPLEMENTADO' | 'IMPLEMENTADO_SIN_VFX_FINAL';
  missingNote?: string;
}

export interface RoleSpriteRequirement {
  key: CharSpriteKey | VfxSpriteKey;
  kind: 'char' | 'vfx';
  usage: string;
  tags: string;
  hasCodePlaceholder: boolean;
}

export interface RoleInspectorSpec {
  roleId: RoleId;
  implementedSummary: string[];
  missingOrPending: string[];
  sprites: RoleSpriteRequirement[];
  actions: RoleActionSpec[];
}

export const ROLE_INSPECTOR_SPECS: Record<RoleId, RoleInspectorSpec> = {
  lobizon: {
    roleId: 'lobizon',
    implementedSummary: [
      'Camina de noche camuflado como aldeano (char_aldeano_XX) con radio de visión ampliado (245 px).',
      'Al dar un zarpazo (rango 72 px, recarga 12 s) suma 1 golpe coordinado hacia la meta Math.ceil(lobizonesVivos / 2).',
      'Cada ataque lo transforma durante 8 segundos en char_lobizon, sube su velocidad y deja vfx_huellas al golpear y al moverse transformado.',
      'Chat privado nocturno exclusivo de la manada (WOLF) y etiquetas visibles sobre compañeros Lobizones.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para char_lobizon y vfx_huellas (hoy corre con placeholder geométrico).',
      'Sprites nuevos de VFX de golpe/transformación: vfx_zarpazo, vfx_transformacion_lobizon y vfx_herida_lobizon.',
    ],
    sprites: [
      { key: 'char_aldeano_01', kind: 'char', usage: 'Camuflaje nocturno y aspecto de día', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'char_lobizon', kind: 'char', usage: 'Forma real transformada (8 s al atacar)', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'vfx_huellas', kind: 'vfx', usage: 'Rastro en el suelo al atacar y correr transformado', tags: 'step', hasCodePlaceholder: true },
      { key: 'vfx_zarpazo', kind: 'vfx', usage: 'Corte de garras sobre la víctima al golpear', tags: 'slash', hasCodePlaceholder: false },
      { key: 'vfx_transformacion_lobizon', kind: 'vfx', usage: 'Efecto visual al activarse la transformación de 8 s', tags: 'morph', hasCodePlaceholder: false },
    ],
    actions: [
      {
        id: 'disguise',
        label: 'Caminar camuflado (Noche)',
        phase: 'NOCHE',
        charKeyOverride: 'char_aldeano_01',
        charAnim: 'walk_down',
        whatItDoes: 'Mientras no golpea, los demás jugadores lo ven con aspecto de aldeano común y sin nombre.',
        implementationStatus: 'IMPLEMENTADO',
      },
      {
        id: 'strike',
        label: 'Zarpazo (1 golpe + 8 s transformado)',
        phase: 'NOCHE',
        charAnim: 'walk_side',
        vfxKey: 'vfx_zarpazo',
        vfxAnim: 'slash',
        whatItDoes: 'Aplica 1 golpe coordinado (acumulable toda la noche), reproduce sonido de zarpazo, dispara transformación de 8 s y deja huellas.',
        implementationStatus: 'IMPLEMENTADO_SIN_VFX_FINAL',
        missingNote: 'La mecánica y el sonido funcionan; falta el sprite vfx_zarpazo de PC 2.',
      },
      {
        id: 'tracks',
        label: 'Dejar huellas transformado',
        phase: 'NOCHE',
        charAnim: 'walk_side',
        vfxKey: 'vfx_huellas',
        vfxAnim: 'step',
        whatItDoes: 'Cada 420 ms al desplazarse transformado deja marcas de garra en la tierra durante 14 segundos.',
        implementationStatus: 'IMPLEMENTADO',
      },
    ],
  },

  lobizon_alfa: {
    roleId: 'lobizon_alfa',
    implementedSummary: [
      'Camina camuflado como aldeano y tiene la mayor visión nocturna del juego (260 px).',
      'Su Zarpazo Alfa cuenta como 2 golpes coordinados (recarga 13 s), transforma 8 s y deja huellas.',
      'Cada 3 noches (Luna Llena: Noche 3, 6, 9...) desbloquea el botón "Furia de Luna Llena" para matar a 1 jugador solo de un golpe.',
      'Chat privado con la manada de Lobizones.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para char_lobizon_alfa y vfx_huellas.',
      'Sprite vfx_furia_luna_llena para el golpe especial de Luna Llena y vfx_zarpazo / vfx_transformacion_lobizon.',
    ],
    sprites: [
      { key: 'char_aldeano_02', kind: 'char', usage: 'Camuflaje nocturno y aspecto de día', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'char_lobizon_alfa', kind: 'char', usage: 'Forma real transformada (8 s al atacar)', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'vfx_huellas', kind: 'vfx', usage: 'Huellas dejadas al correr transformado', tags: 'step', hasCodePlaceholder: true },
      { key: 'vfx_furia_luna_llena', kind: 'vfx', usage: 'Estallido mortal en noches de Luna Llena', tags: 'burst', hasCodePlaceholder: false },
      { key: 'vfx_zarpazo', kind: 'vfx', usage: 'Corte de garras del ataque normal x2', tags: 'slash', hasCodePlaceholder: false },
    ],
    actions: [
      {
        id: 'alfa_strike',
        label: 'Zarpazo Alfa (cuenta x2)',
        phase: 'NOCHE',
        charAnim: 'walk_down',
        vfxKey: 'vfx_zarpazo',
        vfxAnim: 'slash',
        whatItDoes: 'Suma 2 golpes coordinados a la víctima. Con 3 o 4 lobizones vivos equivale a muerte directa si no tiene yuyos ni es Primo Juan.',
        implementationStatus: 'IMPLEMENTADO_SIN_VFX_FINAL',
        missingNote: 'Lógica completa; falta el sprite vfx_zarpazo de PC 2.',
      },
      {
        id: 'full_moon',
        label: 'Furia de Luna Llena (1 golpe mortal)',
        phase: 'NOCHE',
        charAnim: 'walk_side',
        vfxKey: 'vfx_furia_luna_llena',
        vfxAnim: 'burst',
        whatItDoes: 'Disponible automáticamente en Noches 3, 6, 9... (o activable en Sandbox). Mata de un solo golpe sin depender de la manada (respeta yuyos e inmunidad de Primo Juan).',
        implementationStatus: 'IMPLEMENTADO_SIN_VFX_FINAL',
        missingNote: 'Lógica y baño visual lunar listos; falta el sprite vfx_furia_luna_llena.',
      },
    ],
  },

  pombero: {
    roleId: 'pombero',
    implementedSummary: [
      'Durante DAY_MEETING tiene selector para elegir a qué vecino silbarle antes de caer la noche.',
      'El silbido suena recién durante DUSK (con audio sintetizado propio) para que la víctima no alcance a avisar por el chat diurno.',
      'Durante esa noche, el Baqueano lee el aura de la víctima como MALA aunque sea inocente.',
      'Si el Pombero queda como el último Lobizón vivo, pierde automáticamente el poder del silbido.',
      'De noche también puede dar zarpazos (1 golpe), transformarse 8 s y usar el Chat de Manada.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para char_pombero.',
      'Sprite opcional vfx_silbido_pombero (ondas visuales tenues asociadas al silbido).',
    ],
    sprites: [
      { key: 'char_aldeano_03', kind: 'char', usage: 'Camuflaje nocturno y aspecto de día', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'char_pombero', kind: 'char', usage: 'Forma real transformada (8 s al atacar)', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'vfx_huellas', kind: 'vfx', usage: 'Huellas al moverse transformado', tags: 'step', hasCodePlaceholder: true },
      { key: 'vfx_zarpazo', kind: 'vfx', usage: 'Zarpazo nocturno (1 golpe)', tags: 'slash', hasCodePlaceholder: false },
    ],
    actions: [
      {
        id: 'whistle',
        label: 'Silbido diurno (suena en DUSK)',
        phase: 'DÍA',
        charAnim: 'idle',
        whatItDoes: 'En la reunión de Plaza marca a un jugador. Al iniciar el anochecer (DUSK) suena el silbido y esa noche el objetivo figura con aura MALA para el Baqueano.',
        implementationStatus: 'IMPLEMENTADO_SIN_VFX_FINAL',
        missingNote: 'Audio sintetizado y cambio de aura 100% activos; sprite opcional vfx_silbido_pombero pendiente.',
      },
      {
        id: 'pombero_strike',
        label: 'Zarpazo nocturno (1 golpe)',
        phase: 'NOCHE',
        charAnim: 'walk_side',
        vfxKey: 'vfx_zarpazo',
        vfxAnim: 'slash',
        whatItDoes: 'Ataca cuerpo a cuerpo sumando 1 golpe coordinado, se transforma en Pombero durante 8 s y deja huellas.',
        implementationStatus: 'IMPLEMENTADO_SIN_VFX_FINAL',
        missingNote: 'Falta sprite vfx_zarpazo.',
      },
    ],
  },

  pueblerino: {
    roleId: 'pueblerino',
    implementedSummary: [
      'Recibe 1 recado nocturno aleatorio por noche en uno de los 10 task_point distribuidos en distintos edificios.',
      'Tiene brújula direccional en el HUD, marcador dorado en el mapa y botón táctil/mouse de mantener 2.5 s para completar el recado.',
      'Aporta al cupo nocturno del Pueblo (60% de los pueblerinos vivos); si no se llega, la noche siguiente reduce la luz del Pueblo y suma 15 s.',
      'Participa del chat y la votación en la Plaza durante el día.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para los 4 civiles (char_aldeano_01..04).',
      'Sprite animado vfx_recado_punto (hoy usa círculo dorado en escena) y vfx_polvo_pasos.',
    ],
    sprites: [
      { key: 'char_aldeano_01', kind: 'char', usage: 'Aspecto civil de día y noche (variante 1)', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'char_aldeano_04', kind: 'char', usage: 'Aspecto civil alternativo', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'vfx_recado_punto', kind: 'vfx', usage: 'Marcador brillante sobre el punto de recado nocturno', tags: 'beacon', hasCodePlaceholder: false },
    ],
    actions: [
      {
        id: 'errand',
        label: 'Hacer recado nocturno (2.5 s)',
        phase: 'NOCHE',
        charAnim: 'walk_down',
        vfxKey: 'vfx_recado_punto',
        vfxAnim: 'beacon',
        whatItDoes: 'Camina hasta el edificio indicado por la brújula y mantiene el botón 2.5 segundos para sumar al cupo del Pueblo.',
        implementationStatus: 'IMPLEMENTADO_SIN_VFX_FINAL',
        missingNote: 'Hoy usa un marcador circular dorado en Phaser; al llegar vfx_recado_punto se reemplaza solo.',
      },
    ],
  },

  comisario: {
    roleId: 'comisario',
    implementedSummary: [
      'Único rol habilitado por colisiones físicas para cruzar la puerta y entrar a la zona comisaria.',
      'Puede elegir un jugador para encarcelar durante el día (DAY_MEETING) o en los primeros 20 s de la noche.',
      'El preso desaparece del mapa, queda inmovilizado sin habilidades y ve la pantalla de chat privado de celda con el Comisario.',
      'Tiene un botón "Ejecutar preso" con confirmación (1 uso por partida) que mata al encarcelado inmediatamente.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para char_comisario.',
      'Sprite opcional vfx_celda_candado para mostrar en el mapa que hay alguien en la celda.',
      'Marco de UI de celda (Prioridad 3, anotado para cuando lo pida el agente de specs).',
    ],
    sprites: [
      { key: 'char_comisario', kind: 'char', usage: 'Aspecto nocturno con uniforme policial', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
    ],
    actions: [
      {
        id: 'jail',
        label: 'Encarcelar e interrogar en celda',
        phase: 'NOCHE',
        charAnim: 'idle',
        whatItDoes: 'Saca al sospechoso del mapa toda la noche y abre un chat privado aislado entre el Comisario y el preso.',
        implementationStatus: 'IMPLEMENTADO',
      },
      {
        id: 'execute',
        label: 'Ejecutar preso (1 vez por partida)',
        phase: 'NOCHE',
        charAnim: 'walk_down',
        whatItDoes: 'Dentro del chat de celda puede ejecutar al prisionero una sola vez en toda la partida.',
        implementationStatus: 'IMPLEMENTADO',
      },
    ],
  },

  curandera: {
    roleId: 'curandera',
    implementedSummary: [
      'De noche se acerca a cualquier vecino (rango 76 px, marcado con anillo verde en el suelo) y aplica yuyos protectores (1 vez por noche).',
      'Si un Lobizón ataca al protegido esa noche, la víctima sobrevive con 0 daño, el Lobizón pierde su ataque y aparece vfx_aura_curandera sobre el protegido.',
      'Recibe aviso privado si sus yuyos salvaron a alguien, y también realiza recados nocturnos del Pueblo.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para char_curandera y vfx_aura_curandera (ambos tienen placeholder geométrico activo).',
    ],
    sprites: [
      { key: 'char_curandera', kind: 'char', usage: 'Aspecto nocturno con yuyos/chal', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'vfx_aura_curandera', kind: 'vfx', usage: 'Aura protectora verde/dorada al bloquear un ataque', tags: 'protect', hasCodePlaceholder: true },
    ],
    actions: [
      {
        id: 'yuyos',
        label: 'Aplicar yuyos protectores',
        phase: 'NOCHE',
        charAnim: 'idle',
        vfxKey: 'vfx_aura_curandera',
        vfxAnim: 'protect',
        whatItDoes: 'Protege al objetivo toda la noche contra ataques de Lobizones; al activarse la defensa reproduce sonido y vfx_aura_curandera.',
        implementationStatus: 'IMPLEMENTADO',
      },
    ],
  },

  baqueano: {
    roleId: 'baqueano',
    implementedSummary: [
      'Radio de visión nocturna ampliado dentro del Pueblo (190 px).',
      'Pasiva automática: acumula tiempo mientras mantiene a otro jugador dentro de su campo de visión y muestra barra "Rastreando X%" sobre la silueta.',
      'Al completar 5 segundos acumulados revela el aura (BUENA, MALA o DESCONOCIDA, respetando el engaño del Pombero) sobre el personaje y en el Cuaderno de Auras del HUD.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para char_baqueano.',
      'Sprite opcional vfx_escaneo_baqueano (hoy usa texto de progreso "Rastreando X%" y badge de aura sobre el sprite).',
    ],
    sprites: [
      { key: 'char_baqueano', kind: 'char', usage: 'Aspecto nocturno con sombrero y poncho', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
    ],
    actions: [
      {
        id: 'track',
        label: 'Rastreo pasivo de aura (5 s)',
        phase: 'PASIVA',
        charAnim: 'walk_side',
        whatItDoes: 'Mantener a un vecino dentro del círculo de luz durante 5 s acumulados revela si su aura es BUENA, MALA o DESCONOCIDA.',
        implementationStatus: 'IMPLEMENTADO',
        missingNote: 'Opcionalmente PC 2 puede sumar vfx_escaneo_baqueano para acompañar la barra de rastreo.',
      },
    ],
  },

  intendente: {
    roleId: 'intendente',
    implementedSummary: [
      'Durante DAY_MEETING tiene el botón "Revelar cargo de Intendente (Voto x2)".',
      'Al activarlo se anuncia públicamente en el chat del pueblo, agrega la insignia [INT x2] y duplica permanentemente el peso de su voto.',
      'Realiza recados nocturnos del Pueblo de noche.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para char_intendente.',
      'Sprite vfx_sello_intendente para el destello al revelarse en la Plaza.',
    ],
    sprites: [
      { key: 'char_intendente', kind: 'char', usage: 'Aspecto nocturno formal con banda municipal', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'vfx_sello_intendente', kind: 'vfx', usage: 'Destello dorado al revelar su cargo en la Plaza', tags: 'reveal', hasCodePlaceholder: false },
    ],
    actions: [
      {
        id: 'reveal',
        label: 'Revelar cargo (Voto x2)',
        phase: 'DÍA',
        charAnim: 'idle',
        vfxKey: 'vfx_sello_intendente',
        vfxAnim: 'reveal',
        whatItDoes: 'Anuncia a todo San Jaime que es el Intendente; desde ese momento cada voto suyo vale doble en la Plaza.',
        implementationStatus: 'IMPLEMENTADO_SIN_VFX_FINAL',
        missingNote: 'Voto x2 e insignia funcionan al 100%; falta el sprite vfx_sello_intendente.',
      },
    ],
  },

  cura: {
    roleId: 'cura',
    implementedSummary: [
      'De día (1 vez por partida): arroja agua bendita con vfx_agua_bendita. Si el objetivo es de Oscuridad (Lobizones) muere al instante; si es inocente muere el Cura.',
      'De noche: abre lista con nombres reales para rezar por 1 jugador, o por 2 jugadores si está físicamente dentro de la zona iglesia.',
      'Si reza por un jugador convertido por el Líder Umbanda, lo desconvierte y le avisa; no tiene efecto sobre el Líder Umbanda.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para char_cura y vfx_agua_bendita (ambos con placeholder activo).',
      'Sprite vfx_rezo_cura para el efecto visual nocturno al desconvertir.',
    ],
    sprites: [
      { key: 'char_cura', kind: 'char', usage: 'Aspecto nocturno con sotana y cruz', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'vfx_agua_bendita', kind: 'vfx', usage: 'Salpicadura celeste brillante en la Plaza', tags: 'splash', hasCodePlaceholder: true },
      { key: 'vfx_rezo_cura', kind: 'vfx', usage: 'Destello de plegaria al liberar a un convertido', tags: 'pray', hasCodePlaceholder: false },
    ],
    actions: [
      {
        id: 'holy_water',
        label: 'Agua bendita (Día, 1 vez)',
        phase: 'DÍA',
        charAnim: 'idle',
        vfxKey: 'vfx_agua_bendita',
        vfxAnim: 'splash',
        whatItDoes: 'Mata instantáneamente a un Lobizón/Alfa/Pombero, o mata al propio Cura si la arrojó sobre un inocente.',
        implementationStatus: 'IMPLEMENTADO',
      },
      {
        id: 'pray',
        label: 'Rezar de noche (x2 en Iglesia)',
        phase: 'NOCHE',
        charAnim: 'idle',
        vfxKey: 'vfx_rezo_cura',
        vfxAnim: 'pray',
        whatItDoes: 'Desconvierte a 1 víctima Umbanda (o hasta 2 si está parado dentro de la Iglesia). Sin efecto sobre el Líder Umbanda.',
        implementationStatus: 'IMPLEMENTADO_SIN_VFX_FINAL',
        missingNote: 'Desconversión y detección de zona Iglesia listos; falta el sprite vfx_rezo_cura.',
      },
    ],
  },

  primo_juan: {
    roleId: 'primo_juan',
    implementedSummary: [
      'Completamente inmune a todos los ataques de Lobizones (incluso Alfa en Luna Llena).',
      'Caza en solitario de noche con visión de 195 px y ataque físico rápido (rango 64 px, recarga 10 s) que mata de 1 golpe.',
      'Gana la partida al quedar como último sobreviviente o en 1v1 final sin secta Umbanda.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para char_primo_juan.',
      'Sprite vfx_punalada_primo para el tajo rápido de facón.',
    ],
    sprites: [
      { key: 'char_primo_juan', kind: 'char', usage: 'Aspecto nocturno solitario con facón', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'vfx_punalada_primo', kind: 'vfx', usage: 'Arco metálico rápido al apuñalar', tags: 'stab', hasCodePlaceholder: false },
    ],
    actions: [
      {
        id: 'stab',
        label: 'Puñalada rápida (1 golpe)',
        phase: 'NOCHE',
        charAnim: 'walk_side',
        vfxKey: 'vfx_punalada_primo',
        vfxAnim: 'stab',
        whatItDoes: 'Liquida de un golpe cuerpo a cuerpo a cualquier jugador cercano (Pueblo, Lobizones o Umbanda).',
        implementationStatus: 'IMPLEMENTADO_SIN_VFX_FINAL',
        missingNote: 'Ataque, sonido e inmunidad funcionan; falta el sprite vfx_punalada_primo.',
      },
      {
        id: 'immunity',
        label: 'Cuero duro (Inmune a Lobizones)',
        phase: 'PASIVA',
        charAnim: 'idle',
        whatItDoes: 'Si un Lobizón lo ataca, no recibe daño y ambos reciben un aviso en pantalla.',
        implementationStatus: 'IMPLEMENTADO',
      },
    ],
  },

  lider_umbanda: {
    roleId: 'lider_umbanda',
    implementedSummary: [
      'Brújula en HUD hacia el altar del Cementerio (ritual_altar) con sprite vfx_ritual_umbanda de 3 estados.',
      'Elige un objetivo de la lista con nombres reales y mantiene presionado el botón durante 10 s acumulados quieto junto al altar (máximo 1 conversión por noche).',
      'Si suelta el botón o se aleja para escapar, el progreso NO se reinicia a 0 durante esa noche.',
      'El convertido se entera de su conversión sin saber quién es el Líder. Si el Líder muere, mueren en cadena todos sus convertidos.',
    ],
    missingOrPending: [
      'Arte definitivo de PC 2 para char_lider_umbanda y vfx_ritual_umbanda (ambos con placeholder animado de 3 estados activo).',
      'Sprite vfx_cadena_umbanda para el efecto de muerte en cadena al caer el Líder.',
    ],
    sprites: [
      { key: 'char_lider_umbanda', kind: 'char', usage: 'Aspecto nocturno ceremonial', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true },
      { key: 'vfx_ritual_umbanda', kind: 'vfx', usage: 'Altar 48x48 con cabeza de cerdo y velas (3 estados)', tags: 'ritual_idle, ritual_progress, ritual_complete', hasCodePlaceholder: true },
      { key: 'vfx_cadena_umbanda', kind: 'vfx', usage: 'Efecto al morir los convertidos si cae el Líder', tags: 'break', hasCodePlaceholder: false },
    ],
    actions: [
      {
        id: 'ritual_idle',
        label: 'Altar apagado (reposo)',
        phase: 'NOCHE',
        charAnim: 'idle',
        vfxKey: 'vfx_ritual_umbanda',
        vfxAnim: 'ritual_idle',
        whatItDoes: 'Estado base del altar en el Cementerio antes de canalizar el ritual.',
        implementationStatus: 'IMPLEMENTADO',
      },
      {
        id: 'ritual_hold',
        label: 'Mantener ritual (velas parpadeando)',
        phase: 'NOCHE',
        charAnim: 'idle',
        vfxKey: 'vfx_ritual_umbanda',
        vfxAnim: 'ritual_progress',
        whatItDoes: 'Acumula tiempo hasta 10.0 s. Si suelta o se mueve, el progreso queda guardado para retomarlo más tarde esa misma noche.',
        implementationStatus: 'IMPLEMENTADO',
      },
      {
        id: 'ritual_done',
        label: 'Conversión completa (velas + aura verde)',
        phase: 'NOCHE',
        charAnim: 'idle',
        vfxKey: 'vfx_ritual_umbanda',
        vfxAnim: 'ritual_complete',
        whatItDoes: 'Al llegar a 10 s las velas quedan encendidas con aura verde y el objetivo pasa en secreto a la secta Umbanda.',
        implementationStatus: 'IMPLEMENTADO',
      },
      {
        id: 'chain_death',
        label: 'Muerte en cadena al morir el Líder',
        phase: 'PASIVA',
        charAnim: 'dead',
        vfxKey: 'vfx_cadena_umbanda',
        vfxAnim: 'break',
        whatItDoes: 'Si el Líder Umbanda muere por cualquier causa, todos los convertidos mueren automáticamente al mismo tiempo.',
        implementationStatus: 'IMPLEMENTADO_SIN_VFX_FINAL',
        missingNote: 'Muerte en cadena 100% activa; falta el sprite vfx_cadena_umbanda.',
      },
    ],
  },
};

export interface AmbientSpriteAuditItem {
  key: CharSpriteKey | VfxSpriteKey;
  kind: 'char' | 'vfx';
  category: 'Civiles' | 'Luces y Ambiente' | 'Escenario de Día / Luna Llena';
  label: string;
  tags: string;
  hasCodePlaceholder: boolean;
  description: string;
}

export const AMBIENT_AND_CIVILIANS_AUDIT: AmbientSpriteAuditItem[] = [
  { key: 'char_aldeano_01', kind: 'char', category: 'Civiles', label: 'Aldeano 01', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true, description: 'Skin civil de día y camuflaje de Lobizones.' },
  { key: 'char_aldeano_02', kind: 'char', category: 'Civiles', label: 'Aldeano 02', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true, description: 'Skin civil variante 2.' },
  { key: 'char_aldeano_03', kind: 'char', category: 'Civiles', label: 'Aldeano 03', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true, description: 'Skin civil variante 3.' },
  { key: 'char_aldeano_04', kind: 'char', category: 'Civiles', label: 'Aldeano 04', tags: 'idle, walk_down, walk_up, walk_side, dead', hasCodePlaceholder: true, description: 'Skin civil variante 4.' },
  { key: 'vfx_luz_farol', kind: 'vfx', category: 'Luces y Ambiente', label: 'Halo de farol nocturno', tags: 'glow', hasCodePlaceholder: false, description: 'Halo cálido sobre cada farol (hoy los faroles ya recortan luz real en la oscuridad por motor).' },
  { key: 'vfx_bichos_luz', kind: 'vfx', category: 'Luces y Ambiente', label: 'Bichitos alrededor de faroles', tags: 'swarm', hasCodePlaceholder: false, description: 'Polillas/bichitos nocturnos (hoy el motor dibuja píxeles de 2 px orbitando cada farol).' },
  { key: 'vfx_luciernagas', kind: 'vfx', category: 'Luces y Ambiente', label: 'Luciérnagas en el pasto', tags: 'float', hasCodePlaceholder: false, description: 'Luciérnagas en Plaza y Cancha de Rugby (hoy con partículas de motor de 2 px).' },
  { key: 'vfx_niebla_cementerio', kind: 'vfx', category: 'Luces y Ambiente', label: 'Niebla del Cementerio', tags: 'drift', hasCodePlaceholder: false, description: 'Bruma baja nocturna sobre el Cementerio y el altar Umbanda.' },
  { key: 'vfx_fuente_agua', kind: 'vfx', category: 'Escenario de Día / Luna Llena', label: 'Agua de la Fuente Central', tags: 'flow', hasCodePlaceholder: false, description: 'Agua animada en el centro de la Plaza Central.' },
  { key: 'vfx_hojas_dia', kind: 'vfx', category: 'Escenario de Día / Luna Llena', label: 'Pétalos / Hojas de Día', tags: 'drift', hasCodePlaceholder: false, description: 'Ambiente diurno en Amanecer y Reunión de Plaza (hoy con partículas de motor).' },
  { key: 'vfx_luna_llena_polvo', kind: 'vfx', category: 'Escenario de Día / Luna Llena', label: 'Polvo plateado de Luna Llena', tags: 'shimmer', hasCodePlaceholder: false, description: 'Efecto exclusivo de Noches 3, 6, 9... (hoy acompañado de tinte plateado lunar).' },
];

export const IMPLEMENTED_OVERVIEW_SECTIONS: Array<{
  title: string;
  status: string;
  items: string[];
}> = [
  {
    title: 'Ciclo Completo de Partida y Fases',
    status: 'Implementado y testeado',
    items: [
      'Máquina de estados completa: LOBBY -> DUSK (Anochecer) -> NIGHT (Exploración a oscuras) -> DAWN (Corte a negro 1 s + caminata automática a la Plaza) -> DAY_MEETING (Debate, poderes de día y votación) -> GAME_OVER.',
      'Luna Llena automática cada 3 noches (Noches 3, 6, 9...) con tinte plateado lunar y habilidad especial del Lobizón Alfa.',
      'Anti-grupo 1.1 (spawns nocturnos separados en 16 puntos) y Anti-grupo 1.2 (recados nocturnos del Pueblo con brújula y penalización si no se cumple el cupo).',
      'Flag de modo de juego preparado para futuro Modo Presencial ("Dios") además del Modo Clásico LAN.',
    ],
  },
  {
    title: 'Mapa de San Jaime, Iluminación y Ambiente',
    status: 'Implementado con placeholders automáticos',
    items: [
      'Mapa jugable respetando las 7 capas Tiled obligatorias (suelo, objetos_bajos, colisiones, objetos_altos, techos, zonas, spawns) y las 10 zonas oficiales.',
      'Techos transparentes al 15% al entrar a cualquier edificio, acceso físico exclusivo del Comisario a la Comisaría y entradas de edificios marcadas con faroles, umbral dorado y cartel direccional.',
      'Iluminación nocturna en coordenadas de mundo (alineada al píxel con el personaje en cualquier zoom/pantalla), cámara siempre centrada, halos titilantes en faroles, píxeles de bichos alrededor de faroles, luciérnagas y pétalos de día.',
      'Carga automática desde /public/assets: apenas PC 2 exporte sprites Aseprite o el mapa san_jaime.json, reemplazan los placeholders sin tocar código.',
    ],
  },
  {
    title: 'Red LAN, Mobile PWA y Audio',
    status: 'Implementado y verificado',
    items: [
      'Servidor Node.js + WebSockets (npm run lan) que sirve el juego en la IP local para PC y celulares en el mismo Wi-Fi (hasta 15 jugadores, salas de 4 letras).',
      'Arquitectura en estrella desacoplada (INetworkTransport): el Host corre la simulación a 20 ticks/s y envía snapshots filtrados por jugador (sin filtrar chats privados ni roles secretos). Stubs listos para PeerJS Online y Supabase offline-safe.',
      'Joystick virtual táctil, botones >= 44 px, Wake Lock API y Fullscreen con fallbacks seguros para HTTP/iOS, manifest.json standalone y sintetizador Web Audio offline (silbido del Pombero en DUSK, campana de amanecer, zarpazos, agua bendita, ritual).',
    ],
  },
  {
    title: 'Entorno de Pruebas, IA de Bots y Modo Espectador',
    status: 'Implementado y verificado (8/8 suites)',
    items: [
      'Entorno de Pruebas (Sandbox) en 1 clic con los 11 roles activos: cambio de rol en vivo, teletransporte a zonas, traer bots, revivir a todos, limpiar Umbanda, alternar Luna Llena/niebla y volver al Inicio.',
      'IA de bots realista con línea de visión real (bloqueada por paredes), 8 s de gracia inicial, evasión de esquinas, velocidad humana, retirada de Lobizones tras golpear y 3 modos en Sandbox (No me atacan / Realistas / Quietos).',
      'Modo Espectador completo al morir: seguir jugadores vivos (Anterior/Siguiente con auto-salto), cámara libre fantasma por todo el mapa y Chat de Fantasmas privado.',
    ],
  },
  {
    title: 'Pendiente de Arte (PC 2) y Futuras Iteraciones',
    status: 'Documentado en SPEC_ARTE_PC2.md',
    items: [
      'Prioridad 1: Exportar los 14 sprites de personajes y los VFX de habilidades en Aseprite.',
      'Prioridad 2: Tilesets/spritesheets reutilizables del pueblo, los 6 nuevos tipos de edificios (Almacén, Salita, Escuela, Estación de Tren, Club Social, Galpón) y sprites de ambiente.',
      'Prioridad 3 (anotado, sin aplicar en código aún): Sprites de menú principal, fondos de transición (Anochecer/Luna Llena/Amanecer/Victoria), recuadros de chat y botones 9-slice.',
    ],
  },
];
