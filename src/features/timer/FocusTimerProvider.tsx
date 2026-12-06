/**
 * Zamanlayıcı durumunu ekrandan bağımsız tutar.
 *
 * App.tsx yalnızca aktif sekmeyi çizdiği için TimerScreen sekme değişince kapanır. Durum
 * ekranın içinde (useFocusTimer) tutulursa çalışan oturum ve oturum listesi kaybolur.
 * Provider App.tsx'te en dışta durur; ekran kapanıp açılsa da aynı zamanlayıcıyı okur.
 */
import { createContext, useContext, type ReactNode } from 'react';

import { useFocusTimer, type FocusTimer } from './useFocusTimer';

const FocusTimerContext = createContext<FocusTimer | null>(null);

export function FocusTimerProvider({ children }: { children: ReactNode }) {
  const timer = useFocusTimer();
  return <FocusTimerContext.Provider value={timer}>{children}</FocusTimerContext.Provider>;
}

export function useFocusTimerContext(): FocusTimer {
  const timer = useContext(FocusTimerContext);
  if (!timer) {
    throw new Error('useFocusTimerContext, FocusTimerProvider içinde kullanılmalı.');
  }
  return timer;
}
