-- ================================================
--  LikhoHub — MySQL Database Schema
--  Run this in phpMyAdmin → SQL tab
-- ================================================

CREATE DATABASE IF NOT EXISTS likkohub
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE likkohub;

-- ── USERS ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  pass_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ── POSTS ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  content LONGTEXT NOT NULL,
  category VARCHAR(60) DEFAULT 'General',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── LIKES ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS likes (
  id       INT AUTO_INCREMENT PRIMARY KEY,
  user_id  INT NOT NULL,
  post_id  INT NOT NULL,
  UNIQUE KEY uniq_like (user_id, post_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

-- ── COMMENTS ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS comments (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  post_id    INT           NOT NULL,
  user_id    INT           NOT NULL,
  content    TEXT          NOT NULL,
  created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id)  ON DELETE CASCADE
);

-- ── SEED POSTS (demo data) ────────────────────────
-- These are inserted under a demo user (id=1).
-- They will be added only if posts table is empty.

-- Demo user (password: demo1234)
INSERT IGNORE INTO users (id, name, email, pass_hash) VALUES
(1, 'LikhoHub Team', 'demo@likkohub.com',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

INSERT INTO posts (user_id, title, content, category) 
SELECT 1, 'The Art of Slow Mornings', 
'Waking up early and dedicating those first quiet hours entirely to yourself — that is the magic of a slow morning.\n\nWhen the world is still asleep, sitting with a warm cup of tea, writing in a journal, or simply gazing out the window — all of this gives you an inner peace that carries you through the entire day.\n\nStop glamourising busyness. The greatest treasure in life is time — and slow mornings do not waste it, they invest it wisely.',
'Lifestyle'
WHERE NOT EXISTS (SELECT 1 FROM posts LIMIT 1);

INSERT INTO posts (user_id, title, content, category)
SELECT 1, 'Why I Left My Six-Figure Job to Travel',
'People could not understand — "You gave up such a good job?"\n\nBut after five years in corporate life, I was exhausted on the inside. Every day felt the same: same cubicle, same spreadsheets.\n\nSo one day I resigned, packed a backpack, and headed to Europe. Eighteen months, fourteen countries later — I came back. I had less money, but felt full on the inside. No regrets whatsoever.',
'Travel'
WHERE NOT EXISTS (SELECT 1 FROM posts WHERE id > 1 LIMIT 1);

INSERT INTO posts (user_id, title, content, category)
SELECT 1, 'Mastering JavaScript Promises in 2025',
'If you write JavaScript and are still afraid of async code — this post is for you.\n\nPromises changed the game. async/await made it readable. But mistakes still happen:\n\n1. Using sequential await when you should run tasks in parallel\n2. Uncaught promise rejections\n3. Placing try/catch in the wrong spot\n\nSolution: Use Promise.all() for parallel work, apply top-level await carefully, and ensure proper error handling in every function.',
'Technology'
WHERE NOT EXISTS (SELECT 1 FROM posts WHERE id > 2 LIMIT 1);

INSERT INTO posts (user_id, title, content, category)
SELECT 1, '5 Budget Hacks That Changed My Financial Life',
'I used to wonder every month — "Where does all the money go?"\n\nThen I adopted the 50-30-20 rule:\n50% for needs, 30% for wants, 20% for savings.\n\nAnd these 5 habits transformed everything:\n1. Make coffee at home (saves ₹8,000 per month!)\n2. Audit your OTT subscriptions\n3. Plan weekly groceries in advance\n4. Avoid EMIs whenever possible\n5. Start a SIP — even ₹500 is a great beginning',
'Finance'
WHERE NOT EXISTS (SELECT 1 FROM posts WHERE id > 3 LIMIT 1);

INSERT INTO posts (user_id, title, content, category)
SELECT 1, 'Homemade Biryani: My Grandmother''s Recipe',
'Restaurant biryani has its charm — but nothing compares to what my grandmother made.\n\nHer secret? Patience.\n\nThe rice would soak for 30 minutes beforehand. The meat would marinate in yoghurt and spices for two full hours. And cooking on dum — with the lid sealed shut throughout.\n\nSpices: cardamom, cloves, cinnamon, and kewra water. That is all.\n\nWhen that fragrance would drift through the house — it felt like the finest meal in the world.',
'Food'
WHERE NOT EXISTS (SELECT 1 FROM posts WHERE id > 4 LIMIT 1);

INSERT INTO posts (user_id, title, content, category)
SELECT 1, 'How Running Transformed My Mental Health',
'I used to think running was only for weight loss. I was completely wrong.\n\nDuring my worst days of anxiety, my doctor said: "Run for 20 minutes every day."\n\nThe first week I barely managed 10 minutes. I would get winded quickly. But the calm that followed every run — it was more powerful than any medication.\n\nThree months later I was running 5K — and my anxiety had dropped by 60%.\n\nYour body was made to move. Let it.',
'Health'
WHERE NOT EXISTS (SELECT 1 FROM posts WHERE id > 5 LIMIT 1);
