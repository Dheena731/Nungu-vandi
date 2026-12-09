type RacePhase = 'countdown' | 'racing' | 'finished';
type BattlePhase = 'reveal' | 'countdown' | 'fighting' | 'finished';

/** Navigation never claims a reward. A live locked session needs a deliberate
 * leave action; finished sessions and free practice can return directly. */
export function shouldConfirmHome(race: { state: RacePhase } | null, battle: { state: BattlePhase } | null) {
  return !!(race && race.state !== 'finished' || battle && battle.state !== 'finished');
}
