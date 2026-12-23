const db = require("../config/db");

// Create Ticket
exports.createTicket = async (title, description, userId, categoryId = null, priority = "medium") => {
  const [rows] = await db.query(
    "CALL CreateTicket(?, ?, ?, ?, ?)",
    [title, description, userId, categoryId, priority]
  );
  return rows[0]?.[0] || null;
};

// Get Open Tickets
exports.getOpenTickets = async () => {
  const [rows] = await db.query("CALL GetOpenTickets()");
  return rows[0] || [];
};

// List Tickets with optional filters
exports.listTickets = async (status = null, priority = null, assignedTo = null) => {
  const [rows] = await db.query(
    "CALL ListTickets(?, ?, ?)",
    [status, priority, assignedTo]
  );
  return rows[0] || [];
};

// Get Ticket by ID
exports.getTicketById = async (ticketId) => {
  const [rows] = await db.query("CALL GetTicketById(?)", [ticketId]);
  return rows[0]?.[0] || null;
};

// Assign Ticket
exports.assignTicket = async (ticketId, supportId) => {
  const [rows] = await db.query(
    "CALL AssignTicket(?, ?)",
    [ticketId, supportId]
  );
  return rows[0]?.[0] || null;
};

// Close Ticket
exports.closeTicket = async (ticketId) => {
  const [rows] = await db.query("CALL CloseTicket(?)", [ticketId]);
  return rows[0]?.[0] || null;
};

// Reopen Ticket
exports.reopenTicket = async (ticketId) => {
  const [rows] = await db.query("CALL ReopenTicket(?)", [ticketId]);
  return rows[0]?.[0] || null;
};

// Add Comment
exports.addComment = async (ticketId, commentedBy, message) => {
  const [rows] = await db.query(
    "CALL AddTicketComment(?, ?, ?)",
    [ticketId, commentedBy, message]
  );
  return rows[0]?.[0] || null;
};

// Get Comments
exports.getComments = async (ticketId) => {
  const [rows] = await db.query("CALL GetTicketComments(?)", [ticketId]);
  return rows[0] || [];
};

// Ticket Stats
exports.getStats = async () => {
  const [rows] = await db.query("CALL GetTicketStats()");
  return rows[0]?.[0] || {
    total: 0,
    open_count: 0,
    in_progress_count: 0,
    closed_count: 0,
    active_high_priority: 0,
  };
};
