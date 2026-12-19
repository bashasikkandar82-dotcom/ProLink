// Temporary UI preferences (filters, selected tabs) are kept in LocalStorage
// so the demo feels consistent between refreshes without needing an account.
export function readPreference(key, fallback) {
  try {
    const value = window.localStorage.getItem(key)
    return value === null ? fallback : value
  } catch {
    return fallback
  }
}

export function writePreference(key, value) {
  try {
    window.localStorage.setItem(key, String(value))
  } catch {
    // Storage can be disabled in private browsing; preferences are optional.
  }
}
