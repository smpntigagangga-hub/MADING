import { CheckCircle2, Clock3, ShieldOff, XCircle } from 'lucide-react';
import type { AccountStatus } from '@/src/types/auth';
import { STATUS_LABELS } from '@/src/utils/roleHelpers';

interface StatusIndicatorProps {
  status: AccountStatus;
  compact?: boolean;
}

const STATUS_STYLES: Record<
  AccountStatus,
  { colorClass: string; Icon: typeof CheckCircle2 }
> = {
  ACTIVE: {
    colorClass: 'text-[#047857]',
    Icon: CheckCircle2,
  },
  PENDING: {
    colorClass: 'text-[#B45309]',
    Icon: Clock3,
  },
  REJECTED: {
    colorClass: 'text-[#BE123C]',
    Icon: XCircle,
  },
  DISABLED: {
    colorClass: 'text-slate-600',
    Icon: ShieldOff,
  },
};

export function StatusIndicator({ status, compact = false }: StatusIndicatorProps) {
  const { colorClass, Icon } = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
        compact ? 'text-xs' : 'text-sm'
      } ${colorClass}`}
    >
      <Icon className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} aria-hidden="true" />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}
