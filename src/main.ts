import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';
import './garage.css';
import './race.css';
import './battle.css';
import { FixedClock, interpolateState } from './game/core/simulation';
import { createVandi } from './game/vehicle/model';
import { PARTS, mountsForBuild } from './game/vehicle/parts';
import type { PartId } from './game/vehicle/parts';
import { createEnvironment } from './game/render/environment';
import { createRunner } from './game/render/runner';
import { GarageProfile } from './game/core/profile';
import { createGarageUI } from './app/garage';
import type { Build } from './game/vehicle/catalog';
import { createRaceUI } from './app/race-ui';
import { createRaceView } from './game/render/race-view';
import type { RaceSession } from './game/race/session';
import type { Track } from './game/race/tracks';
import { createBattleUI } from './app/battle-ui';
import { createBattleView } from './game/render/battle-view';
import type { BattleSession } from './game/battle/session';
import type { Objective } from './game/battle/rules';
import { createSurfaceFeedback } from './game/render/surface-feedback';
import { GameSettingsStore } from './game/audio/settings';
import type { SettingsPatch } from './game/audio/settings';
import { createGameAudio } from './game/audio/sound';
import { createPerformanceReport } from './game/render/performance';
import { renderProfile } from './game/render/quality';
import { parseLaunchMode } from './app/launch';
import { shouldConfirmHome } from './app/home-navigation';

const app = document.querySelector<HTMLDivElement>('#app')!;
document.title = 'Nungu Vandi · Gameplay prototype';
app.innerHTML = `
  <main aria-label="Nungu Vandi gameplay prototype">
    <div class="viewport" id="viewport"></div><div class="vignette"></div>
    <header class="topbar">
      <div class="brand">
        <svg class="brand-mark" viewBox="0 0 60 40" fill="none" aria-hidden="true"><ellipse cx="12" cy="28" rx="7" ry="9" stroke="currentColor" stroke-width="1.8"/><ellipse cx="48" cy="28" rx="7" ry="9" stroke="currentColor" stroke-width="1.8"/><path d="M19 28h22M30 28 41 5" stroke="currentColor" stroke-width="1.8"/><circle cx="42" cy="5" r="3" stroke="currentColor" stroke-width="1.8"/></svg>
        <div><div class="brand-name">NUNGU VANDI</div><div class="brand-tamil" lang="ta">நுங்கு வண்டி</div></div>
      </div>
      <div class="edition"><span class="status-dot"></span> THE PROTOTYPE SERIES <span style="opacity:.45">/</span> 003 — THE RACING STUDY</div>
    </header>
    <aside class="stage-rail" id="stage-rail"><div class="eyebrow">03 / Racing prototype</div><div class="stage-title">Two roads. One handmade ride.</div><div class="stage-subtitle">Practice, build, or race against AI.<br>Functional prototype · provisional visuals</div></aside>
    <nav class="toolbar" aria-label="Prototype tools">
      <button class="tool" id="race-select" disabled>Race</button>
      <button class="tool" id="garage" aria-pressed="false">Garage <span class="key">G</span></button>
      <button class="tool" id="inspect" aria-pressed="false">Inspect build</button>
      <button class="tool" id="camera">Wheel camera <span class="key">C</span></button>
      <button class="tool" id="reset">Reset <span class="key">R</span></button>
      <button class="tool" id="pause" disabled>Pause <span class="key">Esc</span></button>
    </nav>
    <section class="garage-panel" id="garage-panel" aria-label="Vehicle workshop" hidden></section>
    <aside class="map-card" id="map-card" aria-label="Practice yard location"><div class="eyebrow">The practice yard</div><svg viewBox="0 0 100 130" aria-hidden="true"><rect x="18" y="5" width="64" height="117" rx="2" fill="none" stroke="#8e9a7d" stroke-width=".6"/><ellipse cx="50" cy="64" rx="18" ry="42" fill="none" stroke="#b6b89b" stroke-width=".8" stroke-dasharray="2 3"/><ellipse cx="50" cy="77" rx="8" ry="11" fill="#8f9f9b" opacity=".5"/><rect x="46" y="33" width="8" height="3" fill="#d0b28a"/><path d="M43 105h14" stroke="#dfc28e"/><g id="map-marker"><circle r="3" fill="#f5d6a1"/><path d="M0-7-2-3h4Z" fill="#f5d6a1"/></g></svg><div class="map-note">Free practice · no race timer</div></aside>
    <section class="intro" id="intro"><div class="eyebrow">Made of memories</div><h1>Some things<br>just need<br><i>another run.</i></h1><p>A familiar toy, back on village soil.<br>Push, turn, and find the feeling again.</p><button class="primary" id="start">Take the first run <span aria-hidden="true">↗</span></button><div class="intro-foot">Keyboard & mouse · desktop prototype</div></section>
    <section class="inspection" id="inspection" aria-label="Vehicle component inspection" hidden><div class="eyebrow">The handmade kit</div><h2>Every little part.</h2><div class="parts">${PARTS.map((p, index) => `<button class="part-button" data-part="${p.id}" aria-pressed="false"><span>${String(index + 1).padStart(2, '0')}</span>${p.label}</button>`).join('')}</div><div class="part-description" id="part-description"></div><label class="explode-control" for="explode">Separate the parts <input id="explode" type="range" min="0" max="1" step="0.01" value="0" /></label><div class="inspection-hint">Drag to orbit · scroll to zoom<br>Click a component to inspect its role.</div></section>
    <div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
    <div class="surface-badge" id="surface-badge"><span class="surface-dot"></span><span id="surface-label">Dry earth</span><span id="slip-label">Grip holding</span></div>
    <footer class="bottom-bar"><div class="metrics"><div class="metric"><label>Running speed</label><div><span class="value" id="speed">0.0</span><span class="unit">km/h</span></div></div><div class="metric-divider"></div><div class="metric"><label>Distance</label><div><span class="value small-value" id="distance">0</span><span class="unit">m</span></div></div></div><div class="controls" aria-label="Keyboard controls"><div class="control"><kbd>W</kbd><span>Push</span></div><div class="control"><kbd>S</kbd><span>Brake</span></div><div class="control"><div class="keys"><kbd>A</kbd><kbd>D</kbd></div><span>Steer</span></div><div class="control"><kbd>C</kbd><span>Camera</span></div><div class="control"><kbd>Esc</kbd><span>Pause</span></div></div><div class="footer-label"><div id="mode-label">READY FOR A RUN</div><span>Procedural assets · motion study</span></div></footer>
    <section class="pause-layer" id="pause-layer" aria-label="Game paused" hidden><div class="pause-card" role="dialog" aria-modal="true" aria-labelledby="pause-title"><div class="eyebrow">A moment to breathe</div><h2 id="pause-title">Run paused.</h2><p id="pause-reason">Your Vandi is right where you left it.</p><button class="primary" id="resume">Continue the run <span aria-hidden="true">→</span></button><button class="tool" id="restart-paused">Back to the starting line</button></div></section>
  </main>`;

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const viewport = element('viewport');
element('intro').insertAdjacentHTML('beforeend', '<button class="intro-race" id="intro-race" disabled>Choose a race →</button>');
element('pause-layer').querySelector('.pause-card')!.insertAdjacentHTML('beforeend', '<button class="tool" id="leave-paused-race" hidden>Leave this race</button>');
document.querySelector('.controls')!.insertAdjacentHTML('beforeend', '<div class="control"><kbd>Space</kbd><span>Slide</span></div><div class="control"><kbd>G</kbd><span>Garage</span></div>');

