import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioEventScheduler, STEP_DISTANCE } from '../src/game/audio/scheduler.ts';
import type { GameAudioFrame } from '../src/game/audio/scheduler.ts';

const base: GameAudioFrame = { active: true, distance: 0, speed: 2, surface: 'dry', impact: 0, charging: false, modeKey: 'yard' };
test('step cadence follows travelled distance at different frame rates, not a stationary speed reading', () => {
  const results = [30, 120].map(fps => {
    const scheduler = new AudioEventScheduler(), feet: number[] = [];
    for (let i = 0; i <= fps * 4.1; i++) feet.push(...scheduler.update({ ...base, distance: i / fps * 2 }, i / fps).filter(cue => cue.kind === 'step').map(cue => cue.foot!));
    return feet;
  });
  assert.equal(results[0].length, Math.floor(8.2 / STEP_DISTANCE)); assert.deepEqual(results[0], results[1]);
  assert.ok(results[0].every((foot, i) => foot === (i % 2 === 0 ? 1 : -1)));
  const stationary = new AudioEventScheduler();
  for (let i = 0; i < 100; i++) assert.deepEqual(stationary.update({ ...base, speed: 5 }, i / 60), []);
});
test('pause/resume, mode changes and long frame gaps rebase without replaying old cues', () => {
  const scheduler = new AudioEventScheduler(); scheduler.update(base, 0); scheduler.update({ ...base, distance: 0.5 }, 0.25);
  const busy = { ...base, distance: 100, impact: 5, charging: true, surface: 'wet' as const };
  assert.deepEqual(scheduler.update({ ...busy, active: false }, 0.3), []);
  assert.deepEqual(scheduler.update(busy, 0.5), []); assert.deepEqual(scheduler.update(busy, 0.6), []);
  assert.deepEqual(scheduler.update({ ...busy, distance: 0, modeKey: 'battle-new' }, 0.7), []);
  assert.deepEqual(scheduler.update({ ...busy, distance: 0, modeKey: 'battle-new' }, 2), []);
  assert.deepEqual(scheduler.update({ ...busy, distance: 0.1, modeKey: 'battle-new' }, 2.1), []);
});
test('teleports, backwards counters and invalid values cannot create a burst later', () => {
  const scheduler = new AudioEventScheduler(); scheduler.update(base, 0);
  assert.deepEqual(scheduler.update({ ...base, distance: 50 }, 0.1), []);
  assert.deepEqual(scheduler.update(base, 0.2), []); assert.deepEqual(scheduler.update(base, 0.3), []);
  assert.deepEqual(scheduler.update({ ...base, distance: NaN }, 0.4), []);
  assert.deepEqual(scheduler.update({ ...base, charging: true, impact: 5, surface: 'wet' }, 0.5), []);
  assert.deepEqual(scheduler.update(base, Infinity), []); assert.deepEqual(scheduler.update(base, 0.6), []);
});
test('impact has an onset/cooldown while wet entry and charge use rising edges', () => {
  const scheduler = new AudioEventScheduler(); scheduler.update(base, 0); scheduler.update(base, 0.2);
  const hit = { ...base, speed: 0, impact: 3, surface: 'wet' as const, charging: true };
  assert.deepEqual(scheduler.update(hit, 0.4).map(cue => cue.kind), ['impact', 'wet', 'charge']);
  assert.deepEqual(scheduler.update(hit, 0.5), []);
  assert.deepEqual(scheduler.update({ ...hit, impact: 5 }, 0.6), []);
  assert.deepEqual(scheduler.update({ ...hit, impact: 6 }, 0.8).map(cue => cue.kind), ['impact']);
  scheduler.update({ ...hit, impact: 0, charging: false, surface: 'dry' }, 0.9);
  assert.deepEqual(scheduler.update({ ...hit, impact: 0 }, 1).map(cue => cue.kind), ['wet', 'charge']);
});
test('a frame emits at most one distance step and dropped crossings never become a backlog', () => {
  const scheduler = new AudioEventScheduler(); scheduler.update(base, 0);
  const fast = { ...base, speed: 100, distance: 5 };
  const cues = scheduler.update(fast, 0.2); assert.equal(cues.filter(cue => cue.kind === 'step').length, 1);
  assert.ok(cues.every(cue => cue.intensity <= 1 && cue.intensity >= 0));
  for (const time of [0.21, 0.3, 0.4, 0.5]) assert.equal(scheduler.update(fast, time).filter(cue => cue.kind === 'step').length, 0);
});
