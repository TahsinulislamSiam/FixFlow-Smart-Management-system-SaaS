import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card, CardHeader, StatCard, PriorityPill, StatusPill, Button, EmptyState, Skeleton, Pill } from '../../components/ui.jsx';
import { PortalHeader } from '../../components/PortalHeader.jsx';
import { PORTALS } from '../../lib/portals.js';
import { formatDuration, relativeTime } from '../../lib/format.js';

/**
 * Technician home — the field queue.
 *
 * Deliberately narrow: what am I working on, what is late, can I be reached,
 * and how am I doing against the rest of the team.
 */
export function TechnicianDashboardPage() {
  const { user, updateProfile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingAvailability, setSavingAvailability] = useState(false);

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

  const toggleAvailability = async () => {
    setSavingAvailability(true);
    try {
      await updateProfile({ is_available: !user.is_available });
      await load();
    } finally {
      setSavingAvailability(false);
    }
  };

  const portal = PORTALS.TECHNICIAN;

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-56" />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        icon="⚠️"
        title="Could not load your queue"
        description={error}
        action={<Button onClick={load}>Try again</Button>}
      />
    );
  }

  const mine = data.mine ?? {};
  const queue = data.my_queue ?? [];
  const activity = data.activity ?? [];
  const late = queue.filter((ticket) => ticket.overdue);

  return (
    <div className="space-y-5">
      <PortalHeader
        portal={portal}
        user={user}
        subtitle="Your assigned jobs, in the order the SLA needs them."
        onRefresh={load}
        refreshing={loading}
        meta={user.skills?.length ? `trades: ${user.skills.join(', ').replace(/_/g, ' ')}` : null}
        action={
          <button
            type="button"
            onClick={toggleAvailability}
            disabled={savingAvailability}
            className={
              user.is_available
                ? 'inline-flex items-center gap-1.5 rounded-xl border border-ok-400/40 bg-ok-500/15 px-3 py-1.5 text-xs font-semibold text-ok-400'
                : 'inline-flex items-center gap-1.5 rounded-xl border border-warn-400/40 bg-warn-500/15 px-3 py-1.5 text-xs font-semibold text-warn-400'
            }
          >
            <span className={`h-1.5 w-1.5 rounded-full ${user.is_available ? 'bg-ok-400' : 'bg-warn-400'}`} />
            {savingAvailability ? 'saving…' : user.is_available ? 'On shift' : 'Off shift'}
          </button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open jobs" value={mine.open ?? 0} tone="brand" icon="🧰" hint={`${late.length} past SLA`} />
        <StatCard label="In progress" value={mine.in_progress ?? 0} tone="info" icon="🔧" hint="update status as you go" />
        <StatCard label="Awaiting confirmation" value={mine.awaiting_closure ?? 0} tone="warn" icon="✅" hint="reporter has to confirm" />
        <StatCard
          label="Team position"
          value={data.leaderboard_position ? `#${data.leaderboard_position}` : '—'}
          tone="ok"
          icon="🏅"
          hint={`${data.my_resolved ?? 0} resolved · of ${data.leaderboard_size ?? 0}`}
        />
      </div>

      <Card>
        <CardHeader
          title="My queue"
          subtitle="Worst first — critical, then the closest SLA deadline"
          action={
            <Link to="/tickets?scope=mine">
              <Button variant="ghost" size="xs">All my jobs</Button>
            </Link>
          }
        />
        {queue.length === 0 ? (
          <EmptyState
            icon="🎉"
            title="Nothing on your plate"
            description="No open job is assigned to you. Pick one up from the shared queue or check back later."
            action={
              <Link to="/tickets?scope=open">
                <Button variant="secondary" size="sm">Open shared queue</Button>
              </Link>
            }
          />
        ) : (
          <ul className="space-y-2">
            {queue.map((ticket) => (
              <li key={ticket.id}>
                <Link
                  to={`/tickets/${ticket.id}`}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-400/15 bg-ink-925 px-3 py-2.5 transition hover:border-brand-400/40 hover:bg-ink-800"
                >
                  <PriorityPill priority={ticket.priority} />
                  <StatusPill status={ticket.status} />
                  <span className="min-w-0 flex-1 truncate text-sm text-ink-100">{ticket.title}</span>
                  {ticket.overdue ? <Pill tone="danger">SLA late</Pill> : null}
                  <span className="text-[10px] text-ink-400">
                    {ticket.location_text ?? 'no location'} · {ticket.requester_name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="My week" subtitle="Throughput and response time" />
          <dl className="grid grid-cols-2 gap-3">
            {[
              ['Resolved', mine.resolved ?? 0],
              ['Breached', mine.breached ?? 0],
              ['Avg first response', mine.avg_first_response_minutes == null ? '—' : formatDuration(mine.avg_first_response_minutes)],
              ['Avg resolution', mine.avg_resolution_minutes == null ? '—' : formatDuration(mine.avg_resolution_minutes)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-ink-400/15 bg-ink-925 px-3 py-2.5">
                <dt className="text-[10px] tracking-wider text-ink-400 uppercase">{label}</dt>
                <dd className="mt-0.5 text-lg font-semibold text-ink-100">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <CardHeader title="On my tickets" subtitle="Latest events you can see" />
          {activity.length === 0 ? (
            <p className="text-xs text-ink-400">No activity yet.</p>
          ) : (
            <ul className="space-y-2">
              {activity.slice(0, 6).map((event) => (
                <li key={event.id} className="flex items-center gap-2 rounded-xl border border-ink-400/12 bg-ink-925 px-3 py-2 text-xs">
                  <StatusPill status={event.status} />
                  <Link to={`/tickets/${event.ticket_id}`} className="min-w-0 flex-1 truncate text-ink-200 hover:text-brand-600">
                    {event.title}
                  </Link>
                  <span className="shrink-0 text-[10px] text-ink-400">{relativeTime(event.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
