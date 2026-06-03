<?php
// php/posts.php — handles all post / like / comment actions
require __DIR__.'/config.php';

$action = $_POST['action'] ?? $_GET['action'] ?? '';

switch ($action) {

    // ── GET ALL POSTS (feed) ───────────────────────
    case 'list':
        $q   = '%'.trim($_GET['q'] ?? '').'%';
        $uid = me()['id'] ?? 0;

        $sql = "SELECT p.id, p.title, p.content, p.category, p.created_at,
                       u.id AS author_id, u.name AS author,
                       COUNT(DISTINCT l.id) AS likes,
                       MAX(CASE WHEN l2.user_id=? THEN 1 ELSE 0 END) AS user_liked
                FROM posts p
                JOIN users u ON u.id = p.user_id
                LEFT JOIN likes l  ON l.post_id  = p.id
                LEFT JOIN likes l2 ON l2.post_id = p.id AND l2.user_id = ?
                WHERE p.title LIKE ? OR p.content LIKE ? OR u.name LIKE ?
                GROUP BY p.id
                ORDER BY p.created_at DESC";

        $stmt = db()->prepare($sql);
        $stmt->execute([$uid, $uid, $q, $q, $q]);
        ok(['posts' => $stmt->fetchAll()]);

    // ── GET SINGLE POST ────────────────────────────
    case 'get':
        $id  = (int)($_GET['id'] ?? 0);
        $uid = me()['id'] ?? 0;

        $sql = "SELECT p.id, p.title, p.content, p.category, p.created_at,
                       u.id AS author_id, u.name AS author,
                       COUNT(DISTINCT l.id) AS likes,
                       MAX(CASE WHEN l2.user_id=? THEN 1 ELSE 0 END) AS user_liked
                FROM posts p
                JOIN users u ON u.id = p.user_id
                LEFT JOIN likes l  ON l.post_id  = p.id
                LEFT JOIN likes l2 ON l2.post_id = p.id AND l2.user_id = ?
                WHERE p.id = ?
                GROUP BY p.id";

        $stmt = db()->prepare($sql);
        $stmt->execute([$uid, $uid, $id]);
        $post = $stmt->fetch();
        if (!$post) fail('Post not found.');

        // Comments
        $cs = db()->prepare(
            "SELECT c.id, c.content, c.created_at, u.id AS user_id, u.name AS author
             FROM comments c JOIN users u ON u.id = c.user_id
             WHERE c.post_id = ? ORDER BY c.created_at ASC"
        );
        $cs->execute([$id]);
        $post['comments'] = $cs->fetchAll();
        ok(['post' => $post]);

    // ── CREATE POST ────────────────────────────────
    case 'create':
        if (!loggedIn()) fail('Please log in to write a post.');
        $title   = trim($_POST['title']   ?? '');
        $content = trim($_POST['content'] ?? '');
        $cat     = trim($_POST['category'] ?? 'General');

        if (mb_strlen($title) < 5)   fail('Title must be at least 5 characters.');
        if (mb_strlen($content) < 20) fail('Content must be at least 20 characters.');

        $cats = ['General','Technology','Lifestyle','Travel','Food','Health','Finance'];
        if (!in_array($cat, $cats, true)) $cat = 'General';

        $stmt = db()->prepare('INSERT INTO posts (user_id,title,content,category) VALUES (?,?,?,?)');
        $stmt->execute([me()['id'], $title, $content, $cat]);
        ok(['id' => (int)db()->lastInsertId()]);

    // ── DELETE POST ────────────────────────────────
    case 'delete':
        if (!loggedIn()) fail('Not logged in.');
        $id = (int)($_POST['id'] ?? 0);

        $chk = db()->prepare('SELECT user_id FROM posts WHERE id = ?');
        $chk->execute([$id]);
        $row = $chk->fetch();
        if (!$row) fail('Post not found.');
        if ((int)$row['user_id'] !== me()['id']) fail('You can only delete your own posts.');

        db()->prepare('DELETE FROM posts WHERE id = ?')->execute([$id]);
        ok();

    // ── TOGGLE LIKE ────────────────────────────────
    case 'like':
        if (!loggedIn()) fail('Please log in to like posts.');
        $pid = (int)($_POST['post_id'] ?? 0);
        $uid = me()['id'];
        $pdo = db();

        $chk = $pdo->prepare('SELECT id FROM likes WHERE user_id=? AND post_id=?');
        $chk->execute([$uid, $pid]);

        if ($chk->fetch()) {
            // Unlike
            $pdo->prepare('DELETE FROM likes WHERE user_id=? AND post_id=?')->execute([$uid, $pid]);
            $liked = false;
        } else {
            // Like
            $pdo->prepare('INSERT INTO likes (user_id,post_id) VALUES (?,?)')->execute([$uid, $pid]);
            $liked = true;
        }

        $cnt = $pdo->prepare('SELECT COUNT(*) FROM likes WHERE post_id=?');
        $cnt->execute([$pid]);
        ok(['liked' => $liked, 'count' => (int)$cnt->fetchColumn()]);

    // ── ADD COMMENT ────────────────────────────────
    case 'comment_add':
        if (!loggedIn()) fail('Please log in to comment.');
        $pid     = (int)($_POST['post_id'] ?? 0);
        $content = trim($_POST['content'] ?? '');
        if (!$content) fail('Comment cannot be empty.');

        $pdo = db();
        $ins = $pdo->prepare('INSERT INTO comments (post_id,user_id,content) VALUES (?,?,?)');
        $ins->execute([$pid, me()['id'], $content]);
        $cid = (int)$pdo->lastInsertId();

        $row = $pdo->prepare(
            'SELECT c.id,c.content,c.created_at,u.id AS user_id,u.name AS author
             FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?'
        );
        $row->execute([$cid]);
        ok(['comment' => $row->fetch()]);

    // ── DELETE COMMENT ─────────────────────────────
    case 'comment_delete':
        if (!loggedIn()) fail('Not logged in.');
        $cid = (int)($_POST['comment_id'] ?? 0);
        $uid = me()['id'];

        $chk = db()->prepare('SELECT user_id FROM comments WHERE id=?');
        $chk->execute([$cid]);
        $row = $chk->fetch();
        if (!$row) fail('Comment not found.');
        if ((int)$row['user_id'] !== $uid) fail('You can only delete your own comments.');

        db()->prepare('DELETE FROM comments WHERE id=?')->execute([$cid]);
        ok();

    // ── PROFILE DATA ───────────────────────────────
    case 'profile':
        if (!loggedIn()) fail('Not logged in.');
        $uid = me()['id'];
        $pdo = db();

        // My posts
        $mp = $pdo->prepare(
            "SELECT p.id,p.title,p.content,p.category,p.created_at,
                    COUNT(l.id) AS likes
             FROM posts p
             LEFT JOIN likes l ON l.post_id=p.id
             WHERE p.user_id=?
             GROUP BY p.id ORDER BY p.created_at DESC"
        );
        $mp->execute([$uid]);
        $myPosts = $mp->fetchAll();

        // Liked posts
        $lp = $pdo->prepare(
            "SELECT p.id,p.title,p.content,p.category,p.created_at,
                    u.name AS author, COUNT(l2.id) AS likes
             FROM likes l
             JOIN posts p ON p.id=l.post_id
             JOIN users u ON u.id=p.user_id
             LEFT JOIN likes l2 ON l2.post_id=p.id
             WHERE l.user_id=?
             GROUP BY p.id ORDER BY l.id DESC"
        );
        $lp->execute([$uid]);
        $likedPosts = $lp->fetchAll();

        ok(['myPosts' => $myPosts, 'likedPosts' => $likedPosts]);

    default:
        fail('Unknown action.');
}
