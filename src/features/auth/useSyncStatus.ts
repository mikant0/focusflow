import { useCallback, useEffect, useState } from 'react';

import { formatSyncStatusLabel, type SyncSnapshot } from './syncLogic';
import { type SyncEngine } from './syncService';

export type UseSyncStatusResult = {
  snapshot: SyncSnapshot;
  label: string;
  retrySync: () => Promise<SyncSnapshot>;
  setOnline: (online: boolean) => Promise<SyncSnapshot>;
};

/**
 * Eşitleme motorunun anlık durumunu React bileşenlerine bağlar (FR-06).
 */
export function useSyncStatus(engine: SyncEngine): UseSyncStatusResult {
  const [snapshot, setSnapshot] = useState<SyncSnapshot>(() => engine.getSnapshot());

  useEffect(() => {
    return engine.subscribe((nextSnapshot) => {
      setSnapshot(nextSnapshot);
    });
  }, [engine]);

  const retrySync = useCallback(() => engine.flush(), [engine]);
  const setOnline = useCallback((online: boolean) => engine.setOnline(online), [engine]);

  return {
    snapshot,
    label: formatSyncStatusLabel(snapshot),
    retrySync,
    setOnline,
  };
}
