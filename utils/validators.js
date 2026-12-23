const VALID_STATUSES = new Set(["open", "in-progress", "closed"]);
const VALID_PRIORITIES = new Set(["low", "medium", "high"]);

function parsePositiveInt(value, fieldName) {
  if (value === undefined || value === null || value === "") {
    return { error: `${fieldName} is required` };
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return { error: `${fieldName} must be a positive integer` };
  }
  return { value: parsed };
}

function parseOptionalPositiveInt(value, fieldName) {
  if (value === undefined || value === null || value === "") {
    return { value: null };
  }
  return parsePositiveInt(value, fieldName);
}

function validateCreateTicket(body = {}) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) {
    return { error: "title is required" };
  }
  if (title.length > 255) {
    return { error: "title must be at most 255 characters" };
  }

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (!description) {
    return { error: "description is required" };
  }

  const userRes = parsePositiveInt(body.user_id, "user_id");
  if (userRes.error) return { error: userRes.error };

  const categoryRes = parseOptionalPositiveInt(body.category_id, "category_id");
  if (categoryRes.error) return { error: categoryRes.error };

  let priority = "medium";
  if (body.priority !== undefined && body.priority !== null && body.priority !== "") {
    if (typeof body.priority !== "string") {
      return { error: "priority must be low, medium, or high" };
    }
    const normalized = body.priority.trim().toLowerCase();
    if (!VALID_PRIORITIES.has(normalized)) {
      return { error: "priority must be low, medium, or high" };
    }
    priority = normalized;
  }

  return {
    data: {
      title,
      description,
      user_id: userRes.value,
      category_id: categoryRes.value,
      priority,
    },
  };
}

function validateAssignTicket(ticketIdRaw, supportIdRaw) {
  const ticketRes = parsePositiveInt(ticketIdRaw, "ticket_id");
  if (ticketRes.error) return { error: ticketRes.error };

  const supportRes = parsePositiveInt(supportIdRaw, "support_id");
  if (supportRes.error) return { error: supportRes.error };

  return {
    data: {
      ticket_id: ticketRes.value,
      support_id: supportRes.value,
    },
  };
}

function validateTicketId(ticketIdRaw) {
  const res = parsePositiveInt(ticketIdRaw, "ticket_id");
  if (res.error) return { error: res.error };
  return { data: { ticket_id: res.value } };
}

function validateComment(ticketIdRaw, body = {}) {
  const ticketRes = parsePositiveInt(ticketIdRaw, "ticket_id");
  if (ticketRes.error) return { error: ticketRes.error };

  const userRes = parsePositiveInt(body.commented_by, "commented_by");
  if (userRes.error) return { error: userRes.error };

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return { error: "message is required" };
  }

  return {
    data: {
      ticket_id: ticketRes.value,
      commented_by: userRes.value,
      message,
    },
  };
}

function validateListFilters(query = {}) {
  let status = null;
  if (query.status !== undefined && query.status !== "") {
    if (typeof query.status !== "string" || !VALID_STATUSES.has(query.status.trim().toLowerCase())) {
      return { error: "status must be open, in-progress, or closed" };
    }
    status = query.status.trim().toLowerCase();
  }

  let priority = null;
  if (query.priority !== undefined && query.priority !== "") {
    if (typeof query.priority !== "string" || !VALID_PRIORITIES.has(query.priority.trim().toLowerCase())) {
      return { error: "priority must be low, medium, or high" };
    }
    priority = query.priority.trim().toLowerCase();
  }

  const assignedRes = parseOptionalPositiveInt(query.assigned_to, "assigned_to");
  if (assignedRes.error) return { error: assignedRes.error };

  return {
    data: {
      status,
      priority,
      assigned_to: assignedRes.value,
    },
  };
}

function mapDbError(err) {
  const msg = err && typeof err.sqlMessage === "string" ? err.sqlMessage : err?.message || "";

  if (err && err.sqlState === "45000") {
    if (msg.startsWith("BAD_REQUEST:")) {
      return { status: 400, error: msg.replace(/^BAD_REQUEST:\s*/, "") };
    }
    if (msg.startsWith("NOT_FOUND:")) {
      return { status: 404, error: msg.replace(/^NOT_FOUND:\s*/, "") };
    }
    if (msg.startsWith("CONFLICT:")) {
      return { status: 409, error: msg.replace(/^CONFLICT:\s*/, "") };
    }
    return { status: 400, error: msg || "Invalid request" };
  }

  if (err && err.code === "ER_NO_REFERENCED_ROW_2") {
    return { status: 404, error: "Referenced user or category does not exist" };
  }

  if (err && err.code === "ER_DUP_ENTRY") {
    return { status: 409, error: "Duplicate record" };
  }

  return { status: 500, error: "Internal server error" };
}

module.exports = {
  VALID_STATUSES,
  VALID_PRIORITIES,
  parsePositiveInt,
  parseOptionalPositiveInt,
  validateCreateTicket,
  validateAssignTicket,
  validateTicketId,
  validateComment,
  validateListFilters,
  mapDbError,
};
