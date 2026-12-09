import * as THREE from 'three';
import { createVandi } from '../game/vehicle/model';
import { loadToyAssets } from '../game/vehicle/assets';
import { DEFAULT_BUILD, buildStats } from '../game/vehicle/catalog';
import { createAdultRig } from '../game/render/adult-rig';
import type { AdultRig } from '../game/render/adult-rig';
import { createStoryRig } from '../game/render/story-rig';
import { aimBone, solveTwoBone } from '../game/render/contact';
import { createPalm, groundTexture } from '../game/render/environment';
import { createVillageFrontage } from '../game/render/village-frontage';
import { ANIMATIC_METADATA, DURATION_SECONDS, SHOTS, sampleTimeline } from './timeline';
import type { TimelineSample, CameraFrame } from './timeline';
import { GameSettingsStore } from '../game/audio/settings';
import { renderProfile } from '../game/render/quality';
import { createStoryScore } from './score';
import './style.css';

const app = document.querySelector<HTMLDivElement>('#cinematic-app')!;
document.title = 'Nungu Vandi · Origin story preview';
app.innerHTML = `<main class="cinematic-shell"><header class="film-header"><a class="film-brand" href="/" aria-label="Nungu Vandi home"><svg viewBox="0 0 60 40" fill="none" aria-hidden="true"><ellipse cx="12" cy="28" rx="7" ry="9" stroke="currentColor" stroke-width="1.7"/><ellipse cx="48" cy="28" rx="7" ry="9" stroke="currentColor" stroke-width="1.7"/><path d="M19 28h22M30 28 41 5" stroke="currentColor" stroke-width="1.7"/><circle cx="42" cy="5" r="3" stroke="currentColor" stroke-width="1.7"/></svg><span><strong>NUNGU VANDI</strong><small lang="ta">நுங்கு வண்டி</small></span></a><span class="film-edition">Origin story / silent storyboard animatic</span><nav class="film-links" aria-label="Project pages"><a href="/design/">Material study</a><a href="/play/?mode=practice">Skip to play →</a></nav></header><section class="film-intro"><div><div class="film-eyebrow">Editorial blocking / 72-second proposal</div><h1>A little toy. <em>A whole childhood.</em></h1></div><p>Watch the story take shape, one shot at a time.<br>This is a silent animatic. Voice, music and final<br>worker / child designs are not included.</p></section><section class="film-stage" aria-label="Silent storyboard viewport"><div class="film-view" id="film-view"></div><div class="film-slate"><div><span class="film-eyebrow" id="film-shot-counter">Shot 01 / 07</span><strong class="film-shot" id="film-shot-label"></strong></div><div class="film-slate-time"><time id="film-clock">0:00 / 1:12</time><span>SILENT · BLOCKING ONLY</span></div></div><div class="film-paused" id="film-paused">Paused · press Play</div><div class="film-end-title" id="film-end-title" hidden>NUNGU VANDI<small lang="ta">நுங்கு வண்டி</small></div><div class="film-captions" aria-label="Voiceover script and subtitles"><span class="film-caption-label" id="film-caption-label">Tamil VO script · not recorded</span><p class="film-tamil" id="film-tamil" lang="ta"></p><p class="film-english" id="film-english"></p></div><div class="film-loading" id="film-loading" role="status"><p>Preparing the shared toy and storyboard stage.</p></div></section><section class="film-controls" aria-label="Animatic playback"><div class="film-play-controls"><button class="film-button primary" id="film-play" disabled>Play animatic</button><button class="film-button" id="film-restart" disabled>Restart</button></div><label class="film-scrub" for="film-scrub"><span>Timeline</span><input id="film-scrub" type="range" min="0" max="${DURATION_SECONDS}" step="0.05" value="0" aria-label="Scrub animatic timeline" disabled /></label><label class="film-subtitle-toggle"><input id="film-subtitles" type="checkbox" checked /> English subtitles</label></section><div class="film-review"><output id="film-state" aria-live="polite">Paused at the beginning.</output><span class="film-key-help" id="film-key-help">Space play/pause · ← → seek 5s · Home / End</span><span id="film-asset-state">Original project assets · no external media</span></div><nav class="film-shots" aria-label="Jump to storyboard shot">${SHOTS.map((shot, i) => `<button class="film-shot-button" data-shot="${i}" aria-pressed="${i === 0}" disabled><strong>${formatTime(shot.start)} — ${formatTime(shot.end)}</strong><span>${shot.label}</span></button>`).join('')}</nav><section class="film-notes" aria-label="Current shot production notes"><div><div class="film-eyebrow">What is on screen</div><h2>Staging, before performance.</h2></div><ul id="film-notes"></ul></section><footer class="film-footer"><span id="film-blocking-note">Worker and child are blocking silhouettes. The adult is an original rig candidate.<br>Fictional rediscovery story · timings and performances remain under review.</span><span><a href="/design/">Explore the shared toy</a><br><a href="/play/?mode=practice">Continue to gameplay →</a></span></footer></main>`;

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
// Keep editorial controls available without making them the normal viewing flow.
const production = document.createElement('details'); production.className = 'film-production';
production.innerHTML = '<summary><span>Storyboard & production notes</span><small>Optional shot controls and staging notes</small></summary>';
production.append(document.querySelector('.film-shots')!, document.querySelector('.film-notes')!);
const productionStatus = document.createElement('p'); productionStatus.className = 'film-production-status';
productionStatus.textContent = `${ANIMATIC_METADATA.voiceOver} ${ANIMATIC_METADATA.timing}`; production.append(productionStatus);
document.querySelector('.film-review')!.after(production);
const scoreControls = document.createElement('div'); scoreControls.className = 'film-score-controls';
scoreControls.innerHTML = '<label class="film-score-toggle"><input id="film-score" type="checkbox" disabled /> Original instrumental score</label><label class="film-score-volume">Volume <input id="film-score-volume" type="range" min="0" max="1" step="0.05" value="0.32" aria-label="Story score volume" disabled /></label><output id="film-score-state" aria-live="polite">Off by default · no recorded voice-over</output>';
document.querySelector('.film-controls')!.after(scoreControls);
document.querySelector('.film-edition')!.textContent = 'Origin story / visual preview';
document.querySelector('.film-intro .film-eyebrow')!.textContent = 'An original story, taking shape';
document.querySelector('.film-intro p')!.innerHTML = 'The things we make stay with us.<br>A first telling, with original characters<br>and a familiar handmade toy.';
document.querySelector('.film-stage')!.setAttribute('aria-label', 'Nungu Vandi origin story preview');
document.querySelector('.film-slate-time span')!.textContent = 'STORY PREVIEW';
get('film-caption-label').hidden = true;
get('film-blocking-note').innerHTML = 'Original authored story rigs · recorded Tamil voice-over pending.<br>A visual story preview; final character performance and timing remain under review.';
get('film-asset-state').textContent = 'Original project assets · no external recordings';
get('film-play').textContent = 'Play story'; get('film-restart').textContent = 'Start again';
const host = get('film-view'), scrub = get<HTMLInputElement>('film-scrub'), englishToggle = get<HTMLInputElement>('film-subtitles');
let settingsStorage: Storage | null = null; try { settingsStorage = localStorage; } catch { /* Read-only session defaults remain available. */ }
const preferences = new GameSettingsStore(settingsStorage, matchMedia('(prefers-reduced-motion: reduce)').matches).settings;
const reducedMotion = preferences.reducedMotion, quality = renderProfile(preferences.renderQuality, devicePixelRatio);
const storyScore = createStoryScore(), scoreToggle = get<HTMLInputElement>('film-score'), scoreVolume = get<HTMLInputElement>('film-score-volume');
scoreVolume.value = String(preferences.volume); storyScore.setVolume(preferences.volume);
let scoreWanted = false, playbackRequest = 0;
let time = 0, playing = false, ready = false, dirty = true, lastShot = -1, lastCue: string | null | undefined;
let disposeStage: (() => void) | undefined, pageGone = false;
window.addEventListener('pagehide', event => {
  setPlaying(false);
  if (!event.persisted) { pageGone = true; storyScore.dispose(); disposeStage?.(); }
});
function formatTime(seconds: number) { return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`; }
function setPlaying(value: boolean) {
  if (!ready) return;
  if (!value) playbackRequest++;
  if (value && time >= DURATION_SECONDS) time = 0;
  playing = value; dirty = true;
  get('film-play').textContent = playing ? 'Pause story' : 'Play story';
  get('film-paused').hidden = playing;
  get('film-state').textContent = playing ? scoreWanted ? 'Playing with the original score.' : 'Playing without sound.' : time >= DURATION_SECONDS ? 'Story preview complete. Watch again or explore the toy.' : `Paused at ${formatTime(time)}.`;
  storyScore.sync(time, playing && scoreWanted);
}
async function requestPlaying(value: boolean) {
  const request = ++playbackRequest;
  if (value && scoreWanted) {
    const enabled = await storyScore.enable();
    if (request !== playbackRequest || pageGone || !ready) return;
    if (!enabled) { scoreWanted = false; scoreToggle.checked = false; scoreVolume.disabled = true; get('film-score-state').textContent = 'Score unavailable here; the story still plays without sound.'; }
  }
  if (request === playbackRequest) setPlaying(value);
}
function seek(seconds: number) { time = Number.isFinite(seconds) ? Math.max(0, Math.min(DURATION_SECONDS, seconds)) : 0; setPlaying(false); dirty = true; }
function paintUI(sample: TimelineSample) {
  get('film-clock').textContent = `${formatTime(sample.time)} / ${formatTime(DURATION_SECONDS)}`;
  scrub.value = String(sample.time); scrub.setAttribute('aria-valuetext', `${formatTime(sample.time)}, ${sample.shot.label}`);
  get('film-paused').textContent = sample.finished ? 'End of animatic · replay available' : 'Paused · press Play';
  get('film-end-title').hidden = sample.shot.stage !== 'invitation';
  if (sample.index !== lastShot) {
    lastShot = sample.index; get('film-shot-counter').textContent = `Shot ${String(sample.index + 1).padStart(2, '0')} / ${String(SHOTS.length).padStart(2, '0')}`;
    get('film-shot-label').textContent = sample.shot.label.replace(/^\d+\s*\/\s*/, '');
    document.querySelectorAll<HTMLButtonElement>('[data-shot]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.shot) === sample.index)));
    get('film-notes').replaceChildren(...sample.shot.stageNotes.map(note => { const li = document.createElement('li'); li.textContent = note; return li; }));
  }
  const cue = sample.subtitle;
  if (cue?.id !== lastCue) {
    lastCue = cue?.id; get('film-tamil').textContent = cue?.tamil ?? '';
    get('film-english').textContent = cue?.english ?? '';
    get('film-caption-label').textContent = cue ? 'Tamil VO script · not recorded' : 'Editorial pause · no audio';
  }
  get('film-english').hidden = !englishToggle.checked || !cue;
  get('film-paused').textContent=sample.finished ? 'Watch again when you are ready' : 'Paused';
}
paintUI(sampleTimeline(0));

function disposeRemainingScene(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  scene.traverse(object => {
    if (object instanceof THREE.Mesh) { geometries.add(object.geometry); for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material); }
    if (object instanceof THREE.InstancedMesh) object.dispose();
  });
  for (const material of materials) for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
  geometries.forEach(item => item.dispose()); materials.forEach(item => item.dispose()); textures.forEach(item => item.dispose()); scene.clear();
}

async function boot() {
  const importedToy = await loadToyAssets(); if (pageGone) return;
  const abort = new AbortController(), owned: (() => void)[] = [];
  let renderer: THREE.WebGLRenderer | undefined, scene: THREE.Scene | undefined, observer: ResizeObserver | undefined, raf = 0, disposed = false;
  disposeStage = () => {
    if (disposed) return; disposed = true; playing = false; ready = false; cancelAnimationFrame(raf); abort.abort(); observer?.disconnect();
    storyScore.dispose();
    owned.reverse().forEach(dispose => dispose()); if (scene) disposeRemainingScene(scene);
    renderer?.dispose(); renderer?.domElement.remove();
  };
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); host.append(renderer.domElement);
    renderer.setPixelRatio(quality.pixelRatio); renderer.shadowMap.enabled = quality.shadows; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.domElement.tabIndex = 0; renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', 'Nungu Vandi origin story preview. Playback starts paused; the original instrumental score is optional. Use the timeline to explore.');
    renderer.domElement.setAttribute('aria-describedby', 'film-key-help');
    scene = new THREE.Scene(); scene.background = new THREE.Color('#dedacb'); scene.fog = new THREE.Fog('#dedacb', 26, 95);
    const camera = new THREE.PerspectiveCamera(44, 1, .025, 160);
    scene.add(new THREE.HemisphereLight('#f5edcf', '#7d634a', 2.8));
    const sun = new THREE.DirectionalLight('#f5d6a3', 3.0); sun.position.set(0, 13, 9); sun.target.position.set(8, 0, 0);
    sun.castShadow = quality.shadows; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 18, bottom: -18, near: .1, far: 65 });
    sun.shadow.normalBias = .025; sun.shadow.bias = -.00012; scene.add(sun, sun.target); owned.push(() => sun.shadow.dispose());
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.MeshStandardMaterial({ color: '#cba38a', map: groundTexture(), roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const palm = createPalm(6.7, .2); palm.position.set(-2, 0, -1); scene.add(palm);
    for (const [x,z] of [[-12,-9],[14,-12],[27,-9]]) { const tree = createPalm(5.8, .2); tree.position.set(x, 0, z); scene.add(tree); }
    const frontage = createVillageFrontage(); frontage.root.position.set(1, 0, -7); scene.add(frontage.root);
    owned.push(() => { frontage.root.removeFromParent(); frontage.dispose(); });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(45, 1.05, .17), new THREE.MeshStandardMaterial({ color: '#c9bda2', roughness: 1 }));
    wall.position.set(8, .525, -10); wall.castShadow = wall.receiveShadow = true; scene.add(wall);
    const toy = createVandi({ ...DEFAULT_BUILD }), loose = new THREE.Group(); scene.add(toy.root, loose);
    const shellPoses = [[-.06,.155,.12,.35,-.25,-.12],[-.37,.155,-.12,-.7,.5,.22],[.32,.155,-.13,.2,.6,-.35],[-.12,.24,-.35,-.25,-.4,.32],[.57,.155,.05,.65,-.2,.15],[-.6,.155,.21,-.4,.3,-.14]];
    for (const [i, pose] of shellPoses.entries()) {
      const part = toy.parts.get(i % 2 ? 'right-shell' : 'left-shell')!.clone(true);
      part.position.set(pose[0],pose[1],pose[2]); part.rotation.set(pose[3],pose[4],pose[5]); loose.add(part);
    }
    owned.push(() => { loose.removeFromParent(); loose.clear(); toy.root.removeFromParent(); toy.dispose(); });
    const fruit = new THREE.Group(), fruitGeometry = new THREE.SphereGeometry(.13, 14, 10), fruitMaterial = new THREE.MeshStandardMaterial({ color: '#514e2e', roughness: .9 });
    for (let i = 0; i < 8; i++) { const item = new THREE.Mesh(fruitGeometry, fruitMaterial); const angle = i * 2.399; item.position.set(Math.sin(angle) * .22, Math.floor(i / 3) * .19, Math.cos(angle) * .18); item.castShadow = true; fruit.add(item); } scene.add(fruit);
    const basket = new THREE.Group(), basketMaterial = new THREE.MeshStandardMaterial({ color:'#9a815a',roughness:1 });
    const basketBody = new THREE.Mesh(new THREE.CylinderGeometry(.31,.23,.3,20,1,true),basketMaterial); basketBody.position.y=.15; basketBody.castShadow=basketBody.receiveShadow=true; basket.add(basketBody);
    for (let i=0;i<6;i++) { const ring=new THREE.Mesh(new THREE.TorusGeometry(.237+i*.013,.007,5,24),basketMaterial); ring.rotation.x=Math.PI/2; ring.position.y=.02+i*.05; basket.add(ring); }
    basket.position.set(-.93,.005,.31); scene.add(basket);
    const worker = createStoryRig('worker'), child = createStoryRig('child'); scene.add(worker.root, child.root);
    owned.push(() => { worker.root.removeFromParent(); child.root.removeFromParent(); worker.dispose(); child.dispose(); });
    const adult = createAdultRig('#c4b38e'), actor = new THREE.Group(); actor.add(adult.root); scene.add(actor);
    owned.push(() => { actor.removeFromParent(); adult.dispose(); });
    adult.root.updateWorldMatrix(true, true);
    const adultAnkle = adult.bones.leftFoot.getWorldPosition(new THREE.Vector3()).y;
    worker.root.updateWorldMatrix(true, true); child.root.updateWorldMatrix(true, true);
    const workerAnkle = worker.bones.leftFoot.getWorldPosition(new THREE.Vector3()).y, childAnkle = child.bones.leftFoot.getWorldPosition(new THREE.Vector3()).y;
    const worldTarget = new THREE.Vector3(), pole = new THREE.Vector3(), cameraTarget = new THREE.Vector3();
    const radius = buildStats({ ...DEFAULT_BUILD }).wheelRadius;
    const fixedCameras: CameraFrame[] = SHOTS.map(shot => {
      const mid = sampleTimeline((shot.start + shot.end) / 2), target = new THREE.Vector3(...mid.camera.target);
      const direction = new THREE.Vector3(...mid.camera.position).sub(target).normalize();
      const span = new THREE.Vector3(...shot.toy.from).distanceTo(new THREE.Vector3(...shot.toy.to));
      const distance = Math.max(new THREE.Vector3(...mid.camera.position).distanceTo(target), span * .7 + 4);
      const position = target.clone().addScaledVector(direction, distance);
      return { position: position.toArray(), target: target.toArray(), fov: Math.max(mid.camera.fov, 50) };
    });
    const ease = (value: number) => { const t = THREE.MathUtils.clamp(value,0,1); return t*t*(3-2*t); };
    function arm(rig: AdultRig, side: 'left'|'right', target: THREE.Vector3, bendPole: THREE.Vector3) {
      const upper=rig.bones[`${side}UpperArm`], lower=rig.bones[`${side}Forearm`], end=rig.bones[`${side}Hand`];
      const result=solveTwoBone(upper.getWorldPosition(new THREE.Vector3()),target,bendPole,lower.position.length(),end.position.length());
      aimBone(upper,lower,result.joint); aimBone(lower,end,result.end);
    }
    function levelFeet(rig: AdultRig, ankleHeight: number) {
      rig.bones.leftFoot.rotation.x=-(rig.bones.leftUpperLeg.rotation.x+rig.bones.leftLowerLeg.rotation.x);
      rig.bones.rightFoot.rotation.x=-(rig.bones.rightUpperLeg.rotation.x+rig.bones.rightLowerLeg.rotation.x);
      rig.root.updateWorldMatrix(true,true);
      const low=Math.min(rig.bones.leftFoot.getWorldPosition(new THREE.Vector3()).y,rig.bones.rightFoot.getWorldPosition(new THREE.Vector3()).y);
      if(low<ankleHeight) { rig.bones.hips.position.y+=ankleHeight-low; rig.root.updateWorldMatrix(true,true); }
    }
    function stage(sample: TimelineSample) {
      toy.root.visible = sample.toy.visible; toy.root.position.fromArray(sample.toy.position); toy.root.rotation.y = sample.toy.heading;
      toy.update(-sample.toy.distance / radius, sample.toy.explode, null); toy.root.updateMatrixWorld(true);
      loose.visible = ['discard','discovery'].includes(sample.shot.stage);
      shellPoses.forEach((pose,i)=>{ loose.children[i].position.set(pose[0],pose[1],pose[2]); loose.children[i].rotation.set(pose[3],pose[4],pose[5]); });
      loose.children[1].position.y += sample.shot.stage === 'discard' ? Math.pow(Math.max(0, 1 - sample.progress * 4), 2) * .65 : 0;
      basket.visible=['harvest','discard','discovery'].includes(sample.shot.stage);
      fruit.visible = sample.shot.stage === 'harvest'; fruit.position.set(-1.7, 5.9, -.9);
      worker.root.visible = child.root.visible = actor.visible = false;
      for (const subject of sample.subjects) {
        if (subject.id === 'worker' || subject.id === 'child') {
          const figure = subject.id === 'worker' ? worker : child; figure.root.visible = true; figure.root.position.fromArray(subject.position); figure.root.rotation.y=subject.heading; figure.root.scale.setScalar(subject.scale); figure.resetPose();
          if (subject.id==='worker' && sample.shot.stage==='harvest') {
            const climb=Math.sin(sample.progress*Math.PI*3);
            figure.bones.spine.rotation.x=-.12;
            figure.bones.leftUpperArm.rotation.x=2.05+climb*.14; figure.bones.rightUpperArm.rotation.x=2.25-climb*.14;
            figure.bones.leftForearm.rotation.x=figure.bones.rightForearm.rotation.x=-.55;
            figure.bones.leftUpperLeg.rotation.x=.85+climb*.2; figure.bones.rightUpperLeg.rotation.x=.35-climb*.2;
            figure.bones.leftLowerLeg.rotation.x=.55; figure.bones.rightLowerLeg.rotation.x=.7;
            figure.bones.head.rotation.x=-.1;
          } else if(subject.id==='worker') {
            const walk=Math.sin(subject.actionProgress*Math.PI*4);
            figure.bones.leftUpperLeg.rotation.x=walk*.15; figure.bones.rightUpperLeg.rotation.x=-walk*.15;
            figure.bones.leftLowerLeg.rotation.x=Math.max(0,-walk)*.3; figure.bones.rightLowerLeg.rotation.x=Math.max(0,walk)*.3;
            figure.bones.rightUpperArm.rotation.x=.6*(1-subject.actionProgress); figure.bones.rightForearm.rotation.x=.3;
            levelFeet(figure,workerAnkle);
          } else {
            figure.bones.head.rotation.x=.12; figure.bones.head.rotation.y=-.12;
            figure.root.updateWorldMatrix(true,true);
            toy.gripSocket.getWorldPosition(worldTarget); worldTarget.x+=.035;
            const rest=figure.bones.leftHand.getWorldPosition(new THREE.Vector3()); rest.lerp(worldTarget,ease(subject.actionProgress));
            figure.root.localToWorld(pole.set(-.42,.65,.12)); arm(figure,'left',rest,pole);
            levelFeet(figure,childAnkle);
          }
          figure.root.updateWorldMatrix(true,true); figure.skeleton.update();
          continue;
        }
        actor.visible = true; actor.position.fromArray(subject.position); actor.rotation.y = subject.heading; actor.scale.setScalar(subject.scale);
        adult.root.position.set(0, 0, subject.representation === 'shared-runner' ? 1.7 : 0); adult.resetPose();
        const run = sample.shot.stage === 'run', phase = sample.toy.distance * 6.5;
        if (run) {
          adult.bones.hips.position.y -= .035; adult.bones.hips.position.z -= .055;
          adult.bones.hips.position.y += Math.abs(Math.sin(phase)) * .012;
          adult.bones.chest.rotation.x = -.10;
          for (const [i, side] of ['left','right'].entries()) {
            const swing = Math.sin(phase + i * Math.PI);
            adult.bones[side === 'left' ? 'leftUpperLeg' : 'rightUpperLeg'].rotation.x = swing * .30;
            adult.bones[side === 'left' ? 'leftLowerLeg' : 'rightLowerLeg'].rotation.x = Math.max(0, -swing) * .46;
          }
          adult.bones.leftUpperArm.rotation.x = Math.sin(phase + Math.PI) * .22;
        } else if (subject.action === 'reach-for-shell' || subject.action === 'assemble-block') {
          const amount = subject.action === 'assemble-block' ? .76 : ease((sample.progress-.18)/.28)*(1-ease((sample.progress-.68)/.22));
          const bend = 1.2 * amount;
          const legLength=adult.bones.leftLowerLeg.position.length()+adult.bones.leftFoot.position.length();
          adult.bones.hips.position.y -= legLength * (1 - Math.cos(bend)); adult.bones.hips.position.z -= .10 * amount;
          adult.bones.spine.rotation.x=-.24*amount; adult.bones.chest.rotation.x = -.18 * amount; adult.bones.head.rotation.x=.13*amount;
          adult.bones.leftUpperLeg.rotation.x = adult.bones.rightUpperLeg.rotation.x = -bend;
          adult.bones.leftLowerLeg.rotation.x = adult.bones.rightLowerLeg.rotation.x = bend * 2;
        } else { const bend=.23; adult.bones.hips.position.z -= .08; adult.bones.hips.position.y-=(adult.bones.leftLowerLeg.position.length()+adult.bones.leftFoot.position.length())*(1-Math.cos(bend)); adult.bones.leftUpperLeg.rotation.x=adult.bones.rightUpperLeg.rotation.x=-bend; adult.bones.leftLowerLeg.rotation.x=adult.bones.rightLowerLeg.rotation.x=bend*2; adult.bones.chest.rotation.x = -.08; adult.bones.leftUpperArm.rotation.x=.35; adult.bones.leftForearm.rotation.x=.35; }
        // Simple absolute-time blocking contact: keep footwear level and lift
        // the pelvis if the pose would otherwise put a sole below the floor.
        if(!run) levelFeet(adult,adultAnkle); actor.updateMatrixWorld(true);
        if(run) for (const [index,side] of (['left','right'] as const).entries()) {
          const p=(sample.toy.distance/.8+(index ? .5 : 0))%1, stance=p<.6;
          const travel=stance ? -.24+.48*p/.6 : .24-.48*(p-.6)/.4;
          actor.localToWorld(worldTarget.set(index ? .105 : -.105,adultAnkle+(stance ? 0 : Math.sin((p-.6)/.4*Math.PI)*.105),1.66+travel));
          actor.localToWorld(pole.set(index ? .11 : -.11,.5,1.1));
          const upper=adult.bones[`${side}UpperLeg`], lower=adult.bones[`${side}LowerLeg`], end=adult.bones[`${side}Foot`];
          const result=solveTwoBone(upper.getWorldPosition(new THREE.Vector3()),worldTarget,pole,lower.position.length(),end.position.length());
          aimBone(upper,lower,result.joint); aimBone(lower,end,result.end);
          end.quaternion.copy(end.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(actor.getWorldQuaternion(new THREE.Quaternion())));
          actor.updateMatrixWorld(true);
        }
        const sharedRunner = subject.representation === 'shared-runner';
        if (sharedRunner && toy.root.visible) {
          toy.gripSocket.getWorldPosition(worldTarget); actor.localToWorld(pole.set(.5, 1.1, 1.5));
          arm(adult,'right',worldTarget,pole);
        } else if(subject.action==='reach-for-shell') {
          const pick=ease((sample.progress-.58)/.25);
          worldTarget.set(-.06,.36,.12).lerp(new THREE.Vector3(.1,1.08,.46),pick);
          actor.localToWorld(pole.set(-.48,.83,-.12)); arm(adult,'left',worldTarget,pole);
          if(sample.progress>.58) {
            adult.bones.leftHand.getWorldPosition(worldTarget); worldTarget.y-=.10;
            loose.children[0].position.copy(loose.worldToLocal(worldTarget));
            loose.children[0].rotation.set(.2+pick*.8,-.3,.1);
          }
        } else if(subject.action==='assemble-block') {
          // Work near the axle while parts separate; the exploded guide socket
          // is a presentation offset, not an appropriate overhead hand target.
          toy.parts.get('joint')!.getWorldPosition(worldTarget); worldTarget.y += .12;
          actor.localToWorld(pole.set(.48,.8,-.2)); arm(adult,'right',worldTarget,pole);
          actor.localToWorld(worldTarget.set(-.16,.54,-.38)); actor.localToWorld(pole.set(-.5,.75,-.2)); arm(adult,'left',worldTarget,pole);
        }
        actor.updateMatrixWorld(true); adult.skeleton.update();
      }
      const frame = reducedMotion ? fixedCameras[sample.index] : sample.camera;
      camera.position.fromArray(frame.position); cameraTarget.fromArray(frame.target); camera.lookAt(cameraTarget);
      if (camera.fov !== frame.fov) { camera.fov = frame.fov; camera.updateProjectionMatrix(); }
      renderer!.render(scene!, camera);
    }
    const resize = () => { const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight); renderer!.setSize(width, height); camera.aspect = width / height; camera.updateProjectionMatrix(); dirty = true; };
    observer = new ResizeObserver(resize); observer.observe(host); resize();
    get('film-play').addEventListener('click', () => { void requestPlaying(!playing); }, { signal: abort.signal });
    get('film-restart').addEventListener('click', () => seek(0), { signal: abort.signal });
    scrub.addEventListener('input', () => seek(Number(scrub.value)), { signal: abort.signal });
    englishToggle.addEventListener('change', () => { dirty = true; paintUI(sampleTimeline(time)); }, { signal: abort.signal });
    scoreToggle.addEventListener('change', async () => {
      scoreWanted=scoreToggle.checked; scoreVolume.disabled=!scoreWanted;
      if(!scoreWanted) { storyScore.sync(time,false); get('film-score-state').textContent='Score off · no recorded voice-over'; return; }
      get('film-score-state').textContent='Preparing the original instrumental study…';
      const enabled=await storyScore.enable();
      if(disposed || pageGone || !scoreWanted || !scoreToggle.checked) return;
      if(!enabled) { scoreWanted=false; scoreToggle.checked=false; scoreVolume.disabled=true; get('film-score-state').textContent='Score unavailable here; the story still plays without sound.'; return; }
      get('film-score-state').textContent='Original instrumental study · no recorded voice-over';
      storyScore.setVolume(Number(scoreVolume.value)); storyScore.sync(time,playing);
    }, {signal:abort.signal});
    scoreVolume.addEventListener('input',()=>storyScore.setVolume(Number(scoreVolume.value)),{signal:abort.signal});
    document.querySelectorAll<HTMLButtonElement>('[data-shot]').forEach(button => button.addEventListener('click', () => seek(SHOTS[Number(button.dataset.shot)].start), { signal: abort.signal }));
    window.addEventListener('keydown', event => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement) return;
      if (event.code === 'Space') { event.preventDefault(); if (!event.repeat) void requestPlaying(!playing); }
      else if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') { event.preventDefault(); seek(time + (event.code === 'ArrowLeft' ? -5 : 5)); }
      else if (event.code === 'Home' || event.code === 'End') { event.preventDefault(); seek(event.code === 'Home' ? 0 : DURATION_SECONDS); }
    }, { signal: abort.signal });
    // Also cancel a pending gesture-triggered score preparation before playback
    // has begun, so completing it cannot start the story in an unfocused tab.
    const pauseWhenAway = () => { setPlaying(false); };
    window.addEventListener('blur', pauseWhenAway, { signal: abort.signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pauseWhenAway(); }, { signal: abort.signal });
    renderer.domElement.addEventListener('webglcontextlost', event => {
      event.preventDefault(); pauseWhenAway(); cancelAnimationFrame(raf); ready = false;
      for (const button of document.querySelectorAll<HTMLButtonElement>('.film-controls button,[data-shot]')) button.disabled = true; scrub.disabled = true;
      scoreToggle.disabled=true; scoreVolume.disabled=true;
      get('film-state').textContent = 'Graphics context lost. Reload to review the animatic.';
      get('film-loading').hidden = false; get('film-loading').innerHTML = '<h2 class="film-error-title">The stage lost its graphics context.</h2><p>Reload to return to the beginning. Your gameplay save is unaffected.</p><button id="film-reload">Reload animatic</button>'; get('film-reload').onclick = () => location.reload();
    }, { signal: abort.signal });
    ready = true; get('film-loading').hidden = true;
    for (const button of document.querySelectorAll<HTMLButtonElement>('.film-controls button,[data-shot]')) button.disabled = false; scrub.disabled = false;
    scoreToggle.disabled=false;
    get('film-asset-state').textContent = `${importedToy ? 'Shared toy GLB' : 'Source toy fallback'} · ${reducedMotion ? 'fixed reduced-motion cameras' : 'camera blocking'} · no audio`;
    get('film-asset-state').textContent=`${importedToy ? 'Shared original toy' : 'Source toy fallback'} · authored story rigs · ${reducedMotion ? 'reduced motion' : 'story preview'}`;
    let previous = performance.now(), lastPaint = -Infinity;
    function frame(now: number) {
      if (disposed) return;
      const dt = Math.min(.1, Math.max(0, (now - previous) / 1000)); previous = now;
      if (playing) { time = Math.min(DURATION_SECONDS, time + dt); dirty = true; if (time >= DURATION_SECONDS) setPlaying(false); }
      if (dirty) {
        const sample = sampleTimeline(time); stage(sample);
        storyScore.sync(time,playing&&scoreWanted);
        if (!playing || now - lastPaint > 75 || sample.index !== lastShot) { paintUI(sample); lastPaint = now; }
        dirty = false;
      }
      raf = requestAnimationFrame(frame);
    }
    stage(sampleTimeline(0)); paintUI(sampleTimeline(0)); raf = requestAnimationFrame(frame);
  } catch (error) {
    console.error(error); disposeStage();
    get('film-loading').hidden = false; get('film-loading').innerHTML = '<h2 class="film-error-title">The storyboard stage could not start.</h2><p>The interactive animatic needs WebGL 2. Reload to try again, or use the links above to return to gameplay or the material study. No gameplay save was changed.</p><button id="film-reload">Try again</button>';
    get('film-reload').onclick = () => location.reload();
    get('film-state').textContent = 'Stage unavailable. Playback remains stopped.';
  }
}
void boot();
