import * as THREE from "three";
import { buildToy, type Part, type PartId } from "./toy";

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const settings = {
  reduced: reducedMotionQuery.matches,
  subs: true,
  shake: 60,
  volume: 70,
};

// Store in-memory settings controls.
const optReduced = document.getElementById("opt-reduced") as HTMLInputElement;
const optSubs = document.getElementById("opt-subs") as HTMLInputElement;
const optShake = document.getElementById("opt-shake") as HTMLInputElement;
const optVolume = document.getElementById("opt-volume") as HTMLInputElement;
optReduced.checked = settings.reduced;
optReduced.addEventListener("change", () => {
  settings.reduced = optReduced.checked;
  document.documentElement.classList.toggle("reduced", settings.reduced);
  updateAssembly();
});
optSubs.addEventListener("change", () => {
  settings.subs = optSubs.checked;
  syncSubsButton();
});
optShake.addEventListener("input", () => (settings.shake = Number(optShake.value)));
optVolume.addEventListener("input", () => (settings.volume = Number(optVolume.value)));
document.documentElement.classList.toggle("reduced", settings.reduced);

// ---------- Shared scene helpers ----------

function makeRenderer(container: HTMLElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);
  return renderer;
}

/** Warm, low-angle "village sunset" lighting with a soft sky fill. */
function lights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xffd9a8, 0x3d2a1a, 0.85));
  const sun = new THREE.DirectionalLight(0xffc27a, 2.6);
  sun.position.set(5, 4.5, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  const cam = sun.shadow.camera;
  cam.left = -4; cam.right = 4; cam.top = 4; cam.bottom = -4;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffa35a, 1.1);
  rim.position.set(-4, 2, -3.5);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xfff0dc, 0.35);
  fill.position.set(-2, 1, 4);
  scene.add(fill);
}

