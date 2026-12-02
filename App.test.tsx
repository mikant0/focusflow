import { fireEvent, render, screen } from '@testing-library/react-native';

import App from './App';

describe('App', () => {
  it('açılışta odak ekranını gösterir', async () => {
    await render(<App />);
    expect(screen.getByText('Gereksinimler: FR-03, FR-04')).toBeTruthy();
  });

  it('sekmeye basınca ilgili modül ekranına geçer', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByText('Görevler'));
    expect(await screen.findByLabelText('Yeni görev başlığı')).toBeTruthy();
  });
});
