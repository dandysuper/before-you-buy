import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

export const isNativeApp = Capacitor.isNativePlatform();
export const isAndroidApp = isNativeApp && Capacitor.getPlatform() === 'android';

export async function shareNatively(title: string, text: string, url: string) {
  await Share.share({ title, text, url, dialogTitle: 'Share this result' });
}
