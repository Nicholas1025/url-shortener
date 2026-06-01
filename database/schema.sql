CREATE DATABASE IF NOT EXISTS url_shortener
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE url_shortener;

CREATE TABLE IF NOT EXISTS urls (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  short_code   VARCHAR(10)  NOT NULL UNIQUE,
  original_url TEXT         NOT NULL,
  created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  click_count  INT          DEFAULT 0
);
