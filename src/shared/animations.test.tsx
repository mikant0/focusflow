import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Animated, Pressable, Text } from 'react-native';

import {
  triggerSmoothLayout,
  useFadeSlideIn,
  usePressSpring,
  useSmoothFade,
  useSpringPop,
} from './animations';

function AnimatedHarness() {
  const [tab, setTab] = useState('a');
  const [done, setDone] = useState(false);
  const slideStyle = useFadeSlideIn(tab);
  const popStyle = useSpringPop(done);
  const fillOpacity = useSmoothFade(done);
  const { pressStyle, pressHandlers } = usePressSpring();

  return (
    <Animated.View testID="slide-box" style={[slideStyle, popStyle, pressStyle]}>
      <Animated.View testID="fill-overlay" style={{ opacity: fillOpacity }} />
      <Text>{tab}</Text>
      <Pressable
        onPress={() => {
          triggerSmoothLayout();
          setTab((prev) => (prev === 'a' ? 'b' : 'a'));
        }}
      >
        <Text>Değiştir</Text>
      </Pressable>
      <Pressable onPress={() => setDone((prev) => !prev)} {...pressHandlers}>
        <Text>Tamamla</Text>
      </Pressable>
    </Animated.View>
  );
}

describe('shared animations', () => {
  it('tüm animasyon kancalarını ve yerleşim geçişlerini sorunsuz çalıştırır ve temizler', async () => {
    const view = await render(<AnimatedHarness />);
    expect(screen.getByTestId('slide-box')).toBeTruthy();
    expect(screen.getByTestId('fill-overlay')).toBeTruthy();

    await fireEvent.press(screen.getByText('Değiştir'));
    const doneBtn = screen.getByText('Tamamla');
    await fireEvent(doneBtn, 'pressIn');
    await fireEvent(doneBtn, 'pressOut');
    await fireEvent.press(doneBtn);
    expect(screen.getByText('b')).toBeTruthy();

    view.unmount();
  });
});
