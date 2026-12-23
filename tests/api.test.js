const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

// Stub config/db before requiring app so tests run deterministically without a live MySQL instance.
const dbModulePath = path.resolve(__dirname, "../config/db.js");
let mockQuery = async () => [[]];
require.cache[dbModulePath] = {
  id: dbModulePath,
  filename: dbModulePath,
  loaded: true,
  exports: {
    query: (...args) => mockQuery(...args),
  },
};

const app = require("../app");

function sqlError(sqlMessage) {
  const err = new Error(sqlMessage);
  err.sqlState = "45000";
  err.sqlMessage = sqlMessage;
  return err;
}

describe("Helpdesk Ticket API", () => {
  let server;
  let baseUrl;
  let calls;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    calls = [];
    mockQuery = async (sql, params) => {
      calls.push({ sql, params });
      return [[]];
    };
  });

  it("GET /health returns ok", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      status: "ok",
      service: "helpdesk-ticket-system",
    });
  });

  it("POST /api/tickets creates a ticket and returns 201", async () => {
    const created = {
      id: 10,
      title: "Laptop overheating",
      description: "Fan noisy under load",
      status: "open",
      priority: "high",
      user_id: 1,
    };
    mockQuery = async (sql, params) => {
      calls.push({ sql, params });
      return [[[created]]];
    };

    const res = await fetch(`${baseUrl}/api/tickets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Laptop overheating",
        description: "Fan noisy under load",
        user_id: "1",
        priority: "high",
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.message, "Ticket created successfully");
    assert.deepEqual(body.ticket, created);
    assert.deepEqual(calls[0], {
      sql: "CALL CreateTicket(?, ?, ?, ?, ?)",
      params: ["Laptop overheating", "Fan noisy under load", 1, null, "high"],
    });
  });

  it("POST /api/tickets/create stays backward-compatible for React client", async () => {
    mockQuery = async () => [[[{ id: 11, title: "Test", status: "open" }]]];
    const res = await fetch(`${baseUrl}/api/tickets/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Test",
        description: "Body",
        user_id: "1",
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.message, "Ticket created successfully");
  });

  it("POST /api/tickets returns 400 on missing required fields", async () => {
    const res = await fetch(`${baseUrl}/api/tickets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "" }),
    });
    assert.equal(res.status, 400);
    assert.equal(calls.length, 0);
  });

  it("GET /api/tickets/open returns open tickets with descriptions", async () => {
    const sample = [
      { id: 1, title: "System not starting", description: "Laptop fails to boot", status: "open" },
    ];
    mockQuery = async () => [[sample]];
    const res = await fetch(`${baseUrl}/api/tickets/open`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), sample);
  });

  it("GET /api/tickets applies filters and rejects invalid status", async () => {
    mockQuery = async (sql, params) => {
      calls.push({ sql, params });
      return [[[]]];
    };
    const okRes = await fetch(`${baseUrl}/api/tickets?status=in-progress&priority=high&assigned_to=2`);
    assert.equal(okRes.status, 200);
    assert.deepEqual(calls[0], {
      sql: "CALL ListTickets(?, ?, ?)",
      params: ["in-progress", "high", 2],
    });

    const badRes = await fetch(`${baseUrl}/api/tickets?status=unknown`);
    assert.equal(badRes.status, 400);
  });

  it("GET /api/tickets/:id handles 400, 404, and 200", async () => {
    const bad = await fetch(`${baseUrl}/api/tickets/abc`);
    assert.equal(bad.status, 400);

    mockQuery = async () => {
      throw sqlError("NOT_FOUND: Ticket not found");
    };
    const missing = await fetch(`${baseUrl}/api/tickets/999`);
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { error: "Ticket not found" });

    mockQuery = async () => [[[{ id: 1, title: "Email down" }]]];
    const found = await fetch(`${baseUrl}/api/tickets/1`);
    assert.equal(found.status, 200);
    assert.deepEqual(await found.json(), { id: 1, title: "Email down" });
  });

  it("assigns tickets via PATCH /:id/assign and PUT /assign and surfaces 409/400", async () => {
    mockQuery = async () => [[[{ id: 1, assigned_to: 2, status: "in-progress" }]]];
    const patchRes = await fetch(`${baseUrl}/api/tickets/1/assign`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ support_id: 2 }),
    });
    assert.equal(patchRes.status, 200);
    assert.equal((await patchRes.json()).ticket.status, "in-progress");

    const putRes = await fetch(`${baseUrl}/api/tickets/assign`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket_id: 1, support_id: 2 }),
    });
    assert.equal(putRes.status, 200);

    mockQuery = async () => {
      throw sqlError("CONFLICT: Cannot assign a closed ticket; reopen it first");
    };
    const closedRes = await fetch(`${baseUrl}/api/tickets/1/assign`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ support_id: 2 }),
    });
    assert.equal(closedRes.status, 409);

    mockQuery = async () => {
      throw sqlError("BAD_REQUEST: Tickets can only be assigned to support or admin users");
    };
    const roleRes = await fetch(`${baseUrl}/api/tickets/1/assign`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ support_id: 1 }),
    });
    assert.equal(roleRes.status, 400);
  });

  it("closes and reopens tickets with proper conflict handling", async () => {
    mockQuery = async () => [[[{ id: 1, status: "closed" }]]];
    const closeRes = await fetch(`${baseUrl}/api/tickets/1/close`, { method: "PATCH" });
    assert.equal(closeRes.status, 200);

    const legacyClose = await fetch(`${baseUrl}/api/tickets/close`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket_id: 1 }),
    });
    assert.equal(legacyClose.status, 200);

    mockQuery = async () => {
      throw sqlError("CONFLICT: Ticket is already closed");
    };
    const doubleClose = await fetch(`${baseUrl}/api/tickets/1/close`, { method: "PATCH" });
    assert.equal(doubleClose.status, 409);

    mockQuery = async () => [[[{ id: 1, status: "open" }]]];
    const reopenRes = await fetch(`${baseUrl}/api/tickets/1/reopen`, { method: "PATCH" });
    assert.equal(reopenRes.status, 200);
    assert.equal((await reopenRes.json()).ticket.status, "open");
  });

  it("adds and lists comments and fetches stats", async () => {
    const comment = { id: 3, ticket_id: 1, commented_by: 2, message: "Restarted service" };
    mockQuery = async () => [[[comment]]];
    const postComment = await fetch(`${baseUrl}/api/tickets/1/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commented_by: 2, message: "Restarted service" }),
    });
    assert.equal(postComment.status, 201);
    assert.deepEqual((await postComment.json()).comment, comment);

    const badComment = await fetch(`${baseUrl}/api/tickets/1/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commented_by: 2, message: "" }),
    });
    assert.equal(badComment.status, 400);

    mockQuery = async () => [[[comment]]];
    const listComments = await fetch(`${baseUrl}/api/tickets/1/comments`);
    assert.equal(listComments.status, 200);
    assert.deepEqual(await listComments.json(), [comment]);

    const stats = { total: 3, open_count: 2, in_progress_count: 1, closed_count: 0, active_high_priority: 1 };
    mockQuery = async () => [[[stats]]];
    const statsRes = await fetch(`${baseUrl}/api/tickets/stats`);
    assert.equal(statsRes.status, 200);
    assert.deepEqual(await statsRes.json(), stats);
  });

  it("returns 400 on malformed JSON and 404 on unknown routes", async () => {
    const badJson = await fetch(`${baseUrl}/api/tickets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });
    assert.equal(badJson.status, 400);

    const unknown = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(unknown.status, 404);
  });
});
