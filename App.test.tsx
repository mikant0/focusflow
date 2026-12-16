import { fireEvent, render, screen } from '@testing-library/react-native';

import App from './App';

jest.mock('./src/features/timer/notifications', () => ({
  scheduleTimerEnd: jest.fn(() => Promise.resolve(null)),
  cancelTimerEnd: jest.fn(() => Promise.resolve()),
}));

describe('App', () => {
  // T11 bulgusu (#55): sekme adları yalnızca seçiliyken yazınca Görevler zor bulunuyordu.
  it('açılışta odak ekranını gösterir; tüm sekmelerin adı görünür, Odak seçilidir', async () => {
    await render(<App />);
    expect(screen.getByText('Odak zamanlayıcı')).toBeTruthy();
    for (const label of ['Odak', 'Görevler', 'Alışkanlık', 'Özet', 'Ayarlar']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByLabelText('Odak').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByLabelText('Görevler').props.accessibilityState).toEqual({ selected: false });
  });

  it('kayan sekme çubuğundan basınca ilgili modül ekranına geçer', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByLabelText('Görevler'));
    expect(await screen.findByLabelText('Yeni görev başlığı')).toBeTruthy();
    expect(screen.getByLabelText('Görevler').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByLabelText('Odak').props.accessibilityState).toEqual({ selected: false });

    await fireEvent.press(screen.getByLabelText('Özet'));
    expect(screen.getByText('Haftalık Özet')).toBeTruthy();
  });
});
