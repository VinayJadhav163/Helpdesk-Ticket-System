# Helpdesk Ticket System Test Cases

## Automated Tests (`npm test`)
Run `npm test` (uses Node's built-in `node --test` runner; no live MySQL required):
- `tests/validators.test.js` — unit tests for input validation and MySQL error mapping (`400`/`404`/`409`/`500`)
- `tests/api.test.js` — HTTP tests covering REST and legacy routes, malformed JSON, unknown routes, and error codes

## End-to-End MySQL Scenarios
1. **Create Ticket** → inserts row into `tickets` with default `medium` priority and returns `201` with created record
2. **Create Ticket with missing fields / invalid priority** → returns `400`
3. **Create Ticket with unknown `user_id` or `category_id`** → stored procedure signals `NOT_FOUND:` → returns `404`
4. **Get Open Tickets** → returns open tickets (including `description`), ordered high → medium → low priority
5. **Filter Tickets** → `GET /api/tickets?status=in-progress&priority=high&assigned_to=2`
6. **Assign Ticket to support/admin user** → sets `assigned_to` and `status = 'in-progress'`
7. **Assign Ticket to regular `user` role** → stored procedure signals `BAD_REQUEST:` → returns `400`
8. **Assign / Close invalid ticket ID** → stored procedure signals `NOT_FOUND:` → returns `404`
9. **Close already-closed ticket / Assign closed ticket** → stored procedure signals `CONFLICT:` → returns `409`
10. **Reopen closed ticket** → sets `status = 'open'`
11. **Add & list comments** → persists and returns chronological thread joined with author name/role
12. **Ticket stats** → returns total, open, in-progress, closed, and active high-priority counts
