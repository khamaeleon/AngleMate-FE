import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

/** message 가 바뀔 때마다 잠깐 보였다 사라진다. key 를 바꿔 같은 문구도 다시 띄울 수 있다. */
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
