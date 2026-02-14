USE helpdesk_db;

DELIMITER //


CREATE PROCEDURE CreateTicket(
    IN p_title VARCHAR(255),
    IN p_description TEXT,
    IN p_user_id INT,
    IN p_category_id INT
)
BEGIN
    INSERT INTO tickets(title, description, user_id, category_id)
    VALUES(p_title, p_description, p_user_id, p_category_id);
END //


CREATE PROCEDURE GetOpenTickets()
BEGIN
    SELECT t.id, t.title, t.status, t.priority,
           u.name AS created_by
    FROM tickets t
    JOIN users u ON t.user_id = u.id
    WHERE t.status = 'open';
END //


CREATE PROCEDURE AssignTicket(
    IN p_ticket_id INT,
    IN p_support_id INT
)
BEGIN
    UPDATE tickets
    SET assigned_to = p_support_id,
        status = 'in-progress'
    WHERE id = p_ticket_id;
END //


CREATE PROCEDURE CloseTicket(
    IN p_ticket_id INT
)
BEGIN
    UPDATE tickets
    SET status = 'closed'
    WHERE id = p_ticket_id;
END //

DELIMITER ;

