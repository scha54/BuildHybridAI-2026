import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, hint, error, id, rows = 4, ...props }, ref) => {
    const generatedId = React.useId();
    const textareaId = id ?? generatedId;
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={textareaId} className="text-sm font-medium text-text-primary">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          aria-invalid={error ? 'true' : undefined}
          className={cn(
            'w-full rounded-xl border bg-bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted transition-colors leading-relaxed',
            error ? 'border-accent-rose' : 'border-border-subtle focus:border-accent-blue',
            className,
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs text-accent-rose" role="alert">
            {error}
          </p>
        ) : (
          hint && <p className="text-xs text-text-muted">{hint}</p>
        )}
      </div>
    );
  },
);
Textarea.displayName = 'Textarea';
