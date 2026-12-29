import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Compass,
  SlidersHorizontal,
  Settings,
  Users,
} from 'lucide-react';
import { api } from './api/client';
import RateIssuesView from './components/RateIssuesView';
import ScoreResultsView from './components/ScoreResultsView';
import CandidateMatchView from './components/CandidateMatchView';
import SetupView from './components/SetupView';
import { leaningTone } from './utils/scoring';

export default function App() {
  const [activeTab, setActiveTab] = useState('rate');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [profile, setProfile] = useState(null);
  const [issues, setIssues] = useState([]);
  const [assessment, setAssessment] = useState(null);
  const [history, setHistory] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [friendGroups, setFriendGroups] = useState([]);

  const [draftRatings, setDraftRatings] = useState({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  }, []);

  const buildDraftRatings = useCallback((issueList, savedAssessment) => {
    const savedByIssue = {};
    for (const r of savedAssessment?.ratings || []) {
      savedByIssue[r.issue_id] = r;
    }

    const nextDraft = {};
    for (const issue of issueList) {
      if (!issue.active) continue;
      const saved = savedByIssue[issue.id];
      nextDraft[issue.id] = saved
        ? {
            issue_id: issue.id,
            raw_score: saved.raw_score,
            scale_max: saved.scale_max,
            weight: saved.weight,
          }
        : {
            issue_id: issue.id,
            raw_score: 3,
            scale_max: 5,
            weight: issue.default_weight,
          };
    }
    return nextDraft;
  }, []);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [profileRes, issuesRes, currentRes, historyRes, candidatesRes, groupsRes] =
        await Promise.all([
          api.getProfile(),
          api.getIssues(false),
          api.getCurrentAssessment(),
          api.getAssessments(),
          api.getCandidates(),
          api.getFriendGroups(),
        ]);

      const issueList = issuesRes.issues || [];
      const currentAssessment = currentRes.assessment || null;

      setProfile(profileRes.profile);
      setIssues(issueList);
      setAssessment(currentAssessment);
      setHistory(historyRes.assessments || []);
      setCandidates(candidatesRes.candidates || []);
      setFriendGroups(groupsRes.friend_groups || []);
      setDraftRatings(buildDraftRatings(issueList, currentAssessment));
      setHasUnsavedChanges(false);
    } catch (err) {
      setError(err.message || 'Could not reach the Ruby on Rails API server.');
    } finally {
      setLoading(false);
    }
  }, [buildDraftRatings]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleChangeRating = (issueId, updatedRating) => {
    setDraftRatings((prev) => ({
      ...prev,
      [issueId]: updatedRating,
    }));
    setHasUnsavedChanges(true);
  };

  const handleResetWeights = () => {
    setDraftRatings((prev) => {
      const next = { ...prev };
      for (const issue of issues) {
        if (next[issue.id]) {
          next[issue.id] = {
            ...next[issue.id],
            weight: issue.default_weight,
          };
        }
      }
      return next;
    });
    setHasUnsavedChanges(true);
    showToast('Restored default issue weights');
  };

  const handleSaveAssessment = async () => {
    setSaving(true);
    try {
      const ratingsPayload = Object.values(draftRatings);
      const res = await api.saveAssessment({
        title: 'Political Issue Evaluation',
        ratings: ratingsPayload,
      });

      setAssessment(res.assessment);
      setHasUnsavedChanges(false);

      const [historyRes, candidatesRes, groupsRes] = await Promise.all([
        api.getAssessments(),
        api.getCandidates(res.assessment.id),
        api.getFriendGroups(),
      ]);
      setHistory(historyRes.assessments || []);
      setCandidates(candidatesRes.candidates || []);
      setFriendGroups(groupsRes.friend_groups || []);

      showToast(
        `Saved! Normalized score: ${Number(
          res.assessment.total_normalized_score
        ).toFixed(1)} / 100`
      );
      setActiveTab('score');
    } catch (err) {
      showToast(err.message || 'Failed to save assessment');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateIssue = async (issueData) => {
    await api.createIssue(issueData);
    await loadAll();
    showToast('Added new configurable issue');
  };

  const handleUpdateIssue = async (id, patch) => {
    await api.updateIssue(id, patch);
    await loadAll();
    showToast('Updated issue configuration');
  };

  const handleDeleteIssue = async (id) => {
    await api.deleteIssue(id);
    await loadAll();
    showToast('Removed issue');
  };

  const handleCreateCandidate = async (candidateData) => {
    await api.createCandidate(candidateData);
    const candidatesRes = await api.getCandidates(assessment?.id);
    setCandidates(candidatesRes.candidates || []);
    showToast('Added candidate profile');
  };

  const handleDeleteCandidate = async (id) => {
    await api.deleteCandidate(id);
    const candidatesRes = await api.getCandidates(assessment?.id);
    setCandidates(candidatesRes.candidates || []);
    showToast('Removed candidate profile');
  };

  const handleUpdateProfile = async (patch) => {
    const res = await api.updateProfile(patch);
    setProfile(res.profile);
    const groupsRes = await api.getFriendGroups();
    setFriendGroups(groupsRes.friend_groups || []);
    showToast('Profile updated');
  };

  const handleCreateFriendGroup = async (groupData) => {
    await api.createFriendGroup(groupData);
    const groupsRes = await api.getFriendGroups();
    setFriendGroups(groupsRes.friend_groups || []);
    showToast('Created friend group with invite code');
  };

  const savedScore = assessment?.total_normalized_score;
  const savedTone =
    savedScore !== null && savedScore !== undefined
      ? leaningTone(savedScore)
      : 'center';

  const chipDotColor =
    savedTone === 'left'
      ? 'var(--left-primary)'
      : savedTone === 'right'
      ? 'var(--right-primary)'
      : 'var(--center-primary)';

  return (
    <div className="app-viewport">
      <div className="app-shell">
        {/* Sticky Mobile App Header */}
        <header className="app-header">
          <div className="brand-lockup">
            <div className="brand-mark" aria-hidden="true">
              <Compass size={19} />
            </div>
            <div>
              <h1 className="brand-title">Civic Compass</h1>
              <p className="brand-subtitle">Weighted Political Spectrum</p>
            </div>
          </div>

          {savedScore !== null && savedScore !== undefined && (
            <button
              type="button"
              id="header-score-chip"
              className="header-score-chip"
              onClick={() => setActiveTab('score')}
              title="View your saved normalized score"
            >
              <span
                className="chip-dot"
                style={{ backgroundColor: chipDotColor }}
              />
              <span className="mono-stat">{Number(savedScore).toFixed(1)}</span>
            </button>
          )}
        </header>

        {/* Toast Feedback */}
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            <CheckCircle2 size={15} />
            <span>{toast}</span>
          </div>
        )}

        {/* Main Mobile Scroll Body */}
        <main className="app-main">
          {loading ? (
            <div className="card empty-state">Loading Civic Compass…</div>
          ) : error ? (
            <div className="card empty-state">
              <p style={{ color: 'var(--right-primary)', marginTop: 0 }}>
                {error}
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={loadAll}
              >
                Retry Connection
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'rate' && (
                <RateIssuesView
                  issues={issues}
                  draftRatings={draftRatings}
                  onChangeRating={handleChangeRating}
                  onResetWeights={handleResetWeights}
                  onSave={handleSaveAssessment}
                  saving={saving}
                  hasUnsavedChanges={hasUnsavedChanges}
                />
              )}

              {activeTab === 'score' && (
                <ScoreResultsView
                  assessment={assessment}
                  history={history}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === 'match' && (
                <CandidateMatchView
                  candidates={candidates}
                  issues={issues}
                  assessment={assessment}
                  onCreateCandidate={handleCreateCandidate}
                  onDeleteCandidate={handleDeleteCandidate}
                />
              )}

              {activeTab === 'setup' && (
                <SetupView
                  issues={issues}
                  profile={profile}
                  friendGroups={friendGroups}
                  onCreateIssue={handleCreateIssue}
                  onUpdateIssue={handleUpdateIssue}
                  onDeleteIssue={handleDeleteIssue}
                  onUpdateProfile={handleUpdateProfile}
                  onCreateFriendGroup={handleCreateFriendGroup}
                />
              )}
            </>
          )}
        </main>

        {/* Native-Style Mobile Bottom Tab Bar */}
        <nav className="bottom-nav" aria-label="Primary navigation">
          <button
            type="button"
            id="nav-tab-rate"
            className={`nav-item ${activeTab === 'rate' ? 'active' : ''}`}
            onClick={() => setActiveTab('rate')}
          >
            <SlidersHorizontal size={20} />
            <span>Rate</span>
          </button>

          <button
            type="button"
            id="nav-tab-score"
            className={`nav-item ${activeTab === 'score' ? 'active' : ''}`}
            onClick={() => setActiveTab('score')}
          >
            <BarChart3 size={20} />
            <span>Score</span>
          </button>

          <button
            type="button"
            id="nav-tab-match"
            className={`nav-item ${activeTab === 'match' ? 'active' : ''}`}
            onClick={() => setActiveTab('match')}
          >
            <Users size={20} />
            <span>Match</span>
          </button>

          <button
            type="button"
            id="nav-tab-setup"
            className={`nav-item ${activeTab === 'setup' ? 'active' : ''}`}
            onClick={() => setActiveTab('setup')}
          >
            <Settings size={20} />
            <span>Setup</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
