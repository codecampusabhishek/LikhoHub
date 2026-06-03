<?php
// php/auth.php  — handles: register | login | logout | me
require __DIR__.'/config.php';

$action = $_POST['action'] ?? $_GET['action'] ?? '';

switch ($action) {

    // ── REGISTER ──────────────────────────────────
    case 'register':
        $name  = trim($_POST['name']  ?? '');
        $email = trim($_POST['email'] ?? '');
        $pass  = $_POST['pass'] ?? '';

        if (mb_strlen($name) < 2)            fail('Name must be at least 2 characters.');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Invalid email address.');
        if (mb_strlen($pass) < 6)            fail('Password must be at least 6 characters.');

        $pdo = db();
        $chk = $pdo->prepare('SELECT id FROM users WHERE email = ?');
        $chk->execute([$email]);
        if ($chk->fetch()) fail('This email is already registered.');

        $hash = password_hash($pass, PASSWORD_BCRYPT);
        $ins  = $pdo->prepare('INSERT INTO users (name,email,pass_hash) VALUES (?,?,?)');
        $ins->execute([$name, $email, $hash]);
        $uid  = (int)$pdo->lastInsertId();

        $user = ['id' => $uid, 'name' => $name, 'email' => $email];
        $_SESSION['user'] = $user;
        ok(['user' => $user]);

    // ── LOGIN ──────────────────────────────────────
    case 'login':
        $email = trim($_POST['email'] ?? '');
        $pass  = $_POST['pass'] ?? '';

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Invalid email address.');
        if (!$pass) fail('Password is required.');

        $stmt = db()->prepare('SELECT id,name,email,pass_hash FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $row  = $stmt->fetch();

        if (!$row || !password_verify($pass, $row['pass_hash'])) fail('Incorrect email or password.');

        $user = ['id' => (int)$row['id'], 'name' => $row['name'], 'email' => $row['email']];
        $_SESSION['user'] = $user;
        ok(['user' => $user]);

    // ── LOGOUT ────────────────────────────────────
    case 'logout':
        session_destroy();
        ok();

    // ── ME (session check) ────────────────────────
    case 'me':
        if (loggedIn()) ok(['user' => me()]);
        else fail('Not logged in.');

    default:
        fail('Unknown action.');
}
