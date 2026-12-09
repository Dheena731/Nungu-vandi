import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createVandi } from '../game/vehicle/model';
import { createPalm } from '../game/render/environment';
import { DEFAULT_BUILD } from '../game/vehicle/catalog';
import type { PartId } from '../game/vehicle/parts';
import { loadToyAssets } from '../game/vehicle/assets';
import './style.css';
import './continue.css';
import { GameSettingsStore } from '../game/audio/settings';
import { renderProfile } from '../game/render/quality';

const app = document.querySelector<HTMLDivElement>('#design-app')!;
app.innerHTML = `<main class="study"><header class="study-header"><a class="study-brand" href="/" aria-label="Nungu Vandi gameplay"><svg viewBox="0 0 60 40" fill="none" aria-hidden="true"><ellipse cx="12" cy="28" rx="7" ry="9" stroke="currentColor" stroke-width="1.6"/><ellipse cx="48" cy="28" rx="7" ry="9" stroke="currentColor" stroke-width="1.6"/><path d="M19 28h22M30 28 41 5" stroke="currentColor" stroke-width="1.6"/><circle cx="42" cy="5" r="3" stroke="currentColor" stroke-width="1.6"/></svg><span><strong>NUNGU VANDI</strong><small lang="ta">நுங்கு வண்டி</small></span></a><div class="study-edition">Visual development &nbsp; / &nbsp; 01 — The material study</div><a class="study-back" href="/">Open gameplay ↗</a></header><section class="study-main" aria-label="Hero toy visual study"><div class="study-copy"><div class="study-kicker">Made of what was left behind</div><h1>The things <br>we made <br><em>from nothing.</em></h1><p>Two shells. A piece of wood.<br>A little imagination, and the whole street was ours.</p><div class="study-rule"></div><p class="study-note">A first look at the shell, wood and fibre.<br>Turn it over. Look a little closer.<br>See how the pieces come together.</p><div class="study-number" aria-hidden="true">01</div></div><div class="study-view"><div class="study-canvas" id="study-canvas"></div><div class="study-view-top"><span>Handmade / Original two-wheel form</span><span>Drag to orbit · Scroll to zoom</span></div><div class="study-view-bottom"><div class="study-caption" role="status" aria-live="polite"><strong id="study-caption">A familiar little silhouette.</strong><span id="study-description">The original pair, held together by wood and fibre.</span></div><button class="study-reset" id="study-reset">Reset view ↗</button></div><div class="study-status" id="study-status">Preparing the material study…</div></div></section><section class="study-controls" aria-label="Visual study controls"><div class="study-views" role="group" aria-label="Toy view"><button data-view="assembled" aria-pressed="true">01 &nbsp; Assembled</button><button data-view="detail" aria-pressed="false">02 &nbsp; Look closer</button><button data-view="exploded" aria-pressed="false">03 &nbsp; Separate the parts</button></div><label class="study-explode">Assembly <input id="study-explode" aria-label="Separate the toy parts" type="range" min="0" max="1" step=".01" value="0" /></label><div class="study-control-right"><div class="study-light" role="group" aria-label="Lighting"><button data-light="morning" aria-pressed="true">Morning</button><button data-light="afternoon" aria-pressed="false">Late afternoon</button></div><label class="study-spin"><input id="study-spin" type="checkbox" /> Slowly turn</label></div></section><section class="study-materials" aria-label="Material details"><button class="study-material" data-material="shell" aria-pressed="false"><span class="study-swatch shell" aria-hidden="true"></span><span><strong>01 / Palm-fruit shell</strong><small>Dark skin, a pale cut edge, and the fibres that give each wheel its character.</small></span></button><button class="study-material" data-material="wood" aria-pressed="false"><span class="study-swatch wood" aria-hidden="true"></span><span><strong>02 / Weathered wood</strong><small>A slender guide and a simple axle. Warm grain, softened by the hand.</small></span></button><button class="study-material" data-material="fibre" aria-pressed="false"><span class="study-swatch fibre" aria-hidden="true"></span><span><strong>03 / The small binding</strong><small>Rough strands around the connection. A handmade fastening to refine from reference.</small></span></button></section><footer class="study-footer"><span>Visual study · Materials and atmosphere under review</span><span>Shared toy geometry · Final production assets to follow</span></footer></main>`;

