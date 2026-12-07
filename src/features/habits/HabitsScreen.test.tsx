import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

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

  it('karta basınca bugünkü alışkanlığı tamamlar, düzenle modalından siler', async () => {
    await render(
      <HabitsScreen now={fixedNow} initialHabits={[{ id: 'h1', name: 'Su iç', completions: [] }]} />,
    );
    await fireEvent.press(screen.getByLabelText('Su iç kartı'));
    expect(screen.getByText('Seri: 1 gün')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Su iç düzenle'));
    await fireEvent.press(screen.getByLabelText('Su iç modal sil'));
    expect(screen.queryByText('Su iç')).toBeNull();
  });

  it('Grit tamamlanan sayacını, kesintisiz hafta geçişini ve önceki hafta serisini gösterir', async () => {
    await render(
      <HabitsScreen
        now={fixedNow}
        initialHabits={[
          { id: 'h1', name: 'Meditasyon', completions: ['2026-12-01', '2026-12-02', '2026-12-03'] },
          { id: 'h2', name: 'Koşu', completions: [] },
        ]}
      />,
    );

    expect(screen.getByText('1/2 Bugün Tamamlananlar')).toBeTruthy();
    expect(screen.queryByText('Bugün')).toBeNull();
    expect(screen.queryByText('Bekleyen')).toBeNull();
    expect(screen.getAllByText('Per').length).toBeGreaterThan(0);

    // Önceki bir günü doğrudan şeritten işaretleyip geri alabilmeli; bugün tarihinin etrafında çember olmamalı
    expect(
      StyleSheet.flatten(screen.getByLabelText('Koşu 2026-12-03 işaretle').props.style).borderWidth,
    ).toBeUndefined();
    await fireEvent.press(screen.getByLabelText('Koşu 2026-12-02 işaretle'));
    await fireEvent.press(screen.getByLabelText('Koşu 2026-12-02 kaldır'));

    await fireEvent.press(screen.getByLabelText('Koşu bugün yapıldı'));
    expect(screen.getByText('2/2 Bugün Tamamlananlar')).toBeTruthy();

    // Pazar (29 Kas) ile Pazartesi (30 Kas) birleştiğinde hafta sınırı boyunca kesintisiz seri oluşmalı
    await fireEvent.press(screen.getByLabelText('Meditasyon 2026-11-30 işaretle'));
    await fireEvent.press(screen.getByLabelText('Meditasyon 2026-11-29 işaretle'));
    expect(screen.getByText('Seri: 5 gün')).toBeTruthy();

    const sundayCell = screen.getByLabelText('Meditasyon 2026-11-29 kaldır');
    const mondayCell = screen.getByLabelText('Meditasyon 2026-11-30 kaldır');
    expect(StyleSheet.flatten(sundayCell.props.style)).toMatchObject({ borderTopRightRadius: 0 });
    expect(StyleSheet.flatten(mondayCell.props.style)).toMatchObject({ borderTopLeftRadius: 0 });
  });

  it('alışkanlık düzenleme modalı ile ad, not, haftalık hedef ve silme işlemlerini yapar', async () => {
    await render(
      <HabitsScreen
        now={fixedNow}
        initialHabits={[{ id: 'h1', name: 'Su iç', completions: ['2026-12-03'] }]}
      />,
    );

    await fireEvent.press(screen.getByLabelText('Su iç düzenle'));
    expect(screen.getByText('Alışkanlığı düzenle')).toBeTruthy();

    // Boş ad doğrulanmalı
    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adını düzenle'), '   ');
    await fireEvent.press(screen.getByText('Kaydet'));
    expect(screen.getByText('Alışkanlık adı boş olamaz.')).toBeTruthy();

    // Geçerli yeni ad, not ve hedef ile kaydedilmeli
    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adını düzenle'), '3 Litre Su');
    await fireEvent.changeText(screen.getByLabelText('Alışkanlık notu'), 'Sabah ve akşam');
    await fireEvent.press(screen.getByLabelText('Haftalık hedef 5 gün'));
    await fireEvent.press(screen.getByText('Kaydet'));

    expect(screen.queryByText('Alışkanlığı düzenle')).toBeNull();
    expect(screen.getByText('3 Litre Su')).toBeTruthy();
    expect(screen.getByText('Sabah ve akşam')).toBeTruthy();
    expect(screen.getByText('Hedef: 1/5')).toBeTruthy();

    // Modal içi Vazgeç değişiklikleri geri almalı, bugünkü işaret değiştirme ve modal içi silme çalışmalı
    await fireEvent.press(screen.getByLabelText('3 Litre Su düzenle'));
    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adını düzenle'), 'İptal Denemesi');
    await fireEvent.press(screen.getByText('Vazgeç'));
    expect(screen.getByText('3 Litre Su')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('3 Litre Su düzenle'));
    await fireEvent.press(screen.getByText('Bugünkü işareti kaldır'));
    expect(screen.getByText('Bugün yapıldı olarak işaretle')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('3 Litre Su modal sil'));
    expect(screen.queryByText('3 Litre Su')).toBeNull();
  });

  it('yerleşim ölçülünce takvim şeridini her zaman son haftanın ofsetine hizalar', async () => {
    await render(
      <HabitsScreen now={fixedNow} initialHabits={[{ id: 'h1', name: 'Su iç', completions: [] }]} />,
    );

    const pager = screen.getByTestId('habit-week-pager-h1');
    await fireEvent(pager, 'layout', { nativeEvent: { layout: { width: 350, height: 60 } } });

    const scroll = screen.getByTestId('habit-week-scroll-h1');
    expect(scroll.props.pagingEnabled).toBe(true);
    expect(scroll.props.contentOffset).toEqual({ x: 5 * 350, y: 0 });
    await fireEvent(scroll, 'layout', { nativeEvent: { layout: { width: 350, height: 60 } } });

    // Karta tıklayarak bugünü aç/kapa yapılabilmeli
    await fireEvent.press(screen.getByLabelText('Su iç kartı'));
    expect(screen.getByText('1/1 Bugün Tamamlananlar')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Su iç kartı'));
    expect(screen.getByText('0/1 Bugün Tamamlananlar')).toBeTruthy();
  });
});
