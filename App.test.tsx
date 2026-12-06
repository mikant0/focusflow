import { fireEvent, render, screen } from '@testing-library/react-native';

import App from './App';

jest.mock('./src/features/timer/notifications', () => ({
  scheduleTimerEnd: jest.fn(() => Promise.resolve(null)),
  cancelTimerEnd: jest.fn(() => Promise.resolve()),
}));

describe('App', () => {
  it('açılışta odak ekranını ve yalnızca aktif sekmenin etiketini gösterir', async () => {
    await render(<App />);
    expect(screen.getByText('Odak zamanlayıcı')).toBeTruthy();
    expect(screen.getByText('Odak')).toBeTruthy();
    expect(screen.queryByText('Görevler')).toBeNull();
  });

  it('kayan sekme çubuğundan basınca ilgili modül ekranına geçer', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByLabelText('Görevler'));
    expect(await screen.findByLabelText('Yeni görev başlığı')).toBeTruthy();
    expect(screen.queryByText('Odak')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Özet'));
    expect(screen.getByText('Haftalık Özet')).toBeTruthy();
  });
});
