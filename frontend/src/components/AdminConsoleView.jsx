import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Compass,
  Download,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import SpectrumMeter from './SpectrumMeter';
import { leaningTone } from '../utils/scoring';

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const EVENT_LABELS = {
  app_visit: 'Visit',
  assessment_saved: 'Evaluation',
  friend_connected: 'Friend Connected',
  group_created: 'Group Created',
  group_joined: 'Group Joined',
  candidate_created: 'Custom Candidate',
  user_joined: 'New User',
};

function UsageTrendChart({ series = [] }) {
  const maxVal = Math.max(
    1,
    ...series.map((d) => Math.max(d.assessments, d.visits, d.new_users, d.social))
  );

  const chartHeight = 150;
  const barWidth = 10;
  const groupWidth = 42;
  const svgWidth = Math.max(588, series.length * groupWidth + 24);

  return (
    <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
      <svg
        viewBox={`0 0 ${svgWidth} ${chartHeight + 34}`}
        style={{ width: '100%', minWidth: 520, height: 'auto', display: 'block' }}
        role="img"
        aria-label="14-day daily usage chart"
      >
        {[0, 0.5, 1].map((frac) => {
          const y = 12 + (1 - frac) * (chartHeight - 12);
          const labelVal = Math.round(maxVal * frac);
          return (
            <g key={frac}>
              <line
                x1="28"
                x2={svgWidth - 8}
                y1={y}
                y2={y}
                stroke="rgba(23, 29, 41, 0.08)"
                strokeDasharray={frac === 0 ? undefined : '3 3'}
              />
              <text
                x="22"
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#768191"
                fontFamily="JetBrains Mono, monospace"
              >
                {labelVal}
              </text>
            </g>
          );
        })}

        {series.map((d, idx) => {
          const xBase = 34 + idx * groupWidth;
          const hAssess = ((d.assessments || 0) / maxVal) * (chartHeight - 12);
          const hVisits = ((d.visits || 0) / maxVal) * (chartHeight - 12);
          const hUsers = ((d.new_users || 0) / maxVal) * (chartHeight - 12);

          return (
            <g key={d.date}>
              <rect
                x={xBase}
                y={chartHeight - hVisits}
                width={barWidth}
                height={Math.max(hVisits, d.visits > 0 ? 3 : 0)}
                rx="3"
                fill="#9aa8bd"
              >
                <title>{`${d.label}: ${d.visits} visits`}</title>
              </rect>
              <rect
                x={xBase + barWidth + 2}
                y={chartHeight - hAssess}
                width={barWidth}
                height={Math.max(hAssess, d.assessments > 0 ? 3 : 0)}
                rx="3"
                fill="#245399"
              >
                <title>{`${d.label}: ${d.assessments} evaluations`}</title>
              </rect>
              <rect
                x={xBase + (barWidth + 2) * 2}
                y={chartHeight - hUsers}
                width={barWidth}
                height={Math.max(hUsers, d.new_users > 0 ? 3 : 0)}
                rx="3"
                fill="#236c4e"
              >
                <title>{`${d.label}: ${d.new_users} new users`}</title>
              </rect>

              {idx % 2 === 0 && (
                <text
                  x={xBase + 15}
                  y={chartHeight + 18}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#768191"
                >
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div className="admin-chart-legend">
        <span>
          <i style={{ background: '#9aa8bd' }} /> Visits
        </span>
        <span>
          <i style={{ background: '#245399' }} /> Evaluations Saved
        </span>
        <span>
          <i style={{ background: '#236c4e' }} /> New Users
        </span>
      </div>
    </div>
  );
}

export default function AdminConsoleView({
  authUser,
  authLoading = false,
  isAdmin,
  onSignIn,
  onSignOut,
  onExitConsole,
  onToggleIssueVisibility,
}) {
  const [section, setSection] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [userSearch, setUserSearch] = useState('');
  const [userSort, setUserSort] = useState('last_active');
  const [issueFilter, setIssueFilter] = useState('all');
  const [eventFilter, setEventFilter] = useState('all');

  const fetchOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await api.getAdminOverview();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load admin analytics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (authUser && isAdmin) {
      fetchOverview(false);
    } else {
      setLoading(false);
    }
  }, [authUser, isAdmin, fetchOverview]);

  const filteredUsers = useMemo(() => {
    const list = data?.users || [];
    const q = userSearch.trim().toLowerCase();
    const matched = q
      ? list.filter(
          (u) =>
            (u.display_name || '').toLowerCase().includes(q) ||
            (u.email || '').toLowerCase().includes(q) ||
            (u.share_code || '').toLowerCase().includes(q) ||
            (u.referred_by_name || '').toLowerCase().includes(q) ||
            (u.referred_by_code || '').toLowerCase().includes(q) ||
            (u.referrer_source || '').toLowerCase().includes(q)
        )
      : list;

    return [...matched].sort((a, b) => {
      if (userSort === 'evaluations') return b.assessment_count - a.assessment_count;
      if (userSort === 'referrals')
        return (b.referrals_count || 0) - (a.referrals_count || 0);
      if (userSort === 'newest')
        return String(b.created_at || '').localeCompare(String(a.created_at || ''));
      if (userSort === 'name')
        return (a.display_name || '').localeCompare(b.display_name || '');
      return String(b.last_active_at || '').localeCompare(String(a.last_active_at || ''));
    });
  }, [data?.users, userSearch, userSort]);

  const filteredIssues = useMemo(() => {
    const list = data?.issue_analytics || [];
    if (issueFilter === 'visible') return list.filter((i) => i.active);
    if (issueFilter === 'hidden') return list.filter((i) => !i.active);
    return list;
  }, [data?.issue_analytics, issueFilter]);

  const filteredEvents = useMemo(() => {
    const list = data?.recent_activity || [];
    if (eventFilter === 'all') return list;
    return list.filter((e) => e.event_type === eventFilter);
  }, [data?.recent_activity, eventFilter]);

  const handleToggleVisibility = async (issue) => {
    await onToggleIssueVisibility(issue.id, { active: !issue.active });
    await fetchOverview(true);
  };

  const formatProvider = (provider) => {
    switch (provider) {
      case 'google.com':
      case 'google':
        return 'Google';
      case 'apple.com':
      case 'apple':
        return 'Apple';
      case 'facebook.com':
      case 'facebook':
        return 'Facebook';
      case 'password':
      case 'email':
        return 'Email';
      default:
        return 'Google';
    }
  };

  const handleExportUsersCsv = () => {
    if (!filteredUsers.length) return;
    const header = [
      'Display Name',
      'Email',
      'Sign-In Method',
      'Share Code',
      'Referred By',
      'Referrer Code',
      'Traffic Source',
      'Users Referred',
      'Evaluations',
      'Latest Score',
      'Leaning',
      'Friends',
      'Groups',
      'Joined',
      'Last Active',
    ];
    const rows = filteredUsers.map((u) => [
      u.display_name,
      u.email,
      formatProvider(u.auth_provider),
      u.share_code,
      u.referred_by_name ?? '',
      u.referred_by_code ?? '',
      u.referrer_source ?? 'Direct',
      u.referrals_count ?? 0,
      u.assessment_count,
      u.latest_normalized_score ?? '',
      u.latest_leaning_label ?? '',
      u.friend_count,
      u.group_count,
      u.created_at ?? '',
      u.last_active_at ?? '',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `civic-compass-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading) {
    return (
      <div className="admin-shell">
        <div className="admin-gate-card">
          <div className="brand-mark" style={{ width: 44, height: 44 }}>
            <Compass size={22} />
          </div>
          <h1 className="admin-page-title">Civic Compass Admin Console</h1>
          <p className="admin-subtitle">Verifying administrator session…</p>
        </div>
      </div>
    );
  }

  // Unauthenticated or Non-Admin Gate
  if (!authUser) {
    return (
      <div className="admin-shell">
        <div className="admin-gate-card">
          <div className="brand-mark" style={{ width: 44, height: 44 }}>
            <Compass size={22} />
          </div>
          <h1 className="admin-page-title">Civic Compass Admin Console</h1>
          <p className="admin-subtitle">
            Sign in with the administrator account to view users, app usage, and
            issue analytics.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={onSignIn}>
              <LogIn size={16} />
              Sign In
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onExitConsole}
            >
              <ArrowLeft size={16} />
              Back to App
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="admin-shell">
        <div className="admin-gate-card">
          <ShieldAlert size={36} color="var(--right-primary)" />
          <h1 className="admin-page-title">Administrator Access Required</h1>
          <p className="admin-subtitle">
            Signed in as <strong>{authUser.email}</strong>. This console is
            restricted to the app administrator.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onExitConsole}
            >
              <ArrowLeft size={16} />
              Return to Civic Compass
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onSignOut}
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis;

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="brand-lockup">
            <div className="brand-mark" aria-hidden="true">
              <Compass size={19} />
            </div>
            <div>
              <h1 className="brand-title" style={{ fontSize: '1.4rem' }}>
                Civic Compass
              </h1>
              <p className="brand-subtitle">
                <ShieldCheck
                  size={11}
                  style={{ verticalAlign: 'middle', marginRight: 4 }}
                />
                Admin Analytics Console
              </p>
            </div>
          </div>

          <div className="admin-topbar-actions">
            <button
              type="button"
              id="admin-refresh-btn"
              className="btn btn-secondary btn-sm"
              disabled={refreshing}
              onClick={() => fetchOverview(true)}
            >
              <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
            <button
              type="button"
              id="admin-back-to-app-btn"
              className="btn btn-primary btn-sm"
              onClick={onExitConsole}
            >
              <ArrowLeft size={14} />
              Back to App
            </button>
          </div>
        </div>

        <nav className="admin-nav-strip" aria-label="Admin sections">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            {
              id: 'users',
              label: `Users (${kpis?.total_users ?? 0})`,
              icon: Users,
            },
            {
              id: 'issues',
              label: `Issues (${kpis?.visible_issues ?? 0}/${kpis?.total_issues ?? 0})`,
              icon: Sliders,
            },
            { id: 'social', label: 'Social & Activity', icon: Activity },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                id={`admin-tab-${tab.id}`}
                className={`admin-nav-tab ${section === tab.id ? 'active' : ''}`}
                onClick={() => setSection(tab.id)}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="admin-main">
        {loading ? (
          <div className="card empty-state">Loading analytics…</div>
        ) : error ? (
          <div className="card empty-state">
            <p style={{ color: 'var(--right-primary)', marginTop: 0 }}>{error}</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fetchOverview(false)}
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {section === 'overview' && kpis && (
              <>
                <div className="admin-kpi-grid">
                  <div className="card admin-kpi-card">
                    <span className="score-kicker">Total Users</span>
                    <div className="admin-kpi-value">{kpis.total_users}</div>
                    <span className="admin-kpi-sub">
                      {kpis.active_users_7d} active (7d) ·{' '}
                      {kpis.users_with_evaluations} rated
                    </span>
                  </div>

                  <div className="card admin-kpi-card">
                    <span className="score-kicker">Saved Evaluations</span>
                    <div className="admin-kpi-value">{kpis.total_assessments}</div>
                    <span className="admin-kpi-sub">
                      {kpis.assessments_7d} in last 7d ·{' '}
                      {kpis.avg_assessments_per_active_user} avg/user
                    </span>
                  </div>

                  <div className="card admin-kpi-card">
                    <span className="score-kicker">Community Spectrum Avg</span>
                    <div
                      className={`admin-kpi-value leaning-${leaningTone(
                        kpis.community_avg_normalized ?? 50
                      )}`}
                    >
                      {kpis.community_avg_normalized !== null
                        ? kpis.community_avg_normalized.toFixed(1)
                        : '—'}
                    </div>
                    <span className="admin-kpi-sub">
                      {kpis.community_avg_label || 'No evaluations yet'}
                    </span>
                  </div>

                  <div className="card admin-kpi-card">
                    <span className="score-kicker">Active Issues</span>
                    <div className="admin-kpi-value">
                      {kpis.visible_issues}
                      <span className="admin-kpi-denom">
                        /{kpis.total_issues}
                      </span>
                    </div>
                    <span className="admin-kpi-sub">
                      {kpis.total_issue_ratings} individual issue ratings
                    </span>
                  </div>

                  <div className="card admin-kpi-card">
                    <span className="score-kicker">Social Network</span>
                    <div className="admin-kpi-value">
                      {kpis.total_friendships}
                    </div>
                    <span className="admin-kpi-sub">
                      1-on-1 · {kpis.total_friend_groups} groups ·{' '}
                      {kpis.referred_users_count || 0} referred (
                      {kpis.referred_users_pct || 0}%)
                    </span>
                  </div>

                  <div className="card admin-kpi-card">
                    <span className="score-kicker">Scale Preference</span>
                    <div className="admin-kpi-value">
                      {kpis.total_issue_ratings > 0
                        ? `${kpis.scale_5_pct}%`
                        : '—'}
                    </div>
                    <span className="admin-kpi-sub">
                      1–5 scale ({kpis.scale_10_pct}% used 1–10) ·{' '}
                      {kpis.total_visits_14d} visits (14d)
                    </span>
                  </div>
                </div>

                <div className="admin-two-col">
                  <section className="card form-stack">
                    <div className="admin-card-head">
                      <div>
                        <h2 className="admin-section-title">
                          14-Day Usage Trend
                        </h2>
                        <p className="admin-card-sub">
                          Daily visits, saved evaluations, and new user sign-ups
                          (UTC)
                        </p>
                      </div>
                    </div>
                    <UsageTrendChart series={data.daily_series} />
                  </section>

                  <section className="card form-stack">
                    <div className="admin-card-head">
                      <div>
                        <h2 className="admin-section-title">
                          Leaning Distribution
                        </h2>
                        <p className="admin-card-sub">
                          Based on each user&apos;s most recent normalized score
                        </p>
                      </div>
                    </div>

                    {kpis.community_avg_normalized !== null && (
                      <SpectrumMeter
                        normalizedScore={kpis.community_avg_normalized}
                      />
                    )}

                    <div className="admin-dist-list">
                      {(data.leaning_distribution || []).map((band) => {
                        const isLeft = band.label.includes('Left');
                        const isRight = band.label.includes('Right');
                        const barColor = isLeft
                          ? 'var(--left-primary)'
                          : isRight
                          ? 'var(--right-primary)'
                          : 'var(--center-primary)';
                        return (
                          <div key={band.label} className="admin-dist-row">
                            <span className="admin-dist-label">
                              {band.label}
                            </span>
                            <div className="admin-dist-track">
                              <div
                                className="admin-dist-fill"
                                style={{
                                  width: `${Math.max(
                                    band.pct,
                                    band.count > 0 ? 4 : 0
                                  )}%`,
                                  background: barColor,
                                }}
                              />
                            </div>
                            <span className="mono-stat admin-dist-val">
                              {band.count} ({band.pct}%)
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>

                <div className="admin-two-col">
                  <section className="card form-stack">
                    <div className="admin-card-head">
                      <div>
                        <h2 className="admin-section-title">
                          Top User Referrers
                        </h2>
                        <p className="admin-card-sub">
                          Members who invited other users via personal share or
                          group links
                        </p>
                      </div>
                    </div>

                    {(data.top_referrers || []).length === 0 ? (
                      <div className="empty-state" style={{ padding: '18px 8px' }}>
                        No user-to-user referrals recorded yet. When someone
                        signs up via a friend&apos;s invite link or code, the
                        referring member appears here.
                      </div>
                    ) : (
                      <div className="admin-activity-list">
                        {(data.top_referrers || []).slice(0, 8).map((ref) => (
                          <div
                            key={ref.uid}
                            className="group-member-row"
                            style={{ gap: 10 }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                                {ref.display_name}{' '}
                                {ref.share_code && (
                                  <span
                                    className="mono-stat"
                                    style={{
                                      fontSize: '0.72rem',
                                      color: 'var(--ink-muted)',
                                      fontWeight: 500,
                                    }}
                                  >
                                    ({ref.share_code})
                                  </span>
                                )}
                              </div>
                              {ref.referred_users?.length > 0 && (
                                <div
                                  style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--ink-muted)',
                                    marginTop: 2,
                                  }}
                                >
                                  Invited: {ref.referred_users.join(', ')}
                                </div>
                              )}
                            </div>
                            <span className="new-friend-pill" style={{ marginLeft: 0 }}>
                              {ref.referral_count}{' '}
                              {ref.referral_count === 1 ? 'referral' : 'referrals'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="card form-stack">
                    <div className="admin-card-head">
                      <div>
                        <h2 className="admin-section-title">
                          Traffic &amp; Referrer Sources
                        </h2>
                        <p className="admin-card-sub">
                          Where signed-up users and 14-day visits originated
                        </p>
                      </div>
                    </div>

                    {(data.referrer_sources || []).length === 0 ? (
                      <div className="empty-state" style={{ padding: '18px 8px' }}>
                        No referrer source data recorded yet.
                      </div>
                    ) : (
                      <div className="admin-dist-list">
                        {(data.referrer_sources || []).slice(0, 8).map((src) => (
                          <div key={src.source} className="admin-dist-row">
                            <span
                              className="admin-dist-label"
                              title={src.source}
                              style={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {src.source}
                            </span>
                            <div className="admin-dist-track">
                              <div
                                className="admin-dist-fill"
                                style={{
                                  width: `${Math.max(
                                    src.pct,
                                    src.user_count > 0 ? 5 : src.visit_count > 0 ? 3 : 0
                                  )}%`,
                                  background: src.source.includes('Invite')
                                    ? 'var(--success)'
                                    : 'var(--left-primary)',
                                }}
                              />
                            </div>
                            <span className="mono-stat admin-dist-val">
                              {src.user_count}u · {src.visit_count}v
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                <section className="card form-stack">
                  <div className="admin-card-head">
                    <div>
                      <h2 className="admin-section-title">Recent Activity</h2>
                      <p className="admin-card-sub">
                        Latest user evaluations, sign-ups, social connections,
                        and visits
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSection('social')}
                    >
                      View all
                    </button>
                  </div>

                  <div className="admin-activity-list">
                    {(data.recent_activity || []).slice(0, 8).map((ev) => (
                      <div key={ev.id} className="admin-activity-row">
                        <span className={`admin-event-pill ev-${ev.event_type}`}>
                          {EVENT_LABELS[ev.event_type] || ev.event_type}
                        </span>
                        <span className="admin-activity-actor">
                          {ev.actor_name}
                        </span>
                        <span className="admin-activity-summary">
                          {ev.summary}
                        </span>
                        <span className="mono-stat admin-activity-time">
                          {formatDateTime(ev.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {section === 'users' && (
              <section className="card form-stack">
                <div className="admin-card-head" style={{ flexWrap: 'wrap' }}>
                  <div>
                    <h2 className="admin-section-title">
                      Registered Users ({filteredUsers.length})
                    </h2>
                    <p className="admin-card-sub">
                      Signed-in accounts, evaluation counts, latest scores, and
                      social connections
                    </p>
                  </div>

                  <div className="admin-toolbar">
                    <div className="admin-search-wrap">
                      <Search size={14} color="var(--ink-muted)" />
                      <input
                        id="admin-user-search"
                        className="admin-search-input"
                        placeholder="Search name, email, code, or referrer…"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                      />
                    </div>
                    <select
                      aria-label="Sort users"
                      className="select"
                      style={{ width: 'auto', padding: '8px 10px', fontSize: '0.8rem' }}
                      value={userSort}
                      onChange={(e) => setUserSort(e.target.value)}
                    >
                      <option value="last_active">Last Active</option>
                      <option value="referrals">Most Referrals</option>
                      <option value="evaluations">Most Evaluations</option>
                      <option value="newest">Newest Joined</option>
                      <option value="name">Name (A–Z)</option>
                    </select>
                    <button
                      type="button"
                      id="admin-export-csv-btn"
                      className="btn btn-secondary btn-sm"
                      onClick={handleExportUsersCsv}
                    >
                      <Download size={14} />
                      CSV
                    </button>
                  </div>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Method</th>
                        <th>Referred By / Source</th>
                        <th>Referrals</th>
                        <th>Share Code</th>
                        <th>Evaluations</th>
                        <th>Latest Score</th>
                        <th>Friends / Groups</th>
                        <th>Joined</th>
                        <th>Last Active</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="empty-state">
                            No matching users found.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => (
                          <tr key={u.uid}>
                            <td>
                              <div style={{ fontWeight: 700 }}>
                                {u.display_name}
                                {u.is_admin && (
                                  <span className="new-friend-pill">Admin</span>
                                )}
                              </div>
                              <div
                                style={{
                                  fontSize: '0.75rem',
                                  color: 'var(--ink-muted)',
                                }}
                              >
                                {u.email || '—'}
                              </div>
                            </td>
                            <td>
                              <span className="admin-provider-badge">
                                {formatProvider(u.auth_provider)}
                              </span>
                            </td>
                            <td>
                              {u.referred_by_name ? (
                                <div>
                                  <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>
                                    {u.referred_by_name}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: '0.72rem',
                                      color: 'var(--ink-muted)',
                                    }}
                                  >
                                    {u.referred_by_code || u.referrer_source}
                                  </div>
                                </div>
                              ) : (
                                <span
                                  className="admin-provider-badge"
                                  title={u.referrer_url || u.referrer_source || 'Direct'}
                                >
                                  {u.referrer_source || 'Direct'}
                                </span>
                              )}
                            </td>
                            <td>
                              {u.referrals_count > 0 ? (
                                <span
                                  className="new-friend-pill"
                                  style={{ marginLeft: 0 }}
                                >
                                  {u.referrals_count}
                                </span>
                              ) : (
                                <span
                                  className="mono-stat"
                                  style={{ color: 'var(--ink-muted)' }}
                                >
                                  0
                                </span>
                              )}
                            </td>
                            <td>
                              <span className="mono-stat">{u.share_code}</span>
                            </td>
                            <td>
                              <span className="mono-stat">
                                {u.assessment_count}
                              </span>
                            </td>
                            <td>
                              {u.latest_normalized_score !== null ? (
                                <span
                                  className={`mono-stat leaning-${leaningTone(
                                    u.latest_normalized_score
                                  )}`}
                                  style={{ fontWeight: 600 }}
                                >
                                  {u.latest_normalized_score.toFixed(1)} ·{' '}
                                  {u.latest_leaning_label}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--ink-muted)' }}>
                                  Not rated
                                </span>
                              )}
                            </td>
                            <td>
                              <span className="mono-stat">
                                {u.friend_count} friends · {u.group_count} groups
                              </span>
                            </td>
                            <td className="mono-stat">
                              {formatDate(u.created_at)}
                            </td>
                            <td className="mono-stat">
                              {formatDateTime(u.last_active_at)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {section === 'issues' && (
              <section className="card form-stack">
                <div className="admin-card-head" style={{ flexWrap: 'wrap' }}>
                  <div>
                    <h2 className="admin-section-title">
                      Issue Engagement &amp; Visibility ({filteredIssues.length})
                    </h2>
                    <p className="admin-card-sub">
                      Average normalized scores, user-assigned weights, scale
                      choices, and instant visibility controls
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    {[
                      { key: 'all', label: `All (${kpis?.total_issues ?? 0})` },
                      {
                        key: 'visible',
                        label: `Visible (${kpis?.visible_issues ?? 0})`,
                      },
                      {
                        key: 'hidden',
                        label: `Hidden (${
                          (kpis?.total_issues ?? 0) - (kpis?.visible_issues ?? 0)
                        })`,
                      },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        className={`scale-toggle-btn ${
                          issueFilter === opt.key ? 'active' : ''
                        }`}
                        style={{
                          border: '1px solid var(--border-hairline)',
                          background:
                            issueFilter === opt.key
                              ? 'var(--accent-ink)'
                              : 'var(--bg-surface)',
                        }}
                        onClick={() => setIssueFilter(opt.key)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Issue</th>
                        <th>Visibility</th>
                        <th>Default Wt</th>
                        <th>Avg User Wt</th>
                        <th>Times Rated</th>
                        <th>Avg Score (0–100)</th>
                        <th>1–5 / 1–10 Split</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredIssues.map((issue) => (
                        <tr
                          key={issue.id}
                          style={{ opacity: issue.active ? 1 : 0.6 }}
                        >
                          <td className="mono-stat">{issue.position}</td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{issue.title}</div>
                            <div
                              style={{
                                fontSize: '0.73rem',
                                color: 'var(--ink-muted)',
                              }}
                            >
                              {issue.category}
                            </div>
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => handleToggleVisibility(issue)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                padding: '4px 10px',
                                borderRadius: '999px',
                                border: issue.active
                                  ? '1px solid rgba(35, 108, 78, 0.3)'
                                  : '1px solid var(--border-strong)',
                                background: issue.active
                                  ? 'var(--success-soft)'
                                  : 'var(--bg-subtle)',
                                color: issue.active
                                  ? 'var(--success)'
                                  : 'var(--ink-muted)',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              {issue.active ? (
                                <Eye size={12} />
                              ) : (
                                <EyeOff size={12} />
                              )}
                              {issue.active ? 'Visible' : 'Hidden'}
                            </button>
                          </td>
                          <td className="mono-stat">{issue.default_weight}×</td>
                          <td className="mono-stat">
                            {issue.avg_user_weight !== null
                              ? `${issue.avg_user_weight}×`
                              : '—'}
                          </td>
                          <td className="mono-stat">{issue.times_rated}</td>
                          <td>
                            {issue.avg_normalized_score !== null ? (
                              <span
                                className={`mono-stat leaning-${leaningTone(
                                  issue.avg_normalized_score
                                )}`}
                                style={{ fontWeight: 600 }}
                              >
                                {issue.avg_normalized_score.toFixed(1)}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--ink-muted)' }}>—</span>
                            )}
                          </td>
                          <td className="mono-stat">
                            {issue.times_rated > 0
                              ? `${issue.scale_5_count} / ${issue.scale_10_count}`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {section === 'social' && (
              <div className="admin-two-col">
                <section className="card form-stack">
                  <div className="admin-card-head">
                    <div>
                      <h2 className="admin-section-title">
                        Friend Groups ({(data.friend_groups || []).length})
                      </h2>
                      <p className="admin-card-sub">
                        Private groups and aggregate spectrum scores
                      </p>
                    </div>
                  </div>

                  {(data.friend_groups || []).length === 0 ? (
                    <div className="empty-state">
                      No friend groups created yet.
                    </div>
                  ) : (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Group</th>
                            <th>Invite Code</th>
                            <th>Members</th>
                            <th>Avg Score</th>
                            <th>Created</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(data.friend_groups || []).map((g) => (
                            <tr key={g.id}>
                              <td style={{ fontWeight: 700 }}>{g.name}</td>
                              <td className="mono-stat">{g.invite_code}</td>
                              <td>
                                <span className="mono-stat">
                                  {g.member_count}
                                </span>
                                <div
                                  style={{
                                    fontSize: '0.72rem',
                                    color: 'var(--ink-muted)',
                                  }}
                                >
                                  {(g.members || [])
                                    .map((m) => m.display_name)
                                    .join(', ')}
                                </div>
                              </td>
                              <td className="mono-stat">
                                {g.average_normalized_score !== null
                                  ? g.average_normalized_score.toFixed(1)
                                  : '—'}
                              </td>
                              <td className="mono-stat">
                                {formatDate(g.created_at)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="card form-stack">
                  <div className="admin-card-head" style={{ flexWrap: 'wrap' }}>
                    <div>
                      <h2 className="admin-section-title">
                        Activity Log ({filteredEvents.length})
                      </h2>
                      <p className="admin-card-sub">
                        Filterable stream of recent usage events
                      </p>
                    </div>

                    <select
                      aria-label="Filter activity events"
                      className="select"
                      style={{ width: 'auto', padding: '6px 10px', fontSize: '0.78rem' }}
                      value={eventFilter}
                      onChange={(e) => setEventFilter(e.target.value)}
                    >
                      <option value="all">All Events</option>
                      <option value="assessment_saved">Evaluations</option>
                      <option value="app_visit">Visits</option>
                      <option value="friend_connected">Friends Connected</option>
                      <option value="group_created">Groups Created</option>
                      <option value="group_joined">Groups Joined</option>
                      <option value="candidate_created">Custom Candidates</option>
                      <option value="user_joined">New Users</option>
                    </select>
                  </div>

                  <div className="admin-activity-list">
                    {filteredEvents.length === 0 ? (
                      <div className="empty-state">No matching events yet.</div>
                    ) : (
                      filteredEvents.map((ev) => (
                        <div key={ev.id} className="admin-activity-row">
                          <span
                            className={`admin-event-pill ev-${ev.event_type}`}
                          >
                            {EVENT_LABELS[ev.event_type] || ev.event_type}
                          </span>
                          <span className="admin-activity-actor">
                            {ev.actor_name}
                          </span>
                          <span className="admin-activity-summary">
                            {ev.summary}
                          </span>
                          <span className="mono-stat admin-activity-time">
                            {formatDateTime(ev.created_at)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
