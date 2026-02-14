USE helpdesk_db;

-- ======================
-- USERS
-- ======================
INSERT INTO users (name, email, role) VALUES
('Vinay User', 'user@test.com', 'user'),
('Support Agent 1', 'support1@test.com', 'support'),
('Support Agent 2', 'support2@test.com', 'support'),
('Admin User', 'admin@test.com', 'admin');


-- ======================
-- CATEGORIES
-- ======================
INSERT INTO categories (name) VALUES
('Software'),
('Hardware'),
('Network'),
('Account');


-- ======================
-- TICKETS
-- ======================
INSERT INTO tickets (title, description, user_id, category_id, priority)
VALUES
('System not starting', 'Laptop fails to boot', 1, 2, 'high'),
('Email not working', 'Unable to send mails', 1, 4, 'medium'),
('Slow internet', 'Network speed very slow', 1, 3, 'low');


-- ======================
-- COMMENTS
-- ======================
INSERT INTO comments (ticket_id, message, commented_by) VALUES
(1, 'Checking the issue', 2),
(2, 'Reset your password and try again', 2);




