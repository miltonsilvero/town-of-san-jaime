import assert from 'node:assert/strict';
import { MAP_LAYERS, MAP_LAYOUT_IDS, ZONE_IDS } from '../../../shared/contract.ts';
import {
  extractMapMetadata,
  getFallbackTiledMap,
  getZoneAtPoint,
  hasLineOfSight,
  isPointWalkable,
} from '../../../shared/mapData.ts';
import { GameSimulation } from '../GameSimulation.ts';
import type { RoleId } from '../../../shared/types.ts';

function assertMapContract(): void {
  for (const layoutId of MAP_LAYOUT_IDS) {
    const raw = getFallbackTiledMap(layoutId);
    assert.equal(raw.width, 72, `${layoutId}: width must be 72 tiles`);
    assert.equal(raw.height, 54, `${layoutId}: height must be 54 tiles`);

    const layerNames = raw.layers.map((l) => l.name);
    for (const required of Object.values(MAP_LAYERS)) {
      assert.ok(layerNames.includes(required), `${layoutId}: Missing required Tiled layer: ${required}`);
    }

    const meta = extractMapMetadata(raw);
    const foundZones = new Set(meta.zones.map((z) => z.zoneId));
    for (const z of ZONE_IDS) {
      assert.ok(foundZones.has(z), `${layoutId}: Missing required zone_id: ${z}`);
    }

    assert.ok(meta.nightSpawns.length >= 15, `${layoutId}: Need >=15 night_spawn, got ${meta.nightSpawns.length}`);
    assert.equal(meta.plazaGathers.length, 15, `${layoutId}: Need 15 plaza_gather, got ${meta.plazaGathers.length}`);
    assert.ok(meta.taskPoints.length >= 20, `${layoutId}: Need >=20 object-specific task_point, got ${meta.taskPoints.length}`);
    assert.ok(
      meta.taskPoints.every((t) => Boolean(t.taskId)),
      `${layoutId}: Every task_point must carry task_id`,
    );
    assert.equal(
      getZoneAtPoint(meta, meta.ritualAltar.x, meta.ritualAltar.y),
      'cementerio',
      `${layoutId}: ritual_altar must be inside cementerio`,
    );

    // Every night_spawn, plaza_gather, task_point, and ritual_altar must be walkable
    for (const sp of meta.nightSpawns) {
      assert.equal(isPointWalkable(meta, sp.x, sp.y, false, 9), true, `${layoutId}: Unwalkable night_spawn: ${sp.name}`);
    }
    for (const sp of meta.plazaGathers) {
      assert.equal(isPointWalkable(meta, sp.x, sp.y, false, 9), true, `${layoutId}: Unwalkable plaza_gather: ${sp.name}`);
    }
    for (const sp of meta.taskPoints) {
      assert.equal(isPointWalkable(meta, sp.x, sp.y, false, 9), true, `${layoutId}: Unwalkable task_point: ${sp.taskId}`);
    }
    assert.equal(
      isPointWalkable(meta, meta.ritualAltar.x, meta.ritualAltar.y, false, 9),
      true,
      `${layoutId}: Unwalkable ritual_altar`,
    );

    // Comisaria exclusive access check
    const comisaria = meta.zones.find((z) => z.zoneId === 'comisaria')!;
    const insideX = comisaria.x + 96;
    const insideY = comisaria.y + 160;
    assert.equal(isPointWalkable(meta, insideX, insideY, true), true, `${layoutId}: Comisario must enter comisaria`);
    assert.equal(isPointWalkable(meta, insideX, insideY, false), false, `${layoutId}: Non-Comisario blocked from comisaria`);
  }

  console.log('PASS [1/8]: All 3 Polus-style 72x54 maps verified (layers, 10 zones, walkable spawns, comisaria)');
}

