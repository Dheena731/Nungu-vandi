/** Silent origin-story blocking animatic. Absolute-time sampling; no game-state side effects. */
export type Vec3 = readonly [number, number, number];
export type Stage = 'harvest' | 'discard' | 'discovery' | 'assembly' | 'run' | 'legacy' | 'invitation';
export type SubjectId = 'worker' | 'adult' | 'child';
export type Representation = 'authored-story-rig' | 'shared-adult-rig' | 'shared-runner';
export interface CameraFrame { position: Vec3; target: Vec3; fov: number }
export interface CameraKeyframe extends CameraFrame { at: number }
export interface SubjectCue {
  id: SubjectId; representation: Representation; action: string; from: Vec3; to: Vec3;
  heading: number; scale: number; motionStart: number; motionEnd: number;
}
export interface ToyCue {
  visible: boolean; from: Vec3; to: Vec3; heading: number; explodeFrom: number; explodeTo: number; distanceFrom: number; distanceTo: number;
}
export interface SubtitleCue { id: string; label: string; start: number; end: number; tamil: string; english: string }
export interface Shot {
  id: Stage; stage: Stage; start: number; end: number; label: string; voTamil: string; subtitleEn: string;
  camera: CameraFrame; cameraKeyframes: readonly CameraKeyframe[]; stageNotes: readonly string[];
  subjects: readonly SubjectCue[]; toy: ToyCue;
}
export interface SampledSubject {
  id: SubjectId; representation: Representation; action: string; position: Vec3; heading: number; scale: number; actionProgress: number;
}
export interface TimelineSample {
  time: number; shot: Shot; index: number; progress: number; overallProgress: number; finished: boolean;
  camera: CameraFrame; subjects: readonly SampledSubject[];
  toy: { visible: boolean; position: Vec3; heading: number; explode: number; distance: number; speed: number };
  subtitle: SubtitleCue | null;
}

function freeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
export const DURATION_SECONDS = 72;
export const ANIMATIC_METADATA = freeze({
  status: 'Blocking animatic — not the finished trailer', durationSeconds: DURATION_SECONDS,
  sourceDocument: 'Nungu_Vandi_Master_Design_and_Handoff.docx', sourceVersion: '0.2', sourceSection: 'Trailer voice & art direction',
  dialogue: 'Tamil lines and existing English translations copied verbatim from the master; timings are provisional.',
  voiceOver: 'Not recorded. Visible transcript cues only; no generated or recorded speech is included.',
  music: 'Original instrumental score study available by explicit opt-in; no external music recording or narration is included.',
  childAsset: 'Original authored stylized child story rig; production appearance and performance remain under review.',
  workerAsset: 'Original authored stylized worker story rig; production appearance and performance remain under review.',
  adultAsset: 'Existing original project rig for blocking; final protagonist appearance remains unapproved.',
  toyAsset: 'Shared project toy and mount contract. This timeline changes no mechanical dimensions or saved builds.',
  blockingHeights: { worker: 1.72, child: 1.05 },
  subjectOrigins: { 'shared-adult-rig': 'Feet/root origin', 'shared-runner': 'Toy axle origin; retain the runner rig offset behind the guide', 'authored-story-rig': 'Feet/root origin, authored worker/child proportions' },
  story: 'Fictional rediscovery and teaching story, not a claim about the historical inventor of the toy.',
  timing: '72-second editorial proposal, shorter than the master 105-second planning estimate; re-time after recorded Tamil performance and animatic review.',
});

export const SUBTITLE_CUES: readonly SubtitleCue[] = freeze([
  { id: 'nostalgia', label: 'Opening / nostalgia', start: 1.5, end: 7.5,
    tamil: 'ஞாபகம் இருக்கா…? சின்ன வயசுல இந்த வண்டிய வச்சுக்கிட்டு தெருத் தெருவா ஓடுவோமே!',
    english: 'Remember? As kids, we used to run through every street with this little toy.' },
  { id: 'discovery', label: 'Discovery / discarded shells', start: 18.8, end: 27.3,
    tamil: 'நுங்க சாப்பிட்டு, எல்லாரும் தூக்கிப் போட்டுட்டு போயிட்டாங்க… ஆனா அவனுக்கு அதைப் பார்த்ததும் பழைய ஞாபகமெல்லாம் வந்துருச்சு.',
    english: 'Everyone ate the fruit and threw the shells away. But for him, they brought back old memories.' },
  { id: 'creation', label: 'Creation / assembly', start: 30, end: 40.5,
    tamil: 'ரெண்டு நுங்கு… ஒரு குச்சி… அவ்ளோதான்! ஆனா அப்போ நமக்கு அதுதான் பெரிய வண்டி!',
    english: "Two palm shells. One stick. That's all! But back then, it was our greatest ride." },
  { id: 'elevation', label: 'Elevation / gameplay', start: 45, end: 52.5,
    tamil: 'என்ன வண்டி வச்சிருக்கோம்னு முக்கியமில்ல… அதை எப்படி ஓட்டுறோம்ங்கிறதுதான் முக்கியம்!',
    english: "It's not about what you drive. It's about how you drive it." },
  { id: 'legacy', label: 'Legacy / adult to child', start: 55, end: 63.5,
    tamil: 'இந்தா… ஓட்டிப் பாரு! நாங்க சின்ன வயசுல இப்படித்தான் விளையாடுவோம்.',
    english: 'Here, give it a try! This is how we used to play when we were kids.' },
  { id: 'invitation', label: 'Final reveal / signature invitation', start: 66.5, end: 71.5,
    tamil: 'என்ன… மறுபடியும் ஒரு ரவுண்டு போகலாமா?', english: 'So… shall we go for another round?' },
]);

