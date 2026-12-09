import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { ANIMATIC_METADATA, DURATION_SECONDS, SHOTS, SUBTITLE_CUES, sampleTimeline } from '../src/cinematic/timeline.ts';

const timestamp = (seconds: number) => {
  const milliseconds = Math.round(seconds * 1000), minutes = Math.floor(milliseconds / 60000);
  return `${String(minutes).padStart(2, '0')}:${String(Math.floor(milliseconds % 60000 / 1000)).padStart(2, '0')}.${String(milliseconds % 1000).padStart(3, '0')}`;
};
test('the shorter animatic has one continuous ordered sequence of the required story beats', () => {
  assert.ok(DURATION_SECONDS >= 60 && DURATION_SECONDS <= 75);
  assert.deepEqual(SHOTS.map(shot => shot.stage), ['harvest', 'discard', 'discovery', 'assembly', 'run', 'legacy', 'invitation']);
  assert.equal(SHOTS[0].start, 0); assert.equal(SHOTS.at(-1)!.end, DURATION_SECONDS);
  for (let i = 0; i < SHOTS.length; i++) {
    const shot = SHOTS[i]; assert.ok(shot.start < shot.end); assert.equal(shot.id, shot.stage);
    if (i) assert.equal(shot.start, SHOTS[i - 1].end);
    assert.ok(Object.isFrozen(shot) && Object.isFrozen(shot.cameraKeyframes));
    assert.equal(shot.cameraKeyframes[0].at, 0); assert.equal(shot.cameraKeyframes.at(-1)!.at, 1);
    for (let j = 1; j < shot.cameraKeyframes.length; j++) assert.ok(shot.cameraKeyframes[j].at > shot.cameraKeyframes[j - 1].at);
  }
});
test('shot boundaries are half-open and the final endpoint holds the final pose', () => {
  SHOTS.forEach((shot, index) => {
    const start = sampleTimeline(shot.start); assert.equal(start.index, index); assert.equal(start.progress, 0);
    assert.equal(sampleTimeline(shot.end - 1e-6).shot.id, shot.id);
    if (index < SHOTS.length - 1) assert.equal(sampleTimeline(shot.end).shot.id, SHOTS[index + 1].id);
  });
  const end = sampleTimeline(DURATION_SECONDS);
  assert.equal(end.shot.id, 'invitation'); assert.equal(end.progress, 1); assert.equal(end.overallProgress, 1); assert.equal(end.finished, true);
});
test('clamping, NaN and infinities always produce finite usable camera and subject samples', () => {
  assert.deepEqual(sampleTimeline(-100), sampleTimeline(0)); assert.deepEqual(sampleTimeline(-Infinity), sampleTimeline(0));
  assert.deepEqual(sampleTimeline(NaN), sampleTimeline(0)); assert.deepEqual(sampleTimeline(Infinity), sampleTimeline(DURATION_SECONDS));
  assert.deepEqual(sampleTimeline(1000), sampleTimeline(DURATION_SECONDS));
  for (let time = 0; time <= DURATION_SECONDS; time += .25) {
    const frame = sampleTimeline(time);
    assert.ok(frame.progress >= 0 && frame.progress <= 1 && frame.overallProgress >= 0 && frame.overallProgress <= 1);
    assert.ok([...frame.camera.position, ...frame.camera.target, frame.camera.fov, ...frame.toy.position, frame.toy.explode, frame.toy.distance, frame.toy.speed].every(Number.isFinite));
    assert.ok(frame.camera.fov >= 30 && frame.camera.fov <= 60);
    for (const subject of frame.subjects) assert.ok([...subject.position, subject.heading, subject.scale, subject.actionProgress].every(Number.isFinite));
  }
});
test('scrubbing in either direction is deterministic and assembly reverses without accumulated state', () => {
  const times = [0, 3, 20, 28, 35, 41.999, 42, 48, 55, 68, 72], expected = times.map(sampleTimeline);
  for (const time of [...times].reverse()) sampleTimeline(time);
  assert.deepEqual(times.map(sampleTimeline), expected);
  assert.equal(sampleTimeline(28).toy.explode, 1); assert.equal(sampleTimeline(35).toy.explode, .5);
  assert.ok(sampleTimeline(41.999).toy.explode < .001); assert.equal(sampleTimeline(42).toy.explode, 0);
  assert.equal(sampleTimeline(35).toy.explode, .5);
});
test('run staging keeps the shared runner axle aligned with the moving toy', () => {
  const frame = sampleTimeline(48), adult = frame.subjects.find(subject => subject.id === 'adult')!;
  assert.equal(frame.shot.id, 'run'); assert.equal(adult.representation, 'shared-runner');
  assert.deepEqual(adult.position, frame.toy.position); assert.deepEqual(frame.toy.position, [8, 0, 0]);
  assert.equal(frame.toy.distance, 12); assert.equal(frame.toy.speed, 2); assert.equal(adult.heading, frame.toy.heading);
});
test('worker and child use original authored story rigs while final performance and voice remain unapproved', () => {
  for (const shot of SHOTS) for (const subject of shot.subjects) {
    assert.ok(['worker', 'adult', 'child'].includes(subject.id));
    if (subject.id === 'worker' || subject.id === 'child') assert.equal(subject.representation, 'authored-story-rig');
  }
  assert.match(ANIMATIC_METADATA.workerAsset, /Original authored/); assert.match(ANIMATIC_METADATA.childAsset, /under review/);
  assert.match(ANIMATIC_METADATA.voiceOver, /Not recorded/); assert.match(ANIMATIC_METADATA.music, /explicit opt-in/);
  assert.equal(ANIMATIC_METADATA.sourceVersion, '0.2'); assert.ok(Object.isFrozen(ANIMATIC_METADATA));
});
test('subtitle cues retain Tamil and English, have provisional non-overlapping intervals and exact on/off boundaries', () => {
  assert.equal(SUBTITLE_CUES.length, 6);
  for (let i = 0; i < SUBTITLE_CUES.length; i++) {
    const cue = SUBTITLE_CUES[i];
    assert.ok(cue.start >= 0 && cue.end <= DURATION_SECONDS && cue.start < cue.end);
    if (i) assert.ok(cue.start >= SUBTITLE_CUES[i - 1].end);
    assert.match(cue.tamil, /[\u0B80-\u0BFF]/); assert.ok(!cue.tamil.includes('\uFFFD')); assert.ok(cue.english.length > 10);
    assert.equal(sampleTimeline(cue.start).subtitle?.id, cue.id);
    assert.notEqual(sampleTimeline(cue.end).subtitle?.id, cue.id);
  }
  assert.equal(sampleTimeline(0).subtitle, null); assert.equal(sampleTimeline(DURATION_SECONDS).subtitle, null);
});
test('delivered WebVTT and voice script match the timeline cue text and timing exactly', async () => {
  const [vtt, script] = await Promise.all([
    readFile(new URL('../public/assets/cinematic/subtitles-en.vtt', import.meta.url), 'utf8'),
    readFile(new URL('../public/assets/cinematic/voice-script-ta.txt', import.meta.url), 'utf8'),
  ]);
  assert.ok(vtt.startsWith('WEBVTT\n')); assert.match(vtt, /Provisional (?:animatic|story) timing/); assert.match(vtt, /optional original instrumental score/); assert.match(script, /Voice-over has not been recorded/);
  const chunks = vtt.trim().split(/\r?\n\r?\n/).slice(2);
  assert.equal(chunks.length, SUBTITLE_CUES.length);
  chunks.forEach((chunk, index) => {
    const [id, range, english] = chunk.split(/\r?\n/), cue = SUBTITLE_CUES[index];
    assert.equal(id, cue.id); assert.equal(range, `${timestamp(cue.start)} --> ${timestamp(cue.end)}`); assert.equal(english, cue.english);
    assert.ok(script.includes(`Provisional cue: ${range}\n${cue.tamil}\n${cue.english}`));
  });
});
test('assembly opening camera contains the adult and separated guide at normal preview aspects', () => {
  const frame=sampleTimeline(28), points=[[0,1.74,1.28],[0,0,1.28],[0,1.61,1.74],[-.675,.155,0],[.675,.155,0]];
  for(const aspect of [16/9,4/3]) {
    const camera=new THREE.PerspectiveCamera(frame.camera.fov,aspect,.025,160);
    camera.position.fromArray(frame.camera.position); camera.lookAt(new THREE.Vector3(...frame.camera.target)); camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
    for(const point of points) { const projected=new THREE.Vector3(...point).project(camera); assert.ok(Math.abs(projected.x)<.94 && Math.abs(projected.y)<.94 && projected.z>-1 && projected.z<1,'opening composition must not crop the head, rod or shell wheels'); }
  }
});
