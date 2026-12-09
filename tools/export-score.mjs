import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { renderOriginalScore, SCORE_DURATION_SECONDS, SCORE_SAMPLE_RATE, SCORE_NOTES, SCORE_STAGES } from '../src/cinematic/score-data.ts';

// Run with: node --experimental-strip-types tools/export-score.mjs
const directory = new URL('../public/assets/cinematic/', import.meta.url);
await mkdir(directory, { recursive: true });
const samples = renderOriginalScore(), wav = Buffer.alloc(44 + samples.length * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVE', 8); wav.write('fmt ', 12); wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(SCORE_SAMPLE_RATE, 24); wav.writeUInt32LE(SCORE_SAMPLE_RATE * 2, 28);
wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(samples.length * 2, 40);
let peak = 0, sum = 0;
for (let i = 0; i < samples.length; i++) { const sample = Math.max(-1, Math.min(1, samples[i])); peak = Math.max(peak, Math.abs(sample)); sum += sample * sample; wav.writeInt16LE(Math.round(sample * 32767), 44 + i * 2); }
const filename = 'origin-score-study.wav'; await writeFile(new URL(filename, directory), wav);
const manifest = {
  id: 'nungu-vandi-original-score-study-v1', status: 'original-instrumental-editorial-study',
  title: 'Another Run — original instrumental study', durationSeconds: SCORE_DURATION_SECONDS,
  sampleRate: SCORE_SAMPLE_RATE, channels: 1, encoding: 'PCM signed 16-bit little-endian WAV',
  file: filename, bytes: wav.length, sha256: createHash('sha256').update(wav).digest('hex'),
  peak: Number(peak.toFixed(6)), rms: Number(Math.sqrt(sum / samples.length).toFixed(6)),
  source: 'Project-authored composition and deterministic synthesis; no imported tune, recording or sample.',
  compositionSource: 'src/cinematic/score-data.ts', transportSource: 'src/cinematic/score.ts', generator: 'tools/export-score.mjs',
  regenerate: 'node --experimental-strip-types tools/export-score.mjs', noteCount: SCORE_NOTES.length,
  playback: 'Off by default; explicit gesture opt-in; volume, pause and absolute seeking; bounded source count.',
  narrationIncluded: false, tamilVoiceIncluded: false, externalAudioAssets: [], stages: SCORE_STAGES,
};
await writeFile(new URL('music-manifest.json', directory), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({ output: fileURLToPath(new URL(filename, directory)), ...manifest }, null, 2));
