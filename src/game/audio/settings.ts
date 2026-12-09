export const SETTINGS_KEY = 'nungu-vandi:settings';
export type RenderQuality = 'low' | 'balanced' | 'high';
export interface GameSettings { schemaVersion: 1; muted: boolean; volume: number; reducedMotion: boolean; renderQuality?: RenderQuality }
export interface SettingsStorage { getItem(key: string): string | null; setItem(key: string, value: string): void }
export type SettingsStatus = 'ready' | 'unavailable' | 'corrupt' | 'future';
export type SettingsPatch = Partial<Pick<GameSettings, 'muted' | 'volume' | 'reducedMotion' | 'renderQuality'>>;

/** Inject matchMedia's result at the caller; importing settings never reads browser globals. */
export function defaultSettings(systemReducedMotion = false): GameSettings {
  return { schemaVersion: 1, muted: true, volume: 0.45, reducedMotion: systemReducedMotion === true };
}
export function validSettings(value: unknown): value is GameSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const settings = value as GameSettings;
  return settings.schemaVersion === 1 && typeof settings.muted === 'boolean' && typeof settings.reducedMotion === 'boolean'
    && typeof settings.volume === 'number' && Number.isFinite(settings.volume) && settings.volume >= 0 && settings.volume <= 1
    && (settings.renderQuality === undefined || ['low', 'balanced', 'high'].includes(settings.renderQuality));
}
function copy(settings: GameSettings): GameSettings {
  return { schemaVersion: 1, muted: settings.muted, volume: settings.volume, reducedMotion: settings.reducedMotion,
    ...(settings.renderQuality ? { renderQuality: settings.renderQuality } : {}) };
}
function decode(raw: string): { settings?: GameSettings; status: SettingsStatus } {
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return { status: 'corrupt' }; }
  if (parsed && typeof parsed === 'object' && 'schemaVersion' in parsed && Number(parsed.schemaVersion) > 1) return { status: 'future' };
  return validSettings(parsed) ? { settings: copy(parsed), status: 'ready' } : { status: 'corrupt' };
}

/** Preferences have their own key/schema and never read or write the coin/inventory profile. */
export class GameSettingsStore {
  private current: GameSettings;
  private storage: SettingsStorage | null;
  status: SettingsStatus = 'ready';
  message = 'Sound starts muted. Preferences are saved on this browser.';
  constructor(storage: SettingsStorage | null, systemReducedMotion = false) {
    this.storage = storage; this.current = defaultSettings(systemReducedMotion);
    if (!storage) { this.status = 'unavailable'; this.message = 'Preferences can be changed for this session; storage is unavailable.'; return; }
    let raw: string | null;
    try { raw = storage.getItem(SETTINGS_KEY); }
    catch { this.status = 'unavailable'; this.message = 'Preferences can be changed for this session; storage is unavailable.'; return; }
    if (raw === null) return;
    const decoded = decode(raw); this.status = decoded.status;
    if (decoded.settings) { this.current = decoded.settings; this.message = 'Your sound and motion preferences are loaded.'; }
    else this.message = this.status === 'future' ? 'These preferences come from a newer version and will be preserved.' : 'Saved preferences could not be read safely and will be preserved.';
  }
  get settings(): GameSettings { return copy(this.current); }
  update(patch: SettingsPatch): GameSettings {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch) || Object.keys(patch).some(key => !['muted', 'volume', 'reducedMotion', 'renderQuality'].includes(key))) throw new Error('Invalid preference update.');
    if (this.status === 'future' || this.status === 'corrupt') throw new Error(this.message);
    let latest = this.current;
    if (this.status === 'ready' && this.storage) {
      let raw: string | null;
      try { raw = this.storage.getItem(SETTINGS_KEY); } catch { throw new Error('Could not read preferences. Your existing settings are unchanged.'); }
      if (raw !== null) {
        const decoded = decode(raw);
        if (!decoded.settings) throw new Error('Saved preferences changed or are from a newer version. They will be preserved.');
        latest = decoded.settings;
      }
    }
    const next = { ...latest, ...patch };
    if (!validSettings(next)) throw new Error('Invalid preference update.');
    if (this.status === 'ready' && this.storage) {
      try { this.storage.setItem(SETTINGS_KEY, JSON.stringify(next)); }
      catch { throw new Error('Could not save preferences. Your existing settings are unchanged.'); }
      this.message = 'Preferences saved on this browser.';
    } else this.message = 'Preferences changed for this session only.';
    this.current = copy(next); return this.settings;
  }
}
