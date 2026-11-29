import * as React from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AlertTone = 'info' | 'success' | 'warning' | 'error';

const alertClasses: Record<AlertTone, string> = {
  info: 'border-accent-blue/30 bg-accent-blue/10 text-text-primary',
  success: 'border-accent-emerald/30 bg-accent-emerald/10 text-text-primary',
  warning: 'border-accent-amber/30 bg-accent-amber/10 text-text-primary',
  error: 'border-accent-rose/30 bg-accent-rose/10 text-text-primary',
};

const alertIcons: Record<AlertTone, React.ReactNode> = {
  info: <Info className="h-4 w-4 text-accent-blue shrink-0 mt-0.5" />,
  success: <CheckCircle2 className="h-4 w-4 text-accent-emerald shrink-0 mt-0.5" />,
  warning: <TriangleAlert className="h-4 w-4 text-accent-amber shrink-0 mt-0.5" />,
  error: <AlertCircle className="h-4 w-4 text-accent-rose shrink-0 mt-0.5" />,
};

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  title?: string;
}

export function Alert({ tone = 'info', title, children, className, ...props }: AlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm', alertClasses[tone], className)}
      {...props}
    >
      {alertIcons[tone]}
      <div className="flex flex-col gap-0.5 min-w-0">
        {title && <p className="font-medium text-text-primary">{title}</p>}
        <div className="text-text-secondary leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
