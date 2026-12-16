# AngleMate 웹 버전: Expo 웹 빌드(정적 파일) → nginx 로 서비스
# docker compose up -d --build  (docker-compose.yml)

# 1) 빌드
FROM node:22-bookworm-slim AS build
WORKDIR /app

# modules/ 의 file: 의존성(react-native-anglemate-detector)이 npm ci 에 필요하다
COPY package.json package-lock.json ./
COPY modules ./modules
RUN npm ci --no-audit --no-fund

COPY . .
# Skia 웹이 쓰는 canvaskit.wasm 을 public/ 에 만든다(git 에는 없음)
RUN npm run web:prepare

# API 주소는 빌드할 때 번들에 들어간다. 바꾸려면 docker-compose.yml 의 build.args
ARG EXPO_PUBLIC_API_URL=https://anglemate.api.adpilot.co.kr
ENV EXPO_PUBLIC_API_URL=${EXPO_PUBLIC_API_URL}
RUN CI=1 npx expo export -p web --output-dir /app/web-dist

# 2) 서비스
FROM nginx:1.27-alpine
COPY deploy/nginx-web.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/web-dist /usr/share/nginx/html
EXPOSE 80
