import type { ReactNode } from 'react';

interface BadgeProps {
  variant?: 'acid' | 'danger' | 'neutral';
  children: ReactNode;
  className?: string;
}

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  const styles = {
    acid: 'bg-acid text-void',
    danger: 'bg-danger text-white',
    neutral: 'bg-elevated text-ink border border-subtle',
  };

  return (
    <span
      className={`inline-block px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-widest ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
