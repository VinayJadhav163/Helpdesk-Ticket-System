const express = require("express");
const router = express.Router();

const ticketController = require("../controllers/ticketController");

// Legacy routes (kept backward-compatible with React client)
router.post("/create", ticketController.createTicket);
router.get("/open", ticketController.getOpenTickets);
router.put("/assign", ticketController.assignTicket);
router.put("/close", ticketController.closeTicket);

// Dashboard stats (must be defined before /:id)
router.get("/stats", ticketController.getStats);

// RESTful ticket lifecycle routes
router.get("/", ticketController.listTickets);
router.post("/", ticketController.createTicket);
router.get("/:id", ticketController.getTicketById);
router.patch("/:id/assign", ticketController.assignTicket);
router.patch("/:id/close", ticketController.closeTicket);
router.patch("/:id/reopen", ticketController.reopenTicket);

// Ticket comments
router.get("/:id/comments", ticketController.getComments);
router.post("/:id/comments", ticketController.addComment);

module.exports = router;
