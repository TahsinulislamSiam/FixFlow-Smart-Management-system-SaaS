import { Link } from 'react-router-dom';
import { Pill } from '../components/ui.jsx';
import { RefreshIcon, ShieldIcon, WrenchIcon, UsersIcon, GridIcon, ChartIcon, SparkIcon } from '../components/icons.jsx';
import { relativeTime } from '../lib/format.js';

const ACCENTS = {
  brand: 'from-brand-400 to-accent-500 shadow-[0_16px_40px_-16px_rgba(138,87,48,0.45)]',
  info: 'from-info-400 to-brand-500 shadow-[0_16px_40px_-16px_rgba(47,127,174,0.4)]',
  danger: 'from-danger-400 to-accent-500 shadow-[0_16px_40px_-16px_rgba(192,74,55,0.4)]',
};

const ICONS = {
  REQUESTER: WrenchIcon,
  TECHNICIAN: WrenchIcon,
  MANAGER: ChartIcon,
  ADMIN: ShieldIcon,
};

/**
 * Header shared by the four role home screens: who you are signed in as, which
 * portal you are in, and a refresh control.
 */
export function PortalHeader({ portal, user, subtitle, onRefresh, refreshing = false, action = null, meta = null }) {
  const Icon = ICONS[portal.key] ?? GridIcon;

  return (
    <div className="surface surface-raised relative overflow-hidden p-5">
      <div className={`pointer-events-none absolute -top-24 -right-16 h-52 w-52 rounded-full bg-gradient-to-br ${ACCENTS[portal.accent] ?? ACCENTS.brand} opacity-20 blur-2xl`} />
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-ink-400/20 bg-ink-850 text-brand-600">
            <Icon size={20} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-ink-100">
                {portal.heading.replace(' sign-in', ' workspace')}
              </h1>
              <Pill tone="brand">
                <SparkIcon size={11} /> {portal.label}
              </Pill>
            </div>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-300">{subtitle ?? portal.subtitle}</p>
            {user ? (
              <p className="mt-1.5 text-[11px] text-ink-400">
                {user.name} · {user.title ?? user.role}
                {meta ? ` · ${meta}` : ''}
                {user.created_at ? ` · member since ${relativeTime(user.created_at)}` : ''}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {action}
          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-400/20 bg-ink-850 px-3 py-1.5 text-xs font-semibold text-ink-200 transition hover:border-brand-400/40 hover:text-brand-600 disabled:opacity-50"
            >
              <RefreshIcon size={13} className={refreshing ? 'animate-spin' : undefined} />
              Refresh
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Small helper used by the admin screen for a people-count row. */
export function RoleChip({ role }) {
  const map = {
    ADMIN: 'danger',
    MANAGER: 'brand',
    TECHNICIAN: 'info',
    REQUESTER: 'neutral',
  };
  return <Pill tone={map[role] ?? 'neutral'}>{role.toLowerCase()}</Pill>;
}

export { UsersIcon };
