import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { SCORE_DURATION_SECONDS, SCORE_NOTES, SCORE_STAGES, SCORE_SAMPLE_RATE, renderOriginalScore } from '../src/cinematic/score-data.ts';
import { createStoryScore, ScoreTransport } from '../src/cinematic/score.ts';

test('original composition follows the seven editorial beats and stays within the 72-second study', () => {
  assert.equal(SCORE_DURATION_SECONDS, 72); assert.equal(SCORE_STAGES.length, 7);
  assert.deepEqual(SCORE_STAGES.map(stage => stage.start), [0,8,18,28,42,54,66]);
  assert.deepEqual(SCORE_STAGES.map(stage => stage.end), [8,18,28,42,54,66,72]);
  assert.equal(new Set(SCORE_NOTES.map(note => note.id)).size, SCORE_NOTES.length);
  for (const note of SCORE_NOTES) {
    assert.ok(note.start >= 0 && note.duration > 0 && note.start + note.duration <= 72);
    assert.ok(note.gain > 0 && note.gain <= .25 && note.midi >= 36 && note.midi <= 84);
    assert.ok(['pluck','air','low','brush'].includes(note.instrument));
  }
  let overlap = 0, maximum = 0;
  const edges = SCORE_NOTES.flatMap(note => [{ time: note.start, change: 1 }, { time: note.start + note.duration, change: -1 }]);
  edges.sort((a, b) => a.time - b.time || a.change - b.change);
  for (const edge of edges) { overlap += edge.change; maximum = Math.max(maximum, overlap); }
  assert.ok(maximum <= 8, `composition overlap ${maximum} exceeded its restrained arrangement`);
});

test('PCM synthesis is deterministic, finite, gently bounded and silent at the boundaries', () => {
  const a = renderOriginalScore(8000), b = renderOriginalScore(8000);
  assert.equal(a.length, 72 * 8000); assert.deepEqual(a, b);
  assert.equal(a[0], 0); assert.equal(a.at(-1), 0);
  let peak = 0;
  for (const sample of a) { assert.ok(Number.isFinite(sample)); peak = Math.max(peak, Math.abs(sample)); }
  assert.ok(peak > .1 && peak < .72);
  for (const stage of SCORE_STAGES) {
    const section = a.subarray(Math.floor(stage.start * 8000), Math.floor(stage.end * 8000));
    assert.ok(section.some(sample => Math.abs(sample) > .01), `${stage.label} unexpectedly silent`);
  }
  assert.throws(() => renderOriginalScore(0)); assert.throws(() => renderOriginalScore(NaN));
});

test('absolute transport does not duplicate frame samples or catch up notes after pause and seeks', () => {
  const starts: { offset: number; audio: number }[] = [], stops: number[] = [];
  const transport = new ScoreTransport({ start: (offset, audio) => starts.push({ offset, audio }), stop: audio => stops.push(audio) });
  transport.sync(0, false, 0); assert.equal(starts.length, 0);
  for (let i = 0; i < 300; i++) transport.sync(i / 60, true, i / 60);
  assert.equal(starts.length, 1);
  transport.sync(5, false, 5); assert.equal(stops.length, 1);
  transport.sync(5, false, 20); assert.equal(stops.length, 1);
  transport.sync(5, true, 20); assert.deepEqual(starts.at(-1), { offset: 5, audio: 20 });
  transport.sync(42, true, 20.1); assert.deepEqual(starts.at(-1), { offset: 42, audio: 20.1 });
  transport.sync(42.1, true, 20.2); assert.equal(starts.length, 3);
  transport.sync(0, true, 20.3); assert.deepEqual(starts.at(-1), { offset: 0, audio: 20.3 });
  transport.sync(72, true, 92.3); transport.sync(100, true, 120);
  assert.equal(starts.length, 4); assert.equal(stops.length, 4);
});

test('stalled timeline, invalid input and audio-clock reset rebase or stop without replaying intervening notes', () => {
  const starts: number[] = []; let stops = 0;
  const transport = new ScoreTransport({ start: offset => starts.push(offset), stop: () => stops++ });
  transport.sync(30, true, 100); transport.sync(30.1, true, 103);
  assert.deepEqual(starts, [30,30.1]); assert.equal(stops, 1);
  transport.sync(30.2, true, 1); assert.equal(starts.length, 3);
  transport.sync(NaN, true, 2); assert.equal(stops, 3);
  transport.sync(1, true, NaN); assert.equal(starts.length, 3);
  transport.sync(-2, true, 3); assert.equal(starts.at(-1), 0);
  transport.clear(4); transport.clear(4); assert.equal(stops, 4);
});

