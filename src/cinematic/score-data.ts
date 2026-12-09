/** Original composition and synthesis for this project. No imported recording,
 * traditional tune, voice performance or external sample is used. */
export const SCORE_DURATION_SECONDS = 72;
export const SCORE_SAMPLE_RATE = 22050;
export type ScoreInstrument = 'pluck' | 'air' | 'low' | 'brush';
export interface ScoreNote { readonly id: string; readonly start: number; readonly duration: number; readonly midi: number; readonly gain: number; readonly instrument: ScoreInstrument }
export const SCORE_STAGES = Object.freeze([
  { start: 0, end: 8, label: 'Harvest', direction: 'Sparse warm plucks and an open fifth.' },
  { start: 8, end: 18, label: 'Discard', direction: 'Lower register, space and a descending phrase.' },
  { start: 18, end: 28, label: 'Discovery', direction: 'An airy melody enters gently.' },
  { start: 28, end: 42, label: 'Assembly', direction: 'A small pulse and repeating plucked figures.' },
  { start: 42, end: 54, label: 'Run', direction: 'A brighter variation with restrained percussion.' },
  { start: 54, end: 66, label: 'Legacy', direction: 'The pulse falls away and the melody softens.' },
  { start: 66, end: 72, label: 'Invitation', direction: 'An open resolution fades into silence.' },
].map(stage => Object.freeze(stage)));

function compose(): readonly ScoreNote[] {
  const notes: ScoreNote[] = [];
  const add = (start: number, midi: number, duration: number, gain: number, instrument: ScoreInstrument) => {
    notes.push(Object.freeze({ id: `score-note-${notes.length + 1}`, start, midi, duration: Math.min(duration, SCORE_DURATION_SECONDS - start), gain, instrument }));
  };
  // Newly composed motifs: restrained D-centred modal material, then a brighter
  // final variation. These are editorial mood choices, not an authenticity claim.
  for (const [start, midi] of [[.5,50],[2.75,57],[5,62],[6.5,57]] as const) add(start, midi, 2.4, .19, 'pluck');
  add(.25, 38, 6.5, .12, 'low');
  for (const [start, midi] of [[8.5,69],[11.5,67],[14.5,65],[16.25,62]] as const) add(start, midi, 2.5, .14, 'pluck');
  add(8.25, 38, 7, .11, 'low'); add(15.75, 45, 3, .08, 'low');
  for (const [start, midi] of [[18.5,62],[20.75,65],[23,69],[25.25,72]] as const) add(start, midi, 2.25, .14, 'air');
  for (const [start, midi] of [[19.25,50],[22.25,57],[25.25,60]] as const) add(start, midi, 2, .13, 'pluck');
  add(18.25, 38, 5.5, .1, 'low'); add(24, 45, 4, .09, 'low');
  const assembly = [62,57,65,69,62,60,65,67];
  for (let i = 0; i < 18; i++) add(28.25 + i * .75, assembly[i % assembly.length], 1.3, i % 4 === 0 ? .16 : .11, 'pluck');
  for (let i = 0; i < 9; i++) add(28.25 + i * 1.5, 38, .28, .055, 'brush');
  for (const start of [28.25,34.25,40.25]) add(start, 38, 3, .09, 'low');
  const run = [62,66,69,74,71,69,66,64];
  for (let i = 0; i < 16; i++) add(42.25 + i * .75, run[i % run.length], 1.15, .14, i % 4 === 3 ? 'air' : 'pluck');
  for (let i = 0; i < 8; i++) { add(42.25 + i * 1.5, 38, .25, .075, 'brush'); if (i % 2) add(43 + i * 1.5, 50, .16, .035, 'brush'); }
  add(42, 38, 4.5, .11, 'low'); add(48, 45, 5, .1, 'low');
  for (const [start, midi] of [[54.5,74],[57,69],[59.5,66],[62,64],[64,62]] as const) add(start, midi, 2.4, .14, 'air');
  for (const [start, midi] of [[55,50],[58,57],[61,54]] as const) add(start, midi, 2.8, .1, 'pluck');
  add(54, 38, 6, .09, 'low'); add(60, 45, 5, .075, 'low');
  for (const [start, midi] of [[66.25,50],[66.75,57],[67.25,62],[68,66]] as const) add(start, midi, 3.5, .13, 'pluck');
  add(66, 38, 5.5, .085, 'low'); add(68.75, 74, 2.5, .08, 'air');
  return Object.freeze(notes.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id)));
}
export const SCORE_NOTES = compose();
export const midiFrequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Offline deterministic PCM. The exported WAV and browser fallback use this
 * same editable source, with a gentle limiter and silent first/last sample. */
export function renderOriginalScore(sampleRate = SCORE_SAMPLE_RATE): Float32Array<ArrayBuffer> {
  if (!Number.isInteger(sampleRate) || sampleRate < 4000 || sampleRate > 96000) throw new Error('Unsupported score sample rate.');
  const samples = new Float32Array(Math.round(sampleRate * SCORE_DURATION_SECONDS));
  for (const note of SCORE_NOTES) {
    const start = Math.round(note.start * sampleRate), count = Math.min(samples.length - start, Math.round(note.duration * sampleRate));
    const frequency = midiFrequency(note.midi), seed = Number(note.id.slice(note.id.lastIndexOf('-') + 1));
    let noise = (seed * 2654435761) >>> 0, smoothNoise = 0;
    for (let i = 0; i < count; i++) {
      const t = i / sampleRate, remain = (count - i - 1) / sampleRate;
      const phase = Math.PI * 2 * frequency * t;
      let wave: number, envelope: number;
      if (note.instrument === 'pluck') {
        envelope = Math.min(1, t / .009, remain / .12) * Math.exp(-t * 2.2);
        wave = (Math.sin(phase) + .28 * Math.sin(phase * 2.002) + .09 * Math.sin(phase * 3.005)) / 1.37;
      } else if (note.instrument === 'air') {
        envelope = Math.min(1, t / .24, remain / .4) * .86;
        const breath = Math.sin(phase + .018 * Math.sin(Math.PI * 2 * 4.5 * t));
        wave = breath * .86 + Math.sin(phase * 2) * .1 + Math.sin(phase * 3) * .025;
      } else if (note.instrument === 'low') {
        envelope = Math.min(1, t / .55, remain / .9) * Math.exp(-t * .14);
        wave = Math.sin(phase) * .83 + Math.sin(phase * 2) * .11;
      } else {
        noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
        smoothNoise = smoothNoise * .74 + (noise / 2147483648 - 1) * .26;
        envelope = Math.min(1, t / .004, remain / .035) * Math.exp(-t * 19);
        wave = smoothNoise * .55 + Math.sin(Math.PI * 2 * (75 * t - 38 * t * t)) * .45;
      }
      samples[start + i] += wave * Math.max(0, envelope) * note.gain;
    }
  }
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate, fade = Math.max(0, Math.min(1, t / 1.5, (SCORE_DURATION_SECONDS - t) / 3.5));
    samples[i] = Math.tanh(samples[i] * 1.6) * .72 * fade;
  }
  samples[0] = 0; samples[samples.length - 1] = 0; return samples;
}
