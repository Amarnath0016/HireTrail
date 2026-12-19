// Displays application summary cards, a status bar chart, and upcoming follow-ups from GET /api/stats.

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../api/axios.js';
import APPLICATION_STATUSES from '../constants/applicationStatuses.js';
import Spinner from './Spinner.jsx';

const STATUS_BAR_COLORS = {
  wishlist: '#6b7280',
  applied: '#2563eb',
  interview: '#d97706',
  offer: '#16a34a',
  rejected: '#dc2626',
};

// Formats a follow-up ISO date into a short readable date string.
function formatFollowUpDate(dateValue) {
  if (!dateValue) {
    return '';
  }

  return new Date(dateValue).toLocaleDateString();
}

// Component responsibility: fetches GET /api/stats and renders summary cards, a Recharts bar chart, and upcoming follow-ups.
function StatsSection({ refreshTrigger }) {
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
    return (
      <section className="stats-section state-box">
        <Spinner label="Loading stats..." />
      </section>
    );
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

  const chartData = APPLICATION_STATUSES.map((statusOption) => ({
    status: statusOption.value,
    name: statusOption.label,
    count: stats.statusCounts?.[statusOption.value] || 0,
  }));

  const followUps = stats.upcomingFollowUpList || [];

  return (
    <section className="stats-section" aria-label="Application statistics">
      {errorMessage && (
        <div className="error-banner" role="alert">
          {errorMessage}
        </div>
      )}

      {isLoading && <p className="dashboard-subtitle">Refreshing stats...</p>}

      <div className="summary-cards">
        <div className="summary-card">
          <span className="summary-label">Total Applications</span>
          <strong className="summary-value">{stats.totalApplications}</strong>
        </div>

        <div className="summary-card">
          <span className="summary-label">Interviews</span>
          <strong className="summary-value">
            {stats.statusCounts?.interview || 0}
          </strong>
        </div>

        <div className="summary-card">
          <span className="summary-label">Offers</span>
          <strong className="summary-value">{stats.statusCounts?.offer || 0}</strong>
        </div>
      </div>

      <div className="stats-panels">
        <div className="stats-panel">
          <h2 className="panel-title">Applications by Status</h2>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_BAR_COLORS[entry.status] || '#2563eb'}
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
            <p className="panel-empty">No follow-ups scheduled in the next 7 days.</p>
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
