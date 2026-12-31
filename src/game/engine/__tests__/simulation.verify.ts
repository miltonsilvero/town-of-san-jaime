import assert from 'node:assert/strict';
import { MAP_LAYERS, ZONE_IDS } from '../../../shared/contract.ts';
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
  const raw = getFallbackTiledMap();
  const layerNames = raw.layers.map((l) => l.name);
  for (const required of Object.values(MAP_LAYERS)) {
    assert.ok(layerNames.includes(required), `Missing required Tiled layer: ${required}`);
  }

  const meta = extractMapMetadata(raw);
  const foundZones = new Set(meta.zones.map((z) => z.zoneId));
  for (const z of ZONE_IDS) {
    assert.ok(foundZones.has(z), `Missing required zone_id: ${z}`);
  }

  assert.ok(meta.nightSpawns.length >= 15, `Need >=15 night_spawn, got ${meta.nightSpawns.length}`);
  assert.equal(meta.plazaGathers.length, 15, `Need 15 plaza_gather, got ${meta.plazaGathers.length}`);
  assert.ok(meta.taskPoints.length >= 8, `Need >=8 task_point, got ${meta.taskPoints.length}`);
  assert.ok(
    meta.taskPoints.every((t) => Boolean(t.taskId)),
    'Every task_point must carry task_id',
  );
  assert.equal(
    getZoneAtPoint(meta, meta.ritualAltar.x, meta.ritualAltar.y),
    'cementerio',
    'ritual_altar must be inside cementerio',
  );

  // Every night_spawn, plaza_gather, task_point, and ritual_altar must be walkable
  for (const sp of meta.nightSpawns) {
    assert.equal(isPointWalkable(meta, sp.x, sp.y, false, 9), true, `Unwalkable night_spawn: ${sp.name}`);
  }
  for (const sp of meta.plazaGathers) {
    assert.equal(isPointWalkable(meta, sp.x, sp.y, false, 9), true, `Unwalkable plaza_gather: ${sp.name}`);
  }
  for (const sp of meta.taskPoints) {
    assert.equal(isPointWalkable(meta, sp.x, sp.y, false, 9), true, `Unwalkable task_point: ${sp.taskId}`);
  }
  assert.equal(
    isPointWalkable(meta, meta.ritualAltar.x, meta.ritualAltar.y, false, 9),
    true,
    'Unwalkable ritual_altar',
  );

  // Comisaria exclusive access check
  const comisaria = meta.zones.find((z) => z.zoneId === 'comisaria')!;
  const insideX = comisaria.x + 64;
  const insideY = comisaria.y + 96;
  assert.equal(isPointWalkable(meta, insideX, insideY, true), true, 'Comisario must be able to enter comisaria');
  assert.equal(isPointWalkable(meta, insideX, insideY, false), false, 'Non-Comisario must be blocked from comisaria');

  console.log('PASS [1/8]: SHARED_CONTRACT map layers, 10 zones, walkable spawns, and comisaria collision');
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
  const curandera = byRole.curandera;
  const pueblerino = byRole.pueblerino;
  const primo = byRole.primo_juan;

  // Place players close together on plaza road
  teleport(sim, pueblerino, 600, 460);
  teleport(sim, curandera, 620, 460);
  teleport(sim, lobizon, 610, 460);
  teleport(sim, alfa, 605, 460);
  teleport(sim, primo, 630, 460);

  // Curandera protects Pueblerino
  sim.handleInput(curandera, { type: 'CURANDERA_PROTECT', targetId: pueblerino });
  // Lobizon attacks protected Pueblerino -> blocked, aura VFX spawned, attacker transforms for 8s
  sim.handleInput(lobizon, { type: 'WOLF_ATTACK', targetId: pueblerino });
  sim.step(50, (now.t += 50));

  const wolfSnap = sim.getSnapshotFor(lobizon);
  const victimView = wolfSnap.players.find((p) => p.id === pueblerino)!;
  const wolfView = wolfSnap.players.find((p) => p.id === lobizon)!;
  assert.equal(victimView.alive, true, 'Curandera yuyos must protect against Lobizon attack');
  assert.equal(wolfView.isTransformedWolf, true, 'Lobizon must transform for 8s on strike');
  assert.ok(
    wolfSnap.vfx.some((v) => v.key === 'vfx_aura_curandera'),
    'Curandera save must emit vfx_aura_curandera',
  );
  assert.ok(
    wolfSnap.vfx.some((v) => v.key === 'vfx_huellas'),
    'Lobizon attack must emit vfx_huellas',
  );

  // Primo Juan immunity against Alfa (even 2-hit attack!)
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

  console.log('PASS [2/6]: Lobizon transformation/footprints, Curandera save + VFX, Primo Juan immunity & 1-hit kill');
}

function assertAlfaFullMoonAndCoordinatedHits(): void {
  const { sim, byRole, now } = make11RoleSim(true);
  const alfa = byRole.lobizon_alfa;
  const baqueano = byRole.baqueano;

  const snapBefore = sim.getSnapshotFor(alfa);
  assert.equal(snapBefore.isFullMoon, true, 'Night 3 must be Full Moon');
  assert.equal(snapBefore.self.alfaFullMoonReady, true, 'Alfa must have Full Moon 1-hit kill ready');
  // With 3 wolves (lobizon, alfa, pombero), threshold = ceil(3/2) = 2
  assert.equal(snapBefore.self.wolfHitsNeeded, 2, '3 wolves require Math.ceil(3/2)=2 coordinated hits');

  teleport(sim, alfa, 600, 460);
  teleport(sim, baqueano, 610, 460);
  sim.handleInput(alfa, { type: 'WOLF_ATTACK', targetId: baqueano, useFullMoonKill: true });
  sim.step(50, (now.t += 50));

  assert.equal(
    sim.getSnapshotFor(alfa).players.find((p) => p.id === baqueano)!.alive,
    false,
    'Alfa Full Moon power must kill solo in 1 strike',
  );

  console.log('PASS [3/6]: Coordinated wolf hit threshold + Alfa Full Moon solo kill');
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
  const task = sim.getSnapshotFor(pueblerino).self.nightTask;
  assert.ok(task, 'Pueblo player must receive a nocturnal errand');

  teleport(sim, pueblerino, task.x, task.y);
  sim.handleInput(pueblerino, { type: 'TASK_INTERACT', holding: true });
  for (let i = 0; i < 30; i++) sim.step(100, (now.t += 100));

  const after = sim.getSnapshotFor(pueblerino);
  assert.equal(after.self.nightTask?.completed, true, 'Holding near task_point must complete errand');
  assert.ok(after.townTasks.completed >= 1, 'Town completed errands counter must increment');

  console.log('PASS [6/8]: Nocturnal errands (Anti-grupo 1.2)');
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
