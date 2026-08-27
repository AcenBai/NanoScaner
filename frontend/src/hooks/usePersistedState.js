import { useEffect, useRef, useState } from "react";

const PREFIX = "nanoscaner.session.";

export function readPersisted(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw == null) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function usePersistedState(key, initialValue) {
  const restoredRef = useRef(false);
  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(PREFIX + key);
      if (raw == null) {
        return initialValue;
      }
      const parsed = JSON.parse(raw);
      restoredRef.current = parsed !== null && parsed !== undefined && parsed !== "";
      return parsed;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      if (value === undefined || value === null) {
        window.localStorage.removeItem(PREFIX + key);
        return;
      }
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // Ignore quota / private-mode failures; UI can still work in-memory.
    }
  }, [key, value]);

  return [value, setValue, restoredRef.current];
}
