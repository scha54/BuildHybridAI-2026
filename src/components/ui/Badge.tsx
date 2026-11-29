import * as React from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone = 'neutral' | 'blue' | 'violet' | 'emerald' | 'amber' | 'rose';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-bg-surface text-text-secondary border-border-subtle',
  blue: 'bg-accent-blue/12 text-accent-blue border-accent-blue/25',
  violet: 'bg-accent-violet/12 text-accent-violet border-accent-violet/25',
  emerald: 'bg-accent-emerald/12 text-accent-emerald border-accent-emerald/25',
  amber: 'bg-accent-amber/12 text-accent-amber border-accent-amber/25',
  rose: 'bg-accent-rose/12 text-accent-rose border-accent-rose/25',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
