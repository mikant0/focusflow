import { render, screen } from '@testing-library/react-native';

import { loadTasks } from '../tasks/taskStorage';
import { useFocusTimerContext } from '../timer/FocusTimerProvider';
import { StatsScreen, WeeklySummaryView } from './StatsScreen';
import { buildWeeklySummary } from './statsLogic';

jest.mock('../tasks/taskStorage', () => ({
  loadTasks: jest.fn(),
  saveTasks: jest.fn(() => Promise.resolve()),
}));
jest.mock('../timer/FocusTimerProvider', () => ({ useFocusTimerContext: jest.fn() }));

const MIN = 60_000;
const NOW = new Date(2026, 11, 9, 12, 0);

describe('WeeklySummaryView', () => {
  it('veri yokken boş durumu gösterir', async () => {
    await render(<WeeklySummaryView summary={buildWeeklySummary([], [], NOW)} />);
    expect(screen.getByText('Bu hafta henüz veri yok.')).toBeTruthy();
  });

  it('toplam süre, oturum ve tamamlanan görev sayısını gösterir', async () => {
    const sessions = [
      { id: 'a', endedAt: new Date(2026, 11, 8, 10).getTime(), durationMs: 25 * MIN },
      { id: 'b', endedAt: new Date(2026, 11, 9, 10).getTime(), durationMs: 50 * MIN },
    ];
    await render(<WeeklySummaryView summary={buildWeeklySummary(sessions, [{ done: true }], NOW)} />);
    expect(screen.getByLabelText('Haftalık toplam odak süresi').props.children).toBe('1 sa 15 dk');
    expect(screen.getByText('Tamamlanan görev')).toBeTruthy();
  });
});

describe('StatsScreen', () => {
  it('oturumları sağlayıcıdan, görevleri depodan okur', async () => {
    const endedAt = Date.now();
    jest.mocked(useFocusTimerContext).mockReturnValue({
      sessions: [{ id: 's1', taskId: 't1', startedAt: endedAt - 25 * MIN, endedAt, durationMs: 25 * MIN }],
    } as never);
    jest.mocked(loadTasks).mockResolvedValue([{ done: true }, { done: false }] as never);

    await render(<StatsScreen />);

    expect(await screen.findByText('Toplam odak')).toBeTruthy();
    expect(screen.getByLabelText('Haftalık toplam odak süresi').props.children).toBe('25 dk');
  });

  it('görevler okunamazsa yine de açılır', async () => {
    jest.mocked(useFocusTimerContext).mockReturnValue({ sessions: [] } as never);
    jest.mocked(loadTasks).mockRejectedValue(new Error('hata'));
    await render(<StatsScreen />);
    expect(await screen.findByText('Bu hafta henüz veri yok.')).toBeTruthy();
  });
});
