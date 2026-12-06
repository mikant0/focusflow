import { fireEvent, render, screen } from '@testing-library/react-native';

import App from './App';

jest.mock('./src/features/timer/notifications', () => ({
  scheduleTimerEnd: jest.fn(() => Promise.resolve(null)),
  cancelTimerEnd: jest.fn(() => Promise.resolve()),
}));

describe('App', () => {
  it('açılışta odak ekranını gösterir', async () => {
    await render(<App />);
    expect(screen.getByText('Odak zamanlayıcı')).toBeTruthy();
  });

  it('sekmeye basınca ilgili modül ekranına geçer', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByText('Görevler'));
    expect(await screen.findByLabelText('Yeni görev başlığı')).toBeTruthy();

    await fireEvent.press(screen.getByText('Özet'));
    expect(screen.getByText('Haftalık Özet')).toBeTruthy();
  });
});
