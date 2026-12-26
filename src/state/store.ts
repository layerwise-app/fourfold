import { useEffect, useState, useSyncExternalStore } from 'react';
import { type Day, localDay } from '~/game/calendar';
import { type Entry, type Save, freshSave, readSave, writeSave } from './save';

const KEY = 'fourfold';
let save: Save | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());

function load(): Save {
  try {
    const text = localStorage.getItem(KEY);
    if (text === null) return freshSave();
    try {
      return readSave(text);
    } catch {
      // Keep the unreadable copy, so nothing is lost for good.
      localStorage.setItem(`${KEY}-damaged`, text);
    }
  } catch {
    // Storage is blocked: play on, and forget at the end.
  }
  return freshSave();
}

export const current = (): Save => (save ??= load());

export function update(change: (save: Save) => Save) {
  save = change(current());
  try {
    localStorage.setItem(KEY, writeSave(save));
  } catch {
    // Storage is blocked or full.
  }
  tell();
}

export function updateDay(day: Day, change: Partial<Entry>) {
  update((s) => {
    const entry: Entry = s.days[day] ?? { opened: localDay(), folds: '', hints: 0 };
    return { ...s, days: { ...s.days, [day]: { ...entry, ...change } } };
  });
}

function subscribe(listener: () => void) {
  const other = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    save = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', other);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', other);
  };
}

/** What this browser remembers. Null on the server and for the first paint. */
export const useSave = (): Save | null =>
  useSyncExternalStore(subscribe, current, () => null);

/** Today where the player is; changes at their midnight. Null on the server. */
export function useToday(): Day | null {
  const [today, setToday] = useState<Day | null>(null);
  useEffect(() => {
    const look = () => setToday(localDay());
    look();
    const timer = setInterval(look, 15_000);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);
  return today;
}

export function useCalm(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const query = matchMedia('(prefers-reduced-motion: reduce)');
      query.addEventListener('change', listener);
      return () => query.removeEventListener('change', listener);
    },
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false
  );
}
