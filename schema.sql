CREATE DATABASE IF NOT EXISTS campus_event_hub
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campus_event_hub;

DROP TABLE IF EXISTS rsvps;
DROP TABLE IF EXISTS events;

CREATE TABLE events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    category VARCHAR(40) NOT NULL,
    event_date VARCHAR(40) NOT NULL,
    location VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    base_count INT NOT NULL DEFAULT 0
);

CREATE TABLE rsvps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    student_id VARCHAR(20) NOT NULL,
    student_name VARCHAR(100) NOT NULL,
    student_email VARCHAR(120) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rsvps_event
        FOREIGN KEY (event_id) REFERENCES events(id)
        ON DELETE CASCADE,
    CONSTRAINT uq_event_student UNIQUE (event_id, student_id)
);

INSERT INTO events (title, category, event_date, location, description, base_count) VALUES
('Full-Stack Node.js Masterclass', 'Workshop', 'Oct 12, 2026', 'Engineering Hall 204', 'Learn how to build scalable REST APIs using Express and MongoDB.', 34),
('Robotics Club Weekly Build', 'Club', 'Oct 14, 2026', 'Innovation Lab B', 'Working on autonomous navigation routines for our upcoming regional competition.', 18),
('Git & GitHub Essentials', 'Workshop', 'Oct 18, 2026', 'Computer Lab 102', 'Hands-on session covering branching, pull requests, and portfolio hosting.', 22),
('Japanese Conversation Circle', 'Club', 'Oct 20, 2026', 'Student Center Room 3', 'Casual practice for hiragana, katakana, and everyday campus phrases.', 15);