document.querySelector('.study-footer')!.insertAdjacentHTML('beforebegin', `<section class="study-next" aria-label="Continue the story"><div><span class="study-kicker">From a little toy to a whole street</span><h2>Give it another run.</h2><p>Take the handmade build into the yard, race an AI rival, or see the origin story take shape.</p><small>Desktop keyboard play · AI opponents now · Online multiplayer planned for V2</small></div><nav aria-label="Play or watch"><a class="study-next-primary" href="/">Play the game preview <span aria-hidden="true">↗</span></a><a href="/cinematic/">Watch the story preview <span aria-hidden="true">↗</span></a><small>Original instrumental score and Tamil captions. Recorded narration is still to follow.</small></nav></section>`);

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const isHome = !/^\/design(?:\/|$)/.test(location.pathname);
document.title = isHome ? 'Nungu Vandi · Another run' : 'Nungu Vandi · The handmade toy';
const page = document.querySelector<HTMLElement>('.study')!;
page.classList.toggle('home', isHome);
const brand = document.querySelector<HTMLAnchorElement>('.study-brand')!;
brand.href = '/'; brand.setAttribute('aria-label', 'Nungu Vandi home');
const playLink = document.querySelector<HTMLAnchorElement>('.study-back')!;
playLink.href = '/play/?mode=practice'; playLink.textContent = isHome ? 'Play now →' : 'Open gameplay →';
const headerNav = document.createElement('nav'); headerNav.className = 'study-navigation'; headerNav.setAttribute('aria-label', 'Main navigation');
headerNav.innerHTML = isHome ? '<a href="#choose-mode">Choose a mode</a><a href="/cinematic/">The story</a><a class="study-kit-link" href="/design/">The handmade kit</a>' : '<a href="/">Home</a><a href="/cinematic/">The story</a>';
playLink.before(headerNav);
document.querySelector('.study-material[data-material="fibre"] small')!.textContent = 'Rough strands around a small connection. The little details of a handmade toy.';
document.querySelector('.study-controls')!.setAttribute('aria-label', 'Explore the handmade toy');
const footer = document.querySelector('.study-footer')!;
footer.innerHTML = '<span>Made of shells, wood and childhood memories.</span><nav aria-label="More from Nungu Vandi"><a href="/design/">The handmade kit</a><a href="/cinematic/">The story</a><a href="/play/?mode=practice">Play Nungu Vandi →</a></nav>';
if (isHome) {
  document.querySelector('.study-edition')!.textContent = 'A little toy. A whole childhood.';
  document.querySelector('.study-main')!.setAttribute('aria-label', 'Nungu Vandi home and interactive toy');
  document.querySelector('.study-copy>p')!.insertAdjacentHTML('afterend', '<div class="home-actions"><a class="home-play" href="/play/?mode=practice">Play Nungu Vandi <span aria-hidden="true">→</span></a><a class="home-story" href="/cinematic/">Watch the story</a><a class="home-choose" href="#choose-mode">Choose your next run ↓</a></div><div class="home-play-note">Desktop keyboard play · Race and battle against AI</div>');
  document.querySelector('.study-next')!.outerHTML = `<section class="home-modes" id="choose-mode" aria-labelledby="home-modes-title"><div class="home-section-heading"><div><span class="study-kicker">The street is yours again</span><h2 id="home-modes-title">Where shall we go?</h2></div><p>Find your rhythm, pick a road,<br>or meet a rival at the playground.</p></div><div class="home-mode-grid"><a class="home-mode-card" href="/play/?mode=practice"><span class="home-mode-number">01 / Practice</span><h3>Find your rhythm.</h3><p>A quiet yard to push, turn and get a feel for your Vandi.</p><span class="home-mode-action">Enter practice <span aria-hidden="true">→</span></span></a><a class="home-mode-card" href="/play/?mode=race"><span class="home-mode-number">02 / Race</span><h3>Take the long way.</h3><p>Two roads. Three AI rivals. Choose the village loop or the tar circuit.</p><span class="home-mode-action">Choose a race <span aria-hidden="true">→</span></span></a><a class="home-mode-card" href="/play/?mode=battle"><span class="home-mode-number">03 / Battle</span><h3>Meet at the playground.</h3><p>Face an AI rival. Hold your toy together or push theirs beyond the chalk line.</p><span class="home-mode-action">Enter battle <span aria-hidden="true">→</span></span></a><a class="home-mode-card" href="/play/?mode=garage"><span class="home-mode-number">04 / Garage</span><h3>Make it yours.</h3><p>Try shells, guides and frames. Equip your favourite build for another run.</p><span class="home-mode-action">Open the garage <span aria-hidden="true">→</span></span></a></div></section><section class="home-story-panel" aria-labelledby="home-story-title"><div><span class="study-kicker">Something worth passing on</span><h2 id="home-story-title">From what was left behind.</h2><p>A discarded shell. An old memory.<br>A little toy to pass on.</p></div><div class="home-story-invitation"><a href="/cinematic/">Watch the story preview <span aria-hidden="true">→</span></a><p>Tamil captions · English subtitles<br>Optional original instrumental score</p></div></section>`;
} else {
  document.querySelector<HTMLAnchorElement>('.study-next-primary')!.href = '/play/?mode=practice';
  document.querySelector<HTMLAnchorElement>('.study-next-primary')!.textContent = 'Play Nungu Vandi →';
  document.querySelector('.study-edition')!.textContent = 'The handmade kit / A closer look';
  document.querySelector('.study-next small')!.textContent = 'Desktop keyboard play · Race and battle against AI';
}
const host = get('study-canvas'), status = get('study-status');
status.textContent = isHome ? 'Getting your Vandi ready.' : 'Preparing the handmade toy.';
let preferenceStorage: Storage | null = null;
try { preferenceStorage = localStorage; } catch { /* Read-only visual preferences can fall back to system defaults. */ }
const presentationSettings = new GameSettingsStore(preferenceStorage, matchMedia('(prefers-reduced-motion: reduce)').matches).settings;
const reduced = presentationSettings.reducedMotion;
const captions = {
  assembled: ['A familiar little silhouette.', 'The original pair, held together by wood and fibre.'],
  detail: ['The character is in the surface.', 'A closer look at the cut shell and its rounded rolling edge.'],
  exploded: ['Every little piece has a place.', 'Separate and reassemble the same toy. No pieces are lost.'],
  shell: ['The shell becomes the wheel.', 'Dark, fibrous skin meets the pale edge of the cut fruit shell.'],
  wood: ['A simple piece of wood.', 'Warm grain along the guide, with a simple wooden axle beneath.'],
  fibre: ['Held by a small binding.', 'A closer look at the strands around the handmade connection.'],
};
function caption(id: keyof typeof captions) { get('study-caption').textContent = captions[id][0]; get('study-description').textContent = captions[id][1]; }
function grainTexture(kind: 'wood' | 'earth'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512; const ctx = canvas.getContext('2d')!;
  let seed = kind === 'wood' ? 307 : 991; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = kind === 'wood' ? '#b89970' : '#b97a5e'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < (kind === 'wood' ? 1800 : 11000); i++) {
    ctx.strokeStyle = random() > .5 ? 'rgba(45,32,18,.15)' : 'rgba(249,226,186,.22)'; ctx.fillStyle = ctx.strokeStyle;
    if (kind === 'wood') { const x = random() * 512, y = random() * 512; ctx.lineWidth = .35 + random(); ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + random() * 7, y + 23, x - random() * 7, y + 48, x + random() * 4, y + 90); ctx.stroke(); }
    else { const size = random() * 2; ctx.fillRect(random() * 512, random() * 512, size, size); }
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(kind === 'wood' ? 2 : 35, kind === 'wood' ? 1 : 35); return texture;
}

