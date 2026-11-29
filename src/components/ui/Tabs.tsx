import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TabItem {
  id: string;
  label: string;
  badge?: string;
  content?: React.ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  value?: string;
  activeId?: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ items, value, activeId, onChange, className }: TabsProps) {
  const currentId = value ?? activeId ?? items[0]?.id ?? '';
  const activeItem = items.find((item) => item.id === currentId) ?? items[0];

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        className={cn(
          'inline-flex flex-wrap items-center gap-1 rounded-xl border border-border-subtle bg-bg-surface p-1',
          className,
        )}
      >
        {items.map((item) => {
          const active = item.id === currentId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all cursor-pointer',
                active
                  ? 'bg-bg-elevated text-text-primary shadow-sm border border-border-subtle'
                  : 'text-text-muted hover:text-text-primary',
              )}
            >
              <span>{item.label}</span>
              {item.badge && (
                <span className="rounded-full bg-bg-muted px-2 py-0.5 text-[11px] font-mono text-text-secondary">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeItem?.content && (
        <div role="tabpanel" aria-label={activeItem.label}>
          {activeItem.content}
        </div>
      )}
    </div>
  );
}
