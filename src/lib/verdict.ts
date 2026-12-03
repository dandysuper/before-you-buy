import type { PTagProps } from '@porsche-design-system/components-react';
import type { CheckStatus, Level } from './api';

type IconName = NonNullable<PTagProps['icon']>;

export const levelMeta: Record<Level, { label: string; variant: PTagProps['variant']; icon: IconName; soft: string; text: string; bar: string }> = {
  ok: { label: 'Looks OK', variant: 'success', icon: 'success', soft: 'bg-success-soft', text: 'text-success', bar: 'bg-success' },
  careful: { label: 'Be careful', variant: 'warning', icon: 'warning', soft: 'bg-warning-soft', text: 'text-warning', bar: 'bg-warning' },
  risky: { label: 'High risk', variant: 'error', icon: 'error', soft: 'bg-error-soft', text: 'text-error', bar: 'bg-error' },
};

export const statusMeta: Record<CheckStatus, { icon: IconName; color: 'notification-success' | 'notification-warning' | 'notification-error' | 'contrast-medium'; label: string }> = {
  good: { icon: 'success', color: 'notification-success', label: 'Good sign' },
  warn: { icon: 'warning', color: 'notification-warning', label: 'Worth a look' },
  bad: { icon: 'error', color: 'notification-error', label: 'Warning sign' },
  unknown: { icon: 'question', color: 'contrast-medium', label: 'Unknown' },
};
