import { CATALOG, DEFAULT_BUILD, SLOTS, missingParts, validateBuild } from '../vehicle/catalog.ts';
import type { Build } from '../vehicle/catalog.ts';
import { raceReward } from '../race/progress.ts';
import { battleReward } from '../battle/rules.ts';
import type { BattleOutcome } from '../battle/rules.ts';

export const SAVE_KEY = 'nungu-vandi:profile';
export interface Profile { schemaVersion: 3; coins: number; unlocked: string[]; equipped: Build; rewardedRaces: string[]; rewardedBattles: string[]; bestTimes: Partial<Record<'village' | 'tarmac', number>> }
export interface StoragePort { getItem(key: string): string | null; setItem(key: string, value: string): void }
export type ProfileStatus = 'ready' | 'corrupt' | 'future' | 'unavailable';
export function freshProfile(): Profile {
  return { schemaVersion: 3, coins: 1500, unlocked: CATALOG.filter(part => part.cost === 0).map(part => part.id), equipped: { ...DEFAULT_BUILD }, rewardedRaces: [], rewardedBattles: [], bestTimes: {} };
}
function validCore(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const p = value as Profile;
  return Number.isSafeInteger(p.coins) && p.coins >= 0 && p.coins <= 10_000_000
    && Array.isArray(p.unlocked) && p.unlocked.length <= CATALOG.length && new Set(p.unlocked).size === p.unlocked.length
    && p.unlocked.every(id => CATALOG.some(part => part.id === id))
    && CATALOG.filter(part => part.cost === 0).every(part => p.unlocked.includes(part.id))
    && validateBuild(p.equipped) && SLOTS.every(slot => p.unlocked.includes(p.equipped[slot]));
}
function validReceipts(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= 5000 && new Set(value).size === value.length && value.every(id => typeof id === 'string' && /^[a-zA-Z0-9-]{8,96}$/.test(id));
}
function validRaceFields(value: unknown): boolean {
  if (!validCore(value)) return false;
  const p = value as Profile;
  return validReceipts(p.rewardedRaces)
    && !!p.bestTimes && typeof p.bestTimes === 'object' && !Array.isArray(p.bestTimes)
    && Object.entries(p.bestTimes).every(([id, time]) => ['village', 'tarmac'].includes(id) && typeof time === 'number' && Number.isFinite(time) && time > 0 && time < 86400);
}
export function validProfile(value: unknown): value is Profile {
  return validRaceFields(value) && (value as Profile).schemaVersion === 3 && validReceipts((value as Profile).rewardedBattles);
}
function decodeProfile(value: unknown): Profile | null {
  if (validProfile(value)) return value;
  if (validRaceFields(value) && (value as {schemaVersion: number}).schemaVersion === 2) return { ...(value as Profile), schemaVersion: 3, rewardedBattles: [] };
  if (validCore(value) && (value as {schemaVersion: number}).schemaVersion === 1) {
    const legacy = value as Profile;
    return { schemaVersion: 3, coins: legacy.coins, unlocked: [...legacy.unlocked], equipped: { ...legacy.equipped }, rewardedRaces: [], rewardedBattles: [], bestTimes: {} };
  }
  return null;
}
export function unlockAndEquip(profile: Profile, build: Build): Profile {
  if (!validProfile(profile) || !validateBuild(build)) throw new Error('This build is incompatible.');
  const missing = missingParts(build, profile.unlocked);
  const cost = missing.reduce((sum, part) => sum + part.cost, 0);
  if (cost > profile.coins) throw new Error('Not enough coins. Preview the parts or choose a lighter purchase.');
  return { ...profile, coins: profile.coins - cost, unlocked: [...profile.unlocked, ...missing.map(p => p.id)], equipped: { ...build } };
}

