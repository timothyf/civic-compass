import { auth } from '../firebase';

const API_BASE = '/api/v1';

async function authHeaders() {
  const user = auth.currentUser;
  if (!user) return {};
  const token = await user.getIdToken();
  return { Authorization: `Bearer ${token}` };
}

async function request(path, options = {}) {
  const bearer = await authHeaders();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...bearer,
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text.slice(0, 180) };
    }
  }

  if (!response.ok) {
    const message =
      data?.error ||
      (Array.isArray(data?.errors) ? data.errors.join(', ') : null) ||
      `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const api = {
  getProfile: () => request('/profile'),
  updateProfile: (profile) =>
    request('/profile', {
      method: 'PATCH',
      body: JSON.stringify({ profile }),
    }),

  getIssues: (activeOnly = false) =>
    request(`/issues${activeOnly ? '?active_only=true' : ''}`),
  createIssue: (issue) =>
    request('/issues', {
      method: 'POST',
      body: JSON.stringify({ issue }),
    }),
  updateIssue: (id, issue) =>
    request(`/issues/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ issue }),
    }),
  deleteIssue: (id) =>
    request(`/issues/${id}`, {
      method: 'DELETE',
    }),

  getCurrentAssessment: () => request('/assessments/current'),
  getAssessments: () => request('/assessments'),
  saveAssessment: (assessment) =>
    request('/assessments', {
      method: 'POST',
      body: JSON.stringify({ assessment }),
    }),

  getCandidates: (assessmentId) =>
    request(
      `/candidates${assessmentId ? `?assessment_id=${assessmentId}` : ''}`
    ),
  createCandidate: (candidate) =>
    request('/candidates', {
      method: 'POST',
      body: JSON.stringify({ candidate }),
    }),
  deleteCandidate: (id) =>
    request(`/candidates/${id}`, {
      method: 'DELETE',
    }),

  getFriendGroups: () => request('/friend_groups'),
  createFriendGroup: (friend_group) =>
    request('/friend_groups', {
      method: 'POST',
      body: JSON.stringify({ friend_group }),
    }),
  joinFriendGroup: (invite_code, from_invite = false) =>
    request('/friend_groups/join', {
      method: 'POST',
      body: JSON.stringify({ invite_code, from_invite }),
    }),

  getInvitePreview: (code) =>
    request(`/invite_preview?code=${encodeURIComponent(code)}`),
  getFriends: () => request('/friends'),
  connectFriend: (share_code, from_invite = false) =>
    request('/friends/connect', {
      method: 'POST',
      body: JSON.stringify({ share_code, from_invite }),
    }),
  removeFriend: (friendUid) =>
    request(`/friends/${encodeURIComponent(friendUid)}`, {
      method: 'DELETE',
    }),

  recordAttribution: (attribution) =>
    request('/profile/attribution', {
      method: 'POST',
      body: JSON.stringify(attribution),
    }).catch(() => {}),
  logVisit: (payload) =>
    request('/events/visit', {
      method: 'POST',
      body: JSON.stringify(
        typeof payload === 'string' ? { path: payload } : payload
      ),
    }).catch(() => {}),
  getAdminOverview: () => request('/admin/overview'),
};