class FakeParam {
  value = 1;
  setValueAtTime(value: number) { this.value = value; return this; }
  linearRampToValueAtTime(value: number) { this.value = value; return this; }
  setTargetAtTime(value: number) { this.value = value; return this; }
  cancelScheduledValues() { return this; }
}
class FakeGain {
  gain = new FakeParam(); disconnected = false;
  connect() { return this; }
  disconnect() { this.disconnected = true; }
}
class FakeSource {
  buffer: unknown; onended: (() => void) | null = null; disconnected = false; stopAt = Infinity;
  context: FakeContext;
  constructor(context: FakeContext) { this.context = context; }
  connect() { return this; }
  disconnect() { this.disconnected = true; this.context.live.delete(this); }
  start(audio: number, offset: number) { this.context.starts.push({ audio, offset }); }
  stop(time = this.context.currentTime) { this.stopAt = time; }
}
class FakeContext {
  currentTime = 0; state = 'suspended'; destination = {}; resumes = 0; closes = 0;
  gains: FakeGain[] = []; sources: FakeSource[] = []; starts: { audio: number; offset: number }[] = [];
  live = new Set<FakeSource>(); maximumLive = 0;
  createGain() { const gain = new FakeGain(); this.gains.push(gain); return gain; }
  createBufferSource() { const source = new FakeSource(this); this.sources.push(source); this.live.add(source); this.maximumLive = Math.max(this.maximumLive, this.live.size); return source; }
  async resume() { this.resumes++; this.state = 'running'; }
  async close() { this.closes++; this.state = 'closed'; }
  advance(time: number) { this.currentTime = time; for (const source of this.sources) if (!source.disconnected && source.stopAt <= time) source.onended?.(); }
}
const fakeBuffer = () => Promise.resolve({ duration: 72 } as AudioBuffer);

test('score allocates no context or source until explicit enable and respects mute, pause, seeking and disposal', async () => {
  const context = new FakeContext(); let factories = 0, loads = 0;
  const score = createStoryScore({ contextFactory: () => { factories++; return context as unknown as AudioContext; }, loadBuffer: () => { loads++; return fakeBuffer(); } });
  score.sync(20, true); score.setVolume(.2); assert.equal(factories, 0); assert.equal(score.ready, false);
  const one = score.enable(), two = score.enable(); assert.equal(one, two); assert.equal(await one, true);
  assert.equal(factories, 1); assert.equal(loads, 1); assert.equal(context.sources.length, 0); assert.equal(score.ready, true);
  assert.equal(context.gains[0].gain.value, .2);
  score.sync(20, true); assert.equal(context.starts.length, 1); assert.equal(context.starts[0].offset, 20);
  context.advance(.1); score.sync(20.1, true); assert.equal(context.starts.length, 1);
  score.setVolume(0); assert.equal(context.gains[0].gain.value, 0);
  score.setVolume(2); assert.equal(context.gains[0].gain.value, 1);
  score.sync(20.1, false); context.advance(1); assert.equal(context.live.size, 0);
  score.sync(42, true); assert.equal(context.starts.at(-1)!.offset, 42);
  score.dispose(); score.dispose(); assert.equal(context.live.size, 0); assert.equal(context.closes, 1); assert.equal(score.ready, false);
  score.sync(1, true); assert.equal(await score.enable(), false); assert.equal(factories, 1);
});

test('rapid absolute scrubbing never accumulates more than one current source and one short retiree', async () => {
  const context = new FakeContext(), score = createStoryScore({ contextFactory: () => context as unknown as AudioContext, loadBuffer: fakeBuffer });
  await score.enable();
  for (let i = 0; i < 200; i++) { context.advance(i * .001); score.sync(i % 2 ? 18 : 54, true); }
  assert.equal(context.starts.length, 200); assert.ok(context.maximumLive <= 2);
  score.sync(54, false); context.advance(2); assert.equal(context.live.size, 0); score.dispose();
});

test('disposal during asynchronous preparation cannot revive audio or retain a late buffer', async () => {
  const context = new FakeContext(); let resolve!: (buffer: AudioBuffer) => void;
  const loading = new Promise<AudioBuffer>(done => resolve = done);
  const score = createStoryScore({ contextFactory: () => context as unknown as AudioContext, loadBuffer: () => loading });
  const enabling = score.enable(); await Promise.resolve(); score.dispose(); resolve({ duration: 72 } as AudioBuffer);
  assert.equal(await enabling, false); assert.equal(score.ready, false); assert.equal(context.sources.length, 0); assert.equal(context.closes, 1);
});

test('exported WAV and manifest match the editable original PCM source and contain no narration', async () => {
  const base = new URL('../public/assets/cinematic/', import.meta.url);
  const wav = await readFile(new URL('origin-score-study.wav', base));
  const manifest = JSON.parse(await readFile(new URL('music-manifest.json', base), 'utf8'));
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF'); assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wav.readUInt16LE(20), 1); assert.equal(wav.readUInt16LE(22), 1); assert.equal(wav.readUInt32LE(24), SCORE_SAMPLE_RATE);
  assert.equal(wav.readUInt16LE(34), 16); assert.equal(wav.readUInt32LE(40), SCORE_DURATION_SECONDS * SCORE_SAMPLE_RATE * 2);
  assert.equal(wav.length, 44 + wav.readUInt32LE(40)); assert.equal(manifest.bytes, wav.length);
  assert.equal(manifest.sha256, createHash('sha256').update(wav).digest('hex')); assert.equal(manifest.noteCount, SCORE_NOTES.length);
  assert.equal(manifest.narrationIncluded, false); assert.equal(manifest.tamilVoiceIncluded, false); assert.deepEqual(manifest.externalAudioAssets, []);
  const pcm = renderOriginalScore();
  for (let i = 0; i < pcm.length; i += 149) assert.equal(wav.readInt16LE(44 + i * 2), Math.round(pcm[i] * 32767) || 0);
});