/** Commit to storage first. A failed write cannot charge coins or change the active profile. */
export class GarageProfile {
  profile = freshProfile();
  status: ProfileStatus = 'ready';
  message = 'Development allowance: 1,500 coins. Finish races to earn more.';
  private storage: StoragePort | null;
  constructor(storage: StoragePort | null) {
    this.storage = storage;
    if (!storage) { this.status = 'unavailable'; this.message = 'Browser storage is unavailable. You can preview builds; equipping is disabled.'; return; }
    try {
      const raw = storage.getItem(SAVE_KEY);
      if (raw === null) return;
      const parsed: unknown = JSON.parse(raw);
      const decoded = decodeProfile(parsed);
      if (typeof parsed === 'object' && parsed !== null && 'schemaVersion' in parsed && Number((parsed as {schemaVersion: unknown}).schemaVersion) > 3) {
        this.status = 'future'; this.message = 'This save comes from a newer version. It will be preserved; equipping is disabled here.';
      } else if (decoded) { this.profile = decoded; this.message = 'Your local build and unlocked parts are loaded.'; }
      else { this.status = 'corrupt'; this.message = 'The saved profile could not be read safely. It is preserved; you can still preview builds.'; }
    } catch { this.status = 'corrupt'; this.message = 'The saved profile is unavailable or damaged. It is preserved; you can still preview builds.'; }
  }
  equip(build: Build): void {
    if (this.status !== 'ready' || !this.storage) throw new Error(this.message);
    // Another tab may have earned rewards or unlocked parts since this instance loaded.
    // Rebase the purchase on the persisted profile, but change memory only after saving.
    let latest = this.profile;
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (raw !== null) {
        const decoded = decodeProfile(JSON.parse(raw));
        if (!decoded) throw new Error('Invalid profile');
        latest = decoded;
      }
    } catch { throw new Error('The saved profile could not be read safely. No coins were spent and your equipped build is unchanged.'); }
    const next = unlockAndEquip(latest, build);
    try { this.storage.setItem(SAVE_KEY, JSON.stringify(next)); }
    catch { throw new Error('Could not save this build. No coins were spent and your equipped build is unchanged.'); }
    this.profile = next; this.message = 'Build equipped and saved on this browser.';
  }
  awardRace(id: string, placement: number, track: 'village' | 'tarmac', seconds: number): boolean {
    if (this.status !== 'ready' || !this.storage) throw new Error('The race reward could not be saved. Your existing profile is preserved.');
    if (!/^[a-zA-Z0-9-]{8,96}$/.test(id) || !['village', 'tarmac'].includes(track) || !Number.isFinite(seconds) || seconds <= 0 || seconds >= 86400) throw new Error('Invalid race result.');
    let latest = this.profile;
    try { const raw = this.storage.getItem(SAVE_KEY); if (raw !== null) { const decoded = decodeProfile(JSON.parse(raw)); if (!decoded) throw new Error('Invalid profile'); latest = decoded; } }
    catch { throw new Error('The race reward could not be saved. Your existing profile is preserved.'); }
    if (latest.rewardedRaces.includes(id)) { this.profile = latest; return false; }
    const next: Profile = { ...latest, coins: latest.coins + raceReward(placement), rewardedRaces: [...latest.rewardedRaces, id], bestTimes: { ...latest.bestTimes, [track]: Math.min(latest.bestTimes[track] ?? Infinity, seconds) } };
    if (!validProfile(next)) throw new Error('The reward could not be recorded. Your profile is unchanged.');
    try { this.storage.setItem(SAVE_KEY, JSON.stringify(next)); }
    catch { throw new Error('The reward is pending: browser storage could not be written. Retry saving from this result screen.'); }
    this.profile = next; this.message = 'Race reward and best time saved.'; return true;
  }
  awardBattle(id: string, outcome: BattleOutcome): boolean {
    if (this.status !== 'ready' || !this.storage) throw new Error('Battle reward could not be saved. Your existing profile is preserved.');
    if (!/^[a-zA-Z0-9-]{8,96}$/.test(id)) throw new Error('Invalid battle result.');
    const reward = battleReward(outcome);
    let latest = this.profile;
    try { const raw = this.storage.getItem(SAVE_KEY); if (raw !== null) { const decoded = decodeProfile(JSON.parse(raw)); if (!decoded) throw new Error('Invalid profile'); latest = decoded; } }
    catch { throw new Error('Battle reward could not be saved. Your existing profile is preserved.'); }
    if (latest.rewardedBattles.includes(id)) { this.profile = latest; return false; }
    const next: Profile = { ...latest, coins: latest.coins + reward, rewardedBattles: [...latest.rewardedBattles, id] };
    if (!validProfile(next)) throw new Error('The reward could not be recorded. Your profile is unchanged.');
    try { this.storage.setItem(SAVE_KEY, JSON.stringify(next)); }
    catch { throw new Error('The reward is pending: browser storage could not be written. Retry saving from this result screen.'); }
    this.profile = next; this.message = 'Battle reward saved.'; return true;
  }
}
