<?php
// ================================================
//  LikhoHub — Database Config
//  Edit DB_USER / DB_PASS if your XAMPP differs
// ================================================

define('DB_HOST', 'localhost');
define('DB_NAME', 'likkohub');
define('DB_USER', 'root');   // default XAMPP
define('DB_PASS', '');       // default XAMPP (empty)

function db(): PDO {
    static $pdo = null;
    if (!$pdo) {
        try {
            $pdo = new PDO(
                "mysql:host=".DB_HOST.";dbname=".DB_NAME.";charset=utf8mb4",
                DB_USER, DB_PASS,
                [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                ]
            );
        } catch (PDOException $e) {
            http_response_code(500);
            die(json_encode(['ok' => false, 'msg' => 'DB Error: '.$e->getMessage()]));
        }
    }
    return $pdo;
}

// Session
if (session_status() === PHP_SESSION_NONE) session_start();

function me(): ?array { return $_SESSION['user'] ?? null; }
function loggedIn(): bool { return isset($_SESSION['user']); }

// JSON helpers
function ok(array $data = []): void {
    echo json_encode(['ok' => true] + $data);
    exit;
}
function fail(string $msg, int $code = 200): void {
    http_response_code($code);
    echo json_encode(['ok' => false, 'msg' => $msg]);
    exit;
}

header('Content-Type: application/json');
header('X-Content-Type-Options: nosniff');
