import { useEffect, useRef, useState } from 'react';
import {
  ASSET_PATHS,
  type CharAnimTag,
  type CharSpriteKey,
  type VfxSpriteKey,
} from '../shared/contract.ts';
import type { RoleId } from '../shared/types.ts';
import { ALL_ROLE_IDS, ROLE_DEFINITIONS } from '../game/roles/index.ts';
import {
  AMBIENT_AND_CIVILIANS_AUDIT,
  IMPLEMENTED_OVERVIEW_SECTIONS,
  ROLE_INSPECTOR_SPECS,
  type RoleActionSpec,
} from '../game/roles/inspectorCatalog.ts';

interface RoleInspectorModalProps {
  onClose: () => void;
  initialRole?: RoleId;
}

interface AsepriteFrameRect {
  frame: { x: number; y: number; w: number; h: number };
  spriteSourceSize?: { x: number; y: number; w: number; h: number };
  sourceSize?: { w: number; h: number };
  duration?: number;
}

interface AsepriteSheetData {
  frames?: AsepriteFrameRect[];
  meta?: {
    frameTags?: Array<{ name: string; from: number; to: number }>;
  };
}

interface LoadedOfficialAsset {
  key: string;
  status: 'official' | 'missing';
  image?: HTMLImageElement;
  data?: AsepriteSheetData;
}

const CHAR_PREVIEW_STYLE: Record<CharSpriteKey, { color: string; accent: string; code: string }> = {
  char_aldeano_01: { color: '#9c7858', accent: '#e7d6be', code: 'A1' },
  char_aldeano_02: { color: '#7e6c56', accent: '#d9c4a3', code: 'A2' },
  char_aldeano_03: { color: '#8f5f4c', accent: '#e8d0b8', code: 'A3' },
  char_aldeano_04: { color: '#6b7556', accent: '#dce2c8', code: 'A4' },
  char_lobizon: { color: ROLE_DEFINITIONS.lobizon.placeholderColor, accent: ROLE_DEFINITIONS.lobizon.accentColor, code: 'LB' },
  char_lobizon_alfa: { color: ROLE_DEFINITIONS.lobizon_alfa.placeholderColor, accent: ROLE_DEFINITIONS.lobizon_alfa.accentColor, code: 'LA' },
  char_pombero: { color: ROLE_DEFINITIONS.pombero.placeholderColor, accent: ROLE_DEFINITIONS.pombero.accentColor, code: 'PM' },
  char_comisario: { color: ROLE_DEFINITIONS.comisario.placeholderColor, accent: ROLE_DEFINITIONS.comisario.accentColor, code: 'CM' },
  char_curandera: { color: ROLE_DEFINITIONS.curandera.placeholderColor, accent: ROLE_DEFINITIONS.curandera.accentColor, code: 'CU' },
  char_baqueano: { color: ROLE_DEFINITIONS.baqueano.placeholderColor, accent: ROLE_DEFINITIONS.baqueano.accentColor, code: 'BQ' },
  char_intendente: { color: ROLE_DEFINITIONS.intendente.placeholderColor, accent: ROLE_DEFINITIONS.intendente.accentColor, code: 'IN' },
  char_cura: { color: ROLE_DEFINITIONS.cura.placeholderColor, accent: ROLE_DEFINITIONS.cura.accentColor, code: 'CR' },
  char_primo_juan: { color: ROLE_DEFINITIONS.primo_juan.placeholderColor, accent: ROLE_DEFINITIONS.primo_juan.accentColor, code: 'PJ' },
  char_lider_umbanda: { color: ROLE_DEFINITIONS.lider_umbanda.placeholderColor, accent: ROLE_DEFINITIONS.lider_umbanda.accentColor, code: 'LU' },
};

const BASIC_CHAR_ACTIONS: Array<{ id: string; label: string; anim: CharAnimTag; flipX?: boolean }> = [
  { id: 'idle', label: 'Reposo (idle)', anim: 'idle' },
  { id: 'walk_down', label: 'Abajo', anim: 'walk_down' },
  { id: 'walk_up', label: 'Arriba', anim: 'walk_up' },
  { id: 'walk_side', label: 'Derecha', anim: 'walk_side' },
  { id: 'walk_left', label: 'Izquierda (flipX)', anim: 'walk_side', flipX: true },
  { id: 'dead', label: 'Caído (dead)', anim: 'dead' },
];

