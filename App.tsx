import { StatusBar } from 'expo-status-bar';
import type { ComponentType } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// 웹은 카메라 대신 예시 사진 화면. 웹에서 카메라 모듈이 실행되지 않게 require 로 나눈다.
const Screen: ComponentType =
  Platform.OS === 'web' ? require('./src/web/WebScreen').WebScreen : require('./src/camera/CameraScreen').CameraScreen;

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Screen />
    </SafeAreaProvider>
  );
}
