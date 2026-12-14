import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card, CardHeader, StatCard, StatusPill, PriorityPill, Button, EmptyState, Skeleton } from '../../components/ui.jsx';
import { TrendChart } from '../../components/Charts.jsx';
import { formatDuration, relativeTime, titleCase } from '../../lib/format.js';
import { PortalHeader } from '../../components/PortalHeader.jsx';
import { PORTALS } from '../../lib/portals.js';

/**
 * Manager home — the operations board.
 *
 * Everything here answers one of three questions a facilities manager asks
 * every morning: what is late, what is unassigned, and who has capacity.
 */
export function ManagerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.dashboard());
      setError(null);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const portal = PORTALS.MANAGER;

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error) {
    return <EmptyState icon="⚠️" title="Could not load the operations board" description={error} action={<Button onClick={load}>Try again</Button>} />;
  }

  const totals = data.overview?.totals ?? {};
  const performance = data.overview?.performance ?? {};
  const technicians = data.technicians ?? [];
  const sla = data.sla ?? [];
  const routing = data.needs_action ?? [];
  const categories = data.categories ?? [];

  return (
    <div className="space-y-5">
      <PortalHeader
        portal={portal}
        user={user}
        subtitle="Queue health, SLA risk and who has spare capacity — live after every change."
        onRefresh={load}
        refreshing={loading}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open tickets" value={totals.open ?? 0} tone="brand" icon="🎫" hint={`${totals.unassigned ?? 0} unassigned`} />
        <StatCard label="SLA breached" value={totals.breached ?? 0} tone="danger" icon="⏰" hint={`${totals.at_risk ?? 0} due in 3h`} />
        <StatCard label="SLA compliance" value={`${performance.sla_compliance_pct ?? 0}%`} tone="brand" icon="🎯" hint={`avg fix ${formatDuration(performance.avg_resolution_minutes ?? 0)}`} />
        <StatCard label="Team on shift" value={technicians.filter((t) => t.is_available).length} tone="ok" icon="🧰" hint={`${technicians.length} technicians`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Volume — last 14 days" subtitle="Created vs resolved, from the live ticket table" />
          <TrendChart data={data.overview?.trend_14d ?? []} />
        </Card>

        <Card>
          <CardHeader
            title="Needs routing"
            subtitle="Unassigned tickets waiting for a manager"
            action={
              <Link to="/tickets?scope=unassigned">
                <Button variant="ghost" size="xs">Open queue</Button>
              </Link>
            }
          />
          {routing.length === 0 ? (
            <p className="text-xs text-ink-400">Nothing is waiting for a decision.</p>
          ) : (
            <ul className="space-y-2">
              {routing.slice(0, 6).map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    to={`/tickets/${ticket.id}`}
                    className="flex items-center gap-2 rounded-xl border border-ink-400/15 bg-ink-925 px-3 py-2 hover:border-brand-400/40"
                  >
                    <PriorityPill priority={ticket.priority} />
                    <span className="min-w-0 flex-1 truncate text-xs text-ink-200">{ticket.title}</span>
                    <span className="shrink-0 text-[10px] text-ink-400">{relativeTime(ticket.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="SLA watchlist" subtitle="Closest to breaching, worst first" />
          {sla.length === 0 ? (
            <p className="text-xs text-ink-400">Every open ticket is inside its window.</p>
          ) : (
            <ul className="space-y-2">
              {sla.slice(0, 6).map((row) => {
                const late = (row.minutes_to_due ?? 0) < 0;
                return (
                  <li key={row.id} className="flex items-center gap-2 rounded-xl border border-ink-400/15 bg-ink-925 px-3 py-2">
                    <span className={`text-[11px] font-semibold ${late ? 'text-danger-400' : 'text-ok-400'}`}>
                      {late ? `${formatDuration(Math.abs(row.minutes_to_due ?? 0))} late` : `${formatDuration(row.minutes_to_due ?? 0)} left`}
                    </span>
                    <Link to={`/tickets/${row.id}`} className="min-w-0 flex-1 truncate text-xs text-ink-200 hover:text-brand-600">
                      {row.code} · {row.title}
                    </Link>
                    <span className="shrink-0 text-[10px] text-ink-400">{row.assignee_name ?? 'unassigned'}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Branch risk" subtitle="Breach rate per trade — where to spend the budget" />
          <ul className="space-y-2">
            {categories.slice(0, 6).map((row) => (
              <li key={row.category} className="rounded-xl border border-ink-400/15 bg-ink-925 px-3 py-2">
                <div className="flex items-center gap-2 text-xs">
                  <span aria-hidden>{row.icon}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-200">{row.name}</span>
                  <span className="text-ink-400">{row.open} open</span>
                  <span className={`font-semibold ${row.breached_pct > 20 ? 'text-danger-400' : 'text-ink-300'}`}>{row.breached_pct}% late</span>
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink-800">
                  <div className="h-full rounded-full bg-danger-500/70" style={{ width: `${Math.min(100, row.breached_pct)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Technician capacity"
          subtitle="Open jobs, throughput and utilisation"
          action={
            <Link to="/team">
              <Button variant="ghost" size="xs">Roster</Button>
            </Link>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] tracking-wider text-ink-400 uppercase">
              <tr>
                <th className="pb-2">Technician</th>
                <th className="pb-2">Zone</th>
                <th className="pb-2">Open</th>
                <th className="pb-2">Resolved</th>
                <th className="pb-2">Avg fix</th>
                <th className="pb-2">Load</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-400/10">
              {technicians.map((tech) => (
                <tr key={tech.id} className="text-ink-200">
                  <td className="py-2">
                    <Link to={`/team/${tech.id}`} className="font-medium hover:text-brand-600">{tech.name}</Link>
                    {!tech.is_available ? <span className="ml-1.5 text-[10px] text-warn-400">off shift</span> : null}
                  </td>
                  <td className="py-2 text-ink-400">{tech.zone ?? '—'}</td>
                  <td className="py-2">{tech.open}</td>
                  <td className="py-2">{tech.resolved}</td>
                  <td className="py-2 text-ink-400">{tech.avg_resolution_minutes == null ? '—' : formatDuration(tech.avg_resolution_minutes)}</td>
                  <td className="py-2">
                    <div className="h-1 w-24 overflow-hidden rounded-full bg-ink-800">
                      <div className="h-full rounded-full bg-brand-400" style={{ width: `${tech.utilisation_pct}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader title="Recent activity" subtitle="Latest workflow events you can see" />
        <ul className="space-y-2">
          {(data.activity ?? []).slice(0, 8).map((event) => (
            <li key={event.id} className="flex items-center gap-2 rounded-xl border border-ink-400/12 bg-ink-925 px-3 py-2 text-xs">
              <StatusPill status={event.status} />
              <Link to={`/tickets/${event.ticket_id}`} className="min-w-0 flex-1 truncate text-ink-200 hover:text-brand-600">
                {titleCase(event.type.replace(/_/g, ' '))} · {event.title}
              </Link>
              <span className="shrink-0 text-[10px] text-ink-400">{relativeTime(event.created_at)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
