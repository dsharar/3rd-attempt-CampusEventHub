<?php
header('Content-Type: application/json; charset=UTF-8');

$dbHost = '127.0.0.1';
$dbName = 'campus_event_hub';
$dbUser = 'root';
$dbPass = '';

try {
    $pdo = new PDO(
        "mysql:host={$dbHost};dbname={$dbName};charset=utf8mb4",
        $dbUser,
        $dbPass,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Database connection failed. Make sure MySQL is running and schema.sql is imported.']);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $category = isset($_GET['category']) ? trim($_GET['category']) : 'All';

    $sql = "
        SELECT e.id, e.title, e.category, e.event_date, e.location, e.description,
               (e.base_count + COUNT(r.id)) AS registered_count
        FROM events e
        LEFT JOIN rsvps r ON r.event_id = e.id
    ";

    $params = [];
    if ($category !== '' && strcasecmp($category, 'All') !== 0) {
        $sql .= " WHERE e.category = :category";
        $params[':category'] = $category;
    }

    $sql .= " GROUP BY e.id ORDER BY e.id ASC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $events = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode(['ok' => true, 'events' => $events]);
    exit;
}

if ($method === 'POST') {
    $rawBody = file_get_contents('php://input');
    $input = json_decode($rawBody, true);

    if (!is_array($input)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Invalid JSON request body.']);
        exit;
    }

    $eventId      = isset($input['event_id']) ? (int)$input['event_id'] : 0;
    $studentId    = isset($input['student_id']) ? trim($input['student_id']) : '';
    $studentName  = isset($input['student_name']) ? trim($input['student_name']) : '';
    $studentEmail = isset($input['student_email']) ? trim($input['student_email']) : '';

    $errors = [];

    if ($eventId <= 0) {
        $errors[] = 'Please select a valid event.';
    }
    if (!preg_match('/^[0-9]{6,12}$/', $studentId)) {
        $errors[] = 'Student ID must be 6 to 12 digits (e.g., 320250321).';
    }
    if (!preg_match('/^[A-Za-z][A-Za-z\s\'-]{2,99}$/', $studentName)) {
        $errors[] = 'Full name must be at least 3 letters (letters, spaces, apostrophes, or hyphens only).';
    }
    if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/', $studentEmail)) {
        $errors[] = 'Please enter a valid university or personal email address.';
    }

    if (!empty($errors)) {
        http_response_code(422);
        echo json_encode(['ok' => false, 'errors' => $errors]);
        exit;
    }

    $checkEvent = $pdo->prepare('SELECT id, title FROM events WHERE id = :id');
    $checkEvent->execute([':id' => $eventId]);
    $event = $checkEvent->fetch(PDO::FETCH_ASSOC);

    if (!$event) {
        http_response_code(404);
        echo json_encode(['ok' => false, 'error' => 'Selected event was not found.']);
        exit;
    }

    try {
        $insert = $pdo->prepare('
            INSERT INTO rsvps (event_id, student_id, student_name, student_email)
            VALUES (:event_id, :student_id, :student_name, :student_email)
        ');
        $insert->execute([
            ':event_id'      => $eventId,
            ':student_id'    => $studentId,
            ':student_name'  => $studentName,
            ':student_email' => $studentEmail
        ]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            http_response_code(409);
            echo json_encode(['ok' => false, 'error' => 'This Student ID is already registered for that event.']);
            exit;
        }
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Could not save RSVP to the database.']);
        exit;
    }

    $countStmt = $pdo->prepare('
        SELECT (e.base_count + COUNT(r.id)) AS registered_count
        FROM events e
        LEFT JOIN rsvps r ON r.event_id = e.id
        WHERE e.id = :id
        GROUP BY e.id
    ');
    $countStmt->execute([':id' => $eventId]);
    $newCount = (int)$countStmt->fetchColumn();

    echo json_encode([
        'ok' => true,
        'message' => 'RSVP confirmed for ' . $event['title'] . '!',
        'event_id' => $eventId,
        'registered_count' => $newCount
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['ok' => false, 'error' => 'Method not allowed.']);
