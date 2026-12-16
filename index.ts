import { registerRootComponent } from 'expo';
import { Platform } from 'react-native';

if (Platform.OS === 'web') {
  // 웹: Skia(CanvasKit) wasm 을 먼저 불러온 뒤 앱을 띄운다. wasm 은 `npm run web:prepare` 가 public/ 에 복사한다.
  const { LoadSkiaWeb } = require('@shopify/react-native-skia/lib/module/web') as typeof import('@shopify/react-native-skia/lib/module/web');
  LoadSkiaWeb({ locateFile: () => '/canvaskit.wasm' }).then(
    () => registerRootComponent(require('./App').default),
    (err: unknown) => {
      // wasm 이 없으면 빈 화면 대신 원인을 보여 준다
      console.error('LoadSkiaWeb failed', err);
      registerRootComponent(require('./src/web/SkiaLoadError').default);
    },
  );
} else {
  registerRootComponent(require('./App').default);
}
