import { CATALOG, buildProblem, buildStats, missingParts, PRESETS, SLOTS } from '../game/vehicle/catalog';
import type { Build, Slot } from '../game/vehicle/catalog';
import type { GarageProfile } from '../game/core/profile';

const LABELS: Record<Slot, string> = { wheels: 'Shells', rod: 'Guide', axle: 'Axles', frame: 'Frame' };
export function createGarageUI(host: HTMLElement, profile: GarageProfile, callbacks: {
  preview: (build: Build) => void;
  equip: (build: Build) => void;
  explode: (value: number) => void;
  close: (test: boolean) => void;
}) {
  let draft: Build = { ...profile.profile.equipped };
  let slot: Slot = 'wheels';
  let feedback = '';
  let exploded = false;
  function render() {
    const stats = buildStats(draft), missing = missingParts(draft, profile.profile.unlocked);
    const cost = missing.reduce((sum, part) => sum + part.cost, 0);
    const problem = buildProblem(draft);
    const same = SLOTS.every(slot => draft[slot] === profile.profile.equipped[slot]);
    const disabled = same || !!problem || cost > profile.profile.coins || profile.status !== 'ready';
    const bars = [{ name: 'Pace', value: stats.speedRating }, { name: 'Turning', value: stats.handlingRating }, { name: 'Grip', value: stats.gripRating }];
    host.innerHTML = `<div class="garage-heading"><div><div class="eyebrow">Workshop</div><h2>Build your Vandi.</h2></div><div class="coin-balance"><strong>${profile.profile.coins.toLocaleString()}</strong><span>Coins</span></div></div>
      <p class="garage-note">${profile.message}</p>
      <div class="presets" aria-label="Build presets">${PRESETS.map((p, i) => `<button data-preset="${i}">${p.name}</button>`).join('')}</div>
      <button class="assembly-toggle" id="garage-explode" aria-pressed="${exploded}">${exploded ? 'Assemble build' : 'Explode build'}<span>Drag model to orbit</span></button>
      <div class="garage-tabs" role="group" aria-label="Part category">${SLOTS.map(s => `<button data-slot="${s}" aria-pressed="${s === slot}">${LABELS[s]}</button>`).join('')}</div>
      <div class="garage-options">${CATALOG.filter(part => part.slot === slot).map(part => `<button class="garage-option" data-option="${part.id}" aria-pressed="${draft[slot] === part.id}"><span class="option-heading"><strong>${part.name}</strong><span>${profile.profile.unlocked.includes(part.id) ? 'Owned' : `${part.cost} coins`}</span></span><span class="option-description">${part.description}</span></button>`).join('')}</div>
      <div class="build-summary"><div class="summary-heading"><span>${same ? 'Equipped build' : 'Preview · not equipped'}</span><strong>${stats.wheelCount} wheels <span> / </span>${stats.mass.toFixed(2)} kg</strong></div>${bars.map(bar => `<div class="stat-row"><span>${bar.name}</span><div class="stat-track"><i style="width:${bar.value}%"></i></div><strong>${bar.value}</strong></div>`).join('')}<div class="build-pace">Top speed ${ (stats.maxSpeed * 3.6).toFixed(1) } km/h · acceleration ${stats.acceleration.toFixed(1)} m/s²</div></div>
      <div class="garage-feedback" role="status">${feedback || problem || (missing.length ? `Unlock ${missing.length} ${missing.length === 1 ? 'part' : 'parts'} for ${cost} coins. Previewing costs nothing.` : 'Owned parts can be swapped freely. Changes apply when you equip.')}</div>
      <div class="garage-actions"><button class="primary" id="equip-build" ${disabled ? 'disabled' : ''}>${same ? 'Build equipped' : cost ? `Unlock & equip · ${cost} coins` : 'Equip this build'}<span aria-hidden="true">↗</span></button><button class="tool" id="test-build">Test equipped build →</button><button class="garage-back" id="garage-back">Back without equipping</button></div>`;
    host.querySelectorAll<HTMLButtonElement>('[data-slot]').forEach(button => {
      button.onclick = () => { slot = button.dataset.slot as Slot; feedback = ''; render(); };
    });
    host.querySelectorAll<HTMLButtonElement>('[data-option]').forEach(button => {
      button.onclick = () => {
        draft = { ...draft, [slot]: button.dataset.option! }; feedback = '';
        callbacks.preview({ ...draft }); render();
      };
    });
    host.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(button => {
      button.onclick = () => { draft = { ...PRESETS[Number(button.dataset.preset)].build }; feedback = ''; callbacks.preview({ ...draft }); render(); };
    });
    host.querySelector<HTMLButtonElement>('#equip-build')!.onclick = () => {
      try { profile.equip(draft); callbacks.equip({ ...draft }); feedback = 'Equipped and saved. Take this build into the yard to feel the difference.'; }
      catch (error) { feedback = error instanceof Error ? error.message : 'This build could not be equipped.'; }
      render();
    };
    host.querySelector<HTMLButtonElement>('#garage-explode')!.onclick = () => { exploded = !exploded; callbacks.explode(exploded ? 1 : 0); render(); };
    host.querySelector<HTMLButtonElement>('#test-build')!.onclick = () => callbacks.close(true);
    host.querySelector<HTMLButtonElement>('#garage-back')!.onclick = () => callbacks.close(false);
  }
  return { open() { draft = { ...profile.profile.equipped }; feedback = ''; exploded = false; render(); host.scrollTop = 0; } };
}
