const ticketModel = require("../models/ticketModel");
const {
  validateCreateTicket,
  validateAssignTicket,
  validateTicketId,
  validateComment,
  validateListFilters,
  mapDbError,
} = require("../utils/validators");

function handleError(res, err) {
  const mapped = mapDbError(err);
  if (mapped.status >= 500) {
    console.error(err);
  }
  return res.status(mapped.status).json({ error: mapped.error });
}

exports.createTicket = async (req, res) => {
  const { error, data } = validateCreateTicket(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const ticket = await ticketModel.createTicket(
      data.title,
      data.description,
      data.user_id,
      data.category_id,
      data.priority
    );
    return res.status(201).json({
      message: "Ticket created successfully",
      ticket,
    });
  } catch (err) {
    return handleError(res, err);
  }
};

exports.getOpenTickets = async (_req, res) => {
  try {
    const tickets = await ticketModel.getOpenTickets();
    return res.json(tickets);
  } catch (err) {
    return handleError(res, err);
  }
};

exports.listTickets = async (req, res) => {
  const { error, data } = validateListFilters(req.query);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const tickets = await ticketModel.listTickets(
      data.status,
      data.priority,
      data.assigned_to
    );
    return res.json(tickets);
  } catch (err) {
    return handleError(res, err);
  }
};

exports.getTicketById = async (req, res) => {
  const { error, data } = validateTicketId(req.params.id);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const ticket = await ticketModel.getTicketById(data.ticket_id);
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    return res.json(ticket);
  } catch (err) {
    return handleError(res, err);
  }
};

exports.assignTicket = async (req, res) => {
  const rawTicketId = req.params.id ?? req.body?.ticket_id;
  const { error, data } = validateAssignTicket(rawTicketId, req.body?.support_id);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const ticket = await ticketModel.assignTicket(data.ticket_id, data.support_id);
    return res.json({
      message: "Ticket assigned successfully",
      ticket,
    });
  } catch (err) {
    return handleError(res, err);
  }
};

exports.closeTicket = async (req, res) => {
  const rawTicketId = req.params.id ?? req.body?.ticket_id;
  const { error, data } = validateTicketId(rawTicketId);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const ticket = await ticketModel.closeTicket(data.ticket_id);
    return res.json({
      message: "Ticket closed successfully",
      ticket,
    });
  } catch (err) {
    return handleError(res, err);
  }
};

exports.reopenTicket = async (req, res) => {
  const { error, data } = validateTicketId(req.params.id);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const ticket = await ticketModel.reopenTicket(data.ticket_id);
    return res.json({
      message: "Ticket reopened successfully",
      ticket,
    });
  } catch (err) {
    return handleError(res, err);
  }
};

exports.addComment = async (req, res) => {
  const { error, data } = validateComment(req.params.id, req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const comment = await ticketModel.addComment(
      data.ticket_id,
      data.commented_by,
      data.message
    );
    return res.status(201).json({
      message: "Comment added successfully",
      comment,
    });
  } catch (err) {
    return handleError(res, err);
  }
};

exports.getComments = async (req, res) => {
  const { error, data } = validateTicketId(req.params.id);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const comments = await ticketModel.getComments(data.ticket_id);
    return res.json(comments);
  } catch (err) {
    return handleError(res, err);
  }
};

exports.getStats = async (_req, res) => {
  try {
    const stats = await ticketModel.getStats();
    return res.json(stats);
  } catch (err) {
    return handleError(res, err);
  }
};
