const express = require("express");
const router = express.Router();

const ticketController = require("../controllers/ticketController");



// Create Ticket
router.post("/create", ticketController.createTicket);

// Get all open tickets
router.get("/open", ticketController.getOpenTickets);

// Assign ticket
router.put("/assign", ticketController.assignTicket);

// Close ticket
router.put("/close", ticketController.closeTicket);


module.exports = router;
