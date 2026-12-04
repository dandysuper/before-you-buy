// Resize adaptive-icon layers to the official 108dp densities and drop the
// 16.7% inset @capacitor/assets adds. Our source art already has safe padding,
// so the inset would shrink the shield twice. Run after
// `npx @capacitor/assets generate --android`.
// Uses `sharp` (pulled in by @capacitor/assets) so CI does not need Pillow.
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const res = join(root, 'android/app/src/main/res');
const fg = join(root, 'resources/icon-foreground.png');
const bg = join(root, 'resources/icon-background.png');

const sizes = {
  'mipmap-ldpi': 81,
  'mipmap-mdpi': 108,
  'mipmap-hdpi': 162,
  'mipmap-xhdpi': 216,
  'mipmap-xxhdpi': 324,
  'mipmap-xxxhdpi': 432,
};

const xml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;

if (!existsSync(res)) {
  console.error(`${res} not found. Run cap add / cap sync first.`);
  process.exit(1);
}

for (const [folder, size] of Object.entries(sizes)) {
  const dest = join(res, folder);
  await mkdir(dest, { recursive: true });
  await sharp(fg).resize(size, size).png().toFile(join(dest, 'ic_launcher_foreground.png'));
  await sharp(bg).resize(size, size).png().toFile(join(dest, 'ic_launcher_background.png'));
  console.log(`  ${folder}: ${size}×${size} foreground + background`);
}

const anydpi = join(res, 'mipmap-anydpi-v26');
await mkdir(anydpi, { recursive: true });
for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
  await writeFile(join(anydpi, name), xml);
  console.log(`  wrote mipmap-anydpi-v26/${name} without inset`);
}