async function probeOfficialAseprite(
  key: string,
  imgUrl: string,
  jsonUrl: string,
): Promise<LoadedOfficialAsset> {
  try {
    const jsonRes = await fetch(jsonUrl, { cache: 'no-store' });
    const ct = jsonRes.headers.get('content-type') ?? '';
    if (!jsonRes.ok || ct.includes('text/html')) {
      return { key, status: 'missing' };
    }
    const data = (await jsonRes.json()) as AsepriteSheetData;

    const imgRes = await fetch(imgUrl, { cache: 'no-store' });
    const imgCt = imgRes.headers.get('content-type') ?? '';
    if (!imgRes.ok || imgCt.includes('text/html')) {
      return { key, status: 'missing' };
    }
    const blob = await imgRes.blob();
    const objectUrl = URL.createObjectURL(blob);
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(el);
      };
      el.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Image decode failed'));
      };
      el.src = objectUrl;
    });
    return { key, status: 'official', image, data };
  } catch {
    return { key, status: 'missing' };
  }
}

function drawPlaceholderChar(
  ctx: CanvasRenderingContext2D,
  key: CharSpriteKey,
  anim: CharAnimTag,
  tick: number,
  flipX: boolean,
): void {
  const spec = CHAR_PREVIEW_STYLE[key];
  ctx.save();
  ctx.translate(48, 48);
  ctx.scale(flipX ? -2.2 : 2.2, 2.2);
  ctx.translate(-16, -16);

  const isDead = anim === 'dead';
  const step = anim === 'idle' ? tick % 2 : tick % 4;
  const bob = anim === 'idle' ? (step === 1 ? 1 : 0) : step % 2 === 1 ? -1 : 0;

  ctx.fillStyle = 'rgba(26, 26, 46, 0.45)';
  ctx.beginPath();
  ctx.ellipse(16, 29, isDead ? 11 : 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isDead) {
    ctx.fillStyle = '#241b18';
    ctx.fillRect(4, 21, 24, 9);
    ctx.fillStyle = spec.color;
    ctx.fillRect(5, 22, 22, 7);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(6, 23, 6, 5);
    ctx.restore();
    return;
  }

  const leftFootY = anim !== 'idle' && step === 1 ? 26 : 27;
  const rightFootY = anim !== 'idle' && step === 3 ? 26 : 27;
  ctx.fillStyle = '#231b17';
  ctx.fillRect(11, leftFootY, 4, 3);
  ctx.fillRect(17, rightFootY, 4, 3);

  ctx.fillStyle = '#221a16';
  ctx.fillRect(8, 12 + bob, 16, 15);
  ctx.fillStyle = spec.color;
  ctx.fillRect(9, 13 + bob, 14, 13);
  ctx.fillStyle = spec.accent;
  ctx.fillRect(9, 13 + bob, 14, 3);

  ctx.fillStyle = '#221a16';
  ctx.fillRect(10, 3 + bob, 12, 10);
  ctx.fillStyle = '#e7c5a1';
  ctx.fillRect(11, 4 + bob, 10, 8);

  ctx.fillStyle = '#2a1f1c';
  if (anim === 'walk_up') {
    ctx.fillRect(11, 4 + bob, 10, 6);
  } else if (anim === 'walk_side') {
    ctx.fillRect(17, 7 + bob, 2, 2);
  } else {
    ctx.fillRect(13, 7 + bob, 2, 2);
    ctx.fillRect(17, 7 + bob, 2, 2);
  }

  ctx.fillStyle = '#fff9ef';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.code, 16, 21 + bob);
  ctx.restore();
}

