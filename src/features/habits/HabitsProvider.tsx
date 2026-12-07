import { createContext, useContext, type ReactNode } from 'react';

import { useHabits } from './useHabits';

export type HabitsStore = ReturnType<typeof useHabits>;

const HabitsContext = createContext<HabitsStore | null>(null);

/** Sekme değişince alışkanlıkların sıfırlanmaması için durumu üstte tutar. */
export function HabitsProvider({ children }: { children: ReactNode }) {
  const store = useHabits();
  return <HabitsContext.Provider value={store}>{children}</HabitsContext.Provider>;
}

/** Provider varsa paylaşılan durumu döner, test/izole kullanımda null döner. */
export function useOptionalHabitsContext(): HabitsStore | null {
  return useContext(HabitsContext);
}