function make11RoleSim(startFullMoon = false): {
  sim: GameSimulation;
  byRole: Record<RoleId, string>;
  now: { t: number };
} {
  const sim = new GameSimulation('TEST');
  const now = { t: Date.now() };
  const ids = Array.from({ length: 11 }, (_, i) => `p${i + 1}`);
  ids.forEach((id, i) => sim.addPlayer(id, `Jugador${i + 1}`, i === 0, false));
  sim.handleInput('p1', {
    type: 'UPDATE_SETTINGS',
    settings: { startWithFullMoon: startFullMoon },
  });
  sim.handleInput('p1', { type: 'START_GAME' });
  // Advance past DUSK into NIGHT
  sim.step(5000, (now.t += 5000));
  assert.equal(sim.getPhase(), 'NIGHT');

  const byRole = {} as Record<RoleId, string>;
  for (const id of ids) {
    const snap = sim.getSnapshotFor(id);
    if (snap.self.role) {
      byRole[snap.self.role] = id;
    }
  }

  // Verify all 11 unique roles were assigned in an 11-player match
  assert.equal(Object.keys(byRole).length, 11, 'All 11 Beta 1 roles must be present in 11-player match');
  return { sim, byRole, now };
}

function teleport(sim: GameSimulation, playerId: string, x: number, y: number): void {
  const internal = sim as unknown as {
    players: Map<string, { x: number; y: number }>;
  };
  const p = internal.players.get(playerId);
  if (p) {
    p.x = x;
    p.y = y;
  }
}

function assertWolvesCuranderaAndPrimo(): void {
  const { sim, byRole, now } = make11RoleSim(false);
  const lobizon = byRole.lobizon;
  const alfa = byRole.lobizon_alfa;
  const pombero = byRole.pombero;
  const curandera = byRole.curandera;
  const pueblerino = byRole.pueblerino;
  const primo = byRole.primo_juan;

  const originalHumanSkin = sim.getSnapshotFor(lobizon).players.find((p) => p.id === lobizon)!.civilianSkin;

  // 1. Wolf can transform from ANYWHERE (even far from any victim!)
  teleport(sim, lobizon, 150, 150);
  teleport(sim, pueblerino, 600, 460);
  sim.handleInput(lobizon, { type: 'WOLF_TRANSFORM' });
  sim.step(50, (now.t += 50));
  assert.equal(
    sim.getSnapshotFor(lobizon).self.wolfTransformed,
    true,
    'Lobizon must be able to transform from anywhere without being near a victim',
  );

  // 2. Pombero transforms too, but MUST NOT leave footprints (vfx_huellas only for lobizon & lobizon_alfa!)
  teleport(sim, pombero, 250, 150);
  sim.handleInput(pombero, { type: 'WOLF_TRANSFORM' });
  sim.step(50, (now.t += 50));
  const pomberoFootprints = sim
    .getSnapshotFor(pombero)
    .vfx.filter((v) => v.key === 'vfx_huellas' && Math.hypot(v.x - 250, v.y - 150) < 20);
  assert.equal(pomberoFootprints.length, 0, 'Pombero must NOT leave vfx_huellas');

  // Place players close together; test 10s warmup blocks premature attack!
  teleport(sim, curandera, 620, 460);
  teleport(sim, lobizon, 610, 460);
  teleport(sim, alfa, 605, 460);
  teleport(sim, primo, 630, 460);
  sim.handleInput(alfa, { type: 'WOLF_TRANSFORM' });

  // Attempt attack before 10s warmup -> must be ignored!
  sim.handleInput(lobizon, { type: 'WOLF_ATTACK', targetId: pueblerino });
  sim.step(50, (now.t += 50));
  assert.equal(
    sim.getSnapshotFor(lobizon).self.wolfStrikeUsedTonight,
    false,
    'Lobizon must NOT be able to strike before 10s warmup finishes',
  );

  // Advance 10.1s past warmup
  sim.step(10100, (now.t += 10100));

  // Curandera protects Pueblerino
  sim.handleInput(curandera, { type: 'CURANDERA_PROTECT', targetId: pueblerino });
  // Lobizon attacks protected Pueblerino -> blocked, aura VFX spawned, 1 strike consumed, stays transformed 5s more!
  sim.handleInput(lobizon, { type: 'WOLF_ATTACK', targetId: pueblerino });
  sim.step(50, (now.t += 50));

  const wolfSnap = sim.getSnapshotFor(lobizon);
  const victimView = wolfSnap.players.find((p) => p.id === pueblerino)!;
  const wolfView = wolfSnap.players.find((p) => p.id === lobizon)!;
  assert.equal(victimView.alive, true, 'Curandera yuyos must protect against Lobizon attack');
  assert.equal(wolfSnap.self.wolfStrikeUsedTonight, true, 'Lobizon strike is consumed (max 1 per night)');
  assert.equal(wolfView.isTransformedWolf, true, 'Lobizon must remain transformed for 5s after striking');
  assert.ok(
    wolfSnap.vfx.some((v) => v.key === 'vfx_aura_curandera'),
    'Curandera save must emit vfx_aura_curandera',
  );
  assert.ok(
    wolfSnap.vfx.some((v) => v.key === 'vfx_huellas'),
    'Lobizon must emit vfx_huellas',
  );

  // Advance 5.1s -> Lobizon reverts cleanly back to their EXACT SAME human skin!
  sim.step(5100, (now.t += 5100));
  const revertedView = sim.getSnapshotFor(lobizon).players.find((p) => p.id === lobizon)!;
  assert.equal(revertedView.isTransformedWolf, false, 'Lobizon must revert to human skin 5s after striking');
  assert.equal(revertedView.civilianSkin, originalHumanSkin, 'Human skin MUST stay identical for the same player');
  assert.equal(revertedView.spriteKey, originalHumanSkin, 'Reverted sprite must match permanent human skin');

  // Primo Juan immunity against Alfa (after Alfa's 10s warmup)
  sim.handleInput(alfa, { type: 'WOLF_ATTACK', targetId: primo });
  sim.step(50, (now.t += 50));
  assert.equal(
    sim.getSnapshotFor(primo).players.find((p) => p.id === primo)!.alive,
    true,
    'Primo Juan must be immune to Lobizon attacks',
  );

  // Primo Juan 1-hit kill on Pueblerino
  sim.handleInput(primo, { type: 'PRIMO_ATTACK', targetId: pueblerino });
  sim.step(50, (now.t += 50));
  assert.equal(
    sim.getSnapshotFor(primo).players.find((p) => p.id === pueblerino)!.alive,
    false,
    'Primo Juan melee attack must kill in 1 hit',
  );

  console.log('PASS [2/8]: Wolf transform anywhere (10s warmup/1 strike/5s revert), fixed human skin, Lobizon-only footprints, Curandera & Primo');
}

