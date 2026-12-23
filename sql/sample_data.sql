USE helpdesk_db;

-- ======================
-- USERS (idempotent via unique email)
-- ======================
INSERT IGNORE INTO users (name, email, role) VALUES
('Vinay User', 'user@test.com', 'user'),
('Support Agent 1', 'support1@test.com', 'support'),
('Support Agent 2', 'support2@test.com', 'support'),
('Admin User', 'admin@test.com', 'admin');

-- ======================
-- CATEGORIES (idempotent via unique name)
-- ======================
INSERT IGNORE INTO categories (name) VALUES
('Software'),
('Hardware'),
('Network'),
('Account');

-- ======================
-- TICKETS (seed only when table is empty)
-- ======================
INSERT INTO tickets (title, description, user_id, category_id, priority)
SELECT 'System not starting', 'Laptop fails to boot', u.id, c.id, 'high'
FROM users u
JOIN categories c ON c.name = 'Hardware'
WHERE u.email = 'user@test.com'
  AND NOT EXISTS (SELECT 1 FROM tickets LIMIT 1);

INSERT INTO tickets (title, description, user_id, category_id, priority)
SELECT 'Email not working', 'Unable to send mails', u.id, c.id, 'medium'
FROM users u
JOIN categories c ON c.name = 'Account'
WHERE u.email = 'user@test.com'
  AND (SELECT COUNT(*) FROM tickets) = 1;

INSERT INTO tickets (title, description, user_id, category_id, priority)
SELECT 'Slow internet', 'Network speed very slow', u.id, c.id, 'low'
FROM users u
JOIN categories c ON c.name = 'Network'
WHERE u.email = 'user@test.com'
  AND (SELECT COUNT(*) FROM tickets) = 2;

-- ======================
-- COMMENTS (seed only when table is empty)
-- ======================
INSERT INTO comments (ticket_id, message, commented_by)
SELECT t.id, 'Checking the issue', u.id
FROM tickets t
JOIN users u ON u.email = 'support1@test.com'
WHERE t.title = 'System not starting'
  AND NOT EXISTS (SELECT 1 FROM comments LIMIT 1);

INSERT INTO comments (ticket_id, message, commented_by)
SELECT t.id, 'Reset your password and try again', u.id
FROM tickets t
JOIN users u ON u.email = 'support1@test.com'
WHERE t.title = 'Email not working'
  AND (SELECT COUNT(*) FROM comments) = 1;