function resizeTo(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, el: HTMLElement): void {
  const w = Math.max(el.clientWidth, 1);
  const h = Math.max(el.clientHeight, 1);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function ground(scene: THREE.Scene): void {
  const g = new THREE.Mesh(
    new THREE.CircleGeometry(12, 64),
    new THREE.MeshStandardMaterial({ color: 0xa8704a, roughness: 1 })
  );
  g.rotation.x = -Math.PI / 2;
  g.position.y = -1.1;
  g.receiveShadow = true;
  scene.add(g);
}

// ---------- Hero: rotating Vandi ----------

const heroEl = document.getElementById("hero-canvas") as HTMLElement;
const heroScene = new THREE.Scene();
const heroCam = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
heroCam.position.set(0, 1.2, 7.4);
heroCam.lookAt(0, 0.4, 0);
const heroRenderer = makeRenderer(heroEl);
lights(heroScene);
ground(heroScene);
const heroToy = buildToy();
heroToy.root.position.set(0, 0.2, 0);
heroScene.add(heroToy.root);
const wheelsHero = heroToy.root.userData.wheels as THREE.Object3D[];

// ---------- Assembly: scroll-driven, same toy ----------

const assemblyEl = document.getElementById("assembly-canvas") as HTMLElement;
const asmScene = new THREE.Scene();
const asmCam = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
asmCam.position.set(0, 2.2, 8.2);
asmCam.lookAt(0, 0.6, 0);
const asmRenderer = makeRenderer(assemblyEl);
lights(asmScene);
ground(asmScene);
const asmToy = buildToy();
asmScene.add(asmToy.root);
const wheelsAsm = asmToy.root.userData.wheels as THREE.Object3D[];
const asmParts: Part[] = asmToy.parts;

const readout = document.getElementById("assembly-readout") as HTMLElement;
const partItems = new Map<PartId, HTMLElement>();
document.querySelectorAll<HTMLElement>("#part-list li").forEach((li) => {
  partItems.set(li.dataset.part as PartId, li);
});

// Scroll progress across the assembly section: 0 = exploded, 1 = assembled.
let assemblyTarget = 0;
let assemblyCurrent = 0;

function computeAssemblyTarget(): void {
  const section = document.getElementById("assembly") as HTMLElement;
  const rect = section.getBoundingClientRect();
  const span = rect.height - window.innerHeight;
  const scrolled = -rect.top;
  const t = span > 0 ? Math.min(Math.max(scrolled / span, 0), 1) : 1;
  // Assemble over the first 70% of the section; hold assembled for the rest.
  assemblyTarget = Math.min(t / 0.7, 1);
}

function updateAssembly(): void {
  if (settings.reduced) assemblyCurrent = assemblyTarget;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function placeParts(parts: Part[], k: number): void {
  for (const p of parts) {
    p.object.position.lerpVectors(p.exploded, p.assembled, k);
  }
}

// Rolling wheels driven by sustained scroll, as a simple spin cue.
let spin = 0;

// ---------- Garage preview: spinning toy in a stage ----------

const garageEl = document.getElementById("garage-stage") as HTMLElement;
const garageScene = new THREE.Scene();
const garageCam = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
garageCam.position.set(0, 1.6, 7.6);
garageCam.lookAt(0, 0.3, 0);
const garageRenderer = makeRenderer(garageEl);
lights(garageScene);
ground(garageScene);
const garageToy = buildToy();
garageScene.add(garageToy.root);
const wheelsGarage = garageToy.root.userData.wheels as THREE.Object3D[];

// ---------- Mode-card art: small static scenes ----------
// Mode cards use CSS gradients (see style.css) so the page stays light.

// ---------- Resize ----------

function resizeAll(): void {
  resizeTo(heroRenderer, heroCam, heroEl);
  resizeTo(asmRenderer, asmCam, assemblyEl);
  resizeTo(garageRenderer, garageCam, garageEl);
}
window.addEventListener("resize", resizeAll);
resizeAll();

// ---------- Scroll reveal ----------

const revealEls = document.querySelectorAll<HTMLElement>(
  ".origin-steps .step, .mode-card, .garage-copy, .assembly-copy, .final > *"
);
revealEls.forEach((el) => el.classList.add("reveal"));
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    }
  },
  { threshold: 0.15 }
);
revealEls.forEach((el) => io.observe(el));

window.addEventListener("scroll", () => computeAssemblyTarget(), { passive: true });
computeAssemblyTarget();

// ---------- Part list interaction ----------

partItems.forEach((li) => {
  const focusPart = () => {
    partItems.forEach((o) => o.classList.remove("active"));
    li.classList.add("active");
  };
  li.addEventListener("mouseenter", focusPart);
  li.addEventListener("click", focusPart);
  li.tabIndex = 0;
  li.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") focusPart();
  });
});

// ---------- Modals ----------

function openModal(id: string): void {
  const m = document.getElementById(id) as HTMLElement;
  m.hidden = false;
  const first = m.querySelector<HTMLElement>("button, input");
  first?.focus();
}
function closeModal(el: HTMLElement): void {
  const m = el.closest(".modal") as HTMLElement;
  m.hidden = true;
  stopTrailer();
}
document.querySelectorAll<HTMLElement>("[data-close]").forEach((b) =>
  b.addEventListener("click", () => closeModal(b))
);
document.querySelectorAll<HTMLElement>(".modal").forEach((m) =>
  m.addEventListener("click", (e) => {
    if (e.target === m) closeModal(m);
  })
);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll<HTMLElement>(".modal:not([hidden])").forEach((m) => closeModal(m));
  }
});

document.getElementById("settings-btn")?.addEventListener("click", () => openModal("settings"));
document.getElementById("trailer-btn")?.addEventListener("click", () => openModal("trailer"));
document.getElementById("trailer-btn-2")?.addEventListener("click", () => openModal("trailer"));

// ---------- Trailer (subtitle preview, no media) ----------