function assertAlfaFullMoonAndCoordinatedHits(): void {
  const { sim, byRole, now } = make11RoleSim(true);
  const alfa = byRole.lobizon_alfa;
  const baqueano = byRole.baqueano;

  const snapBefore = sim.getSnapshotFor(alfa);
  assert.equal(snapBefore.isFullMoon, true, 'Night 3 must be Full Moon');
  assert.equal(snapBefore.self.alfaFullMoonReady, true, 'Alfa must have Full Moon 1-hit kill ready');
  assert.equal(snapBefore.self.wolfHitsNeeded, 2, '3 wolves require Math.ceil(3/2)=2 coordinated hits');

  teleport(sim, alfa, 600, 460);
  teleport(sim, baqueano, 610, 460);
  sim.handleInput(alfa, { type: 'WOLF_TRANSFORM' });
  sim.step(10100, (now.t += 10100));
  sim.handleInput(alfa, { type: 'WOLF_ATTACK', targetId: baqueano, useFullMoonKill: true });
  sim.step(50, (now.t += 50));

  assert.equal(
    sim.getSnapshotFor(alfa).players.find((p) => p.id === baqueano)!.alive,
    false,
    'Alfa Full Moon power must kill solo in 1 strike',
  );

  console.log('PASS [3/8]: Coordinated wolf hit threshold + Alfa Full Moon solo kill');
}

