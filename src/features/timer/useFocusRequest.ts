import { useEffect, useState } from 'react';

import { useAppNavigation } from '../../shared/navigation';
import type { Task } from '../../shared/task';

/**
 * Zamanlayıcıda seçili görev. Görevler ekranındaki "Odağa başla" kısayolundan gelindiyse
 * o görevle açılır, yoksa ilk açık görevle. İstek alınınca temizlenir; sonraki açılışlar etkilenmez.
 */
export function useFocusRequest(openTasks: readonly Task[]) {
  const navigation = useAppNavigation();
  const focusRequest = navigation?.focusTaskId ?? null;
  const clearFocusRequest = navigation?.clearFocusRequest;
  const selection = useState<string | null>(focusRequest ?? openTasks[0]?.id ?? null);

  useEffect(() => {
    if (focusRequest) {
      clearFocusRequest?.();
    }
  }, [focusRequest, clearFocusRequest]);

  return selection;
}
