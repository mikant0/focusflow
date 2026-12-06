import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';

const M3_EMPHASIZED_DECEL = Easing.bezier(0.05, 0.7, 0.1, 1);

let androidLayoutInitialized = false;

/**
 * Android üzerinde LayoutAnimation desteğini bir kez etkinleştirir ve
 * sonraki durum değişiminde yumuşak M3 Expressive geçişi uygular.
 */
export function triggerSmoothLayout(duration = 220) {
  if (!androidLayoutInitialized && Platform.OS === 'android') {
    androidLayoutInitialized = true;
    UIManager.setLayoutAnimationEnabledExperimental?.(true);
  }
  LayoutAnimation.configureNext({
    duration,
    create: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
    update: {
      type: LayoutAnimation.Types.easeInEaseOut,
    },
    delete: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
  });
}

/**
 * M3 Expressive ekran, açılır menü, modal ve bildirim çubukları için
 * vurgulu yavaşlayan (emphasized decelerate) giriş animasyonu.
 */
export function useFadeSlideIn(trigger: unknown, distance = 16, duration = 240) {
  const [opacity] = useState(() => new Animated.Value(1));
  const [translateY] = useState(() => new Animated.Value(0));

  useEffect(() => {
    opacity.setValue(0.15);
    translateY.setValue(distance);
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        easing: M3_EMPHASIZED_DECEL,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        easing: M3_EMPHASIZED_DECEL,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [trigger, distance, duration, opacity, translateY]);

  return { opacity, transform: [{ translateY }] };
}

/**
 * Durum değişimlerinde (kart tamamlama, gün işaretleme, sayaç geçişi, sekme vurgusu)
 * belirgin ve esnek M3 Expressive yaylanma tepkisi üretir.
 */
export function useSpringPop(trigger: unknown, startScale = 0.88) {
  const [scale] = useState(() => new Animated.Value(1));
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return undefined;
    }
    scale.setValue(startScale);
    const anim = Animated.spring(scale, {
      toValue: 1,
      bounciness: 10,
      speed: 14,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [trigger, startScale, scale]);

  return { transform: [{ scale }] };
}

/**
 * İki boolean durum arasında arka plan/katman opaklığını pürüzsüz geçirir
 * (alışkanlık tamamlanınca kart renginin akıcı dolması gibi).
 */
export function useSmoothFade(active: boolean, duration = 260) {
  const [opacity] = useState(() => new Animated.Value(active ? 1 : 0));

  useEffect(() => {
    const anim = Animated.timing(opacity, {
      toValue: active ? 1 : 0,
      duration,
      easing: M3_EMPHASIZED_DECEL,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [active, duration, opacity]);

  return opacity;
}

/**
 * Parmağın altında fiziksel küçülme ve bırakınca yaylanma tepkisi verir.
 */
export function usePressSpring(pressedScale = 0.94) {
  const [scale] = useState(() => new Animated.Value(1));
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const onPressIn = useCallback(() => {
    activeAnimRef.current?.stop();
    const anim = Animated.spring(scale, {
      toValue: pressedScale,
      speed: 32,
      bounciness: 2,
      useNativeDriver: true,
    });
    activeAnimRef.current = anim;
    anim.start();
  }, [pressedScale, scale]);

  const onPressOut = useCallback(() => {
    activeAnimRef.current?.stop();
    const anim = Animated.spring(scale, {
      toValue: 1,
      speed: 16,
      bounciness: 10,
      useNativeDriver: true,
    });
    activeAnimRef.current = anim;
    anim.start();
  }, [scale]);

  useEffect(() => {
    return () => activeAnimRef.current?.stop();
  }, []);

  return {
    pressStyle: { transform: [{ scale }] },
    pressHandlers: { onPressIn, onPressOut },
  };
}
