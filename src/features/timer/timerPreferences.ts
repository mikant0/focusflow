import { createContext, useContext } from 'react';

export type TimerPreferences = {
  focusMinutes: number;
  breakMinutes: number;
  setFocusMinutes: (minutes: number) => void;
  setBreakMinutes: (minutes: number) => void;
};

export const TimerPreferencesContext = createContext<TimerPreferences | null>(null);

/** Ayarlar ekranı gibi provider dışında da test edilebilen bileşenler için opsiyonel tercih kancası. */
export function useOptionalTimerPreferences(): TimerPreferences | null {
  return useContext(TimerPreferencesContext);
}
