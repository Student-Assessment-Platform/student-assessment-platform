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
import type { SubmissionQueueItemDto } from '../types';

interface EvaluationShellProps {
  breadcrumbLabel: string;
  breadcrumbParentHref?: string;
  statusPillText?: string;
  pendingCount?: number;
  notificationItems?: SubmissionQueueItemDto[];
  evaluatorName?: string;
  evaluatorMeta?: string;
  onUnavailableNavClick?: (moduleLabel: string, ownerTeam: string) => void;
  children: ReactNode;
}

const OTHER_NAV_ITEMS = [
  {
    label: 'Dashboard',
    ownerTeam: 'Team A',
    icon: LayoutGrid,
    iconBg: 'bg-sky-tint text-sky-brand-dark',
    position: 'before' as const,
  },
  {
    label: 'Subjects',
    ownerTeam: 'Team D / E',
    icon: BookOpen,
    iconBg: 'bg-gold-tint text-ink-navy',
    position: 'before' as const,
  },
  {
    label: 'Question Bank',
    ownerTeam: 'Team D',
    icon: HelpCircle,
    iconBg: 'bg-sky-tint text-sky-brand-dark',
    position: 'before' as const,
  },
  {
    label: 'Assessments',
    ownerTeam: 'Team E',
    icon: ClipboardList,
    iconBg: 'bg-mint-tint text-mint-dark',
    position: 'before' as const,
  },
  {
    label: 'Results',
    ownerTeam: 'Team I',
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
  notificationItems = [],
  evaluatorName = 'Dr. Arun Kumar',
  evaluatorMeta = 'FAC-CS-014 • Faculty',
  onUnavailableNavClick,
  children,
}: EvaluationShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [navNotice, setNavNotice] = useState<string | null>(null);

  const handleOtherNav = (label: string, ownerTeam: string) => {
    setDrawerOpen(false);
    if (onUnavailableNavClick) {
      onUnavailableNavClick(label, ownerTeam);
      return;
    }
    setNavNotice(`${label} is owned by ${ownerTeam} and is not integrated into this branch yet.`);
  };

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
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleOtherNav(item.label, item.ownerTeam)}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-navy"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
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
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleOtherNav(item.label, item.ownerTeam)}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-navy"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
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
        <header className="relative z-20 flex h-[64px] items-center justify-between gap-4 border-b border-border-soft bg-surface-card/90 px-4 backdrop-blur-sm sm:px-6 lg:px-7">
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
              <button
                type="button"
                onClick={() => handleOtherNav('Faculty Dashboard', 'Team A')}
                className="hover:text-ink-navy"
              >
                Faculty
              </button>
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

            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((open) => !open)}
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

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Pending evaluation notifications"
                  className="absolute top-12 right-0 z-30 w-80 rounded-3xl border border-border-soft bg-surface-card p-4 shadow-soft-card"
                >
                  <div className="flex items-center justify-between border-b border-border-soft pb-2.5">
                    <h3 className="font-display text-sm font-bold text-ink-navy">
                      Evaluation Queue Updates
                    </h3>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-ink-muted hover:text-ink-navy"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2.5 flex max-h-64 flex-col gap-2 overflow-y-auto">
                    {notificationItems.length === 0 ? (
                      <p className="py-3 text-center text-xs text-ink-muted">
                        All visible submissions are finalized.
                      </p>
                    ) : (
                      notificationItems.slice(0, 5).map((item) => (
                        <Link
                          key={item.attemptId}
                          href={
                            item.evaluationId
                              ? `/evaluations/${encodeURIComponent(item.evaluationId)}`
                              : '/evaluations'
                          }
                          onClick={() => setNotifOpen(false)}
                          className="rounded-2xl border border-border-soft bg-surface-subtle p-2.5 text-xs transition-colors hover:border-sky-brand"
                        >
                          <p className="font-bold text-ink-navy">{item.studentDisplayName}</p>
                          <p className="text-ink-muted">{item.assessmentTitle}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-sky-brand-dark">
                            {item.status === 'PENDING'
                              ? 'Pending auto-evaluation'
                              : item.status === 'READY_TO_FINALIZE'
                                ? 'Ready to finalize'
                                : `${item.pendingManualCount} question(s) awaiting grade`}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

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
          {navNotice && !onUnavailableNavClick && (
            <div
              role="status"
              className="flex items-center justify-between gap-2 rounded-2xl border border-border-soft bg-surface-card px-4 py-2.5 text-xs font-medium text-ink-navy shadow-soft-pill"
            >
              <span>{navNotice}</span>
              <button
                type="button"
                onClick={() => setNavNotice(null)}
                className="font-bold text-sky-brand-dark hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
