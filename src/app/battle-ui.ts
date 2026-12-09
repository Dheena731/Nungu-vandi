import type { BattleSession } from '../game/battle/session';
import { BATTLE_SECONDS, durability, objectiveName } from '../game/battle/rules';
import type { Objective } from '../game/battle/rules';
import type { GarageProfile } from '../game/core/profile';
import { component } from '../game/vehicle/catalog';

export function createBattleUI(parent: HTMLElement, profile: GarageProfile, callbacks: {
  start: (trial?: Objective) => void; close: () => void; exit: () => void; retry: () => void; garage: () => void; save: () => void;
}) {
  const menu = document.createElement('section'), results = document.createElement('section'), hud = document.createElement('section'), reveal = document.createElement('section');
  menu.className = results.className = 'race-overlay battle-overlay'; hud.className = 'battle-hud'; reveal.className = 'battle-reveal';
  menu.setAttribute('aria-label', 'Battle selection'); results.setAttribute('aria-label', 'Battle results'); hud.setAttribute('aria-label', 'Battle status'); reveal.setAttribute('role', 'status');
  for (const el of [menu, results, hud, reveal]) { el.hidden = true; parent.append(el); }
  for (const overlay of [menu, results]) overlay.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const buttons = [...overlay.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')], first = buttons[0], last = buttons.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  });
  const rules = (id: Objective) => id === 'break-it' ? 'Disable the other toy. Wheels, axle, joint and rod take contact damage. Red parts are weakening.' : 'Push the other axle beyond the chalk ring for 0.45 seconds. Parts stay intact for this card.';
  const get = <T extends HTMLElement = HTMLElement>(el: HTMLElement, selector: string) => el.querySelector<T>(selector)!;
  function select() {
    menu.hidden = false; results.hidden = true;
    menu.innerHTML = `<div class="race-selection battle-selection" role="dialog" aria-modal="true" aria-labelledby="battle-title"><div class="eyebrow">Playground battle</div><h2 id="battle-title">Meet at the playground.</h2><p>One rival. One shared card. A handmade toy worth protecting.<br>Your equipped build locks before the card is drawn.</p><div class="battle-cards"><article><span class="eyebrow">Break It</span><h3>Hold your toy together.</h3><p>${rules('break-it')}</p></article><article><span class="eyebrow">Push Out</span><h3>Own the chalk circle.</h3><p>${rules('push-out')}</p></article></div><div class="battle-loadout"><strong>Your equipped build</strong><span>${Object.values(profile.profile.equipped).map(id => component(id).name).join(' / ')}</span><small>Rival: Kavin · bound shells, wooden rod, wide axle, four wheels</small></div><p class="battle-controls">W push · S reverse · A/D steer · Space charge · Shift guard<br>75 seconds · No mid-match repair or reset · Toy damage only</p><button class="primary" id="enter-battle">Lock build & draw a card <span>→</span></button><div class="battle-trials"><button class="demo-button" data-trial="break-it">Watch Break It AI trial</button><button class="demo-button" data-trial="push-out">Watch Push Out AI trial</button></div><small class="battle-trial-note">Trials use AI on both toys and earn no coins.</small><button class="race-close" id="battle-close">Back to the yard</button></div>`;
    get<HTMLButtonElement>(menu, '#enter-battle').onclick = () => callbacks.start();
    menu.querySelectorAll<HTMLButtonElement>('[data-trial]').forEach(b => b.onclick = () => callbacks.start(b.dataset.trial as Objective));
    get<HTMLButtonElement>(menu, '#battle-close').onclick = callbacks.close; get<HTMLButtonElement>(menu, '#enter-battle').focus();
  }
  return {
    get menuOpen() { return !menu.hidden; },
    select,
    hideMenu() { menu.hidden = true; },
    hide() { for (const el of [menu, results, hud, reveal]) el.hidden = true; },
    confirmExit() {
      menu.hidden = false;
      menu.innerHTML = '<div class="leave-race-card" role="dialog" aria-modal="true" aria-labelledby="leave-battle-title"><div class="eyebrow">The playground</div><h2 id="leave-battle-title">Leave this battle?</h2><p>An unfinished match earns no coins. Your saved build stays intact.</p><button class="primary" id="keep-battle">Keep battling</button><button class="tool" id="leave-battle">Leave the battle</button></div>';
      get<HTMLButtonElement>(menu, '#keep-battle').onclick = callbacks.close; get<HTMLButtonElement>(menu, '#leave-battle').onclick = callbacks.exit; get<HTMLButtonElement>(menu, '#keep-battle').focus();
    },
    begin(battle: BattleSession, trial: boolean) {
      menu.hidden = results.hidden = true; hud.hidden = false;
      hud.innerHTML = `<div class="battle-clock"><span class="eyebrow">${trial ? 'AI TRIAL · NO REWARDS' : 'BUILD LOCKED · 1 V 1'}</span><strong>${objectiveName(battle.objective)}</strong><time id="battle-time">1:15</time></div>${battle.fighters.map((f, i) => `<div class="battle-fighter"><div class="battle-fighter-title"><strong>${f.name}</strong><span id="battle-health-${i}">100%</span></div><div class="battle-health"><i id="battle-bar-${i}"></i></div><div class="battle-parts" id="battle-parts-${i}"></div></div>`).join('')}<div class="battle-action" id="battle-action"></div><div class="battle-contact" id="battle-contact">W push · S reverse · Space charge · Shift guard</div>`;
    },
    update(battle: BattleSession) {
      const remaining = Math.max(0, Math.ceil(BATTLE_SECONDS - battle.elapsed));
      get(hud, '#battle-time').textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
      battle.fighters.forEach((f, i) => {
        const health = Math.round(durability(f.parts) * 100); get(hud, `#battle-health-${i}`).textContent = battle.objective === 'push-out' ? `${Math.hypot(f.physics.state.x, f.physics.state.z).toFixed(1)} m from centre` : `${health}%`;
        get(hud, `#battle-bar-${i}`).style.width = `${health}%`;
        get(hud, `#battle-parts-${i}`).innerHTML = battle.objective === 'push-out' ? `<span>${f.outside > 0 ? 'OUTSIDE — return now' : 'Inside the ring'}</span>` : Object.entries(f.parts).map(([id, p]) => `<span class="${p.current <= 0 ? 'broken' : p.current / p.max < 0.5 ? 'damaged' : ''}" title="${Math.ceil(p.current)} / ${p.max}">${id.replaceAll('-', ' ')} ${p.current <= 0 ? '×' : Math.ceil(p.current / p.max * 100) + '%'}</span>`).join('');
      });
      const f = battle.fighters[0]; get(hud, '#battle-action').textContent = f.guarding ? 'GUARDING · reduced impact damage' : f.burst > 0 ? 'CHARGING' : f.cooldown > 0 ? `Charge ready in ${f.cooldown.toFixed(1)} s` : 'Space · charge ready';
      get(hud, '#battle-contact').textContent = battle.lastImpact || 'W push · S reverse · Space charge · Shift guard';
      reveal.hidden = battle.state === 'fighting' || battle.state === 'finished';
      if (!reveal.hidden) reveal.innerHTML = battle.state === 'reveal' ? `<div class="eyebrow">${battle.reveal > 1.6 ? 'Builds locked · drawing shared card' : 'The shared objective'}</div><h2>${battle.reveal > 1.6 ? (Math.floor(battle.reveal * 8) % 2 ? 'Break It' : 'Push Out') : objectiveName(battle.objective)}</h2><p>${battle.reveal <= 1.6 ? rules(battle.objective) : 'Same objective for both runners.'}</p>` : `<h2>${Math.max(1, Math.ceil(battle.countdown))}</h2><p>${objectiveName(battle.objective)} · ${rules(battle.objective)}</p>`;
    },
    showResult(battle: BattleSession, trial: boolean, saved: boolean) {
      reveal.hidden = true; results.hidden = false;
      results.innerHTML = `<div class="race-result-card" role="dialog" aria-modal="true" aria-labelledby="battle-result-title"><div class="eyebrow">${objectiveName(battle.objective)} · Match complete</div><h2 id="battle-result-title">${battle.winner === null ? 'A shared finish.' : trial ? `${battle.winner === 0 ? 'Your build' : 'Kavin'} takes it.` : battle.winner === 0 ? 'Your toy held its own.' : 'Another run, another chance.'}</h2><p>${battle.reason}.</p><div class="result-metrics"><div><strong>${battle.elapsed.toFixed(1)} <span>s</span></strong><label>Battle time</label></div><div><strong>${battle.impactCount}</strong><label>Toy impacts</label></div><div><strong>${trial ? '—' : '+' + battle.reward}</strong><label>${trial ? 'No rewards' : 'Coins'}</label></div></div><p class="reward-state">${trial ? 'AI trial complete. No coins or profile records were changed.' : saved ? `Reward saved once. Balance: ${profile.profile.coins} coins. Your garage build is ready for another match.` : 'Reward pending. Retry saving before leaving this screen.'}</p>${!trial && !saved ? '<button class="primary" id="save-battle">Retry saving reward</button>' : ''}<div class="result-actions"><button class="primary" id="retry-battle">${trial ? 'Watch again' : 'New match · new card'}</button><button class="tool" id="battle-garage">Workshop</button><button class="tool" id="battle-menu">Battle menu</button></div></div>`;
      const save = results.querySelector<HTMLButtonElement>('#save-battle'); if (save) save.onclick = callbacks.save;
      get<HTMLButtonElement>(results, '#retry-battle').onclick = callbacks.retry; get<HTMLButtonElement>(results, '#battle-garage').onclick = callbacks.garage; get<HTMLButtonElement>(results, '#battle-menu').onclick = callbacks.exit;
      get<HTMLButtonElement>(results, save ? '#save-battle' : '#retry-battle').focus();
    },
  };
}
