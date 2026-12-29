# Civic Compass

A mobile-first political issue evaluation and platform alignment application built with **ReactJS (Vite)** on the frontend and **Ruby on Rails 7.2 API** on the backend.

## Architecture

- **`backend/`** — Ruby on Rails 7.2 API-only server backed by SQLite3
  - Configurable political issues (`issues` table) grounded in Pew Research Center's 2025–2026 partisan issue research
  - Per-issue rating scales (`1–5` or `1–10`) stored in `issue_ratings` and normalized to a common `0–100` Left-to-Right scale on save
  - Default issue weights on `issues` + per-assessment user weights (`0–10`) aggregated by `Scoring::AssessmentCalculator`
  - Configurable candidate/platform profiles (`candidate_profiles` & `candidate_issue_positions`) matched transparently via `Scoring::CandidateMatcher`
  - Future-ready relational schema for social expansion (`users`, `friendships`, `friend_groups`, `friend_group_memberships`)
- **`frontend/`** — Mobile-first ReactJS web app (PWA-ready)
  - Four bottom-tab screens: **Rate**, **Score**, **Match**, and **Setup (Issues Config & Friends/Groups)**
  - Vite dev server proxies `/api` requests directly to the Rails backend on port `3000`

## Scoring & Normalization Math

1. **Per-Issue Normalization (`Scoring::Normalizer`)**:
   - Maps any integer score `raw_score` on scale `1..scale_max` (`scale_max` ∈ `{5, 10}`) onto a common `0–100` scale:
     `normalized_score = ((raw_score - 1) / (scale_max - 1)) * 100`
   - Signed Left-to-Right spectrum (`-100` to `+100`):
     `spectrum_score = (normalized_score - 50) * 2`
2. **Weighted Total (`Scoring::AssessmentCalculator`)**:
   - `total_normalized_score = sum(normalized_score_i * weight_i) / sum(weight_i)`
3. **Weighted Platform Alignment (`Scoring::CandidateMatcher`)**:
   - `alignment_pct = 100 - (sum(|user_norm_i - candidate_norm_i| * weight_i) / sum(weight_i))`

## Running Locally

### 1. Backend (Ruby on Rails)
```bash
cd backend
bundle install
bundle exec bin/rails db:migrate db:seed
bundle exec bin/rails test
bundle exec bin/rails server -p 3000
```

### 2. Frontend (ReactJS + Vite)
```bash
cd frontend
npm install
npm run dev
```

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET/PATCH` | `/api/v1/profile` | Current user profile & personal friend share code |
| `GET/POST/PATCH/DELETE` | `/api/v1/issues` | Manage configurable political issues & default weights |
| `GET` | `/api/v1/assessments/current` | Fetch latest saved normalized assessment |
| `GET/POST` | `/api/v1/assessments` | List saved snapshots or save & normalize ratings |
| `GET/POST/DELETE` | `/api/v1/candidates` | List weighted platform alignments or add custom candidate profiles |
| `GET/POST` | `/api/v1/friend_groups` | List friend group comparisons or create a group with invite code |
| `POST` | `/api/v1/friend_groups/join` | Join an existing friend group via `invite_code` |
