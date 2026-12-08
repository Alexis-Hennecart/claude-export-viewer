import { languages } from './i18n.mjs';

export const themes = ['system', 'light', 'dark'];
const key = 'claude-export-viewer.preferences';

export function loadPreferences(storage) {
  let saved;
  try {
    saved = JSON.parse(storage.getItem(key));
  } catch {
    // Invalid saved preferences fall back to the first-run defaults.
  }
  return {
    language: languages.includes(saved?.language) ? saved.language : 'en',
    theme: themes.includes(saved?.theme) ? saved.theme : 'system',
    completed: saved?.completed === true
  };
}

export function savePreferences(storage, preferences) {
  storage.setItem(key, JSON.stringify(preferences));
}
