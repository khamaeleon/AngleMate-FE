const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/**
 * 웹 빌드에서만 카메라·검출용 네이티브 패키지를 빈 모듈로 바꾼다.
 * Metro 는 조건문 안의 require 도 번들에 넣기 때문에, 이렇게 하지 않으면 웹 번들이 깨진다.
 * 웹 화면(src/web/WebScreen)은 이 패키지들을 쓰지 않는다.
 * iOS·Android 는 platform 이 'web' 이 아니므로 기본 해석 그대로다.
 */
const NATIVE_ONLY = [
  'react-native-vision-camera',
  'react-native-vision-camera-worklets',
  'react-native-nitro-modules',
  'react-native-nitro-image',
  'react-native-anglemate-detector',
];

const matches = (list, name) => list.some((m) => name === m || name.startsWith(`${m}/`));

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && matches(NATIVE_ONLY, moduleName)) {
    return { type: 'empty' };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
