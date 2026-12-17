import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertOctagon, CheckCircle2, CircleDot, Layers, Loader, Plus, RefreshCw, Target, Inbox } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import IssueFormModal from '../components/IssueFormModal';
import { Skeleton } from '../components/Spinner';
import { IssueKey, PriorityBadge, StatusBadge } from '../components/Badges';
import { dashboardService } from '../services/issueService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PRIORITY_META, STATUS_META } from '../utils/constants';
import { getErrorMessage, timeAgo } from '../utils/format';

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { name, value } = payload[0].payload;
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1.5 text-xs shadow-pop">
      <span className="text-ink-300">{name}</span> <span className="ml-1 font-semibold text-ink-100">{value}</span>
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="card p-5">
      <h2 className="text-sm font-semibold text-ink-100">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-ink-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

function ResolutionRing({ value }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
      <circle cx="40" cy="40" r={r} fill="none" stroke="#23252e" strokeWidth="7" />
      <circle cx="40" cy="40" r={r} fill="none" stroke="#7c6cf2" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * value) / 100} />
    </svg>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStats(await dashboardService.stats());
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load dashboard');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const header = (
    <PageHeader
      title="Overview"
      description={`Welcome back, ${user?.name?.split(' ')[0] || 'developer'}. Here's where your work stands.`}
      actions={
        <>
          <button className="btn-secondary" onClick={load} disabled={loading} aria-label="Refresh statistics">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button className="btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New issue
          </button>
        </>
      }
    />
  );

  const modal = <IssueFormModal open={createOpen} onClose={() => setCreateOpen(false)} onSaved={load} />;

  if (loading && !stats) {
    return (
      <>
        {header}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[104px] rounded-xl" />)}
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </>
    );
  }

  if (error && !stats) {
    return (
      <>
        {header}
        <div className="card">
          <EmptyState icon={AlertOctagon} title="Couldn't load statistics" description={error} action={<button className="btn-secondary" onClick={load}>Try again</button>} />
        </div>
      </>
    );
  }

  if (stats.total === 0) {
    return (
      <>
        {header}
        <div className="card">
          <EmptyState
            icon={Inbox}
            title="No issues yet"
            description="Create your first issue to see statistics, charts and progress here."
            action={<button className="btn-primary" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> Create issue</button>}
          />
        </div>
        {modal}
      </>
    );
  }

  const statusData = stats.byStatus.filter((d) => d.value > 0);

  return (
    <>
      {header}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total" value={stats.total} icon={Layers} tone="text-accent" hint={`${stats.closed} closed`} />
        <StatCard label="Open" value={stats.open} icon={CircleDot} tone="text-sky-400" />
        <StatCard label="In progress" value={stats.inProgress} icon={Loader} tone="text-amber-400" />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="text-emerald-400" />
        <StatCard label="Critical" value={stats.critical} icon={AlertOctagon} tone="text-rose-400" hint={`${stats.criticalOpen} still active`} />
        <StatCard label="Resolution" value={`${stats.resolutionRate}%`} icon={Target} tone="text-violet-400" hint="resolved + closed" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-2">
        <ChartCard title="Issues by status" subtitle="Current distribution across the workflow">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="h-56 w-full sm:w-1/2">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none">
                    {statusData.map((d) => <Cell key={d.name} fill={STATUS_META[d.name].color} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="w-full space-y-2.5 sm:w-1/2">
              {stats.byStatus.map((d) => (
                <li key={d.name} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-ink-300">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: STATUS_META[d.name].color }} />
                    {d.name}
                  </span>
                  <span className="tabular-nums text-ink-100">
                    {d.value}
                    <span className="ml-2 text-xs text-ink-500">{Math.round((d.value / stats.total) * 100)}%</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </ChartCard>
        </div>

        <div className="lg:col-span-3">
          <ChartCard title="Issues by priority" subtitle="All statuses">
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart data={stats.byPriority} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#23252e" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#7c8191', fontSize: 12 }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#7c8191', fontSize: 12 }} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={56}>
                    {stats.byPriority.map((d) => <Cell key={d.name} fill={PRIORITY_META[d.name].color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <div className="card flex items-center gap-5 p-5 lg:col-span-2">
          <div className="relative">
            <ResolutionRing value={stats.resolutionRate} />
            <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold tabular-nums">{stats.resolutionRate}%</span>
          </div>
          <div className="space-y-1.5 text-sm">
            <h2 className="font-semibold text-ink-100">Resolution rate</h2>
            <p className="text-ink-400">
              {stats.resolved + stats.closed} of {stats.total} issues resolved or closed.
            </p>
            <p className="text-ink-400">
              {stats.overdue > 0 ? <span className="text-rose-300">{stats.overdue} active issue{stats.overdue > 1 ? 's are' : ' is'} overdue.</span> : 'No overdue active issues.'}
            </p>
            <p className="text-xs text-ink-500">
              {stats.byType.map((t) => `${t.value} ${t.name.toLowerCase()}${t.value === 1 ? '' : 's'}`).join(' · ')}
            </p>
          </div>
        </div>

        <div className="card lg:col-span-3">
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="text-sm font-semibold text-ink-100">Recently updated</h2>
            <Link to="/issues" className="text-xs font-medium text-accent hover:text-accent-hover">View all</Link>
          </div>
          <ul className="mt-3 divide-y divide-ink-800">
            {stats.recent.map((issue) => (
              <li key={issue._id}>
                <Link to={`/issues/${issue._id}`} className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-ink-850">
                  <IssueKey value={issue.key} />
                  <span className="min-w-0 flex-1 truncate text-sm text-ink-200">{issue.title}</span>
                  <span className="hidden sm:inline-flex"><PriorityBadge priority={issue.priority} /></span>
                  <StatusBadge status={issue.status} />
                  <span className="hidden w-16 text-right text-xs text-ink-500 md:inline">{timeAgo(issue.updatedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {modal}
    </>
  );
}