function toy(overrides: Partial<ToyCue> = {}): ToyCue {
  return { visible: false, from: [0, 0, 0], to: [0, 0, 0], heading: 0, explodeFrom: 0, explodeTo: 0, distanceFrom: 0, distanceTo: 0, ...overrides };
}
function subject(id: SubjectId, representation: Representation, action: string, from: Vec3, to: Vec3 = from, heading = 0, motionStart = 0, motionEnd = 1): SubjectCue {
  return { id, representation, action, from, to, heading, scale: 1, motionStart, motionEnd };
}
type ShotInput = Omit<Shot, 'stage' | 'voTamil' | 'subtitleEn' | 'camera'> & { voiceId?: string };
function shot(input: ShotInput): Shot {
  const { voiceId, ...rest } = input, cue = SUBTITLE_CUES.find(c => c.id === voiceId), first = input.cameraKeyframes[0];
  return { ...rest, stage: input.id, voTamil: cue?.tamil ?? '', subtitleEn: cue?.english ?? '', camera: { position: first.position, target: first.target, fov: first.fov } };
}

export const SHOTS: readonly Shot[] = freeze([
  shot({ id: 'harvest', label: '01 / Where the fruit begins', start: 0, end: 8, voiceId: 'nostalgia',
    cameraKeyframes: [
      { at: 0, position: [3.8, 2.6, 5.8], target: [-1.65, 3.6, -.4], fov: 47 },
      { at: 1, position: [3.2, 4.1, 5.8], target: [-1.7, 4.8, -.6], fov: 45 },
    ], subjects: [subject('worker', 'authored-story-rig', 'climb-block', [-1.8, 1.1, -1], [-1.8, 4.9, -1], 0, .08, .88)], toy: toy(),
    stageNotes: ['Palmyra centre is (-2,0,-1). A closer rising camera keeps the worker and fruit in context.', 'The original authored worker rig is posed for story staging. This does not depict an approved climbing technique or finished harvesting performance.', 'The fruit bunch and tree are original project study geometry.'],
  }),
  shot({ id: 'discard', label: '02 / What was left behind', start: 8, end: 18,
    cameraKeyframes: [
      { at: 0, position: [3, 1.25, 4.8], target: [0, .25, 0], fov: 45 },
      { at: 1, position: [1.8, .72, 3], target: [0, .2, 0], fov: 42 },
    ], subjects: [subject('worker', 'authored-story-rig', 'discard-block', [2.4, 0, -.8], [3.1, 0, -.8], -.3, 0, .35)], toy: toy(),
    stageNotes: ['An eating/discarding beat is suggested by a few shell props near the origin, not by final crowd animation.', 'A loose shell settles onto the existing pile early in the shot; hold the discarded shells in frame afterward.', 'The optional original score drops into a quieter lower register for this beat; recorded voice-over is not included.'],
  }),
  shot({ id: 'discovery', label: '03 / A familiar memory', start: 18, end: 28, voiceId: 'discovery',
    cameraKeyframes: [
      { at: 0, position: [3.25, 1.5, 4.3], target: [.55, .85, .8], fov: 44 },
      { at: 1, position: [2.2, 1.35, 3.1], target: [.15, .72, .6], fov: 42 },
    ], subjects: [subject('adult', 'shared-adult-rig', 'reach-for-shell', [1.25, 0, 1.35], [.24, 0, .4], .35, 0, .55)], toy: toy(),
    stageNotes: ['Adult crosses the foreground, notices a shell and stops.', 'The reach/pick-up is blocking direction for an existing original adult rig; final hand contact and facial performance need a later animation pass.', 'Keep the shell at the origin readable while the camera moves closer.'],
  }),
  shot({ id: 'assembly', label: '04 / Two shells and a stick', start: 28, end: 42, voiceId: 'creation',
    cameraKeyframes: [
      { at: 0, position: [2.8, 1.82, 4.5], target: [0, .86, .85], fov: 44 },
      { at: 1, position: [2.2, 1.4, 3.5], target: [0, .74, .72], fov: 42 },
    ], subjects: [subject('adult', 'shared-adult-rig', 'assemble-block', [0, 0, 1.28])], toy: toy({ visible: true, explodeFrom: 1, explodeTo: 0 }),
    stageNotes: ['Reuse the project original two-wheel toy and its existing mount IDs.', 'Scrub the shared exploded pose back to the assembled pose. This is construction blocking, not a realistic recorded fabrication process.', 'Suggest separate future close-ups for axle fitting, fibre wrapping and hand contact after the mechanism is reference-validated.'],
  }),
  shot({ id: 'run', label: '05 / Another run', start: 42, end: 54, voiceId: 'elevation',
    cameraKeyframes: [
      { at: 0, position: [-7.5, 1.55, 4.4], target: [-4, .65, 0], fov: 48 },
      { at: 1, position: [16.5, 1.55, 4.4], target: [20, .65, 0], fov: 48 },
    ], subjects: [subject('adult', 'shared-runner', 'run-with-toy', [-4, 0, 0], [20, 0, 0], -Math.PI / 2)],
    toy: toy({ visible: true, from: [-4, 0, 0], to: [20, 0, 0], heading: -Math.PI / 2, distanceTo: 24 }),
    stageNotes: ['The runner origin is the toy axle; keep its built-in offset behind the guide.', 'Track a straight 24-metre blocking run at 2 m/s. Derive shell rotation from sampled distance and the shared toy radius.', 'The master proposes later race/battle montage inserts; this short animatic represents that elevation with one reusable run shot, not a finished gameplay montage.'],
  }),
  shot({ id: 'legacy', label: '06 / Pass it on', start: 54, end: 66, voiceId: 'legacy',
    cameraKeyframes: [
      { at: 0, position: [3.1, 1.7, 4.9], target: [.1, .8, 1], fov: 44 },
      { at: 1, position: [2.5, 1.35, 4.1], target: [.1, .8, 1], fov: 44 },
    ], subjects: [subject('adult', 'shared-runner', 'teach-block', [0, 0, 0]), subject('child', 'authored-story-rig', 'learn-block', [.72, 0, 1.48], [.45, 0, 1.24], 0, .1, .65)], toy: toy({ visible: true }),
    stageNotes: ['Adult invites the child toward the guide and demonstrates the toy.', 'The original authored 1.05-metre child rig has child proportions; nephew/niece identity and final production appearance remain under review.', 'This is hand-off staging. Do not claim finished shared-grip interaction or recorded character performance.'],
  }),
  shot({ id: 'invitation', label: '07 / One more round?', start: 66, end: 72, voiceId: 'invitation',
    cameraKeyframes: [
      { at: 0, position: [2.5, 1.35, 4.1], target: [0, .7, .8], fov: 44 },
      { at: 1, position: [3, 1.7, 5.2], target: [0, .7, .8], fov: 42 },
    ], subjects: [subject('adult', 'shared-runner', 'hold', [0, 0, 0]), subject('child', 'authored-story-rig', 'hold', [.45, 0, 1.24])], toy: toy({ visible: true }),
    stageNotes: ['Hold the toy, adult and child in a quiet final composition, then show the working title.', 'Use the exact colloquial Tamil invitation and existing English translation. Final title/subtitle remain open.', 'No title sting, recorded voice or music is present in this animatic.'],
  }),
]);

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const vector = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function cameraAt(keys: readonly CameraKeyframe[], progress: number): CameraFrame {
  let right = 1;
  while (right < keys.length - 1 && keys[right].at < progress) right++;
  const a = keys[right - 1], b = keys[right], t = clamp((progress - a.at) / (b.at - a.at), 0, 1);
  return { position: vector(a.position, b.position, t), target: vector(a.target, b.target, t), fov: lerp(a.fov, b.fov, t) };
}

