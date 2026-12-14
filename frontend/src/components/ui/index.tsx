import React from 'react';
import { X } from 'lucide-react';

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200/80 pb-4 no-print">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0B1F3A]">{title}</h1>
        {subtitle && <p className="mt-1 text-xs sm:text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  tone = 'navy',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  tone?: 'navy' | 'sky' | 'emerald' | 'amber' | 'rose';
}) {
  const tones = {
    navy: 'bg-[#0B1F3A]/[0.06] text-[#0B1F3A] ring-1 ring-[#0B1F3A]/10',
    sky: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/70',
    emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70',
    amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70',
    rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70',
  };
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-5 transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</p>
          {subtext && <p className="mt-1 text-xs text-slate-500 truncate">{subtext}</p>}
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>{icon}</div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    PAID: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    PUBLISHED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    PRESENT: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    PASS: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    ENROLLED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    GRADED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    RETURNED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    PENDING: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    PARTIAL: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    LATE: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    LEAVE: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    ISSUED: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    SUBMITTED: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    UNDER_REVIEW: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    SCHEDULED: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    APPLIED: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    ENQUIRY: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    DRAFT: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    ON_LEAVE: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    OVERDUE: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    ABSENT: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    FAIL: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    REJECTED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    TRANSFERRED: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    WITHDRAWN: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    REFUNDED: 'bg-purple-50 text-purple-700 ring-purple-600/20',
  };
  const cls = map[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function Card({
  title,
  subtitle,
  actions,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-slate-200/90 bg-white ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div>
            {title && <h3 className="text-sm font-semibold text-[#0B1F3A]">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 sm:p-4 backdrop-blur-[2px]">
      <div className={`w-full ${maxWidth} max-h-[92vh] overflow-y-auto rounded-xl bg-white shadow-2xl border border-slate-200`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 sm:px-6 py-3.5 sm:py-4">
          <h3 className="text-base font-semibold text-[#0B1F3A] pr-4">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading data...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-500">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-[#0B1F3A]" />
      <p className="mt-3 text-xs font-medium">{label}</p>
    </div>
  );
}

export const inputCls =
  'w-full rounded-lg border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/10 transition';
export const btnPrimary =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition hover:bg-[#14335e] disabled:opacity-50 cursor-pointer';
export const btnSecondary =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300/90 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer';
export const btnSky =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition hover:bg-sky-700 disabled:opacity-50 cursor-pointer';
