<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

$base = 'https://fielddesk.in/app/api/';
$endpoint = isset($_GET['endpoint']) ? $_GET['endpoint'] : '';

if (empty($endpoint)) {
    echo json_encode(['error' => 'No endpoint']);
    exit;
}

$params = $_GET;
unset($params['endpoint']);
$query = http_build_query($params);
$url = $base . $endpoint . ($query ? '?' . $query : '');

$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, file_get_contents('php://input'));
    header('Content-Type: application/json');
}
$response = curl_exec($ch);
$error    = curl_error($ch);
curl_close($ch);

if ($error) {
    echo json_encode(['error' => $error]);
} else {
    echo $response;
}
