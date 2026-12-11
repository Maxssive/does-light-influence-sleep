-- Schema for "Does Light Influence Sleep?" Capstone Project
-- Database: light_sleep_capstone

CREATE DATABASE IF NOT EXISTS light_sleep_capstone
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE light_sleep_capstone;

-- Waitlist signups for survey launch notifications
CREATE TABLE IF NOT EXISTS waitlist_signups (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  is_gallaudet_student TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_waitlist_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Draft survey feedback (anonymous, no personal info)
CREATE TABLE IF NOT EXISTS draft_feedback (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  was_confusing ENUM('yes', 'no', 'not_sure') NOT NULL,
  confusing_details TEXT NULL,
  draft_length TINYINT UNSIGNED NOT NULL,
  extra_habits TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT chk_draft_length CHECK (draft_length BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
