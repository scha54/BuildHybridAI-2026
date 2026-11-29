import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-text-primary">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          className={cn(
            'h-10 w-full rounded-xl border bg-bg-surface px-3.5 text-sm text-text-primary placeholder:text-text-muted transition-colors',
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
Input.displayName = 'Input';
