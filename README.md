# Helpdesk Ticket Management System

A Node.js, Express 5, and MySQL IT Service Management backend powered by **validated stored procedures**, covering the full ticket lifecycle (create, list/filter, inspect, assign, close, reopen, comments, and stats) plus a ready-to-upload **Agensi.io AI agent skill** package.

## Tech Stack
- Node.js (v20+) & Express 5
- MySQL 8+ with stored procedures & `SIGNAL SQLSTATE '45000'` domain errors
- Built-in automated tests (`node --test`)
- Optional React client in `client/`

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your MySQL host, port, user, password, and database name (`helpdesk_db`).

3. **Initialize database** (run in order)
   ```bash
   mysql -u root -p < sql/schema.sql
   mysql -u root -p < sql/procedures.sql
   mysql -u root -p < sql/sample_data.sql
   ```

4. **Run server**
   ```bash
   npm run dev   # development (nodemon)
   npm start     # production
   ```

5. **Run tests**
   ```bash
   npm test
   ```

## REST API Endpoints

### Ticket Lifecycle (RESTful)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Service health check |
| `GET` | `/api/tickets/stats` | Ticket counts by status & active high priority |
| `GET` | `/api/tickets` | List tickets (`?status=open\|in-progress\|closed&priority=low\|medium\|high&assigned_to=<id>`) |
| `POST` | `/api/tickets` | Create ticket (`title`, `description`, `user_id`, optional `category_id`, `priority`) |
| `GET` | `/api/tickets/:id` | Get ticket details by ID |
| `PATCH` | `/api/tickets/:id/assign` | Assign ticket to a support/admin user (`support_id`) |
| `PATCH` | `/api/tickets/:id/close` | Close an open or in-progress ticket |
| `PATCH` | `/api/tickets/:id/reopen` | Reopen a closed ticket |
| `GET` | `/api/tickets/:id/comments` | List comments for a ticket |
| `POST` | `/api/tickets/:id/comments` | Add a comment (`commented_by`, `message`) |

### Backward-Compatible Legacy Endpoints (used by `client/`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/tickets/create` | Same as `POST /api/tickets` |
| `GET` | `/api/tickets/open` | List open tickets (ordered by priority, then newest) |
| `PUT` | `/api/tickets/assign` | Assign ticket (`{ ticket_id, support_id }`) |
| `PUT` | `/api/tickets/close` | Close ticket (`{ ticket_id }`) |

## Error Handling Convention
Stored procedures raise `SIGNAL SQLSTATE '45000'` with prefixed messages mapped cleanly to HTTP status codes:
- `BAD_REQUEST:` → `400 Bad Request`
- `NOT_FOUND:` → `404 Not Found`
- `CONFLICT:` → `409 Conflict`

## Security Note
Never commit `.env` or `node_modules/` to version control. Use `.env.example` as the template for deployments and skill packages.

## Agensi.io Skill
This project is also packaged as an AI agent skill for [Agensi.io](https://www.agensi.io/sell) (the marketplace bundle and listing files are kept outside this repository).
