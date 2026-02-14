const express = require("express");
const cors = require("cors");
require("dotenv").config();

const ticketRoutes = require("./routes/ticketRoutes");
const app = express();


app.use(cors());
app.use(express.json());


app.use("/api/tickets", ticketRoutes);


app.get("/", (req, res) => {
  res.send("Helpdesk Ticket Management System API Running...");
});


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
