// Displays four summary stat cards, a status bar chart, and upcoming follow-ups from GET /api/stats.

import { Award, Bell, BellRing, Briefcase, CalendarClock } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../api/axios.js';
import APPLICATION_STATUSES from '../constants/applicationStatuses.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { StatsSkeleton } from './SkeletonCards.jsx';

const STATUS_BAR_COLORS_LIGHT = {
  wishlist: '#6b7280',
  applied: '#2563eb',
  interview: '#d97706',
  offer: '#16a34a',
  rejected: '#dc2626',
};

const STATUS_BAR_COLORS_DARK = {
  wishlist: '#94a3b8',
  applied: '#60a5fa',
  interview: '#fbbf24',
  offer: '#4ade80',
  rejected: '#f87171',
};

// Formats a follow-up ISO date into a short readable date string.
function formatFollowUpDate(dateValue) {
  if (!dateValue) {
    return '';
  }

  return new Date(dateValue).toLocaleDateString();
}

// Component responsibility: fetches GET /api/stats and renders stat cards, status chart, and upcoming follow-ups.
function StatsSection({ refreshTrigger }) {
  const { theme } = useTheme();
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Re-fetches summary stats on mount and whenever DashboardPage increments refreshTrigger after a mutation.
  useEffect(() => {
    const controller = new AbortController();

    // Queries the aggregation endpoint so cards, chart, and follow-up list stay in sync with the database.
    async function fetchStats() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const response = await api.get('/stats', { signal: controller.signal });
        setStats(response.data.stats);
      } catch (error) {
        if (error.code === 'ERR_CANCELED') {
          return;
        }
        const apiMessage = error.response?.data?.message;
        setErrorMessage(apiMessage || 'Failed to load stats.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    fetchStats();

    return () => controller.abort();
  }, [refreshTrigger]);

  if (isLoading && !stats) {
    return <StatsSkeleton />;
  }

  if (errorMessage && !stats) {
    return (
      <section className="stats-section error-banner" role="alert">
        {errorMessage}
      </section>
    );
  }

  if (!stats) {
    return null;
  }

  const statCards = [
    {
      label: 'Total',
      value: stats.totalApplications,
      icon: Briefcase,
      tone: 'indigo',
    },
    {
      label: 'Interviews',
      value: stats.statusCounts?.interview || 0,
      icon: CalendarClock,
      tone: 'amber',
    },
    {
      label: 'Offers',
      value: stats.statusCounts?.offer || 0,
      icon: Award,
      tone: 'green',
    },
    {
      label: 'Follow-ups this week',
      value: stats.upcomingFollowUps || 0,
      icon: BellRing,
      tone: 'blue',
    },
  ];

  const chartData = APPLICATION_STATUSES.map((statusOption) => ({
    status: statusOption.value,
    name: statusOption.label,
    count: stats.statusCounts?.[statusOption.value] || 0,
  }));

  const isDark = theme === 'dark';
  const barColors = isDark ? STATUS_BAR_COLORS_DARK : STATUS_BAR_COLORS_LIGHT;
  const chartColors = {
    grid: isDark ? '#334155' : '#e2e8f0',
    axis: isDark ? '#475569' : '#e2e8f0',
    tick: isDark ? '#94a3b8' : '#6b7280',
    cursor: isDark ? 'rgba(148, 163, 184, 0.1)' : '#f3f4f6',
    tooltipBg: isDark ? '#1e293b' : '#ffffff',
    tooltipBorder: isDark ? '#334155' : '#e2e8f0',
    tooltipText: isDark ? '#f1f5f9' : '#111827',
  };

  const followUps = stats.upcomingFollowUpList || [];

  return (
    <section className="stats-section" aria-label="Application statistics">
      {errorMessage && (
        <div className="error-banner" role="alert">
          {errorMessage}
        </div>
      )}

      <div className="summary-cards">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`summary-card summary-card-${card.tone}`}>
              <div className={`stat-icon stat-icon-${card.tone}`} aria-hidden="true">
                <Icon size={20} strokeWidth={2} />
              </div>
              <div className="stat-text">
                <span className="summary-label">{card.label}</span>
                <strong className="summary-value">{card.value}</strong>
              </div>
            </div>
          );
        })}
      </div>

      <div className="stats-panels">
        <div className="stats-panel">
          <h2 className="panel-title">Applications by Status</h2>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartColors.grid} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: chartColors.tick }}
                  axisLine={{ stroke: chartColors.axis }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: chartColors.tick }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: chartColors.cursor }}
                  contentStyle={{
                    backgroundColor: chartColors.tooltipBg,
                    borderRadius: '8px',
                    border: `1px solid ${chartColors.tooltipBorder}`,
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.25)',
                    color: chartColors.tooltipText,
                    fontSize: '0.85rem',
                  }}
                  labelStyle={{ color: chartColors.tooltipText, fontWeight: 600 }}
                  itemStyle={{ color: chartColors.tooltipText }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={barColors[entry.status] || '#4f46e5'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="stats-panel">
          <h2 className="panel-title">Upcoming Follow-ups (Next 7 Days)</h2>
          {followUps.length === 0 ? (
            <div className="followup-empty">
              <span className="followup-empty-icon" aria-hidden="true">
                <Bell size={20} />
              </span>
              <p className="followup-empty-title">You&apos;re all caught up</p>
              <p className="followup-empty-hint">
                Set a follow-up date on an application to see reminders here.
              </p>
            </div>
          ) : (
            <ul className="followup-list">
              {followUps.map((item) => (
                <li key={item._id} className="followup-item">
                  <div>
                    <p className="followup-role">{item.role}</p>
                    <p className="followup-company">{item.company}</p>
                  </div>
                  <span className="followup-date">
                    {formatFollowUpDate(item.followUpDate)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export default StatsSection;
