import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

/** 같은 문구를 연달아 띄워도 다시 보이도록 nonce 를 함께 올린다 */
export function useToast() {
  const [toast, setToast] = useState<{ message: string | null; nonce: number }>({ message: null, nonce: 0 });
  const show = useCallback((message: string) => setToast((t) => ({ message, nonce: t.nonce + 1 })), []);
  return [toast, show] as const;
}

/** message 가 바뀔 때마다 잠깐 보였다 사라진다. nonce 를 바꿔 같은 문구도 다시 띄울 수 있다. */
export function Toast({ message, nonce }: { message: string | null; nonce: number }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!message) return;
    opacity.setValue(0);
    Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }),
      Animated.delay(1800),
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [message, nonce, opacity]);

  if (!message) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.box, { opacity }]}>
      <Text style={styles.txt}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 72,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(40,40,40,0.85)',
  },
  txt: { color: '#fff', fontSize: 14 },
});
