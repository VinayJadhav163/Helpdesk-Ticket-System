-- =============================================
-- Helpdesk Ticket Management Stored Procedures
-- =============================================
-- Error convention (SIGNAL SQLSTATE '45000'):
--   BAD_REQUEST: <msg> -> HTTP 400
--   NOT_FOUND:   <msg> -> HTTP 404
--   CONFLICT:    <msg> -> HTTP 409

USE helpdesk_db;

DROP PROCEDURE IF EXISTS CreateTicket;
DROP PROCEDURE IF EXISTS GetOpenTickets;
DROP PROCEDURE IF EXISTS ListTickets;
DROP PROCEDURE IF EXISTS GetTicketById;
DROP PROCEDURE IF EXISTS AssignTicket;
DROP PROCEDURE IF EXISTS CloseTicket;
DROP PROCEDURE IF EXISTS ReopenTicket;
DROP PROCEDURE IF EXISTS AddTicketComment;
DROP PROCEDURE IF EXISTS GetTicketComments;
DROP PROCEDURE IF EXISTS GetTicketStats;

DELIMITER //

CREATE PROCEDURE CreateTicket(
    IN p_title VARCHAR(255),
    IN p_description TEXT,
    IN p_user_id INT,
    IN p_category_id INT,
    IN p_priority VARCHAR(10)
)
BEGIN
    DECLARE v_priority VARCHAR(10);
    DECLARE v_ticket_id INT;

    IF p_title IS NULL OR CHAR_LENGTH(TRIM(p_title)) = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'BAD_REQUEST: Ticket title is required';
    END IF;

    IF p_description IS NULL OR CHAR_LENGTH(TRIM(p_description)) = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'BAD_REQUEST: Ticket description is required';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM users WHERE id = p_user_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'NOT_FOUND: User does not exist';
    END IF;

    IF p_category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM categories WHERE id = p_category_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'NOT_FOUND: Category does not exist';
    END IF;

    SET v_priority = LOWER(COALESCE(NULLIF(TRIM(p_priority), ''), 'medium'));
    IF v_priority NOT IN ('low', 'medium', 'high') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'BAD_REQUEST: Priority must be low, medium, or high';
    END IF;

    INSERT INTO tickets (title, description, user_id, category_id, priority)
    VALUES (TRIM(p_title), TRIM(p_description), p_user_id, p_category_id, v_priority);

    SET v_ticket_id = LAST_INSERT_ID();

    SELECT t.id, t.title, t.description, t.status, t.priority,
           t.user_id, u.name AS created_by,
           t.assigned_to, s.name AS assigned_to_name,
           t.category_id, c.name AS category_name,
           t.created_at, t.updated_at
    FROM tickets t
    JOIN users u ON t.user_id = u.id
    LEFT JOIN users s ON t.assigned_to = s.id
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE t.id = v_ticket_id;
END //


CREATE PROCEDURE GetOpenTickets()
BEGIN
    SELECT t.id, t.title, t.description, t.status, t.priority,
           t.user_id, u.name AS created_by,
           t.assigned_to, s.name AS assigned_to_name,
           t.category_id, c.name AS category_name,
           t.created_at, t.updated_at
    FROM tickets t
    JOIN users u ON t.user_id = u.id
    LEFT JOIN users s ON t.assigned_to = s.id
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE t.status = 'open'
    ORDER BY FIELD(t.priority, 'high', 'medium', 'low'), t.created_at DESC;
END //


CREATE PROCEDURE ListTickets(
    IN p_status VARCHAR(20),
    IN p_priority VARCHAR(10),
    IN p_assigned_to INT
)
BEGIN
    SELECT t.id, t.title, t.description, t.status, t.priority,
           t.user_id, u.name AS created_by,
           t.assigned_to, s.name AS assigned_to_name,
           t.category_id, c.name AS category_name,
           t.created_at, t.updated_at
    FROM tickets t
    JOIN users u ON t.user_id = u.id
    LEFT JOIN users s ON t.assigned_to = s.id
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE (p_status IS NULL OR t.status = p_status)
      AND (p_priority IS NULL OR t.priority = p_priority)
      AND (p_assigned_to IS NULL OR t.assigned_to = p_assigned_to)
    ORDER BY FIELD(t.priority, 'high', 'medium', 'low'), t.created_at DESC;
END //


