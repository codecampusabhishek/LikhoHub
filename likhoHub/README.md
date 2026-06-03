# LikhoHub — MySQL Setup Guide

## Requirements
- XAMPP (Apache + MySQL + PHP 7.4+)

---

## Setup in 4 Steps

### Step 1 — Copy files
Paste the `likkohub/` folder into your XAMPP htdocs:
```
Windows : C:\xampp\htdocs\likkohub\
Linux   : /opt/lampp/htdocs/likkohub/
macOS   : /Applications/XAMPP/htdocs/likkohub/
```

### Step 2 — Start XAMPP
Open XAMPP Control Panel → Start **Apache** and **MySQL**.

### Step 3 — Import Database
1. Go to → http://localhost/phpmyadmin
2. Click **Import** tab (top menu)
3. Choose file → select `database.sql` from this folder
4. Click **Go**

That's it — database + tables + demo posts are ready.

### Step 4 — Open the site
http://localhost/likkohub/

---

## File Structure
```
likkohub/
├── index.html          ← Full frontend (your exact LikhoHub design)
├── database.sql        ← Import this in phpMyAdmin
└── php/
    ├── config.php      ← DB connection (edit user/pass here if needed)
    ├── auth.php        ← Register / Login / Logout / Session check
    └── posts.php       ← Posts, Likes, Comments, Profile data
```

---

## Default DB credentials (XAMPP default)
```php
DB_HOST = localhost
DB_USER = root
DB_PASS = (empty)
DB_NAME = likkohub
```
If your XAMPP has a different MySQL password, edit `php/config.php`.

---

## What changed vs the old version
| Before (localStorage) | Now (MySQL) |
|----------------------|-------------|
| Data lost on browser clear | Data saved permanently in MySQL |
| Only works on one device | Works from any device/browser |
| No real auth security | Bcrypt-hashed passwords |
| localStorage likes/posts | Real relational DB with foreign keys |
| EmailJS dependency | No external dependencies |
