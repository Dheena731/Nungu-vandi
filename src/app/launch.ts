export type LaunchMode = 'practice' | 'race' | 'battle' | 'garage';

/** Read a single explicit entry choice. Other query data never starts gameplay. */
export function parseLaunchMode(search: string): LaunchMode | null {
  const modes = new URLSearchParams(search).getAll('mode');
  if (modes.length !== 1) return null;
  const mode = modes[0];
  return mode === 'practice' || mode === 'race' || mode === 'battle' || mode === 'garage' ? mode : null;
}
