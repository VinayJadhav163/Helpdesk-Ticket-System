const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  validateCreateTicket,
  validateAssignTicket,
  validateTicketId,
  validateComment,
  validateListFilters,
  mapDbError,
} = require("../utils/validators");

describe("validators", () => {
  it("validates create ticket with defaults and string IDs", () => {
    const res = validateCreateTicket({
      title: "  Printer offline  ",
      description: "  Cannot print on floor 2  ",
      user_id: "1",
    });
    assert.equal(res.error, undefined);
    assert.deepEqual(res.data, {
      title: "Printer offline",
      description: "Cannot print on floor 2",
      user_id: 1,
      category_id: null,
      priority: "medium",
    });
  });

  it("normalizes valid priority and parses optional category_id", () => {
    const res = validateCreateTicket({
      title: "VPN down",
      description: "Timeout connecting",
      user_id: 2,
      category_id: "3",
      priority: "HIGH",
    });
    assert.equal(res.error, undefined);
    assert.equal(res.data.category_id, 3);
    assert.equal(res.data.priority, "high");
  });

  it("rejects invalid create ticket payloads", () => {
    assert.ok(validateCreateTicket({ description: "x", user_id: 1 }).error);
    assert.ok(validateCreateTicket({ title: "x", description: " ", user_id: 1 }).error);
    assert.ok(validateCreateTicket({ title: "x", description: "y", user_id: 0 }).error);
    assert.ok(validateCreateTicket({ title: "x", description: "y", user_id: "abc" }).error);
    assert.ok(
      validateCreateTicket({ title: "x", description: "y", user_id: 1, priority: "urgent" }).error
    );
    assert.ok(
      validateCreateTicket({ title: "a".repeat(256), description: "y", user_id: 1 }).error
    );
  });

  it("validates assign ticket ids", () => {
    assert.deepEqual(validateAssignTicket("5", 2), {
      data: { ticket_id: 5, support_id: 2 },
    });
    assert.ok(validateAssignTicket(0, 2).error);
    assert.ok(validateAssignTicket(5, null).error);
  });

  it("validates ticket id and comment payload", () => {
    assert.deepEqual(validateTicketId("12"), { data: { ticket_id: 12 } });
    assert.ok(validateTicketId("-1").error);
    assert.deepEqual(validateComment(12, { commented_by: "2", message: "  Working on it " }), {
      data: { ticket_id: 12, commented_by: 2, message: "Working on it" },
    });
    assert.ok(validateComment(12, { commented_by: 2, message: "   " }).error);
  });

  it("validates list filters", () => {
    assert.deepEqual(validateListFilters({ status: "OPEN", priority: "low", assigned_to: "2" }), {
      data: { status: "open", priority: "low", assigned_to: 2 },
    });
    assert.ok(validateListFilters({ status: "pending" }).error);
    assert.ok(validateListFilters({ priority: "critical" }).error);
    assert.ok(validateListFilters({ assigned_to: "xyz" }).error);
  });

  it("maps SQLSTATE 45000 prefixes and MySQL error codes to HTTP statuses", () => {
    assert.deepEqual(
      mapDbError({ sqlState: "45000", sqlMessage: "NOT_FOUND: Ticket not found" }),
      { status: 404, error: "Ticket not found" }
    );
    assert.deepEqual(
      mapDbError({ sqlState: "45000", sqlMessage: "BAD_REQUEST: Invalid role" }),
      { status: 400, error: "Invalid role" }
    );
    assert.deepEqual(
      mapDbError({ sqlState: "45000", sqlMessage: "CONFLICT: Already closed" }),
      { status: 409, error: "Already closed" }
    );
    assert.deepEqual(mapDbError({ code: "ER_NO_REFERENCED_ROW_2" }), {
      status: 404,
      error: "Referenced user or category does not exist",
    });
    assert.deepEqual(mapDbError({ code: "ER_DUP_ENTRY" }), {
      status: 409,
      error: "Duplicate record",
    });
    assert.deepEqual(mapDbError(new Error("secret db crash")), {
      status: 500,
      error: "Internal server error",
    });
  });
});