function drawPlaceholderCoreVfx(
  ctx: CanvasRenderingContext2D,
  vfxKey: VfxSpriteKey,
  vfxAnim: string,
  tick: number,
): boolean {
  ctx.save();
  ctx.translate(48, 48);
  ctx.scale(2.0, 2.0);
  ctx.translate(-16, -16);

  if (vfxKey === 'vfx_huellas') {
    ctx.fillStyle = 'rgba(165, 45, 45, 0.9)';
    ctx.fillRect(5, 22, 5, 7);
    ctx.fillRect(21, 24, 5, 7);
    ctx.restore();
    return true;
  }

  if (vfxKey === 'vfx_aura_curandera') {
    const f = tick % 4;
    ctx.strokeStyle = f % 2 === 0 ? '#80ed99' : '#e9c46a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(16, 16, 12 + (f % 2) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c7f9cc';
    ctx.fillRect(6 + f * 5, 5, 3, 3);
    ctx.fillRect(23 - f * 4, 24, 3, 3);
    ctx.restore();
    return true;
  }

  if (vfxKey === 'vfx_agua_bendita') {
    const f = tick % 5;
    const r = 5 + f * 3;
    ctx.strokeStyle = `rgba(142, 202, 230, ${1 - f * 0.16})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(16, 16, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return true;
  }

  if (vfxKey === 'vfx_ritual_umbanda') {
    ctx.restore();
    ctx.save();
    ctx.translate(48, 48);
    ctx.scale(1.6, 1.6);
    ctx.translate(-24, -24);
    const isProgress = vfxAnim === 'ritual_progress';
    const isComplete = vfxAnim === 'ritual_complete';
    if (isComplete) {
      ctx.fillStyle = tick % 2 === 0 ? 'rgba(64, 196, 115, 0.35)' : 'rgba(82, 224, 138, 0.52)';
      ctx.beginPath();
      ctx.arc(24, 24, 21, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = isComplete ? '#52b788' : '#8a7267';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(24, 24, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c88d83';
    ctx.fillRect(17, 17, 14, 12);
    ctx.fillStyle = '#e5b2a8';
    ctx.fillRect(20, 23, 8, 5);
    const candles = [[10, 12], [38, 12], [8, 34], [40, 34], [24, 41]];
    candles.forEach(([cx, cy], ci) => {
      ctx.fillStyle = '#a4161a';
      ctx.fillRect(cx - 2, cy - 3, 4, 7);
      const lit = isComplete || (isProgress && (tick + ci) % 2 === 0);
      if (lit) {
        ctx.fillStyle = isComplete ? '#74f29e' : '#ffba08';
        ctx.fillRect(cx - 1, cy - 6, 2, 3);
      }
    });
    ctx.restore();
    return true;
  }

  ctx.restore();
  return false;
}

function drawOfficialAsepriteFrame(
  ctx: CanvasRenderingContext2D,
  asset: LoadedOfficialAsset,
  tagName: string,
  tick: number,
  flipX: boolean,
  scale: number,
): boolean {
  if (asset.status !== 'official' || !asset.image || !asset.data?.frames?.length) return false;
  const tag = asset.data.meta?.frameTags?.find((t) => t.name === tagName);
  const from = tag ? tag.from : 0;
  const to = tag ? tag.to : asset.data.frames.length - 1;
  const count = Math.max(1, to - from + 1);
  const frameObj = asset.data.frames[from + (tick % count)] ?? asset.data.frames[0];
  if (!frameObj) return false;
  const { x, y, w, h } = frameObj.frame;
  const srcW = frameObj.sourceSize?.w ?? w;
  const srcH = frameObj.sourceSize?.h ?? h;
  const offX = frameObj.spriteSourceSize?.x ?? 0;
  const offY = frameObj.spriteSourceSize?.y ?? 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(48, 48);
  ctx.scale(flipX ? -scale : scale, scale);
  ctx.drawImage(asset.image, x, y, w, h, -srcW / 2 + offX, -srcH / 2 + offY, w, h);
  ctx.restore();
  return true;
}

export function RoleInspectorModal({ onClose, initialRole }: RoleInspectorModalProps) {
  const [activeTab, setActiveTab] = useState<'roles' | 'ambient' | 'overview'>('roles');
  const [selectedRole, setSelectedRole] = useState<RoleId>(initialRole ?? 'lobizon');
  const [selectedActionId, setSelectedActionId] = useState<string>('idle');
  const [assetsMap, setAssetsMap] = useState<Record<string, LoadedOfficialAsset>>({});
  const [probing, setProbing] = useState(true);
  const [animTick, setAnimTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Animation clock for crisp sprite playback inside preview canvas
  useEffect(() => {
    const timer = window.setInterval(() => {
      setAnimTick((t) => t + 1);
    }, 220);
    return () => window.clearInterval(timer);
  }, []);

  // Probe real PC 2 assets from /public/assets on open
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setProbing(true);
      const uniqueKeys = new Map<string, { kind: 'char' | 'vfx' }>();
      for (const spec of Object.values(ROLE_INSPECTOR_SPECS)) {
        for (const s of spec.sprites) uniqueKeys.set(s.key, { kind: s.kind });
      }
      for (const a of AMBIENT_AND_CIVILIANS_AUDIT) {
        uniqueKeys.set(a.key, { kind: a.kind });
      }

      const entries = await Promise.all(
        Array.from(uniqueKeys.entries()).map(([key, info]) => {
          const img =
            info.kind === 'char'
              ? ASSET_PATHS.charImage(key as CharSpriteKey)
              : ASSET_PATHS.vfxImage(key as VfxSpriteKey);
          const data =
            info.kind === 'char'
              ? ASSET_PATHS.charData(key as CharSpriteKey)
              : ASSET_PATHS.vfxData(key as VfxSpriteKey);
          return probeOfficialAseprite(key, img, data);
        }),
      );

      if (!cancelled) {
        const next: Record<string, LoadedOfficialAsset> = {};
        for (const item of entries) next[item.key] = item;
        setAssetsMap(next);
        setProbing(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  const roleDef = ROLE_DEFINITIONS[selectedRole];
  const roleSpec = ROLE_INSPECTOR_SPECS[selectedRole];

  // Resolve current preview action (either basic walk/idle or role-specific skill action)
  const basicAction = BASIC_CHAR_ACTIONS.find((a) => a.id === selectedActionId);
  const roleAction: RoleActionSpec | undefined = roleSpec.actions.find((a) => a.id === selectedActionId);

  const previewCharKey: CharSpriteKey = roleAction?.charKeyOverride ?? roleDef.nightSkinKey;
  const previewCharAnim: CharAnimTag = roleAction?.charAnim ?? basicAction?.anim ?? 'idle';
  const previewFlipX = Boolean(roleAction?.flipX ?? basicAction?.flipX);
  const previewVfxKey = roleAction?.vfxKey;
  const previewVfxAnim = roleAction?.vfxAnim ?? '';

  const charOfficial = assetsMap[previewCharKey];
  const vfxOfficial = previewVfxKey ? assetsMap[previewVfxKey] : undefined;
  const vfxSpecEntry = previewVfxKey
    ? roleSpec.sprites.find((s) => s.key === previewVfxKey)
    : undefined;
  const vfxIsMissingArt = Boolean(
    previewVfxKey && vfxOfficial?.status !== 'official' && !vfxSpecEntry?.hasCodePlaceholder,
  );

  // Draw live sprite preview canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 96, 96);

    // Subtle ground stage disc
    ctx.fillStyle = '#25201a';
    ctx.fillRect(0, 0, 96, 96);
    ctx.fillStyle = '#332b23';
    ctx.beginPath();
    ctx.ellipse(48, 72, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground VFX (footprints / ritual altar) behind character
    const drawVfx = () => {
      if (!previewVfxKey) return;
      if (vfxOfficial && drawOfficialAsepriteFrame(ctx, vfxOfficial, previewVfxAnim, animTick, false, 2.0)) {
        return;
      }
      drawPlaceholderCoreVfx(ctx, previewVfxKey, previewVfxAnim, animTick);
    };

    const isGroundVfx = previewVfxKey === 'vfx_huellas' || previewVfxKey === 'vfx_ritual_umbanda';
    if (isGroundVfx) drawVfx();

    // Draw character (official PC 2 Aseprite sheet if exported, else Beta 1 placeholder)
    const drewOfficialChar =
      charOfficial &&
      drawOfficialAsepriteFrame(ctx, charOfficial, previewCharAnim, animTick, previewFlipX, 2.2);
    if (!drewOfficialChar) {
      drawPlaceholderChar(ctx, previewCharKey, previewCharAnim, animTick, previewFlipX);
    }

    if (!isGroundVfx) drawVfx();
  }, [
    animTick,
    charOfficial,
    vfxOfficial,
    previewCharKey,
    previewCharAnim,
    previewFlipX,
    previewVfxKey,
    previewVfxAnim,
  ]);

  const totalTrackedSprites = Object.keys(assetsMap).length;
  const officialSpritesCount = Object.values(assetsMap).filter((a) => a.status === 'official').length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Inspector de Roles, Sprites y Estado del Proyecto"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-5"
    >
      <div className="flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-lg border border-[#5c4b3b] bg-[#1c1814] text-[#f3ead8] shadow-2xl">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3d3228] bg-[#241e18] px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#d4976a]">
              Revisión visual y técnica · {probing ? 'Escaneando /public/assets...' : `${officialSpritesCount}/${totalTrackedSprites} sprites oficiales de PC 2 cargados`}
            </p>
            <h2 className="font-display text-xl font-bold text-[#f7efe0]">
              Inspector de Roles, Sprites y Especificaciones
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-[#4a3d32] bg-[#181512] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('roles')}
                className={`min-h-10 rounded px-3 font-semibold ${
                  activeTab === 'roles' ? 'bg-[#b85a32] text-white' : 'text-[#cbbca6] hover:text-white'
                }`}
              >
                11 Roles y Acciones
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ambient')}
                className={`min-h-10 rounded px-3 font-semibold ${
                  activeTab === 'ambient' ? 'bg-[#b85a32] text-white' : 'text-[#cbbca6] hover:text-white'
                }`}
              >
                Civiles y Ambiente
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`min-h-10 rounded px-3 font-semibold ${
                  activeTab === 'overview' ? 'bg-[#b85a32] text-white' : 'text-[#cbbca6] hover:text-white'
                }`}
              >
                Todo lo Implementado
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-md border border-[#544538] bg-[#2a231c] px-3.5 text-xs font-semibold text-[#f3ead8] hover:bg-[#382e25]"
            >
              Cerrar
            </button>
          </div>
        </header>

        {/* TAB 1: 11 ROLES */}
        {activeTab === 'roles' && (
          <div className="grid min-h-0 flex-1 md:grid-cols-12">
            {/* Left Role Selector */}
            <nav
              aria-label="Lista de roles"
              className="flex gap-1.5 overflow-x-auto border-b border-[#3d3228] bg-[#181512] p-3 md:col-span-3 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r"
            >
              {(['LOBIZONES', 'PUEBLO', 'INDEPENDIENTES'] as const).map((faction) => (
                <div key={faction} className="flex gap-1.5 md:flex-col md:gap-1">
                  <p className="hidden px-2 pt-2 text-[10px] font-bold uppercase tracking-wider text-[#b5a48d] md:block">
                    {faction}
                  </p>
                  {ALL_ROLE_IDS.filter((id) => ROLE_DEFINITIONS[id].faction === faction).map((id) => {
                    const def = ROLE_DEFINITIONS[id];
                    const selected = id === selectedRole;
                    const hasOfficial = assetsMap[def.nightSkinKey]?.status === 'official';
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setSelectedRole(id);
                          setSelectedActionId('idle');
                        }}
                        className={`flex min-h-11 shrink-0 items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-[#e6b85c] bg-[#30261b] text-[#fff6e0]'
                            : 'border-[#332a22] bg-[#201b16] text-[#cbbca6] hover:bg-[#2a231c]'
                        }`}
                      >
                        <span>{def.name}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] ${
                            hasOfficial
                              ? 'bg-[#1a3d2b] text-[#7ee787]'
                              : 'bg-[#362c22] text-[#d4976a]'
                          }`}
                        >
                          {hasOfficial ? 'PC2' : 'Temp'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            {/* Right Role Detail + Animated Preview */}
            <section className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-5 md:col-span-9">
              {/* Top Role Identity + Live Animated Stage */}
              <div className="grid gap-4 lg:grid-cols-12">
                {/* Preview Canvas */}
                <div className="flex flex-col items-center gap-3 rounded-lg border border-[#45392e] bg-[#221d18] p-4 lg:col-span-5">
                  <div className="relative flex items-center justify-center rounded-md border border-[#544538] bg-[#181512] p-3">
                    <canvas
                      ref={canvasRef}
                      width={96}
                      height={96}
                      className="h-36 w-36"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <span
                      className={`absolute left-2 top-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        charOfficial?.status === 'official'
                          ? 'bg-[#1a3d2b] text-[#7ee787]'
                          : 'bg-[#3b2d1d] text-[#f2cc8f]'
                      }`}
                    >
                      {charOfficial?.status === 'official' ? 'Arte oficial PC 2' : 'Placeholder Beta 1'}
                    </span>
                  </div>

                  {vfxIsMissingArt && previewVfxKey && (
                    <div className="w-full rounded border border-[#9c6f2f] bg-[#2e2212] px-3 py-2 text-center text-[11px] text-[#fce7c1]">
                      <strong>Todavía falta el sprite VFX:</strong>{' '}
                      <code className="font-mono">{previewVfxKey}.png/.json</code> (la mecánica ya funciona en el juego).
                    </div>
                  )}

                  <div className="w-full space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#b5a48d]">
                      Vistas de animación base
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {BASIC_CHAR_ACTIONS.map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => setSelectedActionId(act.id)}
                          className={`min-h-9 rounded border px-2.5 text-[11px] font-medium ${
                            selectedActionId === act.id
                              ? 'border-[#e6b85c] bg-[#3d301e] text-white'
                              : 'border-[#45392e] bg-[#181512] text-[#cbbca6] hover:bg-[#2a231c]'
                          }`}
                        >
                          {act.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Role Description & Action Details */}
                <div className="flex flex-col gap-3 lg:col-span-7">
                  <div className="rounded-lg border border-[#45392e] bg-[#221d18] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-2xl font-bold text-[#f7efe0]">{roleDef.name}</h3>
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <span className="rounded border border-[#544538] bg-[#181512] px-2 py-0.5 font-semibold text-[#d4976a]">
                          {roleDef.faction}
                        </span>
                        <span className="rounded border border-[#544538] bg-[#181512] px-2 py-0.5 font-mono text-[#e5d8c3]">
                          Aura: {roleDef.aura}
                        </span>
                        <span className="rounded border border-[#544538] bg-[#181512] px-2 py-0.5 font-mono text-[#cbbca6]">
                          Visión: {roleDef.visionRadius} px
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#e5d8c3]">{roleDef.description}</p>
                    <p className="mt-2 text-xs text-[#cbbca6]">
                      <strong className="text-[#f3ead8]">Condición de victoria:</strong> {roleDef.winCondition}
                    </p>
                  </div>

                  {/* Interactive Role Abilities / Actions */}
                  <div className="rounded-lg border border-[#45392e] bg-[#221d18] p-4">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#e6b85c]">
                      Probar acciones y habilidades de {roleDef.name}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {roleSpec.actions.map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => setSelectedActionId(act.id)}
                          className={`min-h-10 rounded-md border px-3 py-1.5 text-xs font-semibold ${
                            selectedActionId === act.id
                              ? 'border-[#e6b85c] bg-[#b85a32] text-white'
                              : 'border-[#544538] bg-[#181512] text-[#f3ead8] hover:bg-[#2c251e]'
                          }`}
                        >
                          [{act.phase}] {act.label}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 rounded border border-[#3a3027] bg-[#181512] p-3 text-xs leading-relaxed">
                      {roleAction ? (
                        <>
                          <p className="font-semibold text-[#f3ead8]">
                            Qué hace esta acción: <span className="font-normal text-[#e5d8c3]">{roleAction.whatItDoes}</span>
                          </p>
                          {roleAction.missingNote && (
                            <p className="mt-1.5 text-[#f2cc8f]">
                              <strong>Falta / Pendiente:</strong> {roleAction.missingNote}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-[#cbbca6]">
                          Mostrando animación base <code className="font-mono text-[#f3ead8]">{previewCharAnim}</code> de{' '}
                          <code className="font-mono text-[#f3ead8]">{previewCharKey}</code>. Selecciona una habilidad arriba para ver qué hace y qué VFX utiliza.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sprites Audit Table for this Role */}
              <div className="rounded-lg border border-[#45392e] bg-[#221d18] p-4">
                <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#d4976a]">
                  Sprites que usa {roleDef.name} (estado actual)
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#3a3027] text-[#b5a48d]">
                      <tr>
                        <th className="py-2 pr-3">Key / Archivo</th>
                        <th className="py-2 pr-3">Uso</th>
                        <th className="py-2 pr-3">Frame Tags</th>
                        <th className="py-2">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2f2720]">
                      {roleSpec.sprites.map((s) => {
                        const isOfficial = assetsMap[s.key]?.status === 'official';
                        return (
                          <tr key={s.key}>
                            <td className="py-2 pr-3 font-mono text-[#f3ead8]">{s.key}</td>
                            <td className="py-2 pr-3 text-[#cbbca6]">{s.usage}</td>
                            <td className="py-2 pr-3 font-mono text-[11px] text-[#a89882]">{s.tags}</td>
                            <td className="py-2">
                              {isOfficial ? (
                                <span className="rounded bg-[#1a3d2b] px-2 py-0.5 font-semibold text-[#7ee787]">
                                  Arte oficial PC 2
                                </span>
                              ) : s.hasCodePlaceholder ? (
                                <span className="rounded bg-[#3b2d1d] px-2 py-0.5 font-semibold text-[#f2cc8f]">
                                  Placeholder activo (falta arte PC 2)
                                </span>
                              ) : (
                                <span className="rounded bg-[#4a1c1c] px-2 py-0.5 font-semibold text-[#ffb8b8]">
                                  Falta sprite (pendiente PC 2)
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Implemented vs Pending lists for this role */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-[#345440] bg-[#17241c] p-4">
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#7ee787]">
                    Ya implementado en código
                  </h4>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#daf5e4]">
                    {roleSpec.implementedSummary.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-[#6e522a] bg-[#261e13] p-4">
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#f2cc8f]">
                    Qué falta todavía para este rol
                  </h4>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#f7e5c6]">
                    {roleSpec.missingOrPending.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: CIVILES Y AMBIENTE */}
        {activeTab === 'ambient' && (
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <p className="text-sm text-[#cbbca6]">
              Estado en vivo de los sprites civiles, luces, bichitos nocturnos, escenario de día y efectos de Luna Llena definidos en <code className="font-mono text-[#f3ead8]">SPEC_ARTE_PC2.md</code>.
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {AMBIENT_AND_CIVILIANS_AUDIT.map((item) => {
                const isOfficial = assetsMap[item.key]?.status === 'official';
                return (
                  <div
                    key={item.key}
                    className="flex flex-col justify-between rounded-lg border border-[#45392e] bg-[#231e19] p-3.5 text-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-[#f3ead8]">{item.label}</span>
                        <span className="shrink-0 text-[10px] text-[#b5a48d]">{item.category}</span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-[#d4976a]">{item.key}</p>
                      <p className="mt-1.5 leading-relaxed text-[#cbbca6]">{item.description}</p>
                      <p className="mt-1.5 font-mono text-[10px] text-[#8f7f6d]">Tags: {item.tags}</p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-[#342b23]">
                      {isOfficial ? (
                        <span className="rounded bg-[#1a3d2b] px-2 py-0.5 font-semibold text-[#7ee787]">
                          Arte oficial PC 2 cargado
                        </span>
                      ) : item.hasCodePlaceholder ? (
                        <span className="rounded bg-[#3b2d1d] px-2 py-0.5 font-semibold text-[#f2cc8f]">
                          Placeholder activo (falta PC 2)
                        </span>
                      ) : (
                        <span className="rounded bg-[#4a1c1c] px-2 py-0.5 font-semibold text-[#ffb8b8]">
                          Falta sprite (conectado al motor)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: ESPECIFICACION COMPLETA PARA HUMANOS */}
        {activeTab === 'overview' && (
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <div className="rounded-lg border border-[#5c4b3b] bg-[#241e18] p-4">
              <h3 className="font-display text-lg font-bold text-[#f7efe0]">
                Resumen general de Town of San Jaime (Beta 1 LAN)
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#cbbca6]">
                Aquí tenés el detalle completo en lenguaje claro de todo lo que ya está funcionando hoy en el juego, qué se verificó con pruebas automáticas y qué queda pendiente del lado de arte (PC 2) y futuras etapas.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {IMPLEMENTED_OVERVIEW_SECTIONS.map((sec) => (
                <section
                  key={sec.title}
                  className="rounded-lg border border-[#45392e] bg-[#221d18] p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#342b23] pb-2">
                    <h4 className="font-display text-base font-bold text-[#f3ead8]">{sec.title}</h4>
                    <span className="rounded bg-[#2f261d] px-2 py-0.5 text-[11px] font-semibold text-[#e6b85c]">
                      {sec.status}
                    </span>
                  </div>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#d9ccb8]">
                    {sec.items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
