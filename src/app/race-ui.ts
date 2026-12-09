import { TRACKS } from '../game/race/tracks';
import type { Track } from '../game/race/tracks';
import type { RaceSession } from '../game/race/session';
import type { GarageProfile } from '../game/core/profile';

export function formatTime(seconds: number): string {
  const hundredths = Math.round(seconds * 100);
  const minutes = Math.floor(hundredths / 6000), remainder = ((hundredths % 6000) / 100).toFixed(2).padStart(5, '0');
  return `${minutes}:${remainder}`;
}
export function createRaceUI(parent: HTMLElement, profile: GarageProfile, callbacks: {
  start: (track: Track, demo: boolean) => void; close: () => void; exit: () => void;
  retry: () => void; garage: () => void; saveReward: () => void;
}) {
  const menu = document.createElement('section'); menu.className = 'race-overlay'; menu.hidden = true; menu.setAttribute('aria-label', 'Race selection');
  const hud = document.createElement('section'); hud.className = 'race-hud'; hud.hidden = true; hud.setAttribute('aria-label', 'Race status');
  const countdown = document.createElement('div'); countdown.className = 'race-countdown'; countdown.hidden = true; countdown.setAttribute('role', 'status');
  const results = document.createElement('section'); results.className = 'race-overlay'; results.hidden = true; results.setAttribute('aria-label', 'Race results');
  parent.append(menu, hud, countdown, results);
  for (const overlay of [menu, results]) overlay.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const buttons = [...overlay.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  function select() {
    results.hidden = true; menu.hidden = false;
    menu.innerHTML = `<div class="race-selection" role="dialog" aria-modal="true" aria-labelledby="race-selection-title"><div class="eyebrow">Race</div><h2 id="race-selection-title">Choose a road.</h2><p>Two laps. Three AI runners. Your equipped Vandi.<br>Follow the numbered gates in order. R recovers your toy with a three-second delay.</p><div class="track-grid">${TRACKS.map((track, i) => `<article class="track-card ${track.id}"><div class="track-number">0${i + 1} <span>${track.id === 'village' ? 'EARTH & WATER' : 'ASPHALT & KERBS'}</span></div><h3>${track.name}</h3><p>${track.description}</p><div class="track-details">${Math.round(track.length)} m per lap · ${track.laps} laps · 4 runners</div><div class="track-best">${profile.profile.bestTimes[track.id] ? `Your best: ${formatTime(profile.profile.bestTimes[track.id]!)}` : 'Your first timed run awaits.'}</div><button class="primary" data-race="${i}">Race ${track.id}<span aria-hidden="true">↗</span></button><button class="demo-button" data-demo="${i}">Watch AI trial · no coin rewards</button></article>`).join('')}</div><button class="race-close" id="close-races">Back to the yard</button></div>`;
    menu.querySelectorAll<HTMLButtonElement>('[data-race]').forEach(button => button.onclick = () => callbacks.start(TRACKS[Number(button.dataset.race)], false));
    menu.querySelectorAll<HTMLButtonElement>('[data-demo]').forEach(button => button.onclick = () => callbacks.start(TRACKS[Number(button.dataset.demo)], true));
    menu.querySelector<HTMLButtonElement>('#close-races')!.onclick = callbacks.close;
    menu.querySelector<HTMLButtonElement>('[data-race]')!.focus();
  }
  return {
    get menuOpen() { return !menu.hidden; },
    select,
    hideMenu() { menu.hidden = true; },
    confirmExit() {
      menu.hidden = false;
      menu.innerHTML = '<div class="leave-race-card" role="dialog" aria-modal="true" aria-labelledby="leave-title"><div class="eyebrow">Return to the roads</div><h2 id="leave-title">Leave this race?</h2><p>This unfinished run earns no coins. Your garage build and existing coins are safe.</p><button class="primary" id="continue-race">Keep racing</button><button class="tool" id="leave-race">Leave and choose a track</button></div>';
      menu.querySelector<HTMLButtonElement>('#continue-race')!.onclick = callbacks.close;
      menu.querySelector<HTMLButtonElement>('#leave-race')!.onclick = callbacks.exit;
      menu.querySelector<HTMLButtonElement>('#continue-race')!.focus();
    },
    begin(race: RaceSession, demo: boolean) {
      menu.hidden = true; results.hidden = true; hud.hidden = false;
      hud.innerHTML = `<div class="eyebrow">${demo ? 'AI TRIAL · NO REWARDS' : 'RACE'} / ${race.track.id}</div><div class="race-status-row"><strong id="race-place">1<span>/4</span></strong><div><label>Lap <b id="race-lap">1 / ${race.track.laps}</b></label><time id="race-time">0:00.00</time></div></div><div class="race-gate-label" id="race-gate-label">Cross the start line</div><div class="race-standings" id="race-standings"></div>`;
    },
    update(race: RaceSession) {
      const progress = race.racers[0].progress, order = race.order();
      hud.querySelector('#race-place')!.innerHTML = `${order.findIndex(r => r.id === 'player') + 1}<span>/4</span>`;
      hud.querySelector('#race-lap')!.textContent = `${Math.min(progress.completedLaps + 1, race.track.laps)} / ${race.track.laps}`;
      hud.querySelector('#race-time')!.textContent = formatTime(progress.finishTime ?? race.elapsed);
      hud.querySelector('#race-gate-label')!.textContent = progress.finishTime !== null ? 'Finished · watching remaining runners' : progress.gatePasses === 0 ? 'Cross the start line →' : progress.nextGate === 0 ? 'Next: start / finish' : `Next: checkpoint ${progress.nextGate} / 7`;
      hud.querySelector('#race-standings')!.innerHTML = order.map((r, i) => `<div class="${r.id === 'player' ? 'is-player' : ''}"><span>${i + 1}</span>${r.name}<small>${r.progress.finishTime === null ? `Lap ${Math.min(r.progress.completedLaps + 1, race.track.laps)}` : 'Finished'}</small></div>`).join('');
      const recovering = progress.recoverySeconds > 0;
      countdown.hidden = race.state === 'finished' || (race.state !== 'countdown' && race.elapsed >= 0.8 && !recovering);
      countdown.textContent = recovering ? `Recovering · ${Math.ceil(progress.recoverySeconds)}` : race.state === 'countdown' ? String(Math.ceil(race.countdown)) : 'GO';
    },
    showResult(race: RaceSession, demo: boolean, saved: boolean) {
      hud.hidden = true; countdown.hidden = true; results.hidden = false;
      const time = race.racers[0].progress.finishTime!;
      results.innerHTML = `<div class="race-result-card" role="dialog" aria-modal="true" aria-labelledby="result-title"><div class="eyebrow">${demo ? 'AI trial complete · no rewards' : 'Race complete'} / ${race.track.id}</div><h2 id="result-title">${race.playerPlace === 1 ? 'First across.' : 'A run to remember.'}</h2><div class="result-metrics"><div><strong>${race.playerPlace}<span>/4</span></strong><label>Placement</label></div><div><strong>${formatTime(time)}</strong><label>Finish time</label></div><div><strong>${demo ? '—' : `+${race.reward}`}</strong><label>${demo ? 'No rewards' : 'Coins'}</label></div></div><div class="result-rows">${race.order().map((r, i) => `<div class="${r.id === 'player' ? 'is-player' : ''}"><span>${r.progress.finishTime === null ? '—' : i + 1}</span><strong>${r.name}</strong><time>${r.progress.finishTime === null ? 'Not finished' : formatTime(r.progress.finishTime)}</time></div>`).join('')}</div><p class="reward-state">${demo ? 'This demonstration uses the same physics and AI inputs as the race. It does not award coins or a personal best.' : saved ? 'Reward and best time saved. Your garage is ready for the next build.' : 'Your reward is pending. Retry saving before leaving this result screen.'}</p>${!saved && !demo ? '<button class="tool" id="retry-reward">Retry saving reward</button>' : ''}<div class="result-actions"><button class="primary" id="race-again">${demo ? 'Replay AI trial' : 'Race again'}<span>↗</span></button><button class="tool" id="result-tracks">Choose a track</button><button class="tool" id="result-garage">Open workshop</button></div></div>`;
      results.querySelector<HTMLButtonElement>('#race-again')!.onclick = callbacks.retry;
      results.querySelector<HTMLButtonElement>('#result-tracks')!.onclick = callbacks.exit;
      results.querySelector<HTMLButtonElement>('#result-garage')!.onclick = callbacks.garage;
      const retry = results.querySelector<HTMLButtonElement>('#retry-reward'); if (retry) retry.onclick = callbacks.saveReward;
      results.querySelector<HTMLButtonElement>('#race-again')!.focus();
    },
    hide() { menu.hidden = true; hud.hidden = true; countdown.hidden = true; results.hidden = true; },
  };
}
