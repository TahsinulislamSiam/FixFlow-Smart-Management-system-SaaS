import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card, CardHeader, StatCard, Button, EmptyState, Skeleton, Pill } from '../../components/ui.jsx';
import { PortalHeader, RoleChip } from '../../components/PortalHeader.jsx';
import { PORTALS } from '../../lib/portals.js';
import { formatDuration } from '../../lib/format.js';

/**
 * Administrator home — the workspace console.
 *
 * Where the manager screen is about the *work*, this one is about the
 * *workspace*: who has which post, whether the platform is healthy, and the
 * shortcuts an admin actually needs.
 */
export function AdminDashboardPage() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, error: null, dashboard: null, users: [], health: null });

  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true }));
    try {
      const [dashboard, users, health] = await Promise.all([
        api.dashboard(),
        api.users.list(),
        api.meta.health(),
      ]);
      setState({ loading: false, error: null, dashboard, users: users ?? [], health });
    } catch (caught) {
      setState({ loading: false, error: caught.message, dashboard: null, users: [], health: null });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byRole = useMemo(() => {
    const counts = { ADMIN: 0, MANAGER: 0, TECHNICIAN: 0, REQUESTER: 0 };
    for (const person of state.users) counts[person.role] = (counts[person.role] ?? 0) + 1;
    return counts;
  }, [state.users]);

  const portal = PORTALS.ADMIN;

  if (state.loading && !state.dashboard) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-56" />
      </div>
    );
  }

  if (state.error) {
    return (
      <EmptyState
        icon="⚠️"
        title="Could not load the admin console"
        description={state.error}
        action={<Button onClick={load}>Try again</Button>}
      />
    );
  }

  const totals = state.dashboard?.overview?.totals ?? {};
  const performance = state.dashboard?.overview?.performance ?? {};
  const technicians = state.dashboard?.technicians ?? [];
  const staffTotal = byRole.ADMIN + byRole.MANAGER + byRole.TECHNICIAN;

  return (
    <div className="space-y-5">
      <PortalHeader
        portal={portal}
        user={user}
        subtitle="Accounts and posts, workspace setup and platform health."
        onRefresh={load}
        refreshing={state.loading}
        action={
          <Link to="/team?tab=people">
            <Button variant="secondary" size="xs">User accounts</Button>
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="People" value={state.users.length} tone="brand" icon="👥" hint={`${staffTotal} staff · ${byRole.REQUESTER} reporters`} />
        <StatCard label="Tickets tracked" value={totals.total ?? 0} tone="info" icon="🎫" hint={`${totals.open ?? 0} open now`} />
        <StatCard label="SLA compliance" value={`${performance.sla_compliance_pct ?? 0}%`} tone={performance.sla_compliance_pct >= 80 ? 'ok' : 'warn'} icon="🎯" hint={`avg fix ${formatDuration(performance.avg_resolution_minutes ?? 0)}`} />
        <StatCard label="Database" value={state.health?.database ?? 'postgresql'} tone="ok" icon="🗄️" hint={state.health ? `api up ${formatDuration(Math.round((state.health.uptime_seconds ?? 0) / 60))}` : ''} />
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        {[
          { role: 'ADMIN', label: 'Administrators', path: '/team?tab=people&role=ADMIN', hint: 'full workspace control' },
          { role: 'MANAGER', label: 'Managers', path: '/team?tab=people&role=MANAGER', hint: 'triage, assign, close' },
          { role: 'TECHNICIAN', label: 'Technicians', path: '/team', hint: 'carry out the work' },
          { role: 'REQUESTER', label: 'Reporters', path: '/team?tab=people&role=REQUESTER', hint: 'raise and confirm' },
        ].map((entry) => (
          <Link key={entry.role} to={entry.path} className="surface surface-raised block p-4 transition hover:-translate-y-0.5 hover:border-brand-400/40">
            <div className="flex items-center justify-between">
              <RoleChip role={entry.role} />
              <span className="text-xl font-semibold text-ink-100">{byRole[entry.role] ?? 0}</span>
            </div>
            <p className="mt-2 text-xs font-semibold text-ink-100">{entry.label}</p>
            <p className="text-[11px] text-ink-400">{entry.hint}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Staff accounts"
            subtitle="Everyone who can sign in to a staff portal"
            action={
              <Link to="/team?tab=people">
                <Button variant="ghost" size="xs">Manage</Button>
              </Link>
            }
          />
          <ul className="space-y-1.5">
            {state.users
              .filter((person) => person.role !== 'REQUESTER')
              .slice(0, 8)
              .map((person) => (
                <li key={person.id} className="flex items-center gap-2 rounded-xl border border-ink-400/12 bg-ink-925 px-3 py-2 text-xs">
                  <RoleChip role={person.role} />
                  <span className="min-w-0 flex-1 truncate text-ink-100">{person.name}</span>
                  <span className="min-w-0 truncate text-[10px] text-ink-400">{person.email}</span>
                </li>
              ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Platform health" subtitle="Where the API is actually running" />
          <dl className="grid grid-cols-2 gap-3">
            {[
              ['Service', state.health?.service ?? 'fixflow-api'],
              ['Version', state.health?.version ?? '—'],
              ['Database', state.health?.database ?? 'postgresql'],
              ['AI triage', state.health?.ai_mode ?? 'heuristic'],
              ['Tickets', state.health?.tickets ?? totals.total ?? 0],
              ['Uptime', state.health ? formatDuration(Math.round((state.health.uptime_seconds ?? 0) / 60)) : '—'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-ink-400/15 bg-ink-925 px-3 py-2.5">
                <dt className="text-[10px] tracking-wider text-ink-400 uppercase">{label}</dt>
                <dd className="mt-0.5 truncate text-sm font-semibold text-ink-100">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Pill tone="ok">PostgreSQL</Pill>
            <Pill tone="brand">Prisma</Pill>
            <Pill tone="info">Socket.IO live</Pill>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Technicians by workload"
          subtitle="The same rows a manager sees, without the ops controls"
          action={
            <Link to="/team">
              <Button variant="ghost" size="xs">Roster</Button>
            </Link>
          }
        />
        <ul className="grid gap-2 sm:grid-cols-2">
          {technicians.slice(0, 8).map((tech) => (
            <li key={tech.id} className="flex items-center gap-2 rounded-xl border border-ink-400/12 bg-ink-925 px-3 py-2 text-xs">
              <span className="min-w-0 flex-1 truncate text-ink-100">{tech.name}</span>
              <span className="text-ink-400">{tech.open} open</span>
              <span className={tech.is_available ? 'text-ok-400' : 'text-warn-400'}>
                {tech.is_available ? 'on shift' : 'off shift'}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
