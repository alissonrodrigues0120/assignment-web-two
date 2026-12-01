import type { ReactNode } from 'react';
import type { BadgeTone } from '../types';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
}

export default function Badge({ tone = 'neutro', children }: BadgeProps) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}