function assertUmbandaPersistenceCuraAndChainDeath(): void {
  const { sim, byRole, now } = make11RoleSim(false);
  const lider = byRole.lider_umbanda;
  const cura = byRole.cura;
  const intendente = byRole.intendente;
  const pueblerino = byRole.pueblerino;
  const meta = sim.getMapMetadata();

  // Move Lider Umbanda to altar in cementerio
  teleport(sim, lider, meta.ritualAltar.x, meta.ritualAltar.y);
  sim.handleInput(lider, { type: 'UMBANDA_SELECT_TARGET', targetId: intendente });
  sim.handleInput(lider, { type: 'UMBANDA_HOLD', holding: true });

  // Hold for 4 seconds, then release
  for (let i = 0; i < 40; i++) sim.step(100, (now.t += 100));
  sim.handleInput(lider, { type: 'UMBANDA_HOLD', holding: false });
  sim.step(100, (now.t += 100));

  const midSnap = sim.getSnapshotFor(lider);
  assert.equal(midSnap.self.umbandaProgressMs, 4000, 'Umbanda ritual progress must NOT reset to 0 on release');

  // Resume holding for 6 more seconds -> reaches 10s and converts Intendente
  sim.handleInput(lider, { type: 'UMBANDA_HOLD', holding: true });
  for (let i = 0; i < 60; i++) sim.step(100, (now.t += 100));

  const doneSnap = sim.getSnapshotFor(lider);
  assert.equal(doneSnap.ritualAltar.state, 'ritual_complete', 'Altar must switch to ritual_complete at 10s');
  assert.equal(sim.getSnapshotFor(intendente).self.convertedByUmbanda, true, 'Intendente must be converted');
  assert.equal(
    sim.getSnapshotFor(intendente).players.find((p) => p.id === lider)!.knownRole,
    undefined,
    'Converted player must NOT know who Lider Umbanda is',
  );

  // Move Cura inside iglesia -> can pray for 2 targets -> de-converts Intendente, does NOT affect Lider
  const iglesia = meta.zones.find((z) => z.zoneId === 'iglesia')!;
  teleport(sim, cura, iglesia.x + 96, iglesia.y + 96);
  sim.step(50, (now.t += 50));
  assert.equal(sim.getSnapshotFor(cura).self.curaMaxPrayTargets, 2, 'Cura inside iglesia must get 2 prayer targets');
  sim.handleInput(cura, { type: 'CURA_PRAY', targetIds: [intendente, lider] });
  assert.equal(
    sim.getSnapshotFor(intendente).self.convertedByUmbanda,
    false,
    'Cura night prayer must de-convert Umbanda victim',
  );

  // Re-convert pueblerino directly to verify chain death when Lider Umbanda dies
  const internal = sim as unknown as {
    players: Map<string, { convertedByUmbanda: boolean }>;
  };
  internal.players.get(pueblerino)!.convertedByUmbanda = true;
  teleport(sim, byRole.primo_juan, meta.ritualAltar.x + 12, meta.ritualAltar.y);
  sim.handleInput(byRole.primo_juan, { type: 'PRIMO_ATTACK', targetId: lider });
  sim.step(50, (now.t += 50));

  const afterChain = sim.getSnapshotFor(pueblerino);
  assert.equal(afterChain.players.find((p) => p.id === lider)!.alive, false, 'Lider Umbanda died');
  assert.equal(
    afterChain.players.find((p) => p.id === pueblerino)!.alive,
    false,
    'All converted players must die when Lider Umbanda dies',
  );

  console.log('PASS [4/6]: Umbanda persistent 10s ritual, Cura iglesia x2 prayer, and chain death');
}

