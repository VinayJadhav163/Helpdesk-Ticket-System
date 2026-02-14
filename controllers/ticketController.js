const ticketModel = require("../models/ticketModel");


exports.createTicket = async (req, res) => {
  try {
    const { title, description, user_id, category_id } = req.body;

    await ticketModel.createTicket(title, description, user_id, category_id);

    res.json({ message: "Ticket created successfully" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};


exports.getOpenTickets = async (req, res) => {
  try {
    const tickets = await ticketModel.getOpenTickets();

    res.json(tickets);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch tickets" });
  }
};


exports.assignTicket = async (req, res) => {
  try {
    const { ticket_id, support_id } = req.body;

    await ticketModel.assignTicket(ticket_id, support_id);

    res.json({ message: "Ticket assigned successfully" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};



exports.closeTicket = async (req, res) => {
  try {
    const { ticket_id } = req.body;

    await ticketModel.closeTicket(ticket_id);

    res.json({ message: "Ticket closed successfully" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
