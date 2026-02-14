import React, { useState } from "react";
import axios from "axios";

function TicketForm({ fetchTickets }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [userId, setUserId] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(
        "http://localhost:5000/api/tickets/create",
        {
          title: title,
          description: description,
          user_id: userId,
        }
      );

      alert(response.data.message);

      fetchTickets(); 
      setTitle("");
      setDescription("");
      setUserId("");
    } catch (error) {
      console.error(error);
      alert("Error creating ticket");
    }
  };

  return (
    <div>
      <h2>Create Ticket</h2>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <br /><br />

        <textarea
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        <br /><br />

        <input
          type="number"
          placeholder="User ID"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          min="1"
          required
        />

        <br /><br />

        <button type="submit">Create Ticket</button>
      </form>
    </div>
  );
}

export default TicketForm;
