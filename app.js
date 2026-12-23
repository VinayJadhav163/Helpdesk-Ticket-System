const express = require("express");
const cors = require("cors");
require("dotenv").config();

const ticketRoutes = require("./routes/ticketRoutes");
const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.send("Helpdesk Ticket Management System API Running...");
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "helpdesk-ticket-system" });
});

app.use("/api/tickets", ticketRoutes);

// 404 handler for unknown routes
app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Malformed JSON / unexpected error handler
app.use((err, _req, res, _next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON payload" });
  }
  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
