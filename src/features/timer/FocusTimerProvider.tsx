/**
 * Zamanlayıcı durumunu ve çalışma/mola süre tercihlerini ekrandan bağımsız tutar.
 *
 * App.tsx yalnızca aktif sekmeyi çizdiği için TimerScreen sekme değişince kapanır. Durum
 * ekranın içinde (useFocusTimer) tutulursa çalışan oturum ve oturum listesi kaybolur.
 * Provider App.tsx'te en dışta durur; ekran kapanıp açılsa da aynı zamanlayıcıyı okur.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { DEFAULT_BREAK_MINUTES, DEFAULT_FOCUS_MINUTES } from './timerLogic';
import { type TimerPreferences, TimerPreferencesContext } from './timerPreferences';
import { useFocusTimer, type FocusTimer } from './useFocusTimer';

export type FocusTimerContextValue = FocusTimer & TimerPreferences;

const FocusTimerContext = createContext<FocusTimerContextValue | null>(null);

export function FocusTimerProvider({
  children,
  initialFocusMinutes = DEFAULT_FOCUS_MINUTES,
  initialBreakMinutes = DEFAULT_BREAK_MINUTES,
}: {
  children: ReactNode;
  initialFocusMinutes?: number;
  initialBreakMinutes?: number;
}) {
  const timer = useFocusTimer();
  const [focusMinutes, setFocusMinutes] = useState(initialFocusMinutes);
  const [breakMinutes, setBreakMinutes] = useState(initialBreakMinutes);

  const prefs = useMemo<TimerPreferences>(
    () => ({ focusMinutes, breakMinutes, setFocusMinutes, setBreakMinutes }),
    [focusMinutes, breakMinutes],
  );

  const value = useMemo<FocusTimerContextValue>(
    () => ({ ...timer, ...prefs }),
    [timer, prefs],
  );

  return (
    <TimerPreferencesContext.Provider value={prefs}>
      <FocusTimerContext.Provider value={value}>{children}</FocusTimerContext.Provider>
    </TimerPreferencesContext.Provider>
  );
}

/**
 * Provider dışında da çağrılabilen sürüm: Görevler ekranı oturum listesini (görev başına toplam
 * odak süresi için) buradan okur; Provider yoksa null döner.
 */
export function useOptionalFocusTimer(): FocusTimerContextValue | null {
  return useContext(FocusTimerContext);
}

export function useFocusTimerContext(): FocusTimerContextValue {
  const timer = useContext(FocusTimerContext);
  if (!timer) {
    throw new Error('useFocusTimerContext, FocusTimerProvider içinde kullanılmalı.');
  }
  return timer;
}
