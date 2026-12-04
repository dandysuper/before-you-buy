// Generates Android launcher icons and splash screens from resources/
// using @capacitor/assets. android/ is created by `npx cap add android`
// and is gitignored, so CI (and local APK builds) must run this after
// `npx cap sync android`. See also scripts/patch-android-mwa.mjs.
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const androidDir = 'android/app/src/main';
const required = [
  'resources/icon-only.png',
  'resources/icon-foreground.png',
  'resources/icon-background.png',
  'resources/splash.png',
  'resources/splash-dark.png',
];

if (!existsSync(androidDir)) {
  console.error(`${androidDir} not found. Run "npx cap add android" first.`);
  process.exit(1);
}

for (const file of required) {
  if (!existsSync(file)) {
    console.error(`Missing ${file}.`);
    process.exit(1);
  }
}

const result = spawnSync(
  'npx',
  ['@capacitor/assets', 'generate', '--android', '--assetPath', 'resources'],
  { stdio: 'inherit' },
);

if (result.status !== 0) {
  console.error('@capacitor/assets generate --android failed.');
  process.exit(result.status ?? 1);
}

const adapt = spawnSync('python3', ['scripts/write-android-adaptive-icons.py'], { stdio: 'inherit' });
if (adapt.status !== 0) {
  console.error('write-android-adaptive-icons.py failed.');
  process.exit(adapt.status ?? 1);
}

const icon = 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png';
const foreground = 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png';
if (!existsSync(icon) || !existsSync(foreground)) {
  console.error(`Expected launcher icon was not written: ${icon}`);
  process.exit(1);
}
// Density-specific splash PNGs from @capacitor/assets add ~25MB to the APK.
// Keep one default and one night splash; Android will scale them. Android 12+
// uses the adaptive icon for the launch screen anyway.
for (const name of readdirSync('android/app/src/main/res')) {
  if (!name.startsWith('drawable-') || name === 'drawable-night' || name === 'drawable-v24') continue;
  const dir = `android/app/src/main/res/${name}`;
  const splash = `${dir}/splash.png`;
  if (!existsSync(splash)) continue;
  const files = readdirSync(dir);
  if (files.every((f) => f === 'splash.png' || f === 'splash.xml')) {
    rmSync(dir, { recursive: true, force: true });
  } else {
    rmSync(splash, { force: true });
  }
}
console.log(`Wrote Android icons and splash screens (${icon} present).`);