element('race-select').insertAdjacentHTML('afterend', '<button class="tool" id="battle-select" disabled>Battle</button>');
element('intro').insertAdjacentHTML('beforeend', '<button class="intro-race" id="intro-battle" disabled>Enter the playground →</button>');
element('intro').insertAdjacentHTML('beforeend', '<nav class="intro-links" aria-label="Explore Nungu Vandi"><a href="/design/">Explore the toy ↗</a><a href="/cinematic/">Story preview ↗</a></nav>');
const yardControls = document.querySelector('.controls')!.innerHTML;
document.querySelector('.edition')!.innerHTML = '<span class="status-dot"></span> THE PROTOTYPE SERIES / 004 — THE BATTLE STUDY';
element('stage-rail').innerHTML = '<div class="eyebrow">04 / Battle prototype</div><div class="stage-title">See you at the playground.</div><div class="stage-subtitle">Practice, race, or meet an AI rival.<br>Provisional visuals · mechanics in development</div>';

async function boot() {
  element<HTMLButtonElement>('start').disabled = true;
  element<HTMLButtonElement>('inspect').disabled = true;
  element<HTMLButtonElement>('garage').disabled = true;
  element('start').textContent = 'Preparing the yard…';
  let storage: Storage | null = null;
  try { storage = window.localStorage; } catch { /* Preview remains available without browser storage. */ }
  const profile = new GarageProfile(storage);
  const preferences = new GameSettingsStore(storage, matchMedia('(prefers-reduced-motion: reduce)').matches);
  const audio = createGameAudio(preferences.settings);
  const { loadToyAssets } = await import('./game/vehicle/assets');
  await loadToyAssets();
  const { createPhysics } = await import('./game/core/physics');
  const physics = await createPhysics(profile.profile.equipped);
  const { createRace } = await import('./game/race/session');
  const { createBattle } = await import('./game/battle/session');
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch {
    app.innerHTML = '<main class="fatal"><div><h1>A little more graphics power.</h1><p>This 3D prototype needs WebGL 2. Enable hardware acceleration in your desktop browser and reload to try again.</p><button class="primary" id="retry">Try again</button></div></main>';
    element('retry').onclick = () => location.reload();
    return;
  }
  const initialRendering = renderProfile(preferences.settings.renderQuality, devicePixelRatio);
  renderer.setPixelRatio(initialRendering.pixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = initialRendering.shadows; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute('aria-label', '3D Nungu Vandi prototype. Use the keyboard to play or the toolbar to choose a mode and inspect your build.');
  viewport.append(renderer.domElement);
  const performanceReport = createPerformanceReport(renderer);
  const scene = new THREE.Scene();
  const yardEnvironment = createEnvironment(scene);
  const surfaceFeedback = createSurfaceFeedback(scene);
  const yardMap = element('map-card').innerHTML;
  let vehicle = createVandi(profile.profile.equipped);
  let definitions = mountsForBuild(profile.profile.equipped);
  const runner = createRunner();
  const actor = new THREE.Group(); actor.add(vehicle.root, runner.root); scene.add(actor);
  const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.025, 200);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enabled = false; orbit.enableDamping = true; orbit.enablePan = false;
  orbit.minDistance = 0.65; orbit.maxDistance = 6.5;
  orbit.maxPolarAngle = Math.PI / 2 - 0.035;
  const keys = new Set<string>();
  let current = { ...physics.state }, previous = { ...current };
  const fixedClock = new FixedClock();
  let started = false, paused = false, inspecting = false, pov = false;
  let garageOpen = false;
  let race: RaceSession | null = null;
  let raceView: ReturnType<typeof createRaceView> | null = null;
  let raceDemo = false, resultShown = false, rewardSaved = false, startingRace = false;
  let battle: BattleSession | null = null;
  let battleView: ReturnType<typeof createBattleView> | null = null;
  let battleTrial: Objective | undefined, startingBattle = false;
  let explode = 0, targetExplode = 0;
  let selected: PartId | null = null;
  let lastTime = performance.now(), uiTime = 0, noticeEnd = 0;
  let snapCamera = true;
  let lastAudioBattle = '', lastAudioImpact = 0;
  let reducedMotion = preferences.settings.reducedMotion;
  const cameraPosition = new THREE.Vector3(), cameraTarget = new THREE.Vector3();
  const worldPoint = (point: THREE.Vector3) => actor.localToWorld(point);
  function composeInspection() {
    if (inspecting && innerWidth < 1000) {
      // Leave screen space for the parts panel in a narrow preview pane.
      camera.setViewOffset(innerWidth, innerHeight, -Math.min(garageOpen ? 180 : 150, innerWidth * (garageOpen ? 0.27 : 0.22)), 0, innerWidth, innerHeight);
    } else camera.clearViewOffset();
  }

  function toast(message: string, duration = 3400) {
    element('toast').textContent = message; element('toast').hidden = false; noticeEnd = performance.now() + duration;
  }
  const preferencePanel = document.createElement('div'); preferencePanel.id = 'preferences'; preferencePanel.className = 'preferences';
  preferencePanel.innerHTML = '<button class="preferences-open" id="preferences-open" aria-haspopup="dialog" aria-controls="preferences-dialog">Settings</button><dialog class="preferences-dialog" id="preferences-dialog" aria-labelledby="preferences-title"><div class="preferences-body"><header><h2 id="preferences-title">Sound &amp; motion</h2><button class="tool" id="preferences-close" type="button">Close settings</button></header><button class="tool" id="sound-toggle" aria-pressed="false">Sound off</button><label for="sound-volume">Sound volume<input id="sound-volume" type="range" min="0" max="1" step="0.05"></label><label class="motion-option"><input id="motion-reduced" type="checkbox"> Reduce motion</label><p id="preference-status" role="status"></p></div></dialog>';
  app.querySelector('main')!.append(preferencePanel);
  element('preferences-title').textContent = 'Sound & graphics';
  element('preference-status').insertAdjacentHTML('beforebegin', '<label for="render-quality">Graphics<select id="render-quality"><option value="low">Low · lighter rendering</option><option value="balanced">Balanced</option><option value="high">High · detailed shadows</option></select></label>');
  element('pause-layer').querySelector('.pause-card')!.insertAdjacentHTML('beforeend', '<button class="tool" id="pause-settings" type="button">Sound &amp; motion settings</button>');
  const preferenceDialog = element<HTMLDialogElement>('preferences-dialog');
  let preferenceReturnFocus: HTMLElement | null = null;
  function syncPreferenceAccess() {
    element('preferences-open').hidden = preferenceDialog.open || raceUI.menuOpen || battleUI.menuOpen
      || race?.state === 'finished' || battle?.state === 'finished' || !element('pause-layer').hidden;
  }
  async function enableAudioFromGesture(): Promise<boolean> {
    if (preferences.settings.muted || preferences.settings.volume === 0) return false;
    try {
      const enabled = await audio.enable();
      if (!enabled && !preferences.settings.muted) element('preference-status').textContent = 'Sound could not start. Try enabling it again in this browser.';
      return enabled;
    } catch (error) {
      if (!preferences.settings.muted) element('preference-status').textContent = error instanceof Error ? error.message : 'Sound could not start in this browser.';
      return false;
    }
  }
  function silenceAudio() {
    audio.update({ active: false, distance: current.distance, speed: current.speed, surface: current.surface,
      impact: 0, charging: false, modeKey: battle?.id ?? race?.id ?? 'yard' });
  }
  function refreshPreferences() {
    const value = preferences.settings;
    element('sound-toggle').textContent = value.muted ? 'Sound off · enable' : 'Sound on · mute';
    element('sound-toggle').setAttribute('aria-pressed', String(!value.muted));
    element<HTMLInputElement>('sound-volume').value = String(value.volume);
    element<HTMLInputElement>('motion-reduced').checked = value.reducedMotion;
    element<HTMLSelectElement>('render-quality').value = value.renderQuality ?? 'high';
    element('preference-status').textContent = preferences.message;
  }
  function changePreferences(patch: SettingsPatch) {
    let failure = '';
    try {
      const value = preferences.update(patch); audio.setSettings(value); reducedMotion = value.reducedMotion;
      const rendering = renderProfile(value.renderQuality, devicePixelRatio), changeShadows = renderer.shadowMap.enabled !== rendering.shadows;
      renderer.setPixelRatio(rendering.pixelRatio); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = rendering.shadows;
      if (changeShadows) { scene.traverse(object => { if (object instanceof THREE.Mesh) for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.needsUpdate = true; }); renderer.shadowMap.needsUpdate = true; }
    }
    catch (error) { failure = error instanceof Error ? error.message : 'Preferences could not be saved.'; toast(failure); }
    refreshPreferences();
    if (failure) element('preference-status').textContent = failure;
    return !failure;
  }
  element('sound-toggle').onclick = async () => {
    if (changePreferences({ muted: !preferences.settings.muted })) await enableAudioFromGesture();
  };
  element<HTMLInputElement>('sound-volume').onchange = event => {
    if (changePreferences({ volume: Number((event.target as HTMLInputElement).value) })) void enableAudioFromGesture();
  };
  element<HTMLInputElement>('motion-reduced').onchange = event => changePreferences({ reducedMotion: (event.target as HTMLInputElement).checked });
  element<HTMLSelectElement>('render-quality').onchange = event => changePreferences({ renderQuality: (event.target as HTMLSelectElement).value as 'low' | 'balanced' | 'high' });
  function openPreferences(fromPause = false) {
    if (preferenceDialog.open || raceUI.menuOpen || battleUI.menuOpen || race?.state === 'finished' || battle?.state === 'finished'
      || !fromPause && !element('pause-layer').hidden) return;
    preferenceReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    keys.clear(); setPaused(true); element('pause-layer').hidden = true;
    preferenceDialog.showModal(); syncPreferenceAccess(); element('sound-toggle').focus();
  }
  element('preferences-open').onclick = () => openPreferences();
  element('pause-settings').onclick = () => openPreferences(true);
  element('preferences-close').onclick = () => preferenceDialog.close();
  preferenceDialog.addEventListener('close', () => {
    keys.clear(); fixedClock.clear();
    const returnToPause = started && paused && !inspecting && !raceUI.menuOpen && !battleUI.menuOpen && race?.state !== 'finished' && battle?.state !== 'finished';
    if (returnToPause) element('pause-layer').hidden = false;
    syncPreferenceAccess();
    if (returnToPause) element('resume').focus();
    else if (preferenceReturnFocus?.isConnected) preferenceReturnFocus.focus();
  });
  refreshPreferences();
  function setPaused(value: boolean, reason = 'Your Vandi is right where you left it.') {
    if (!started || inspecting || raceUI.menuOpen || battleUI.menuOpen || race?.state === 'finished' || battle?.state === 'finished') return;
    paused = value; keys.clear(); fixedClock.clear(); previous = { ...current };
    element('pause-layer').hidden = !paused || preferenceDialog.open;
    element('pause-reason').textContent = reason;
    element('pause').innerHTML = `${paused ? 'Resume' : 'Pause'} <span class="key">Esc</span>`;
    if (paused) { silenceAudio(); if (!preferenceDialog.open) element<HTMLButtonElement>('resume').focus(); }
    else { void enableAudioFromGesture(); renderer.domElement.focus(); }
    syncPreferenceAccess();
  }
  function selectPart(id: PartId) {
    selected = id;
    element('part-description').textContent = definitions.find(p => p.id === id)!.description;
    document.querySelectorAll<HTMLButtonElement>('[data-part]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.part === id)));
  }
  function replaceVehicle(build: Build) {
    actor.remove(vehicle.root); vehicle.dispose();
    vehicle = createVandi(build); actor.add(vehicle.root);
    definitions = mountsForBuild(build);
    element('inspection').querySelector('.parts')!.innerHTML = definitions.map((p, index) => `<button class="part-button" data-part="${p.id}" aria-pressed="false"><span>${String(index + 1).padStart(2, '0')}</span>${p.label}</button>`).join('');
    selected = null;
  }
  const garageUI = createGarageUI(element('garage-panel'), profile, {
    preview: build => replaceVehicle(build),
    explode: value => { targetExplode = value; },
    equip: build => {
      physics.setBuild(build); current = { ...physics.state }; previous = { ...current }; fixedClock.clear();
      actor.position.set(current.x, current.y, current.z); actor.rotation.y = current.heading; actor.updateMatrixWorld(true);
      orbit.target.copy(worldPoint(new THREE.Vector3(0, 0.75, 0.6)));
      const framing = innerWidth < 760 ? 1.7 : 1;
      camera.position.copy(worldPoint(new THREE.Vector3(2.3 * framing, 0.75 + 0.7 * framing, 0.6 + 2.1 * framing))); orbit.update();
      toast('Build equipped and saved.');
    },
    close: test => { inspect(false); if (test) beginRun(); },
  });
  const raceUI = createRaceUI(app.querySelector('main')!, profile, {
    start: (track, demo) => { void startRace(track, demo); },
    close: closeRaceMenu,
    exit: () => { leaveRace(); openRaceMenu(); },
    retry: () => { if (race) void startRace(race.track, raceDemo); },
    garage: () => { leaveRace(); toggleGarage(); },
    saveReward,
  });
  const battleUI = createBattleUI(app.querySelector('main')!, profile, {
    start: trial => { void startBattle(trial); }, close: closeBattleMenu,
    exit: () => { leaveBattle(); openBattleMenu(); },
    retry: () => { void startBattle(battleTrial); },
    garage: () => { leaveBattle(); toggleGarage(); }, save: saveBattleReward,
  });
  const brand = document.querySelector('.brand')!;
  const homeLink = document.createElement('a'); homeLink.className = 'brand brand-home'; homeLink.href = '/';
  homeLink.setAttribute('aria-label', 'Nungu Vandi home'); homeLink.innerHTML = brand.innerHTML; brand.replaceWith(homeLink);
  const homeDialog = document.createElement('dialog'); homeDialog.className = 'home-confirm';
  homeDialog.setAttribute('aria-labelledby', 'home-confirm-title');
  homeDialog.innerHTML = '<h2 id="home-confirm-title">Return home?</h2><p>This match is unfinished. Leaving earns no coins. Your saved build and balance stay intact.</p><button class="primary" id="confirm-home">Leave match &amp; return home</button><button class="tool" id="cancel-home">Stay in the match</button>';
  app.querySelector('main')!.append(homeDialog);
  let pausedBeforeHome = false, leavingHome = false;
  homeLink.onclick = event => {
    if (raceUI.menuOpen || battleUI.menuOpen || preferenceDialog.open) { event.preventDefault(); return; }
    if (!shouldConfirmHome(race, battle)) return;
    event.preventDefault(); pausedBeforeHome = paused; setPaused(true); silenceAudio();
    element('pause-layer').hidden = true; homeDialog.showModal(); element('cancel-home').focus();
  };
  element('pause-layer').querySelector('.pause-card')!.insertAdjacentHTML('beforeend', '<button class="tool" id="pause-home" type="button">Return home</button>');
  element('pause-home').onclick = () => homeLink.click();
  element('cancel-home').onclick = () => homeDialog.close();
  element('confirm-home').onclick = () => { leavingHome = true; keys.clear(); silenceAudio(); location.assign('/'); };
  homeDialog.addEventListener('close', () => { if (!leavingHome) setPaused(pausedBeforeHome); });
  document.title = 'Nungu Vandi | Playground';
  document.querySelector('.edition')!.textContent = 'VILLAGE PLAYGROUND / DEVELOPMENT PREVIEW';
  document.querySelector('.footer-label span')!.textContent = 'YOUR HANDMADE RIDE';
  async function startBattle(trial?: Objective) {
    if (startingBattle || startingRace) return;
    void enableAudioFromGesture();
    startingBattle = true; paused = true; keys.clear(); fixedClock.clear();
    if (inspecting) inspect(false);
    try {
      const next = await createBattle({ ...profile.profile.equipped }, `battle-${crypto.randomUUID()}`, trial);
      if (race) leaveRace();
      battleView?.dispose(); battle?.dispose(); battle = next;
      battleTrial = trial; resultShown = false; rewardSaved = false;
      battleView = createBattleView(scene, battle); raceUI.hide();
      yardEnvironment.visible = false; actor.visible = false;
      scene.background = new THREE.Color('#d8d0b6'); scene.fog = new THREE.Fog('#d8d0b6', 30, 110);
      current = { ...battle.fighters[0].physics.state }; previous = { ...current };
      started = true; paused = false; snapCamera = true;
      for (const id of ['intro', 'pause-layer', 'stage-rail', 'surface-badge']) element(id).hidden = true;
      for (const id of ['garage', 'inspect', 'reset', 'race-select']) element<HTMLButtonElement>(id).disabled = true;
      element<HTMLButtonElement>('pause').disabled = false;
      element('battle-select').textContent = 'Leave battle'; element('restart-paused').textContent = 'Restart battle · new card';
      element('leave-paused-race').hidden = false; element('leave-paused-race').textContent = 'Leave this battle';
      element('pause').innerHTML = 'Pause <span class="key">Esc</span>';
      document.querySelector('.controls')!.innerHTML = '<div class="control"><kbd>W/S</kbd><span>Push / reverse</span></div><div class="control"><kbd>A/D</kbd><span>Steer</span></div><div class="control"><kbd>Space</kbd><span>Charge</span></div><div class="control"><kbd>Shift</kbd><span>Guard</span></div>';
      element('map-card').hidden = false; element('map-card').setAttribute('aria-label', 'Battle arena location');
      element('map-card').innerHTML = '<div class="eyebrow">The playground</div><svg viewBox="0 0 100 130" aria-hidden="true"><circle cx="50" cy="65" r="36" fill="#b99b6433" stroke="#dfc28e"/><circle cx="50" cy="65" r="2" fill="#dfc28e"/><circle id="battle-map-0" r="3" fill="#f2c779"/><circle id="battle-map-1" r="3" fill="#86b3bd"/></svg><div class="map-note">Gold: you · blue: Kavin<br>Chalk ring: 7.2 m radius</div>';
      battleUI.begin(battle, !!trial); battleUI.update(battle); renderer.domElement.focus();
      toast(trial ? 'AI trial only. No rewards or profile changes.' : 'Builds locked. Watch the shared card, then W/S move, Space charge, Shift guard.', 5000);
    } catch (error) {
      console.error(error); leaveBattle(); battleUI.select(); toast('The battle could not start. Your saved garage is unchanged.');
    } finally { startingBattle = false; }
  }
  function leaveBattle() {
    battleView?.dispose(); battleView = null; battle?.dispose(); battle = null; battleUI.hide();
    element('battle-select').textContent = 'Battle'; element<HTMLButtonElement>('reset').disabled = false;
    element<HTMLButtonElement>('race-select').disabled = false;
    document.querySelector('.controls')!.innerHTML = yardControls;
    element('leave-paused-race').textContent = 'Leave this race';
    leaveRace(); element('surface-badge').hidden = false;
  }
  function openBattleMenu() {
    if (race || startingRace || startingBattle) return;
    paused = true; keys.clear(); fixedClock.clear(); element('pause-layer').hidden = true;
    if (battle) { battleUI.confirmExit(); return; }
    if (inspecting) inspect(false);
    raceUI.hide(); element('intro').hidden = true; battleUI.select();
  }
  function closeBattleMenu() {
    battleUI.hideMenu(); keys.clear(); fixedClock.clear();
    if (battle) { void enableAudioFromGesture(); paused = false; element('pause').innerHTML = 'Pause <span class="key">Esc</span>'; renderer.domElement.focus(); }
    else if (started) { paused = false; setPaused(true); }
    else { paused = false; element('intro').hidden = false; }
  }
  function saveBattleReward() {
    if (!battle || battle.state !== 'finished') return;
    if (!battleTrial) {
      try { profile.awardBattle(battle.id, battle.outcome); rewardSaved = true; }
      catch (error) { rewardSaved = false; toast(error instanceof Error ? error.message : 'Reward save is pending.', 7000); }
    }
    battleUI.showResult(battle, !!battleTrial, rewardSaved);
  }
  function raceMap(track: Track) {
    element('map-card').setAttribute('aria-label', `${track.name} location`);
    const path = track.points.map(p => `${(50 + p.x * 1.5).toFixed(1)},${(72 + p.z * 1.5).toFixed(1)}`).join(' ');
    element('map-card').innerHTML = `<div class="eyebrow">${track.name}</div><svg viewBox="0 0 100 130" aria-hidden="true"><polygon points="${path}" fill="none" stroke="#b7b693" stroke-width="${track.width * 1.5}" opacity=".28"/><polygon points="${path}" fill="none" stroke="#dfc28e" stroke-width=".7"/>${track.gates.map((g, i) => `<circle id="race-map-gate-${i}" cx="${50 + g.x * 1.5}" cy="${72 + g.z * 1.5}" r="1.7" fill="#a6ae92"/>`).join('')}${race!.racers.map((r, i) => `<circle id="race-map-${r.id}" r="${i === 0 ? 2.7 : 2}" fill="${i === 0 ? '#f2c779' : '#a5beba'}"/>`).join('')}</svg><div class="map-note">Gold: you · pale: opponents</div>`;
  }
  async function startRace(track: Track, demo: boolean) {
    if (startingRace || startingBattle || battle) return;
    void enableAudioFromGesture();
    startingRace = true; paused = true; keys.clear(); fixedClock.clear();
    if (inspecting) inspect(false);
    try {
      const next = await createRace(track, { ...profile.profile.equipped }, `race-${crypto.randomUUID()}`);
      raceView?.dispose(); race?.dispose(); race = next;
      raceDemo = demo; resultShown = false; rewardSaved = false;
      raceView = createRaceView(scene, race);
      yardEnvironment.visible = false; actor.visible = false;
      scene.background = new THREE.Color(track.id === 'village' ? '#d8d0b6' : '#becbca');
      scene.fog = new THREE.Fog(track.id === 'village' ? '#d8d0b6' : '#becbca', 32, 125);
      current = { ...race.racers[0].physics.state }; previous = { ...current };
      started = true; paused = false; snapCamera = true;
      element('intro').hidden = true; element('pause-layer').hidden = true; element('stage-rail').hidden = true;
      element('surface-badge').hidden = false; element('map-card').hidden = false;
      element<HTMLButtonElement>('garage').disabled = true; element<HTMLButtonElement>('inspect').disabled = true;
      element<HTMLButtonElement>('pause').disabled = false;
      element<HTMLButtonElement>('battle-select').disabled = true;
      element('race-select').textContent = 'Leave race'; element('reset').innerHTML = 'Recover <span class="key">R</span>';
      element('restart-paused').textContent = 'Restart this race'; element('leave-paused-race').hidden = false;
      element('pause').innerHTML = 'Pause <span class="key">Esc</span>';
      raceMap(track); raceUI.begin(race, demo); renderer.domElement.focus();
      toast(demo ? 'AI trial · demonstration only, no coins or personal best.' : 'Build locked. Cross the gates in order. R recovers with a 3-second delay.', 4500);
    } catch (error) {
      console.error(error); leaveRace(); raceUI.select(); toast('The race could not start. Your saved garage is unchanged.');
    } finally { startingRace = false; }
  }
  function leaveRace() {
    raceView?.dispose(); raceView = null; race?.dispose(); race = null; raceUI.hide();
    yardEnvironment.visible = true; actor.visible = true;
    scene.background = new THREE.Color('#d8d0b6'); scene.fog = new THREE.Fog('#d8d0b6', 27, 115);
    current = physics.reset(); previous = { ...current }; keys.clear(); fixedClock.clear(); snapCamera = true;
    started = false; paused = false; element('intro').hidden = false; element('stage-rail').hidden = false; element('pause-layer').hidden = true;
    element('map-card').innerHTML = yardMap; element('map-card').hidden = false;
    element('map-card').setAttribute('aria-label', 'Practice yard location');
    element<HTMLButtonElement>('garage').disabled = false; element<HTMLButtonElement>('inspect').disabled = false;
    element<HTMLButtonElement>('pause').disabled = true;
    element<HTMLButtonElement>('battle-select').disabled = false;
    element('race-select').textContent = 'Race'; element('reset').innerHTML = 'Reset <span class="key">R</span>'; element('pause').innerHTML = 'Pause <span class="key">Esc</span>';
    element('restart-paused').textContent = 'Back to the starting line'; element('leave-paused-race').hidden = true;
    physics.setBuild(profile.profile.equipped); current = { ...physics.state }; previous = { ...current }; replaceVehicle(profile.profile.equipped);
    // Result callbacks can open inspection before the next animation frame.
    // Frame the reset toy, rather than the actor's last race/battle position.
    actor.position.set(current.x, current.y, current.z); actor.rotation.y = current.heading; actor.updateMatrixWorld(true);
  }
  function openRaceMenu() {
    if (battle || startingBattle || startingRace) return;
    battleUI.hide();
    if (race) { paused = true; keys.clear(); fixedClock.clear(); element('pause-layer').hidden = true; raceUI.confirmExit(); return; }
    if (inspecting) inspect(false);
    paused = true; keys.clear(); fixedClock.clear(); element('intro').hidden = true; element('pause-layer').hidden = true; raceUI.select();
  }
  function closeRaceMenu() {
    raceUI.hideMenu(); keys.clear(); fixedClock.clear();
    if (race) { void enableAudioFromGesture(); paused = false; element('pause').innerHTML = 'Pause <span class="key">Esc</span>'; renderer.domElement.focus(); }
    else if (started) { paused = false; setPaused(true); }
    else { paused = false; element('intro').hidden = false; }
  }
  function saveReward() {
    if (!race || race.state !== 'finished') return;
    if (!raceDemo) {
      try { profile.awardRace(race.id, race.playerPlace, race.track.id, race.racers[0].progress.finishTime!); rewardSaved = true; }
      catch (error) { rewardSaved = false; toast(error instanceof Error ? error.message : 'Reward save is pending.', 7000); }
    }
    raceUI.showResult(race, raceDemo, rewardSaved);
  }
  function inspect(value: boolean) {
    if (battle && value) { toast('Build locked. Leave this battle to inspect or change it.'); return; }
    if (race && value) { toast('Your build is locked during a race. Leave the race to change it.'); return; }
    if (!value && garageOpen) { garageOpen = false; replaceVehicle(profile.profile.equipped); }
    inspecting = value; keys.clear(); fixedClock.clear(); previous = { ...current };
    if (value) { current = physics.halt(); previous = { ...current }; }
    element('inspection').hidden = !value || garageOpen;
    element('garage-panel').hidden = !garageOpen;
    element('surface-badge').hidden = value;
    element('map-card').hidden = garageOpen;
    element('stage-rail').classList.toggle('inspection-active', value);
    element('intro').hidden = value || started;
    element('pause-layer').hidden = true;
    element('inspect').setAttribute('aria-pressed', String(value && !garageOpen));
    element('inspect').textContent = value && !garageOpen ? 'Return to yard' : 'Inspect build';
    element('garage').setAttribute('aria-pressed', String(garageOpen));
    element<HTMLButtonElement>('camera').disabled = value;
    element<HTMLButtonElement>('pause').disabled = value || !started;
    orbit.enabled = value;
    if (value) {
      selectPart('guide-rod');
      actor.updateMatrixWorld(true);
      orbit.target.copy(worldPoint(new THREE.Vector3(0, 0.75, 0.6)));
      const framing = innerWidth < 760 ? (garageOpen ? 1.7 : 1.5) : 1;
      camera.position.copy(worldPoint(new THREE.Vector3(2.3 * framing, 0.75 + 0.7 * framing, 0.6 + 2.1 * framing)));
      camera.fov = 42; camera.updateProjectionMatrix(); orbit.update();
      toast(garageOpen ? 'Preview parts, then equip a build to test it.' : 'Movement is held while you inspect the kit.');
    } else {
      targetExplode = 0; explode = 0; element<HTMLInputElement>('explode').value = '0'; selected = null;
      snapCamera = true;
      // Leaving inspection resumes only after a deliberate user action.
      if (started) setPaused(true, 'Inspection finished. Continue when you’re ready.');
    }
    composeInspection();
  }
  function reset() {
    if (battle) { toast('No recovery during a battle. Use S to reverse or Esc for match options.'); return; }
    if (race) {
      if (race.state === 'racing') { race.recover(); current = { ...race.racers[0].physics.state }; previous = { ...current }; snapCamera = true; toast('Recovered to your last checkpoint · 3-second delay.'); }
      return;
    }
    current = physics.reset(); previous = { ...current }; fixedClock.clear(); keys.clear(); snapCamera = true;
    actor.position.set(current.x, current.y, current.z); actor.rotation.y = current.heading;
    if (inspecting) { inspect(false); }
    toast('Back at the starting line.');
  }
  function switchCamera() {
    if (inspecting) return;
    pov = !pov; snapCamera = true;
    element('camera').innerHTML = `${pov ? 'Runner camera' : 'Wheel camera'} <span class="key">C</span>`;
    toast(pov ? 'Wheel view · close to the road.' : 'Runner view · follow the whole toy.');
  }
  function beginRun(fromGesture = true) {
    if (fromGesture) void enableAudioFromGesture();
    started = true; paused = false; element('intro').hidden = true;
    element('pause-layer').hidden = true;
    element('pause').innerHTML = 'Pause <span class="key">Esc</span>';
    element<HTMLButtonElement>('pause').disabled = false;
    element('stage-rail').innerHTML = '<div class="eyebrow">02 / Handling study</div><div class="stage-title">Feel what changes.</div><div class="stage-subtitle">Wet earth ahead. Solid obstacles beyond.<br>G opens your garage. Space loosens grip.</div>';
    keys.clear(); fixedClock.clear(); previous = { ...current };
    snapCamera = true; renderer.domElement.focus(); toast('W to push · A / D to steer · Space to slide · G for garage.');
  }
  function toggleGarage() {
    if (battle) { toast('Build locked. Finish or leave this battle before opening the garage.'); return; }
    if (race) { toast('Build locked. Finish or leave this race before opening the garage.'); return; }
    if (garageOpen) { inspect(false); return; }
    if (inspecting) inspect(false);
    garageOpen = true; garageUI.open(); inspect(true);
  }
  element('start').onclick = () => beginRun();
  element('race-select').onclick = openRaceMenu;
  element('intro-race').onclick = openRaceMenu;
  element('battle-select').onclick = openBattleMenu;
  element('intro-battle').onclick = openBattleMenu;
  element('inspect').onclick = () => { if (garageOpen) { inspect(false); inspect(true); } else inspect(!inspecting); };
  element('garage').onclick = toggleGarage;
  element('camera').onclick = switchCamera;
  element('reset').onclick = reset;
  element('pause').onclick = () => setPaused(!paused);
  element('resume').onclick = () => setPaused(false);
  element('restart-paused').onclick = () => { if (battle) void startBattle(battleTrial); else if (race) void startRace(race.track, raceDemo); else { reset(); setPaused(false); } };
  element('leave-paused-race').onclick = () => battle ? openBattleMenu() : openRaceMenu();
  element('pause-layer').addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const buttons = [...element('pause-layer').querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].filter(button => !button.hidden);
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  element<HTMLInputElement>('explode').oninput = event => { targetExplode = Number((event.target as HTMLInputElement).value); };
  element('inspection').addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-part]');
    if (button) selectPart(button.dataset.part as PartId);
  });

  const controlled = new Set(['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyR', 'KeyG', 'Escape']);
  window.addEventListener('keydown', event => {
    if (!controlled.has(event.code)) return;
    // Native dialog owns Escape/Tab and makes the game inert while preferences are open.
    if (preferenceDialog.open || homeDialog.open || (event.target as HTMLElement).closest('#preferences')) return;
    if (battleUI.menuOpen) { if (event.code === 'Escape') { event.preventDefault(); closeBattleMenu(); } return; }
    if (raceUI.menuOpen) { if (event.code === 'Escape') { event.preventDefault(); closeRaceMenu(); } return; }
    if (event.target instanceof HTMLInputElement) return;
    if (event.code === 'Space' && event.target instanceof HTMLButtonElement) return;
    if (paused && event.code !== 'Escape' && event.code !== 'KeyG') return;
    event.preventDefault();
    if (event.repeat && ['KeyC', 'KeyR', 'KeyG', 'Escape'].includes(event.code)) return;
    if (event.code === 'KeyC') switchCamera();
    else if (event.code === 'KeyR') reset();
    else if (event.code === 'KeyG') toggleGarage();
    else if (event.code === 'Escape') inspecting ? inspect(false) : setPaused(!paused);
    else { keys.add(event.code); if (event.code === 'KeyW' || event.code === 'ArrowUp') void enableAudioFromGesture(); }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => { keys.clear(); setPaused(true, 'The window lost focus. Continue to keep running.'); });
  document.addEventListener('visibilitychange', () => {
    keys.clear(); fixedClock.clear(); lastTime = performance.now();
    if (document.hidden) setPaused(true, 'The tab was hidden. Continue to keep running.');
  });
  window.addEventListener('pagehide', event => { silenceAudio(); if (!event.persisted) audio.dispose(); });
  window.addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; composeInspection(); camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  renderer.domElement.tabIndex = -1;
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault(); setPaused(true, 'Graphics context lost. Reload this page to restart the prototype.');
    toast('Graphics context lost. Reload the page to restart.', 60000);
  });

  const raycaster = new THREE.Raycaster();
  let pointerDown = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', event => { pointerDown = new THREE.Vector2(event.clientX, event.clientY); });
  renderer.domElement.addEventListener('pointerup', event => {
    if (!inspecting || pointerDown.distanceTo(new THREE.Vector2(event.clientX, event.clientY)) > 5) return;
    const bounds = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2((event.clientX - bounds.left) / bounds.width * 2 - 1, -(event.clientY - bounds.top) / bounds.height * 2 + 1), camera);
    const hit = raycaster.intersectObject(vehicle.root, true)[0];
    if (hit?.object.userData.partId) selectPart(hit.object.userData.partId as PartId);
  });

  function render(now: number) {
    const workStart = performance.now();
    const elapsed = Math.max(0, Math.min((now - lastTime) / 1000, 0.1)); lastTime = now;
    syncPreferenceAccess();
    const active = started && !paused && !inspecting && !preferenceDialog.open && !homeDialog.open && !raceUI.menuOpen && !battleUI.menuOpen && race?.state !== 'finished' && battle?.state !== 'finished';
    let alpha = 1;
    if (active) {
      alpha = fixedClock.advance(elapsed, () => {
        previous = { ...current };
        const command = {
          push: keys.has('KeyW') || keys.has('ArrowUp'), brake: keys.has('KeyS') || keys.has('ArrowDown'),
          steer: Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')),
          drift: keys.has('Space'),
        };
        if (battle) {
          battle.tick({ ...command, brake: false, reverse: command.brake, charge: keys.has('Space'), guard: keys.has('ShiftLeft') || keys.has('ShiftRight') }, !!battleTrial);
          current = { ...battle.fighters[0].physics.state }; previous = { ...battle.fighters[0].previous };
          if (battle.state === 'finished' && !resultShown) { resultShown = true; saveBattleReward(); }
        } else if (race) {
          race.tick(command, raceDemo, raceDemo); current = { ...race.racers[0].physics.state }; previous = { ...race.racers[0].previous };
          if (race.state === 'finished' && !resultShown) { resultShown = true; saveReward(); }
        } else current = physics.step(command);
        if (current.boundaryContact && !previous.boundaryContact) toast(race ? 'Course barrier. Steer back toward the road, or press R to recover.' : 'Bamboo boundary. Steer away while pushing, or press R to reset.');
        else if (current.impact > 1 && previous.impact < 0.1) toast('Solid contact. Try a different approach around the obstacle.');
        else if (current.surface === 'wet' && previous.surface !== 'wet') toast('Wet earth: less grip. Brake early and turn gently.');
      });
    }
    const display = interpolateState(previous, current, alpha);
    actor.position.set(display.x, display.y, display.z); actor.rotation.y = display.heading; actor.updateMatrixWorld(true);
    explode = reducedMotion ? targetExplode : THREE.MathUtils.damp(explode, targetExplode, 8, elapsed);
    if (!race && !battle) vehicle.update(display.wheelAngle, explode, inspecting ? selected : null);
    // A near-axle camera otherwise intersects the long rod behind it.
    // Hide only the two near-camera parts in wheel view; the full kit stays intact.
    vehicle.parts.get('guide-rod')!.visible = inspecting || !pov;
    vehicle.parts.get('grip')!.visible = inspecting || !pov;
    runner.root.visible = !inspecting && !pov;
    const activePhysics = battle?.fighters[0].physics ?? race?.racers[0].physics ?? physics;
    const velocity = activePhysics.velocity();
    if (!race && !battle) runner.update(display.distance, display.speed, now / 1000, {
      signedSpeed: velocity.x * -Math.sin(display.heading) + velocity.z * -Math.cos(display.heading),
      gripWorld: vehicle.gripSocket.getWorldPosition(new THREE.Vector3()), grounded: display.grounded,
    });
    if (inspecting) {
      orbit.update();
    } else {
      const targetFov = pov ? 68 : 48;
      if (camera.fov !== targetFov) { camera.fov = targetFov; camera.updateProjectionMatrix(); }
      cameraPosition.copy(worldPoint(pov ? new THREE.Vector3(0, 0.33, 0.55) : new THREE.Vector3(started ? 1.8 : 2.7, started ? 1.63 : 1.45, started ? 4.6 : 4.1)));
      cameraTarget.copy(worldPoint(pov ? new THREE.Vector3(0, 0.24, -4) : new THREE.Vector3(0, 0.72, 0.66)));
      const follow = snapCamera || reducedMotion ? 1 : 1 - Math.exp(-elapsed * 7);
      camera.position.lerp(cameraPosition, follow);
      orbit.target.lerp(cameraTarget, follow);
      camera.lookAt(orbit.target); snapCamera = false;
    }
    raceView?.update(alpha, pov, camera);
    battleView?.update(alpha, pov, camera);
    const battleImpact = battle && battle.id === lastAudioBattle && battle.impactCount > lastAudioImpact ? 2 : 0;
    lastAudioBattle = battle?.id ?? ''; lastAudioImpact = battle?.impactCount ?? 0;
    audio.update({ active: active && (!race || race.state === 'racing') && (!battle || battle.state === 'fighting'),
      distance: display.distance, speed: display.speed, surface: display.surface, impact: battle ? battleImpact : display.impact,
      charging: (battle?.fighters[0].burst ?? 0) > 0, modeKey: battle?.id ?? race?.id ?? 'yard' });
    surfaceFeedback.update(display, elapsed, active && !reducedMotion, battle ? 'battle' : race ? race.track.id : 'yard');
    renderer.render(scene, camera);
    performanceReport.sample(now, performance.now() - workStart);
    uiTime += elapsed;
    if (uiTime > 0.1) {
      uiTime = 0;
      element('speed').textContent = (current.speed * 3.6).toFixed(1);
      element('distance').textContent = current.distance.toFixed(0);
      element('mode-label').textContent = race ? raceDemo ? 'AI TRIAL · NO REWARDS' : 'RACE · BUILD LOCKED' : garageOpen ? 'THE WORKSHOP' : inspecting ? 'INSPECTING THE KIT' : paused ? 'RUN PAUSED' : !started ? 'READY FOR A RUN' : pov ? 'WHEEL VIEW' : 'ON FOOT · RUNNER VIEW';
      element('surface-label').textContent = current.surface === 'wet' ? 'Wet earth' : 'Dry earth';
      element('surface-badge').classList.toggle('wet', current.surface === 'wet');
      element('slip-label').textContent = current.lateralSlip > 0.5 ? `Sliding · ${current.lateralSlip.toFixed(1)} m/s` : 'Grip holding';
      if (battle) {
        element('mode-label').textContent = battleTrial ? 'AI BATTLE TRIAL · NO REWARDS' : 'BATTLE · BUILD LOCKED';
        battleUI.update(battle);
        battle.fighters.forEach((f, i) => element(`battle-map-${i}`).setAttribute('transform', `translate(${50 + f.physics.state.x * 5},${65 + f.physics.state.z * 5})`));
      } else if (race) {
        raceUI.update(race);
        race.racers.forEach(r => element(`race-map-${r.id}`).setAttribute('transform', `translate(${50 + r.physics.state.x * 1.5},${72 + r.physics.state.z * 1.5})`));
        race.track.gates.forEach((_, i) => element(`race-map-gate-${i}`).setAttribute('fill', i === race!.racers[0].progress.nextGate ? '#f2c779' : '#889378'));
      } else {
        const mx = 50 + current.x * 64 / 24, my = 5 + (current.z + 32.7) / 41.4 * 117;
        element('map-marker').setAttribute('transform', `translate(${mx},${my}) rotate(${-current.heading * 180 / Math.PI})`);
      }
      if (now > noticeEnd) element('toast').hidden = true;
    }
    requestAnimationFrame(render);
  }
  replaceVehicle(profile.profile.equipped);
  element('start').innerHTML = 'Take the first run <span aria-hidden="true">↗</span>';
  for (const id of ['start', 'inspect', 'garage', 'race-select', 'intro-race', 'battle-select', 'intro-battle']) element<HTMLButtonElement>(id).disabled = false;
  const launchMode = parseLaunchMode(location.search);
  if (launchMode === 'practice') beginRun(false);
  else if (launchMode === 'race') openRaceMenu();
  else if (launchMode === 'battle') openBattleMenu();
  else if (launchMode === 'garage') { toggleGarage(); element('garage-panel').querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus(); }
  lastTime = performance.now();
  requestAnimationFrame(render);
}

boot().catch(error => {
  console.error(error);
  app.innerHTML = '<main class="fatal"><div><h1>The yard needs another moment.</h1><p>The 3D or physics engine could not start. Reload the page to try again. Your local saved build is preserved.</p><button class="primary" id="retry">Try again</button></div></main>';
  element('retry').onclick = () => location.reload();
});
