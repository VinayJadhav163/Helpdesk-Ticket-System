import React, { useEffect, useState } from "react";
import axios from "axios";
import TicketForm from "./components/TicketForm";
import TicketList from "./components/TicketList";
import Footer from "./components/Footer";
import "./App.css";

function App() {
  const [tickets, setTickets] = useState([]);

  const fetchTickets = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5000/api/tickets/open"
      );
      setTickets(response.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  return (
    <div className="container">
      <h1>Helpdesk Ticket Management System</h1>
      <TicketForm fetchTickets={fetchTickets} />
      <TicketList tickets={tickets} fetchTickets={fetchTickets} />
      <Footer />
    </div>
  );
}

export default App;
