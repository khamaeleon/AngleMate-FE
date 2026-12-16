import { StatusBar } from 'expo-status-bar';
import type { ComponentType } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LangProvider } from './src/app/Lang';
import { parseLang } from './src/core/i18n';

// 웹은 카메라 대신 예시 사진 화면. 웹에서 카메라 모듈이 실행되지 않게 require 로 나눈다.
const Screen: ComponentType =
  Platform.OS === 'web' ? require('./src/web/WebScreen').WebScreen : require('./src/app/MainScreen').MainScreen;

// 웹은 주소의 ?lang=en 으로 언어를 정할 수 있다 (없으면 저장값·기본 한국어)
const webLang =
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('lang')
    : null;

export default function App() {
  return (
    <SafeAreaProvider>
      <LangProvider initial={webLang ? parseLang(webLang) : undefined}>
        <StatusBar style="light" />
        <Screen />
      </LangProvider>
    </SafeAreaProvider>
  );
}