function assertComisarioPomberoBaqueanoIntendenteAndCuraDay(): void {
  const { sim, byRole, now } = make11RoleSim(false);
  const comisario = byRole.comisario;
  const pombero = byRole.pombero;
  const baqueano = byRole.baqueano;
  const intendente = byRole.intendente;
  const cura = byRole.cura;
  const lobizon = byRole.lobizon;
  const pueblerino = byRole.pueblerino;

  // Comisario jails pueblerino at night start
  sim.handleInput(comisario, { type: 'COMISARIO_JAIL', targetId: pueblerino });
  sim.handleInput(comisario, { type: 'CHAT', channel: 'JAIL', text: '¿Dónde estabas?' });
  assert.equal(sim.getSnapshotFor(pueblerino).players.find((p) => p.id === pueblerino)!.isJailed, true);
  assert.equal(sim.getSnapshotFor(pueblerino).chats.jail.length, 1, 'Prisoner must see private jail chat');
  assert.equal(sim.getSnapshotFor(lobizon).chats.jail.length, 0, 'Outsiders must NOT see jail chat');

  // Advance to DAY_MEETING (via Host skip night -> DAWN -> skip dawn -> DAY_MEETING)
  sim.handleInput('p1', { type: 'FORCE_NEXT_PHASE' });
  assert.equal(sim.getPhase(), 'DAWN');
  sim.handleInput('p1', { type: 'FORCE_NEXT_PHASE' });
  assert.equal(sim.getPhase(), 'DAY_MEETING');

  // Intendente reveals -> vote weight x2
  sim.handleInput(intendente, { type: 'INTENDENTE_REVEAL' });
  assert.equal(
    sim.getSnapshotFor(cura).players.find((p) => p.id === intendente)!.voteWeight,
    2,
    'Revealed Intendente vote must count x2',
  );

  // Pombero whistles at Intendente during DAY_MEETING
  sim.handleInput(pombero, { type: 'POMBERO_WHISTLE', targetId: intendente });

  // Cura throws holy water at Lobizon (Oscuridad) -> Lobizon dies, vfx_agua_bendita emitted
  sim.handleInput(cura, { type: 'CURA_HOLY_WATER', targetId: lobizon });
  const daySnap = sim.getSnapshotFor(cura);
  assert.equal(daySnap.players.find((p) => p.id === lobizon)!.alive, false, 'Holy water must kill Lobizon');
  assert.equal(daySnap.players.find((p) => p.id === cura)!.alive, true, 'Cura survives hitting Oscuridad');
  assert.ok(daySnap.vfx.some((v) => v.key === 'vfx_agua_bendita'), 'Holy water must spawn vfx_agua_bendita');

  // Advance to DUSK -> Pombero whistle sound must fire during DUSK!
  sim.handleInput('p1', { type: 'FORCE_NEXT_PHASE' });
  assert.equal(sim.getPhase(), 'DUSK');
  const duskSnap = sim.getSnapshotFor(intendente);
  assert.ok(
    duskSnap.soundCues.some((c) => c.sound === 'pombero_whistle'),
    'Pombero whistle sound must trigger during DUSK',
  );

  // Enter NIGHT 2 -> Baqueano tracks whistled Intendente for 5s -> must read aura MALA!
  sim.handleInput('p1', { type: 'FORCE_NEXT_PHASE' });
  assert.equal(sim.getPhase(), 'NIGHT');
  teleport(sim, baqueano, 600, 460);
  teleport(sim, intendente, 620, 460);
  for (let i = 0; i < 50; i++) sim.step(100, (now.t += 100));

  const baqSnap = sim.getSnapshotFor(baqueano);
  const intView = baqSnap.players.find((p) => p.id === intendente)!;
  assert.equal(
    intView.revealedAura,
    'MALA',
    'Whistled Intendente must appear with aura MALA to Baqueano after 5s tracking',
  );

  console.log('PASS [5/6]: Comisario jail chat, Intendente x2, Cura holy water, Pombero DUSK whistle + Baqueano 5s aura');
}