/** Shot/cue intervals are half-open; exact duration samples the final shot's final pose. */
export function sampleTimeline(seconds: number): TimelineSample {
  const time = Number.isNaN(seconds) ? 0 : clamp(seconds, 0, DURATION_SECONDS);
  const found = SHOTS.findIndex(s => time < s.end), index = found < 0 ? SHOTS.length - 1 : found, active = SHOTS[index];
  const progress = clamp((time - active.start) / (active.end - active.start), 0, 1);
  return {
    time, shot: active, index, progress, overallProgress: time / DURATION_SECONDS, finished: time === DURATION_SECONDS,
    camera: cameraAt(active.cameraKeyframes, progress),
    subjects: active.subjects.map(s => {
      const actionProgress = clamp((progress - s.motionStart) / (s.motionEnd - s.motionStart), 0, 1);
      return { id: s.id, representation: s.representation, action: s.action, position: vector(s.from, s.to, actionProgress), heading: s.heading, scale: s.scale, actionProgress };
    }),
    toy: { visible: active.toy.visible, position: vector(active.toy.from, active.toy.to, progress), heading: active.toy.heading,
      explode: lerp(active.toy.explodeFrom, active.toy.explodeTo, progress), distance: lerp(active.toy.distanceFrom, active.toy.distanceTo, progress),
      speed: (active.toy.distanceTo - active.toy.distanceFrom) / (active.end - active.start) },
    subtitle: SUBTITLE_CUES.find(cue => time >= cue.start && time < cue.end) ?? null,
  };
}