CREATE PROCEDURE GetTicketById(
    IN p_ticket_id INT
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM tickets WHERE id = p_ticket_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'NOT_FOUND: Ticket not found';
    END IF;

    SELECT t.id, t.title, t.description, t.status, t.priority,
           t.user_id, u.name AS created_by,
           t.assigned_to, s.name AS assigned_to_name,
           t.category_id, c.name AS category_name,
           t.created_at, t.updated_at
    FROM tickets t
    JOIN users u ON t.user_id = u.id
    LEFT JOIN users s ON t.assigned_to = s.id
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE t.id = p_ticket_id;
END //


CREATE PROCEDURE AssignTicket(
    IN p_ticket_id INT,
    IN p_support_id INT
)
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE v_role VARCHAR(20);

    SELECT status INTO v_status FROM tickets WHERE id = p_ticket_id;
    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'NOT_FOUND: Ticket not found';
    END IF;

    IF v_status = 'closed' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'CONFLICT: Cannot assign a closed ticket; reopen it first';
    END IF;

    SELECT role INTO v_role FROM users WHERE id = p_support_id;
    IF v_role IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'NOT_FOUND: Support user not found';
    END IF;

    IF v_role NOT IN ('support', 'admin') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'BAD_REQUEST: Tickets can only be assigned to support or admin users';
    END IF;

    UPDATE tickets
    SET assigned_to = p_support_id,
        status = 'in-progress'
    WHERE id = p_ticket_id;

    CALL GetTicketById(p_ticket_id);
END //


CREATE PROCEDURE CloseTicket(
    IN p_ticket_id INT
)
BEGIN
    DECLARE v_status VARCHAR(20);

    SELECT status INTO v_status FROM tickets WHERE id = p_ticket_id;
    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'NOT_FOUND: Ticket not found';
    END IF;

    IF v_status = 'closed' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'CONFLICT: Ticket is already closed';
    END IF;

    UPDATE tickets
    SET status = 'closed'
    WHERE id = p_ticket_id;

    CALL GetTicketById(p_ticket_id);
END //


CREATE PROCEDURE ReopenTicket(
    IN p_ticket_id INT
)
BEGIN
    DECLARE v_status VARCHAR(20);

    SELECT status INTO v_status FROM tickets WHERE id = p_ticket_id;
    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'NOT_FOUND: Ticket not found';
    END IF;

    IF v_status <> 'closed' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'CONFLICT: Only closed tickets can be reopened';
    END IF;

    UPDATE tickets
    SET status = 'open'
    WHERE id = p_ticket_id;

    CALL GetTicketById(p_ticket_id);
END //


CREATE PROCEDURE AddTicketComment(
    IN p_ticket_id INT,
    IN p_commented_by INT,
    IN p_message TEXT
)
BEGIN
    DECLARE v_comment_id INT;

    IF p_message IS NULL OR CHAR_LENGTH(TRIM(p_message)) = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'BAD_REQUEST: Comment message is required';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM tickets WHERE id = p_ticket_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'NOT_FOUND: Ticket not found';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM users WHERE id = p_commented_by) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'NOT_FOUND: Commenting user not found';
    END IF;

    INSERT INTO comments (ticket_id, message, commented_by)
    VALUES (p_ticket_id, TRIM(p_message), p_commented_by);

    SET v_comment_id = LAST_INSERT_ID();

    SELECT cm.id, cm.ticket_id, cm.message,
           cm.commented_by, u.name AS author_name, u.role AS author_role,
           cm.created_at
    FROM comments cm
    JOIN users u ON cm.commented_by = u.id
    WHERE cm.id = v_comment_id;
END //


CREATE PROCEDURE GetTicketComments(
    IN p_ticket_id INT
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM tickets WHERE id = p_ticket_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'NOT_FOUND: Ticket not found';
    END IF;

    SELECT cm.id, cm.ticket_id, cm.message,
           cm.commented_by, u.name AS author_name, u.role AS author_role,
           cm.created_at
    FROM comments cm
    JOIN users u ON cm.commented_by = u.id
    WHERE cm.ticket_id = p_ticket_id
    ORDER BY cm.created_at ASC, cm.id ASC;
END //


CREATE PROCEDURE GetTicketStats()
BEGIN
    SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open_count,
        SUM(CASE WHEN status = 'in-progress' THEN 1 ELSE 0 END) AS in_progress_count,
        SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) AS closed_count,
        SUM(CASE WHEN priority = 'high' AND status <> 'closed' THEN 1 ELSE 0 END) AS active_high_priority
    FROM tickets;
END //

DELIMITER ;
