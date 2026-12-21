export type SeasonTheme = 'christmas' | 'standard';

/**
 * Single auto-revert feature flag mirroring NEXT_PUBLIC_SEASON_THEME=christmas.
 * In Vite we read VITE_SEASON_THEME (and also check NEXT_PUBLIC_SEASON_THEME if exposed).
 * When unset, defaults to 'christmas' during the campaign window (Dec 1 – Dec 27).
 */
export function resolveInitialSeasonTheme(): SeasonTheme {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const envFlag = env?.VITE_SEASON_THEME ?? env?.NEXT_PUBLIC_SEASON_THEME;

  if (envFlag === 'christmas') return 'christmas';
  if (envFlag === 'standard' || envFlag === 'default' || envFlag === 'off') return 'standard';

  const now = new Date();
  const isHolidayWindow = now.getMonth() === 11 && now.getDate() >= 1 && now.getDate() <= 27;
  return isHolidayWindow ? 'christmas' : 'standard';
}