async function boot() {
  await loadToyAssets();
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); host.append(renderer.domElement);
  const rendering = renderProfile(presentationSettings.renderQuality, devicePixelRatio);
  renderer.setPixelRatio(rendering.pixelRatio); renderer.shadowMap.enabled = rendering.shadows; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.domElement.tabIndex = 0; renderer.domElement.setAttribute('role', 'img'); renderer.domElement.setAttribute('aria-label', 'Interactive original Nungu Vandi toy. Drag to orbit, scroll to zoom, or use the view and material buttons below.');
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#f0e8d8'); scene.fog = new THREE.Fog('#f0e8d8', 8, 21);
  scene.add(new THREE.HemisphereLight('#f2f3e7', '#8f6a52', 2.9));
  const sunlight = new THREE.DirectionalLight('#ffedcd', 3.3); sunlight.position.set(3, 7, 4); sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048); Object.assign(sunlight.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .1, far: 25 }); sunlight.shadow.bias = -.00015; sunlight.shadow.normalBias = .015; scene.add(sunlight, sunlight.target);
  const fill = new THREE.DirectionalLight('#dce6df', 1.1); fill.position.set(-4, 3, 1); scene.add(fill);
  const earthMap = grainTexture('earth'), woodMap = grainTexture('wood');
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: earthMap, color: '#d2bbaa', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const plaster = new THREE.MeshStandardMaterial({ color: '#e5ddca', roughness: 1 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(17, 1.3, .18), plaster); wall.position.set(0, .65, -5); wall.receiveShadow = true; scene.add(wall);
  const coping = new THREE.Mesh(new THREE.BoxGeometry(17.1, .09, .24), new THREE.MeshStandardMaterial({ color: '#bb957b', roughness: 1 })); coping.position.set(0, 1.34, -5); scene.add(coping);
  for (const [x, z, h] of [[-4.5, -6, 5.8], [5.2, -6.8, 6.2]]) { const palm = createPalm(h, .25); palm.position.set(x, 0, z); scene.add(palm); }
  const toy = createVandi({ ...DEFAULT_BUILD }); scene.add(toy.root);
  const wood = new THREE.MeshStandardMaterial({ map: woodMap, bumpMap: woodMap, bumpScale: .0015, color: '#d7c0a0', roughness: .91 });
  const fibre = new THREE.MeshStandardMaterial({ color: '#b9a477', roughness: 1 });
  for (const [id, part] of toy.parts) part.traverse(object => {
    if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.MeshStandardMaterial)) return;
    if (id.endsWith('shell') || id === 'grip') {
      if (object.material.name === 'CutEdge' || object.geometry.type === 'RingGeometry') object.material.color.set('#c5a97a');
      else { object.material.color.set('#c4c4a7'); object.material.roughness = .87; object.material.bumpScale = .006; }
    } else object.material = object.material.name === 'Fibre' || object.geometry.type === 'TorusGeometry' ? fibre : wood;
  });
  // A few fine fibres soften the geometric lashing in this isolated material study.
  const binding = toy.parts.get('joint')!;
  for (let i = 0; i < 14; i++) {
    const angle = i * 2.39996, y = .015 + Math.sin(angle) * .02, z = Math.cos(angle) * .02;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3((i % 6 - 3) * .007, y, z), new THREE.Vector3(Math.sin(angle) * .05, y + .006, z + .015), new THREE.Vector3(Math.sin(angle) * .058, y - .008, z + .025));
    const strand = new THREE.Mesh(new THREE.TubeGeometry(curve, 5, .00065, 3, false), fibre); strand.userData.partId = 'joint'; binding.add(strand);
  }
  const camera = new THREE.PerspectiveCamera(36, 1, .02, 80);
  const orbit = new OrbitControls(camera, renderer.domElement); orbit.enableDamping = true; orbit.enablePan = false; orbit.minDistance = .32; orbit.maxDistance = 4.2; orbit.maxPolarAngle = Math.PI / 2 - .04;
  const desiredPosition = new THREE.Vector3(), desiredTarget = new THREE.Vector3();
  let moving = true, explode = 0, targetExplode = 0, selected: PartId | null = null, disposed = false, raf = 0, last = performance.now();
  const views = {
    assembled: { eye: [1.8, 1.25, 2.45], target: [0, .43, .55], explode: 0 },
    detail: { eye: [1.02, .56, .66], target: [.14, .16, .04], explode: 0 },
    exploded: { eye: [2.5, 1.65, 3.1], target: [0, .68, .68], explode: 1 },
    shell: { eye: [1.02, .51, .55], target: [.23, .16, 0], explode: 0 },
    wood: { eye: [1.55, 1.14, 1.8], target: [0, .55, .66], explode: 0 },
    fibre: { eye: [.44, .35, .48], target: [0, .18, .02], explode: 0 },
  };
  function frame(id: keyof typeof views, immediate = false) {
    const view = views[id]; desiredPosition.fromArray(view.eye); desiredTarget.fromArray(view.target); targetExplode = view.explode;
    get<HTMLInputElement>('study-explode').value = String(targetExplode); selected = null; caption(id);
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-view]')) button.setAttribute('aria-pressed', String(button.dataset.view === id || id === 'shell' && button.dataset.view === 'detail'));
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-material]')) button.setAttribute('aria-pressed', String(button.dataset.material === id));
    if (immediate || reduced) { camera.position.copy(desiredPosition); orbit.target.copy(desiredTarget); orbit.update(); moving = false; }
    else moving = true;
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-view]')) button.onclick = () => frame(button.dataset.view as keyof typeof views);
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-material]')) button.onclick = () => frame(button.dataset.material as keyof typeof views);
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-light]')) button.onclick = () => {
    const late = button.dataset.light === 'afternoon'; sunlight.position.set(late ? -4 : 3, late ? 3 : 7, 4); sunlight.color.set(late ? '#ffc792' : '#ffedcd'); sunlight.intensity = late ? 3.7 : 3.3; fill.intensity = late ? 1.3 : 1.1;
    for (const other of document.querySelectorAll<HTMLButtonElement>('[data-light]')) other.setAttribute('aria-pressed', String(other === button));
  };
  get('study-reset').onclick = () => frame('assembled');
  get<HTMLInputElement>('study-explode').oninput = event => {
    targetExplode = Number((event.target as HTMLInputElement).value); selected = null;
    const view = targetExplode > .01 ? 'exploded' : 'assembled'; caption(view);
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-view]')) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-material]')) button.setAttribute('aria-pressed', 'false');
  };
  get<HTMLInputElement>('study-spin').checked = false;
  orbit.addEventListener('start', () => { moving = false; });
  const resize = () => { const { width, height } = host.getBoundingClientRect(); camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix(); renderer.setSize(width, height); };
  const observer = new ResizeObserver(resize); observer.observe(host); resize(); frame('assembled', true); status.hidden = true;
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  function draw(now: number) {
    if (disposed) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!document.hidden) {
      if (moving) { const blend = 1 - Math.exp(-dt * 7); camera.position.lerp(desiredPosition, blend); orbit.target.lerp(desiredTarget, blend); if (camera.position.distanceTo(desiredPosition) < .002 && orbit.target.distanceTo(desiredTarget) < .002) moving = false; }
      explode = reduced ? targetExplode : THREE.MathUtils.damp(explode, targetExplode, 7, dt); toy.update(0, explode, selected);
      orbit.autoRotate = get<HTMLInputElement>('study-spin').checked && !moving; orbit.autoRotateSpeed = .5; orbit.update(dt); renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(draw);
  }
  renderer.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); status.hidden = false; status.textContent = 'The graphics context was interrupted. Reload this study to continue.'; });
  window.addEventListener('pageshow', () => { last = performance.now(); resize(); });
  window.addEventListener('pagehide', event => {
    if (event.persisted) return; // Cached navigation must keep its live scene for Back.
    disposed = true; cancelAnimationFrame(raf); observer.disconnect(); orbit.dispose();
    const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>([wood, fibre]), textures = new Set<THREE.Texture>([woodMap, earthMap]);
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      geometries.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    });
    for (const material of materials) for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
    geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); textures.forEach(texture => texture.dispose()); renderer.dispose();
  });
  raf = requestAnimationFrame(draw);
}
void boot().catch(error => { console.error(error); status.hidden = false; status.textContent = 'The 3D toy needs WebGL 2. You can still use the Play and mode links to enter the game.'; });