const trailerLines = [
  "நுங்கு வண்டி · Remember? As kids, we ran through every street with this toy.",
  "நுங்க சாப்பிட்டு, எல்லாரும் தூக்கிப் போட்டுட்டு போயிட்டாங்க… · Everyone ate the fruit and threw the shells away.",
  "ரெண்டு நுங்கு… ஒரு குச்சி… அவ்ளோதான்! · Two palm shells. One stick. That's all!",
  "என்ன வண்டி வச்சிருக்கோம்னு முக்கியமில்ல… · It's not about what you drive. It's about how you drive it.",
  "இந்தா… ஓட்டிப் பாரு! · Here, give it a try!",
  "என்ன… மறுபடியும் ஒரு ரவுண்டு போகலாமா? · So… shall we go for another round?",
];
const trailerLine = document.getElementById("trailer-line") as HTMLElement;
const trailerPlay = document.getElementById("trailer-play") as HTMLButtonElement;
const trailerMute = document.getElementById("trailer-mute") as HTMLButtonElement;
const trailerSubs = document.getElementById("trailer-subs") as HTMLButtonElement;
let trailerTimer: number | undefined;
let trailerIndex = 0;
let muted = false;

function showLine(i: number): void {
  trailerIndex = i;
  trailerLine.textContent = settings.subs ? trailerLines[i % trailerLines.length] : "";
}
function startTrailer(): void {
  stopTrailer();
  trailerPlay.textContent = "Pause";
  showLine(trailerIndex);
  trailerTimer = window.setInterval(() => showLine(trailerIndex + 1), 4200);
}
function stopTrailer(): void {
  if (trailerTimer !== undefined) window.clearInterval(trailerTimer);
  trailerTimer = undefined;
  trailerPlay.textContent = "Play";
}
function syncSubsButton(): void {
  trailerSubs.setAttribute("aria-pressed", String(settings.subs));
  trailerSubs.textContent = settings.subs ? "Subtitles on" : "Subtitles off";
  showLine(trailerIndex);
}
trailerPlay.addEventListener("click", () => (trailerTimer ? stopTrailer() : startTrailer()));
trailerMute.addEventListener("click", () => {
  muted = !muted;
  trailerMute.setAttribute("aria-pressed", String(muted));
  trailerMute.textContent = muted ? "Unmute" : "Mute";
});
trailerSubs.addEventListener("click", () => {
  settings.subs = !settings.subs;
  optSubs.checked = settings.subs;
  syncSubsButton();
});
document.getElementById("trailer-skip")?.addEventListener("click", () => closeModal(trailerPlay));
syncSubsButton();

// ---------- Animation loop ----------

const clock = new THREE.Clock();
let lastScrollY = window.scrollY;

function frame(): void {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Hero: slow turntable with gentle bob
  heroToy.root.rotation.y = t * 0.25;
  heroToy.root.position.y = 0.2 + Math.sin(t * 1.2) * 0.04;
  for (const w of wheelsHero) w.rotation.x = -t * 1.6;

  // Assembly: ease current toward target, unless reduced motion
  if (settings.reduced) {
    assemblyCurrent = assemblyTarget;
  } else {
    assemblyCurrent += (assemblyTarget - assemblyCurrent) * Math.min(dt * 6, 1);
  }
  const k = easeInOut(assemblyCurrent);
  placeParts(asmParts, k);
  asmToy.root.rotation.y = 0.5 + Math.sin(t * 0.3) * 0.25 * (1 - k * 0);
  readout.textContent = `Assembled ${Math.round(k * 100)}%`;
  const delta = window.scrollY - lastScrollY;
  lastScrollY = window.scrollY;
  spin += Math.abs(delta) * 0.004;
  for (const w of wheelsAsm) w.rotation.x = -spin;

  // Garage: slow spin
  garageToy.root.rotation.y = t * 0.35;
  for (const w of wheelsGarage) w.rotation.x = -t * 1.2;

  heroRenderer.render(heroScene, heroCam);
  asmRenderer.render(asmScene, asmCam);
  garageRenderer.render(garageScene, garageCam);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
