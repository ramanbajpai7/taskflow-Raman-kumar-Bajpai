# TaskFlow

A full-stack task management system where users can register, log in, create projects, and manage tasks with real-time status updates.

**Live Stack:** Go (Chi router) · React 18 + TypeScript · PostgreSQL 16 · Docker

---

## Overview

TaskFlow is a minimal but complete project management tool. Users authenticate via JWT, create projects, and manage tasks with status tracking, priority levels, and due dates. The UI features a polished dark/light mode design with optimistic updates and responsive layouts.

### Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Go 1.22, Chi router, pgx (PostgreSQL driver) |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS v4 |
| **Database** | PostgreSQL 16 with golang-migrate |
| **Auth** | JWT (HS256, 24h expiry), bcrypt (cost 12) |
| **Infrastructure** | Docker Compose, multi-stage builds |

---

## Architecture Decisions

### Backend Structure
Chose a **layered architecture** (`handler → repository → database`) over a full framework. This keeps the codebase small and testable while maintaining clear separation of concerns:
- **Handlers** validate input, enforce authorization, and format responses
- **Repositories** own SQL queries and data mapping
- **Middleware** handles JWT validation and request logging

### Why Chi over Gin/Echo
Chi is lightweight, idiomatic, and composes middleware naturally with `net/http`. No magic — just `http.Handler` all the way down.

### Frontend Approach
Used **inline styles with CSS custom properties** for the design system rather than a full component library. This avoids heavy dependencies while maintaining a consistent look. Radix UI primitives are available for accessible modals/selects.

### Optimistic Updates
Task status changes update the UI immediately and revert on API failure. This makes the app feel responsive even on slow connections.

### Tradeoffs
- **No ORM**: Raw SQL via pgx gives full control over queries and avoids magic. The tradeoff is more verbose code.
- **No WebSocket**: Real-time updates would require additional infrastructure. The current polling approach is simpler for the scope.
- **Simple pagination**: Offset-based pagination is used. Cursor-based would be better for large datasets.

---

## Running Locally

Requires **Docker** and **Docker Compose** — nothing else.

```bash
git clone <repo-url> taskflow
cd taskflow
cp .env.example .env
docker compose up --build
```

Once all containers are healthy:
- **Frontend**: http://localhost:5173
- **API**: http://localhost:8080
- **Health check**: http://localhost:8080/health

---

## Running Migrations

Migrations run **automatically on container startup**. No manual steps needed.

The server runs `golang-migrate` before starting the HTTP server, then applies seed data.

---

## Test Credentials

Pre-seeded user for immediate login:

```
Email:    test@example.com
Password: password123
```

---

## API Reference

All endpoints return `Content-Type: application/json`. Protected routes require `Authorization: Bearer <token>`.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/register` | Register: `{ name, email, password }` → `201 { token, user }` |
| `POST` | `/auth/login` | Login: `{ email, password }` → `200 { token, user }` |

### Projects (Protected)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/projects` | List user's projects. Supports `?page=&limit=` |
| `POST` | `/projects` | Create project: `{ name, description? }` → `201` |
| `GET` | `/projects/:id` | Get project details |
| `PATCH` | `/projects/:id` | Update project (owner only): `{ name?, description? }` |
| `DELETE` | `/projects/:id` | Delete project + tasks (owner only) → `204` |
| `GET` | `/projects/:id/stats` | Task counts by status and assignee |

### Tasks (Protected)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/projects/:id/tasks` | List tasks. Supports `?status=&assignee=&page=&limit=` |
| `POST` | `/projects/:id/tasks` | Create task: `{ title, description?, priority?, assignee_id?, due_date? }` |
| `PATCH` | `/tasks/:id` | Update task: `{ title?, description?, status?, priority?, assignee_id?, due_date? }` |
| `DELETE` | `/tasks/:id` | Delete task (project owner or task creator) → `204` |

### Error Responses

```json
// 400 Validation
{ "error": "validation failed", "fields": { "email": "is required" } }

// 401 Unauthenticated
{ "error": "unauthorized" }

// 403 Forbidden
{ "error": "forbidden" }

// 404 Not Found
{ "error": "not found" }
```

---

## What I'd Do With More Time

1. **Integration tests** — Test auth flow, CRUD operations, and authorization with a test database
2. **WebSocket real-time updates** — Push task changes to all connected clients
3. **Cursor-based pagination** — More efficient for large datasets than offset-based
4. **Request rate limiting** — Protect auth endpoints from brute force attacks
5. **Task comments/activity log** — Track changes and enable collaboration
6. **Drag-and-drop Kanban board** — Visual task management with react-beautiful-dnd
7. **CI/CD pipeline** — Automated testing and deployment via GitHub Actions
8. **Database connection pooling tuning** — Current settings are sensible defaults, but production would need monitoring
9. **Input sanitization** — Currently trusting validated input; a production app would sanitize HTML
10. **Proper error boundaries** — React error boundaries for graceful component-level failure handling
