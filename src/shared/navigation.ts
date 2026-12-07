/**
 * Sekmeler arası geçiş (App.tsx sağlar).
 *
 * Görevler ekranındaki "Odağa başla" kısayolu openFocus(taskId) çağırır: App Odak sekmesine geçer
 * ve zamanlayıcı açılırken focusTaskId'yi seçili görev olarak alır, sonra isteği temizler.
 * Provider dışında (ör. tek ekran testleri) useAppNavigation null döner.
 */
import { createContext, useContext } from 'react';

export type AppNavigation = {
  /** Zamanlayıcının açılırken seçmesi istenen görev; istek yoksa null. */
  focusTaskId: string | null;
  /** Odak sekmesine geçer ve verilen görevi seçili açtırır. */
  openFocus: (taskId: string) => void;
  /** Zamanlayıcı isteği aldıktan sonra çağırır; sonraki açılışlar etkilenmez. */
  clearFocusRequest: () => void;
};

export const AppNavigationContext = createContext<AppNavigation | null>(null);

export function useAppNavigation(): AppNavigation | null {
  return useContext(AppNavigationContext);
}
