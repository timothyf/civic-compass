# Civic Compass

A mobile-first political issue evaluation and platform alignment application built with **ReactJS (Vite)** on the frontend, deployed live on **Google Cloud Run** with **Cloud Firestore Enterprise** and **Firebase Auth (Google Sign-In)**, and including a local **Ruby on Rails 7.2 API** implementation in `backend/`.

## Live Deployment (Google Cloud Starter Tier)

- **Cloud Run Service**: `civic-compass` (`us-east1`)
- **Live URL**: https://civic-compass-app.cloud.run *(default Cloud Run URL: https://civic-compass-dy6kbago4q-ue.a.run.app)*
- **Firestore Enterprise Database**: `civic-compass-db` (`us-east1`)
- **Authentication**: Firebase Auth (Google Sign-In) with server-side `verifyIdToken` in [server.js](server.js)
- **Security Rules**: Least-privilege, server-authoritative rules in [firestore.rules](firestore.rules) aligned with [firebase-blueprint.json](firebase-blueprint.json)

## Repository Structure

- **`server.js`** + **`package.json`** — Cloud Run Node.js/Express API & static server backed by Cloud Firestore Enterprise (`firebase-admin/firestore`) and Firebase Auth (`firebase-admin/auth`)
- **`firestore.rules`** + **`firebase-blueprint.json`** + **`firebase-applet-config.json`** — Firestore security rules, data-model blueprint, and Firebase Web App configuration
- **`frontend/`** — Mobile-first ReactJS (Vite) PWA with Firebase Auth Google Sign-In, live Firestore listeners, and four bottom-tab screens (**Rate**, **Score**, **Match**, **Setup**)
- **`backend/`** — Ruby on Rails 7.2 API-only implementation with SQLite3, ActiveRecord models, scoring services, and Minitest test suite

## Scoring & Normalization Math

1. **Per-Issue Normalization**:
   - Maps any integer score `raw_score` on scale `1..scale_max` (`scale_max` ∈ `{5, 10}`) onto a common `0–100` scale:
     `normalized_score = ((raw_score - 1) / (scale_max - 1)) * 100`
   - Signed Left-to-Right spectrum (`-100` to `+100`):
     `spectrum_score = (normalized_score - 50) * 2`
2. **Weighted Total**:
   - `total_normalized_score = sum(normalized_score_i * weight_i) / sum(weight_i)`
3. **Weighted Platform Alignment**:
   - `alignment_pct = 100 - (sum(|user_norm_i - candidate_norm_i| * weight_i) / sum(weight_i))`

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET/PATCH` | `/api/v1/profile` | Authenticated user profile & personal friend share code |
| `GET/POST/PATCH/DELETE` | `/api/v1/issues` | List built-in & custom configurable issues; create/manage custom issues |
| `GET` | `/api/v1/assessments/current` | Fetch caller's latest saved normalized assessment |
| `GET/POST` | `/api/v1/assessments` | List saved snapshots or save & normalize ratings |
| `GET/POST/DELETE` | `/api/v1/candidates` | List weighted platform alignments or manage custom candidate profiles |
| `GET/POST` | `/api/v1/friend_groups` | List friend group comparisons or create a group with invite code |
| `POST` | `/api/v1/friend_groups/join` | Join an existing friend group via `invite_code` |
