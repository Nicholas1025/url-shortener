<?php

require_once __DIR__ . '/db.php';

$code = trim($_GET['code'] ?? '');

if ($code === '') {
    http_response_code(400);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Missing code']);
    exit;
}

$pdo  = getDB();
$stmt = $pdo->prepare('SELECT id, original_url FROM urls WHERE short_code = ?');
$stmt->execute([$code]);
$row  = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$row) {
    http_response_code(404);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Short URL not found']);
    exit;
}

$update = $pdo->prepare('UPDATE urls SET click_count = click_count + 1 WHERE id = ?');
$update->execute([$row['id']]);

header('Location: ' . $row['original_url'], true, 301);
exit;
