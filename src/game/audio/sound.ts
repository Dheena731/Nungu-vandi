import { AudioEventScheduler, MAX_AUDIO_GAP, validAudioFrame } from './scheduler.ts';
import type { AudioCue, GameAudioFrame } from './scheduler.ts';
import { validSettings } from './settings.ts';
import type { GameSettings } from './settings.ts';

export type { GameAudioFrame } from './scheduler.ts';
export interface GameAudio {
  /** Call directly from a user gesture after unmuting; no other method starts an AudioContext. */
  enable(): Promise<boolean>;
  setSettings(settings: GameSettings): void;
  update(frame: GameAudioFrame): void;
  dispose(): void;
}
export const MAX_AUDIO_VOICES = 6;
interface Voice { stop(): void }
interface RollingVoice extends Voice { gain: GainNode; filter: BiquadFilterNode; source: AudioBufferSourceNode }

/** Original noise/oscillator synthesis only: no samples, media elements, music or network requests. */
export function createGameAudio(initialSettings: GameSettings): GameAudio {
  if (!validSettings(initialSettings)) throw new Error('Invalid audio settings.');
  let settings = { ...initialSettings }, context: AudioContext | null = null, master: GainNode | null = null;
  let compressor: DynamicsCompressorNode | null = null, noise: AudioBuffer | null = null, rolling: RollingVoice | null = null;
  let enabled = false, disposed = false, previousMode: string | null = null, previousTime: number | null = null;
  let pendingEnable: Promise<boolean> | null = null;
  const scheduler = new AudioEventScheduler(), voices = new Set<Voice>();
  const browserDocument = typeof document === 'undefined' ? null : document;
  const browserWindow = typeof window === 'undefined' ? null : window;
  let focusLost = false;
  function stopRolling() { rolling?.stop(); rolling = null; }
  function stopSounds() { stopRolling(); for (const voice of [...voices]) voice.stop(); }
  function reset() { stopSounds(); scheduler.reset(); previousMode = null; previousTime = null; }
  const hidden = () => { if (browserDocument?.hidden) reset(); };
  const blur = () => { focusLost = true; reset(); };
  const focus = () => { focusLost = false; scheduler.reset(); };
  browserDocument?.addEventListener('visibilitychange', hidden);
  browserWindow?.addEventListener('blur', blur); browserWindow?.addEventListener('focus', focus);

  function makeNoise(audio: AudioContext): AudioBuffer {
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * 1.5), audio.sampleRate), samples = buffer.getChannelData(0);
    let seed = 17431, brown = 0;
    for (let i = 0; i < samples.length; i++) {
      seed = seed * 16807 % 2147483647;
      const white = seed / 2147483647 * 2 - 1; brown = (brown + white * 0.05) / 1.05;
      samples[i] = white * 0.55 + brown * 0.45;
    }
    return buffer;
  }
  function setVolume() {
    if (!context || !master) return;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(settings.muted ? 0 : settings.volume, context.currentTime, 0.015);
  }
  async function enable(): Promise<boolean> {
    if (disposed || settings.muted || settings.volume === 0) return false;
    if (pendingEnable) return pendingEnable;
    pendingEnable = (async () => {
      if (!context) {
        if (typeof globalThis.AudioContext !== 'function') throw new Error('Web Audio is unavailable in this browser.');
        const audio = new AudioContext({ latencyHint: 'interactive' }); context = audio;
        master = audio.createGain(); master.gain.value = 0;
        compressor = audio.createDynamicsCompressor(); compressor.threshold.value = -18; compressor.knee.value = 8;
        compressor.ratio.value = 4; compressor.attack.value = 0.004; compressor.release.value = 0.12;
        master.connect(compressor); compressor.connect(audio.destination); noise = makeNoise(audio);
      }
      try { if (context.state !== 'running') await context.resume(); }
      catch (error) { if (disposed) return false; throw error; }
      if (disposed) return false;
      enabled = context.state === 'running'; scheduler.reset(); previousMode = null; previousTime = null; setVolume();
      return enabled;
    })();
    try { return await pendingEnable; } finally { pendingEnable = null; }
  }
  function startRolling() {
    if (!context || !master || !noise || rolling) return;
    const audio = context, source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
    source.buffer = noise; source.loop = true; filter.type = 'lowpass'; filter.frequency.value = 350; gain.gain.value = 0;
    source.connect(filter); filter.connect(gain); gain.connect(master);
    let stopped = false;
    const stop = () => {
      if (stopped) return; stopped = true;
      try { source.stop(); } catch { /* Already ended during context teardown. */ }
      source.disconnect(); filter.disconnect(); gain.disconnect();
    };
    source.start(); rolling = { source, filter, gain, stop };
  }
  function playCue(cue: AudioCue) {
    if (!context || !master || !noise) return;
    if (voices.size >= MAX_AUDIO_VOICES) voices.values().next().value?.stop();
    const audio = context, now = audio.currentTime, duration = cue.kind === 'step' ? 0.085 : cue.kind === 'impact' ? 0.16 : cue.kind === 'wet' ? 0.28 : 0.36;
    const peak = (cue.kind === 'impact' ? 0.075 : cue.kind === 'step' ? 0.042 : cue.kind === 'wet' ? 0.038 : 0.04) * cue.intensity;
    const gain = audio.createGain(), filter = audio.createBiquadFilter(), pan = audio.createStereoPanner(), source = audio.createBufferSource();
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(peak, now + 0.006); gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    filter.type = cue.kind === 'wet' ? 'bandpass' : 'lowpass'; filter.Q.value = cue.kind === 'wet' ? 0.6 : 0.7;
    filter.frequency.value = cue.kind === 'impact' ? 1900 : cue.kind === 'charge' ? 2200 : cue.surface === 'wet' ? 650 : 1100;
    pan.pan.value = cue.foot ? cue.foot * 0.18 : 0;
    source.buffer = noise; source.connect(filter); filter.connect(gain); gain.connect(pan); pan.connect(master);
    const sources: AudioScheduledSourceNode[] = [source], nodes: AudioNode[] = [source, filter, gain, pan];
    if (cue.kind !== 'wet') {
      const tone = audio.createOscillator(), toneGain = audio.createGain(); tone.type = cue.kind === 'impact' ? 'triangle' : 'sine';
      tone.frequency.setValueAtTime(cue.kind === 'charge' ? 100 : cue.kind === 'impact' ? 170 : 75, now);
      tone.frequency.exponentialRampToValueAtTime(cue.kind === 'charge' ? 260 : cue.kind === 'impact' ? 65 : 48, now + duration * 0.85);
      toneGain.gain.value = 0.35; tone.connect(toneGain); toneGain.connect(filter); sources.push(tone); nodes.push(tone, toneGain);
    }
    let stopped = false, ended = 0;
    const voice: Voice = { stop() {
      if (stopped) return; stopped = true; voices.delete(voice);
      for (const sound of sources) { sound.onended = null; try { sound.stop(); } catch { /* It may already have ended. */ } }
      for (const node of nodes) node.disconnect();
    } };
    voices.add(voice);
    for (const sound of sources) {
      sound.onended = () => { if (++ended >= sources.length) voice.stop(); };
      sound.start(now); sound.stop(now + duration);
    }
  }
  return {
    enable,
    setSettings(next) {
      if (!validSettings(next)) throw new Error('Invalid audio settings.');
      settings = { ...next };
      if (settings.muted || settings.volume === 0) reset();
      setVolume();
    },
    update(frame) {
      if (disposed) return;
      const now = performance.now() / 1000;
      if (!validAudioFrame(frame) || !enabled || !context || context.state !== 'running' || settings.muted || settings.volume === 0 || !frame.active || browserDocument?.hidden || focusLost) {
        reset(); return;
      }
      const interruption = previousMode !== null && (previousMode !== frame.modeKey || previousTime !== null && now - previousTime > MAX_AUDIO_GAP);
      previousMode = frame.modeKey; previousTime = now;
      if (interruption) { stopSounds(); scheduler.reset(); scheduler.update(frame, now); return; }
      const cues = scheduler.update(frame, now);
      if (frame.speed > 0.1) {
        startRolling();
        if (rolling) {
          const speed = Math.min(8, frame.speed), wet = frame.surface === 'wet';
          rolling.gain.gain.setTargetAtTime(Math.min(0.022, speed * 0.0035), context.currentTime, 0.04);
          rolling.filter.frequency.setTargetAtTime((wet ? 180 : 250) + speed * (wet ? 100 : 200), context.currentTime, 0.05);
          rolling.source.playbackRate.setTargetAtTime(0.75 + speed * 0.08, context.currentTime, 0.05);
        }
      } else stopRolling();
      for (const cue of cues) playCue(cue);
    },
    dispose() {
      if (disposed) return; disposed = true; reset(); enabled = false;
      browserDocument?.removeEventListener('visibilitychange', hidden);
      browserWindow?.removeEventListener('blur', blur); browserWindow?.removeEventListener('focus', focus);
      master?.disconnect(); compressor?.disconnect(); noise = null;
      if (context) void context.close().catch(() => { /* Browser may have closed it already. */ });
      context = null; master = null; compressor = null;
    },
  };
}
