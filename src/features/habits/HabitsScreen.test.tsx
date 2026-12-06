import { fireEvent, render, screen } from '@testing-library/react-native';

import { HabitsScreen } from './HabitsScreen';

const fixedNow = () => new Date(2026, 11, 3, 10, 0);

describe('HabitsScreen (UC-04)', () => {
  it('boş listede yönlendirme metni gösterir', async () => {
    await render(<HabitsScreen now={fixedNow} />);
    expect(screen.getByText(/Henüz alışkanlık yok/)).toBeTruthy();
  });

  it('alışkanlık ekler, işaretler ve seriyi 1 gösterir', async () => {
    await render(<HabitsScreen now={fixedNow} />);
    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), '  Kitap oku ');
    await fireEvent.press(screen.getByText('Ekle'));

    expect(screen.getByText('Kitap oku')).toBeTruthy();
    expect(screen.getByText('Seri: 0 gün')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Kitap oku bugün yapıldı'));
    expect(screen.getByText('Seri: 1 gün')).toBeTruthy();
  });

  it('işaret geri alınınca seri düşer', async () => {
    await render(
      <HabitsScreen
        now={fixedNow}
        initialHabits={[{ id: 'h1', name: 'Su iç', completions: ['2026-12-02', '2026-12-03'] }]}
      />,
    );
    expect(screen.getByText('Seri: 2 gün')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Su iç işaretini geri al'));
    expect(screen.getByText('Seri: 1 gün')).toBeTruthy();
  });

  it('boş adla eklemede hata gösterir', async () => {
    await render(<HabitsScreen now={fixedNow} />);
    await fireEvent.press(screen.getByText('Ekle'));
    expect(screen.getByText('Alışkanlık adı boş olamaz.')).toBeTruthy();
  });

  it('alışkanlığı siler', async () => {
    await render(
      <HabitsScreen now={fixedNow} initialHabits={[{ id: 'h1', name: 'Su iç', completions: [] }]} />,
    );
    await fireEvent.press(screen.getByLabelText('Su iç sil'));
    expect(screen.queryByText('Su iç')).toBeNull();
  });
});
