const API_BASE = '/api/v1';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
    ...options,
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
    throw new Error(message);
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
};
