import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameAudio, MAX_AUDIO_VOICES } from '../src/game/audio/sound.ts';
import { defaultSettings } from '../src/game/audio/settings.ts';

const frame = { active: true, distance: 0, speed: 2, surface: 'dry' as const, impact: 0, charging: false, modeKey: 'yard' };
test('default muted and unenabled engines never construct audio or autoplay', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext'); let created = 0;
  Object.defineProperty(globalThis, 'AudioContext', { configurable: true, value: class { constructor() { created++; throw new Error('must not be constructed'); } } });
  try {
    const muted = createGameAudio(defaultSettings()); muted.update(frame); assert.equal(await muted.enable(), false); muted.dispose();
    const unmuted = createGameAudio({ ...defaultSettings(), muted: false });
    for (let i = 0; i < 30; i++) unmuted.update({ ...frame, distance: i, charging: true, impact: 5 });
    assert.equal(created, 0); unmuted.dispose(); assert.equal(await unmuted.enable(), false);
  } finally { if (descriptor) Object.defineProperty(globalThis, 'AudioContext', descriptor); else delete (globalThis as Record<string, unknown>).AudioContext; }
});
test('enabled synthesis has bounded sources; pause, mode, mute and disposal silence it without replay', async () => {
  const audioDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext'), performanceDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'performance');
  let time = 0, created = 0, resumed = 0, closed = 0, maximumSources = 0;
  const playing = new Set<FakeSource>();
  class Param { value = 0; setValueAtTime(value: number) { this.value = value; return this; } setTargetAtTime(value: number) { this.value = value; return this; } linearRampToValueAtTime(value: number) { this.value = value; return this; } exponentialRampToValueAtTime(value: number) { this.value = value; return this; } cancelScheduledValues() { return this; } }
  class FakeNode { connect(target: unknown) { return target; } disconnect() {} }
  class FakeSource extends FakeNode {
    onended: (() => void) | null = null; playbackRate = new Param(); frequency = new Param();
    start() { playing.add(this); maximumSources = Math.max(maximumSources, playing.size); }
    stop(at = time) { if (at > time) return; if (playing.delete(this)) this.onended?.(); }
  }
  class FakeContext {
    state = 'suspended'; sampleRate = 8000; destination = new FakeNode();
    constructor() { created++; } get currentTime() { return time; }
    async resume() { resumed++; this.state = 'running'; } async close() { closed++; this.state = 'closed'; }
    createGain() { return Object.assign(new FakeNode(), { gain: new Param() }); }
    createDynamicsCompressor() { return Object.assign(new FakeNode(), { threshold: new Param(), knee: new Param(), ratio: new Param(), attack: new Param(), release: new Param() }); }
    createBiquadFilter() { return Object.assign(new FakeNode(), { frequency: new Param(), Q: new Param(), type: 'lowpass' }); }
    createStereoPanner() { return Object.assign(new FakeNode(), { pan: new Param() }); }
    createBufferSource() { return new FakeSource(); } createOscillator() { return new FakeSource(); }
    createBuffer(_channels: number, length: number) { const data = new Float32Array(length); return { getChannelData: () => data }; }
  }
  Object.defineProperty(globalThis, 'AudioContext', { configurable: true, value: FakeContext });
  Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => time * 1000 } });
  const settings = { ...defaultSettings(), muted: false }, audio = createGameAudio(settings);
  try {
    assert.equal(created, 0); assert.equal(await audio.enable(), true); assert.equal(created, 1); assert.equal(resumed, 1);
    audio.update(frame); assert.equal(playing.size, 1, 'only the continuous rolling voice starts on the first sample');
    for (let i = 1; i <= 100; i++) { time = i * 0.16; audio.update({ ...frame, distance: i * 0.32, surface: i % 2 ? 'wet' : 'dry', charging: i % 2 === 1, impact: i % 2 ? 5 : 0 }); }
    assert.ok(maximumSources <= MAX_AUDIO_VOICES * 2 + 1, 'at most two sources per one-shot voice and one rolling source');
    audio.update({ ...frame, active: false }); assert.equal(playing.size, 0);
    time += 0.16; const busy = { ...frame, distance: 100, impact: 5, charging: true, surface: 'wet' as const };
    audio.update(busy); assert.equal(playing.size, 1, 'resume starts rolling without stale one-shot cues');
    time += 0.16; audio.update({ ...busy, modeKey: 'battle-new' }); assert.equal(playing.size, 0, 'mode changes stop previous sources');
    time += 0.16; audio.update({ ...busy, modeKey: 'battle-new' }); assert.equal(playing.size, 1);
    audio.setSettings({ ...settings, muted: true }); assert.equal(playing.size, 0);
    audio.dispose(); audio.dispose(); assert.equal(playing.size, 0); assert.equal(closed, 1); assert.equal(await audio.enable(), false);
  } finally {
    audio.dispose(); if (audioDescriptor) Object.defineProperty(globalThis, 'AudioContext', audioDescriptor); else delete (globalThis as Record<string, unknown>).AudioContext;
    if (performanceDescriptor) Object.defineProperty(globalThis, 'performance', performanceDescriptor);
  }
});
