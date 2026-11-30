#!/bin/sh
# 처음 한 번 실행: Expo SDK 58에 맞는 버전으로 의존성을 설치한다.
# (버전은 expo install 이 SDK에 맞춰 package.json 에 기록한다)
set -e

npm install

npx expo install \
  react react-native \
  expo-dev-client expo-status-bar expo-haptics \
  expo-media-library expo-image-manipulator \
  react-native-safe-area-context \
  @shopify/react-native-skia @expo/vector-icons

# VisionCamera v5 와 필수 peer (Nitro Modules)
npm install react-native-vision-camera react-native-nitro-modules react-native-nitro-image

npm install --save-dev typescript @types/react

# SDK 와 맞지 않는 버전이 있으면 바로잡는다
npx expo install --fix

printf "\n설치 완료. 다음: npm test → npx expo run:ios --device\n"