function assertNocturnalErrands(): void {
  const { sim, byRole, now } = make11RoleSim(false);
  const pueblerino = byRole.pueblerino;
  const snap = sim.getSnapshotFor(pueblerino);
  const task = snap.self.nightTask;
  assert.ok(task, 'Pueblo player must receive a nocturnal errand');

  // Verify rule: ALWAYS 3 buildings excluded from tasks each night & NO Pueblo player assigned inside them!
  assert.equal(snap.townTasks.excludedBuildings.length, 3, 'Must exclude exactly 3 buildings from tasks each night');
  const excludedSet = new Set(snap.townTasks.excludedBuildings);
  const puebloRoles: RoleId[] = ['pueblerino', 'comisario', 'curandera', 'baqueano', 'intendente', 'cura'];
  for (const r of puebloRoles) {
    const t = sim.getSnapshotFor(byRole[r]).self.nightTask;
    assert.ok(t, `Pueblo role ${r} must have 1 task assigned`);
    if (t.zoneId) {
      assert.equal(excludedSet.has(t.zoneId), false, `Task in excluded building ${t.zoneId} must not be assigned`);
    }
  }
  assert.equal(snap.townTasks.totalAssigned, 6, 'Task counter totalAssigned must match 6 alive Pueblo players');

  teleport(sim, pueblerino, task.x, task.y);
  sim.handleInput(pueblerino, { type: 'TASK_INTERACT', holding: true });
  for (let i = 0; i < 30; i++) sim.step(100, (now.t += 100));

  const after = sim.getSnapshotFor(pueblerino);
  assert.equal(after.self.nightTask?.completed, true, 'Holding near task_point must complete errand');
  assert.ok(after.townTasks.completed >= 1, 'Town completed errands counter must increment');

  // Also verify permanent human skin does NOT change across DAWN
  const skinBeforeDawn = after.players.find((p) => p.id === pueblerino)!.civilianSkin;
  sim.handleInput('p1', { type: 'FORCE_NEXT_PHASE' }); // DAWN
  sim.handleInput('p1', { type: 'FORCE_NEXT_PHASE' }); // DAY_MEETING
  const skinAfterDawn = sim.getSnapshotFor(pueblerino).players.find((p) => p.id === pueblerino)!.civilianSkin;
  assert.equal(skinAfterDawn, skinBeforeDawn, 'Human civilianSkin must remain identical after DAWN');

  console.log('PASS [6/8]: 20 specific tasks, 3 excluded buildings rule, task counter, and permanent human skin across DAWN');
}

function assertBotCombatAndKills(): void {
  const sim = new GameSimulation('BOTS');
  const now = { t: Date.now() };
  sim.addPlayer('host', 'Tester', true, false);
  sim.handleInput('host', { type: 'START_SANDBOX' });
  assert.equal(sim.getPhase(), 'NIGHT', 'START_SANDBOX should jump straight into playable NIGHT');
  assert.equal(sim.getPlayerIds().length, 11, 'START_SANDBOX must populate 11 actors covering all roles');

  // Verify line-of-sight blocks vision across solid building walls
  const meta = sim.getMapMetadata();
  const iglesia = meta.zones.find((z) => z.zoneId === 'iglesia')!;
  assert.equal(
    hasLineOfSight(meta, iglesia.x + 64, iglesia.y + 64, iglesia.x - 48, iglesia.y + 64),
    false,
    'Line of sight must be blocked by solid building walls',
  );

  // During first 7s grace period, nobody should be spawn-killed instantly!
  const initialAlive = sim.getSnapshotFor('host').roster.filter((r) => r.alive).length;
  for (let i = 0; i < 70; i++) {
    sim.step(100, (now.t += 100));
  }
  const afterGraceAlive = sim.getSnapshotFor('host').roster.filter((r) => r.alive).length;
  assert.equal(
    afterGraceAlive,
    initialAlive,
    'No bot kills should occur during the 8s night-start grace period',
  );

  // Over a realistic 70s night, bots organically encounter and kill each other while leaving Host alive in IGNORE_HOST
  for (let i = 0; i < 700; i++) {
    sim.step(100, (now.t += 100));
  }
  const snap = sim.getSnapshotFor('host');
  const afterAlive = snap.roster.filter((r) => r.alive).length;
  const hostAlive = snap.roster.find((r) => r.id === 'host')!.alive;
  assert.equal(hostAlive, true, 'In Sandbox IGNORE_HOST mode, evil bots must not kill the Host tester');
  assert.ok(
    afterAlive < initialAlive,
    `Realistic bots must still hunt & kill each other over a night (alive remained ${afterAlive}/${initialAlive})`,
  );

  const convertedCount = snap.roster.filter((r) => r.convertedByUmbanda).length;
  assert.ok(
    convertedCount <= 1,
    `Lider Umbanda must convert at most 1 player per night, got ${convertedCount}`,
  );

  // Verify SANDBOX_REVIVE_ALL revives all dead bots at once
  sim.handleInput('host', { type: 'SANDBOX_REVIVE_ALL' });
  const revivedAlive = sim.getSnapshotFor('host').roster.filter((r) => r.alive).length;
  assert.equal(revivedAlive, initialAlive, 'SANDBOX_REVIVE_ALL must revive every dead player');

  console.log(
    `PASS [7/8]: Realistic Bot AI (0 kills in 7s grace, ${initialAlive - afterAlive} organic kills in 70s, Umbanda <=1/night, Revive All OK)`,
  );
}

