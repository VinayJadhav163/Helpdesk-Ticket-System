import React from "react";
import axios from "axios";

function TicketList({ tickets, fetchTickets }) {

  const closeTicket = async (id) => {
    try {
      await axios.put("http://localhost:5000/api/tickets/close", {
        ticket_id: id,
      });

      alert("Ticket Closed Successfully");
      fetchTickets(); // refresh list
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="ticket-container">
  <h2>Open Tickets</h2>

  {tickets.length === 0 ? (
    <p style={{ textAlign: "center" }}>No open tickets 🎉</p>
  ) : (
    tickets.map((ticket) => (
      <div key={ticket.id} className="ticket-card">
        <h3>{ticket.title}</h3>
        <p>{ticket.description}</p>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="status-badge">{ticket.status}</span>

          <button
            className="close-btn"
            onClick={() => closeTicket(ticket.id)}
          >
            Close
          </button>
        </div>
      </div>
    ))
  )}
</div>

  );
}

export default TicketList;
