import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../utils/api';
import { Users, Activity, Ticket, CreditCard, TrendingUp, Shield } from 'lucide-react';

const Dashboard = () => {
  const [stats, setStats] = useState({
    total_users: 0,
    active_sessions: 0,
    unused_vouchers: 0,
    total_plans: 0,
    daily_sessions: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();

    const interval = setInterval(loadDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await adminAPI.getDashboard();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: 'WireGuard Peers', value: stats.total_users, icon: Users, meta: 'Provisioned identities' },
    { title: 'Active Sessions', value: stats.active_sessions, icon: Activity, meta: 'Live usage now' },
    { title: 'Available Vouchers', value: stats.unused_vouchers, icon: Ticket, meta: 'Unused access codes' },
    { title: 'Active Plans', value: stats.total_plans, icon: CreditCard, meta: 'Published offers' },
  ];

  const maxSessions = Math.max(...stats.daily_sessions.map((day) => day.sessions), 1);

  return (
    <div className="admin-page">
      <section className="admin-hero">
        <div className="admin-hero-grid">
          <div className="admin-hero-copy">
            <div className="admin-hero-icon">
              <Shield className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <div className="min-w-0">
              <h1 className="admin-title">Admin Dashboard</h1>
              <p className="admin-subtitle">
                Monitor peers, live sessions, vouchers, and plans from one clean operational view.
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-[#2F78C8]/12 bg-white/80 px-4 py-4 shadow-[0_12px_28px_rgba(23,58,94,0.05)] sm:min-w-[16rem]">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#5E7791]">Refresh cycle</p>
            <p className="mt-2 text-xl font-semibold text-[#173A5E]">Every 30 seconds</p>
            <p className="mt-2 text-sm text-[#5E7791]">Data stays current without changing backend behavior.</p>
          </div>
        </div>
      </section>

      <section className="admin-stat-grid">
        {statCards.map(({ title, value, icon: Icon, meta }) => (
          <div key={title} className="admin-stat-card">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="admin-stat-label">{title}</p>
                <p className="admin-stat-value">
                  {loading ? '...' : Number(value || 0).toLocaleString()}
                </p>
                <p className="admin-stat-meta">{meta}</p>
              </div>
              <div className="admin-stat-icon">
                <Icon className="h-6 w-6" />
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="admin-card">
          <div className="admin-card-header">
            <div className="admin-card-title-row">
              <div className="admin-stat-icon !h-11 !w-11">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <h2 className="admin-section-title">Session Analytics</h2>
                <p className="admin-section-copy">Daily session activity over the last seven days.</p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="admin-loading">
              <div className="admin-loading-spinner" />
              <p className="admin-empty-copy">Loading dashboard analytics...</p>
            </div>
          ) : stats.daily_sessions.length > 0 ? (
            <div className="space-y-4">
              {stats.daily_sessions.map((day) => (
                <div key={day.date} className="rounded-3xl border border-[#2F78C8]/12 bg-[#F4F8FD] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#173A5E]">{day.date}</p>
                      <p className="text-sm text-[#5E7791]">Session count: {day.sessions}</p>
                    </div>
                    <div className="flex items-center gap-4 sm:min-w-[16rem]">
                      <div className="h-3 flex-1 overflow-hidden rounded-full bg-white shadow-inner">
                        <div
                          className="h-full rounded-full bg-[linear-gradient(135deg,_#2F78C8,_#245F9F)]"
                          style={{ width: `${Math.min((day.sessions / maxSessions) * 100, 100)}%` }}
                        />
                      </div>
                      <span className="min-w-[2rem] text-right text-sm font-semibold text-[#173A5E]">{day.sessions}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="admin-empty">
              <div className="admin-empty-icon">
                <Activity className="h-7 w-7" />
              </div>
              <h3 className="admin-empty-title">No session data yet</h3>
              <p className="admin-empty-copy">The chart will populate after session activity is recorded.</p>
            </div>
          )}
        </div>

        <div className="admin-card">
          <div className="admin-card-header">
            <div className="admin-card-title-row">
              <div className="admin-stat-icon !h-11 !w-11">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h2 className="admin-section-title">Quick Access</h2>
                <p className="admin-section-copy">Jump directly to the most-used operational screens.</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <button onClick={() => { window.location.href = '/admin/vouchers'; }} className="admin-button-primary w-full justify-between">
              <span>Create New Vouchers</span>
              <Ticket className="h-4 w-4" />
            </button>
            <button onClick={() => { window.location.href = '/admin/users'; }} className="admin-button-secondary w-full justify-between">
              <span>Generate WG Peer</span>
              <Users className="h-4 w-4" />
            </button>
            <button onClick={() => { window.location.href = '/admin/plans'; }} className="admin-button-secondary w-full justify-between">
              <span>Manage Plans</span>
              <CreditCard className="h-4 w-4" />
            </button>
            <button onClick={() => { window.location.href = '/admin/sessions'; }} className="admin-button-secondary w-full justify-between">
              <span>View Sessions</span>
              <Activity className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