function assertSandboxSpectatorGhostChatAndRoster(): void {
  const sim = new GameSimulation('SBOX');
  const now = { t: Date.now() };
  sim.addPlayer('host', 'HostTester', true, false);
  sim.addPlayer('p2', 'VecinoReal', false, false);
  sim.handleInput('host', { type: 'START_SANDBOX' });

  // Alive non-wolf p2: map names hidden at night, BUT roster keeps real names for Cura/Umbanda/Comisario modals!
  sim.handleInput('host', { type: 'SANDBOX_SET_ROLE', targetId: 'p2', role: 'cura' });
  sim.step(50, (now.t += 50));
  const p2Snap = sim.getSnapshotFor('p2');
  assert.ok(p2Snap.roster.every((r) => r.name !== '???'), 'Roster must always preserve real player names');
  const otherSprite = p2Snap.players.find((p) => p.id === 'host')!;
  assert.equal(otherSprite.showName, false, 'Alive non-wolf must NOT see names over sprites at night');

  // Kill p2 -> enters Spectator mode: can see names/positions to spectate and send Ghost Chat invisible to alive players
  sim.handleInput('host', { type: 'SANDBOX_TOGGLE_ALIVE', targetId: 'p2' });
  sim.handleInput('p2', { type: 'CHAT', channel: 'GHOST', text: 'Espectando la noche' });

  const deadP2Snap = sim.getSnapshotFor('p2');
  assert.equal(deadP2Snap.players.find((p) => p.id === 'host')!.showName, true, 'Dead spectator can see names');
  assert.equal(deadP2Snap.chats.ghost.length, 1, 'Dead spectator receives Ghost Chat');

  // Verify alive bot/player cannot read Ghost Chat
  const aliveBotId = deadP2Snap.roster.find((r) => r.alive && r.isBot)!.id;
  assert.equal(sim.getSnapshotFor(aliveBotId).chats.ghost.length, 0, 'Alive players must NOT see Ghost Chat');

  // Verify Sandbox live role switch + teleport to iglesia
  sim.handleInput('host', { type: 'SANDBOX_SET_ROLE', targetId: 'host', role: 'comisario' });
  sim.handleInput('host', { type: 'SANDBOX_TELEPORT_ZONE', targetId: 'host', zoneId: 'comisaria' });
  sim.step(50, (now.t += 50));
  const hostSnap = sim.getSnapshotFor('host');
  assert.equal(hostSnap.self.role, 'comisario', 'SANDBOX_SET_ROLE must switch role live');
  assert.equal(hostSnap.self.currentZone, 'comisaria', 'SANDBOX_TELEPORT_ZONE must teleport into comisaria');

  console.log('PASS [8/8]: Sandbox live controls, Spectator mode, Ghost Chat isolation, and Night Roster names');
}

assertMapContract();
assertWolvesCuranderaAndPrimo();
assertAlfaFullMoonAndCoordinatedHits();
assertUmbandaPersistenceCuraAndChainDeath();
assertComisarioPomberoBaqueanoIntendenteAndCuraDay();
assertNocturnalErrands();
assertBotCombatAndKills();
assertSandboxSpectatorGhostChatAndRoster();
console.log('\nALL 8 VERIFICATION SUITES PASSED (11 ROLES + BOT COMBAT + SANDBOX + SPECTATOR VERIFIED).');
