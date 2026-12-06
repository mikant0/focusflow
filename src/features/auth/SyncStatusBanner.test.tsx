import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SyncStatusBanner } from './SyncStatusBanner';
import { createMemorySyncStorage, createSyncEngine } from './syncService';
import { useSyncStatus } from './useSyncStatus';

function SyncHarness({ initialOnline }: { initialOnline: boolean }) {
  const [engine] = useState(() =>
    createSyncEngine({
      uid: 'ui-user',
      storage: createMemorySyncStorage(),
      transport: { applyOperation: async () => undefined },
      initialOnline,
    })
  );
  const { snapshot, retrySync } = useSyncStatus(engine);
  return <SyncStatusBanner snapshot={snapshot} onRetry={() => void retrySync()} />;
}

describe('SyncStatusBanner & useSyncStatus (FR-06)', () => {
  it('eşitlenmiş durumda yeniden deneme butonu göstermez', async () => {
    await render(<SyncHarness initialOnline={true} />);
    expect(screen.getByText('Eşitlendi')).toBeTruthy();
    expect(screen.queryByTestId('sync-retry-button')).toBeNull();
  });

  it('bekleyen veya hatalı durumda eşitleme durumu ve tekrar dene butonunu gösterir', async () => {
    const onRetry = jest.fn();
    await render(
      <SyncStatusBanner
        snapshot={{
          state: 'error',
          pendingCount: 2,
          lastSyncedAt: null,
          lastError: 'Bağlantı kesildi. Değişiklikler bağlantı gelince eşitlenecek.',
        }}
        onRetry={onRetry}
      />
    );

    expect(screen.getByText('Eşitleme hatası · 2 bekliyor')).toBeTruthy();
    expect(
      screen.getByText('Bağlantı kesildi. Değişiklikler bağlantı gelince eşitlenecek.')
    ).toBeTruthy();

    await fireEvent.press(screen.getByTestId('sync-retry-button'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
