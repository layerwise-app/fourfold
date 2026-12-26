import { config } from '~/config';

/**
 * Keeps the whole game in the browser after the first visit. The version in
 * the address changes with every build, so a new build fetches fresh files.
 */
export function registerOffline() {
  if (!config.parts.offline || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  void navigator.serviceWorker.register(`/sw.js?v=${__BUILD__}`).catch(() => {
    // Private windows may refuse; the game works without it.
  });
}
