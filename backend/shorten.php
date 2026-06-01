<?php

require_once __DIR__ . '/db.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:3000');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$body = json_decode(file_get_contents('php://input'), true);
$url  = trim($body['url'] ?? '');

if ($url === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Please enter a URL']);
    exit;
}

if (!filter_var($url, FILTER_VALIDATE_URL)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid URL — must start with http:// or https://']);
    exit;
}

$pdo = getDB();

function generateCode(): string {
    $chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    $code  = '';
    for ($i = 0; $i < 6; $i++) {
        $code .= $chars[random_int(0, strlen($chars) - 1)];
    }
    return $code;
}

// Retry until a unique code is found
$maxAttempts = 10;
$code = null;
for ($i = 0; $i < $maxAttempts; $i++) {
    $candidate = generateCode();
    $stmt = $pdo->prepare('SELECT id FROM urls WHERE short_code = ?');
    $stmt->execute([$candidate]);
    if (!$stmt->fetch()) {
        $code = $candidate;
        break;
    }
}

if ($code === null) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to generate a unique code, please try again']);
    exit;
}

$stmt = $pdo->prepare('INSERT INTO urls (short_code, original_url) VALUES (?, ?)');
$stmt->execute([$code, $url]);

$protocol  = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host      = $_SERVER['HTTP_HOST'];
$basePath  = rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'])), '/');
$shortUrl  = "$protocol://$host$basePath/backend/r/$code";

echo json_encode([
    'short_code' => $code,
    'short_url'  => $shortUrl,
]);
