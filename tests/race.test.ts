import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, crossedGate, sampleTrack, wetZone, raceSurface } from '../src/game/race/tracks.ts';
import { RaceProgress, raceReward } from '../src/game/race/progress.ts';
import { createRace } from '../src/game/race/session.ts';
import { DEFAULT_BUILD } from '../src/game/vehicle/catalog.ts';
import { NEUTRAL } from '../src/game/core/simulation.ts';
import { GarageProfile } from '../src/game/core/profile.ts';

test('checkpoints require forward crossings inside the gate', () => {
  const gate = TRACKS[0].gates[0];
  const before = { x: gate.x - gate.tx, z: gate.z - gate.tz }, after = { x: gate.x + gate.tx, z: gate.z + gate.tz };
  assert.ok(crossedGate(before, after, gate)); assert.equal(crossedGate(after, before, gate), false);
  assert.equal(crossedGate({ x: before.x - gate.tz * 8, z: before.z + gate.tx * 8 }, { x: after.x - gate.tz * 8, z: after.z + gate.tx * 8 }, gate), false);
});
test('out-of-order gates and start-line recrossing cannot create laps', () => {
  const track = TRACKS[0], p = new RaceProgress(track, sampleTrack(track, -1));
  p.update(sampleTrack(track, 1), 1);
  assert.equal(p.gatePasses, 1);
  p.update(sampleTrack(track, -1), 2); p.update(sampleTrack(track, 1), 3);
  assert.equal(p.completedLaps, 0); assert.equal(p.gatePasses, 1);
  const recovery = p.recover(); p.update(recovery, 4);
  assert.equal(p.gatePasses, 1); assert.equal(p.recoverySeconds, 3);
});
test('starting-grid ranking puts the front row ahead before crossing start', () => {
  const track = TRACKS[0], front = sampleTrack(track, -4), rear = sampleTrack(track, -6.4);
  assert.ok(new RaceProgress(track, front).score(front) > new RaceProgress(track, rear).score(rear));
});
test('ordered complete loops finish exactly the selected lap count', () => {
  const track = TRACKS[0], p = new RaceProgress(track, sampleTrack(track, -1));
  for (let i = 0; i <= track.laps * 8; i++) {
    const d = track.length * i / 8;
    p.update(sampleTrack(track, d - 0.1), i + 1);
    p.update(sampleTrack(track, d + 0.1), i + 1.1);
  }
  assert.equal(p.completedLaps, 2); assert.notEqual(p.finishTime, null);
  assert.equal(p.gatePasses, 17);
});
test('water hazard follows the sprinkle schedule and never affects tarmac', () => {
  const spot = wetZone(TRACKS[0]);
  assert.equal(raceSurface(TRACKS[0], spot, 0), 'dry');
  assert.equal(raceSurface(TRACKS[0], spot, 4), 'wet');
  assert.equal(raceSurface(TRACKS[0], spot, 20), 'dry');
  assert.equal(raceSurface(TRACKS[1], spot, 4), 'dry');
  assert.equal(raceReward(1), 180); assert.equal(raceReward(4), 75); assert.throws(() => raceReward(0));
});
for (const track of TRACKS) test(`${track.id}: shared-world AI completes a full race`, async () => {
  const race = await createRace(track, { ...DEFAULT_BUILD, wheels: 'shell-wrapped', frame: 'frame-four', axle: 'axle-wide' }, `test-${track.id}-race`);
  try {
    for (let tick = 0; tick < 180 * 60 && race.state !== 'finished'; tick++) race.tick(NEUTRAL, true, true);
    const report = race.racers.map(r => ({ name: r.name, gates: r.progress.gatePasses, laps: r.progress.completedLaps, time: r.progress.finishTime, recoveries: r.progress.recoveries }));
    assert.equal(race.state, 'finished', JSON.stringify(report));
    assert.ok(race.racers.slice(1).every(r => r.progress.finishTime !== null), JSON.stringify(report));
    assert.ok(race.elapsed > 20 && race.elapsed < 180);
    assert.ok(race.playerPlace >= 1 && race.playerPlace <= 4);
    assert.equal(race.reward, raceReward(race.playerPlace));
    assert.ok(race.racers.every(r => r.physics.world === race.world));
    const storage = new Map<string, string>();
    const profile = new GarageProfile({ getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, value); } });
    assert.equal(profile.awardRace(race.id, race.playerPlace, track.id, race.racers[0].progress.finishTime!), true);
    assert.equal(profile.profile.coins, 1500 + race.reward);
    assert.equal(profile.awardRace(race.id, race.playerPlace, track.id, race.racers[0].progress.finishTime!), false);
    const before = race.elapsed; race.tick(NEUTRAL); assert.equal(race.elapsed, before);
  } finally { race.dispose(); }
});
test('countdown and checkpoint-safe recovery suppress race inputs', async () => {
  const race = await createRace(TRACKS[0], { ...DEFAULT_BUILD }, 'test-recovery-race');
  try {
    const spawn = { ...race.racers[0].physics.state };
    for (let tick = 0; tick < 120; tick++) race.tick({ push: true, brake: false, steer: 0 });
    assert.equal(race.elapsed, 0); assert.equal(race.state, 'countdown');
    assert.ok(Math.hypot(spawn.x - race.racers[0].physics.state.x, spawn.z - race.racers[0].physics.state.z) < 0.02);
    for (let tick = 0; tick < 180; tick++) race.tick(NEUTRAL);
    const gates = race.racers[0].progress.gatePasses;
    race.recover(); const recovered = { ...race.racers[0].physics.state };
    for (let tick = 0; tick < 60; tick++) race.tick({ push: true, brake: false, steer: 1 });
    assert.equal(race.racers[0].progress.gatePasses, gates);
    assert.ok(race.racers[0].progress.recoverySeconds > 1.9);
    assert.ok(Math.hypot(recovered.x - race.racers[0].physics.state.x, recovered.z - race.racers[0].physics.state.z) < 0.1);
  } finally { race.dispose(); }
});
