#!/usr/bin/env node
/**
 * 버전을 넣어 Android 릴리스 APK 를 만들고 dist/ 에 저장한다 (BE 어드민 'APK 배포' 메뉴에 올릴 파일).
 *
 *   npm run apk -- 0.1.1
 *
 * 1) app.json 의 version 을 넣은 버전으로, android.versionCode 를 1 올린다
 *    (같은 versionCode 로는 기존 앱 위에 업데이트 설치가 안 된다)
 * 2) npx expo prebuild -p android — android/ 는 prebuild 가 만드는 폴더(git 에 없음)라 app.json 을 반영해 맞춘다
 * 3) ./gradlew :app:clean assembleRelease — :app:clean 은 JS 번들을 반드시 새로 만들게 하려고
 *    (EXPO_PUBLIC_API_URL 만 바뀌면 Gradle 이 예전 번들을 그대로 쓸 수 있다)
 * 4) 확인: APK 의 versionName 이 넣은 버전인지, JS 번들에 .env 의 서버 주소가 들어갔는지
 * 5) dist/anglemate-<버전>-release.apk 로 복사
 *
 * 서버 주소는 .env 의 EXPO_PUBLIC_API_URL 을 쓴다(셸에 같은 이름이 있으면 그 값이 이기므로 지우고 빌드한다).
 * 서명은 디버그 키(android/app/debug.keystore) — 테스트 배포용, Play 스토어용 아님.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const version = process.argv[2]?.trim();
if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('사용법: npm run apk -- 0.1.1  (숫자.숫자.숫자)');
  process.exit(1);
}

const fail = (msg) => {
  console.error(`\n✖ ${msg}`);
  process.exit(1);
};
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit', ...opts });

// .env 의 서버 주소
const envFile = join(root, '.env');
const apiUrl = existsSync(envFile)
  ? readFileSync(envFile, 'utf8').match(/^EXPO_PUBLIC_API_URL=(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, '')
  : undefined;
if (!apiUrl) fail('.env 에 EXPO_PUBLIC_API_URL 이 없어요 (.env.example 참고)');
let host;
try {
  host = new URL(apiUrl).host;
} catch {
  fail(`.env 의 EXPO_PUBLIC_API_URL 이 주소가 아니에요: ${apiUrl}`);
}
const env = { ...process.env, CI: '1' }; // CI=1: prebuild 가 묻지 않고 진행
if (env.EXPO_PUBLIC_API_URL && env.EXPO_PUBLIC_API_URL !== apiUrl) {
  console.warn(`셸의 EXPO_PUBLIC_API_URL(${env.EXPO_PUBLIC_API_URL}) 은 무시하고 .env 값으로 빌드해요`);
}
delete env.EXPO_PUBLIC_API_URL;

// 1) app.json 버전
const appJsonPath = join(root, 'app.json');
const gradlePath = join(root, 'android/app/build.gradle');
const appJsonBefore = readFileSync(appJsonPath, 'utf8');
const appJson = JSON.parse(appJsonBefore);
const gradleCode = existsSync(gradlePath) ? Number(readFileSync(gradlePath, 'utf8').match(/versionCode\s+(\d+)/)?.[1] ?? 0) : 0;
const versionCode = Math.max(gradleCode, Number(appJson.expo.android?.versionCode ?? 0)) + 1;
const before = appJson.expo.version;
appJson.expo.version = version;
appJson.expo.android = { ...appJson.expo.android, versionCode };
writeFileSync(appJsonPath, `${JSON.stringify(appJson, null, 2)}\n`);
console.log(`\n▶ 버전 ${before} → ${version} (versionCode ${versionCode}) · 서버 ${apiUrl}\n`);

try {
  // 2) android/ 를 app.json 에 맞춤 (없으면 새로 만든다)
  run('npx', ['expo', 'prebuild', '-p', 'android', '--no-install'], { env });
  // 3) 릴리스 빌드
  run('./gradlew', [':app:clean', 'assembleRelease'], { cwd: join(root, 'android'), env });
} catch {
  // 실패한 빌드로 버전 번호를 써 버리지 않도록 app.json 을 되돌린다
  writeFileSync(appJsonPath, appJsonBefore);
  fail(`빌드 실패 — app.json 을 ${before} 로 되돌렸어요. 위 Gradle 오류를 확인해 주세요`);
}

const apk = join(root, 'android/app/build/outputs/apk/release/app-release.apk');
if (!existsSync(apk)) fail(`APK 가 없어요: ${apk}`);

// 4-1) APK 버전 (aapt2 가 있으면)
const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT || join(homedir(), 'Library/Android/sdk');
const buildTools = join(sdk, 'build-tools');
const aapt2 = existsSync(buildTools)
  ? readdirSync(buildTools)
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
      .map((v) => join(buildTools, v, 'aapt2'))
      .find(existsSync)
  : undefined;
if (aapt2) {
  const badging = execFileSync(aapt2, ['dump', 'badging', apk], { encoding: 'utf8' }).split('\n')[0];
  const versionName = badging.match(/versionName='([^']*)'/)?.[1];
  const code = Number(badging.match(/versionCode='(\d+)'/)?.[1]);
  if (versionName !== version) fail(`APK 버전이 ${versionName} 이에요 (기대: ${version})`);
  if (code !== versionCode) fail(`APK versionCode 가 ${code} 예요 (기대: ${versionCode})`);
  console.log(`✔ APK versionCode=${code} versionName=${versionName}`);
} else {
  console.warn('aapt2 를 찾지 못해 APK 버전 확인은 건너뜀');
}

// 4-2) JS 번들에 서버 주소가 들어갔는지
const bundle = execFileSync('unzip', ['-p', apk, 'assets/index.android.bundle'], { maxBuffer: 128 * 1024 * 1024 });
if (!bundle.includes(Buffer.from(host))) fail(`JS 번들에 서버 주소(${host})가 없어요`);
for (const local of ['10.0.2.2', 'localhost:3100', '127.0.0.1:3100']) {
  if (bundle.includes(Buffer.from(local))) fail(`JS 번들에 로컬 주소(${local})가 들어 있어요`);
}
console.log(`✔ 서버 주소 ${host}`);

// 5) dist/ 에 저장
const distDir = join(root, 'dist');
mkdirSync(distDir, { recursive: true });
const out = join(distDir, `anglemate-${version}-release.apk`);
copyFileSync(apk, out);
const sha = createHash('sha256').update(readFileSync(out)).digest('hex');
console.log(`\n✔ ${out}\n  ${(statSync(out).size / 1024 / 1024).toFixed(1)}MB · sha256 ${sha.slice(0, 16)}…`);
console.log(`  어드민 'APK 배포' 메뉴에 올릴 때 버전 칸에 ${version} 을 넣어 주세요.`);
console.log('  app.json 의 version·versionCode 가 바뀌었어요. 커밋해 두세요.');
