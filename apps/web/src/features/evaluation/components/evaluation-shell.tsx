'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Bell,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  HelpCircle,
  LayoutGrid,
  Menu,
  User,
  X,
} from 'lucide-react';

interface EvaluationShellProps {
  breadcrumbLabel: string;
  breadcrumbParentHref?: string;
  statusPillText?: string;
  pendingCount?: number;
  evaluatorName?: string;
  evaluatorMeta?: string;
  onNotificationClick?: () => void;
  children: ReactNode;
}

const OTHER_NAV_ITEMS = [
  {
    label: 'Dashboard',
    icon: LayoutGrid,
    iconBg: 'bg-sky-tint text-sky-brand-dark',
    position: 'before' as const,
  },
  {
    label: 'Subjects',
    icon: BookOpen,
    iconBg: 'bg-gold-tint text-ink-navy',
    position: 'before' as const,
  },
  {
    label: 'Question Bank',
    icon: HelpCircle,
    iconBg: 'bg-sky-tint text-sky-brand-dark',
    position: 'before' as const,
  },
  {
    label: 'Assessments',
    icon: ClipboardList,
    iconBg: 'bg-mint-tint text-mint-dark',
    position: 'before' as const,
  },
  {
    label: 'Results',
    icon: BarChart3,
    iconBg: 'bg-coral-tint text-coral-alert',
    position: 'after' as const,
  },
];

export function EvaluationShell({
  breadcrumbLabel,
  breadcrumbParentHref,
  statusPillText = 'AY 2026–27 • Odd Semester',
  pendingCount,
  evaluatorName = 'Dr. Arun Kumar',
  evaluatorMeta = 'FAC-CS-014 • Faculty',
  onNotificationClick,
  children,
}: EvaluationShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {drawerOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink-navy/40 lg:hidden"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Faculty Navigation Sidebar */}
      <aside
        aria-label="Faculty navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-[232px] shrink-0 flex-col justify-between border-r border-border-soft bg-surface-card transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex h-[72px] items-center justify-between border-b border-border-soft/60 px-5">
            <Link
              href="/evaluations"
              className="flex items-center gap-2.5 rounded-xl focus-visible:ring-2 focus-visible:ring-sky-brand focus-visible:outline-none"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-sky-brand-dark text-white shadow-soft-pill">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="5" fill="#F7C331" />
                  <ellipse
                    cx="12"
                    cy="12"
                    rx="10"
                    ry="4.5"
                    transform="rotate(-24 12 12)"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <circle cx="19" cy="8" r="2" fill="#FFFFFF" />
                </svg>
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-ink-navy">
                Platform
              </span>
            </Link>

            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setDrawerOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle lg:hidden"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav className="flex flex-col gap-1 px-3.5 py-3" aria-label="Faculty menu">
            {OTHER_NAV_ITEMS.filter((item) => item.position === 'before').map((item) => {
              const Icon = item.icon;
              return (
                <span
                  key={item.label}
                  aria-disabled="true"
                  title={`${item.label} module is owned by another team and not mounted yet.`}
                  className="flex cursor-default items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium text-ink-muted/85 select-none"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
              );
            })}

            <Link
              href="/evaluations"
              aria-current="page"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center justify-between gap-2 rounded-2xl bg-sky-tint px-3 py-2 text-sm font-semibold text-ink-navy transition-colors"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-brand-dark text-white">
                  <ClipboardCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className="truncate">Evaluations</span>
              </span>
              {typeof pendingCount === 'number' && (
                <span className="flex h-5 min-w-6 shrink-0 items-center justify-center rounded-full bg-gold-soft px-1.5 text-xs font-bold text-ink-navy tabular-nums">
                  {pendingCount}
                </span>
              )}
            </Link>

            {OTHER_NAV_ITEMS.filter((item) => item.position === 'after').map((item) => {
              const Icon = item.icon;
              return (
                <span
                  key={item.label}
                  aria-disabled="true"
                  title={`${item.label} module is owned by another team and not mounted yet.`}
                  className="flex cursor-default items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium text-ink-muted/85 select-none"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-border-soft p-3.5">
          <div className="flex items-center gap-2.5 rounded-2xl bg-surface-subtle p-2.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border-soft bg-sky-tint text-sky-brand-dark"
              aria-hidden="true"
            >
              <User className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-navy">{evaluatorName}</p>
              <p className="truncate font-mono text-[11px] text-ink-muted">{evaluatorMeta}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[64px] items-center justify-between gap-4 border-b border-border-soft bg-surface-card/90 px-4 backdrop-blur-sm sm:px-6 lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border-soft bg-surface-card text-ink-navy lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 truncate text-xs font-medium text-ink-muted"
            >
              <span>Faculty</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {breadcrumbParentHref ? (
                <Link href={breadcrumbParentHref} className="hover:text-ink-navy">
                  Evaluations
                </Link>
              ) : (
                <span>Evaluations</span>
              )}
              <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate font-semibold text-ink-navy">{breadcrumbLabel}</span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-border-soft bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-muted md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-mint-dark" aria-hidden="true" />
              <span className="font-mono text-[11px]">{statusPillText}</span>
            </span>

            <button
              type="button"
              aria-label="Notifications"
              onClick={onNotificationClick}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border-soft bg-surface-subtle text-ink-navy transition-colors hover:border-sky-brand"
            >
              <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
              {typeof pendingCount === 'number' && pendingCount > 0 && (
                <span
                  className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-coral-alert"
                  aria-hidden="true"
                />
              )}
            </button>

            <div className="flex items-center gap-2.5 rounded-full border border-border-soft bg-surface-subtle py-1 pr-3 pl-1.5">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-tint text-sky-brand-dark"
                aria-hidden="true"
              >
                <User className="h-4 w-4" />
              </span>
              <span className="hidden text-xs font-semibold text-ink-navy sm:inline">
                {evaluatorName}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
