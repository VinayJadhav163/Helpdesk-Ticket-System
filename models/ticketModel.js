const db = require("../config/db");

// Create Ticket
exports.createTicket = async (title, description, userId, categoryId) => {
  const [rows] = await db.query(
    "CALL CreateTicket(?, ?, ?, ?)",
    [title, description, userId, categoryId]
  );
  return rows;
};

// Get Open Tickets
exports.getOpenTickets = async () => {
  const [rows] = await db.query("CALL GetOpenTickets()");
  return rows[0]; // important for stored procedure
};

// Assign Ticket
exports.assignTicket = async (ticketId, supportId) => {
  const [rows] = await db.query(
    "CALL AssignTicket(?, ?)",
    [ticketId, supportId]
  );
  return rows;
};

// Close Ticket
exports.closeTicket = async (ticketId) => {
  const [rows] = await db.query(
    "CALL CloseTicket(?)",
    [ticketId]
  );
  return rows;
};
