<?php
session_start();

// Configuración de usuario (en producción esto debería estar en un archivo separado y seguro)
$valid_username = "admin";
$valid_password = "leonardo456"; // Cambiar esto por una contraseña segura

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = $_POST['username'] ?? '';
    $password = $_POST['password'] ?? '';

    if ($username === $valid_username && $password === $valid_password) {
        $_SESSION['authenticated'] = true;
        echo json_encode(['success' => true]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Usuario o contraseña incorrectos']);
    }
    exit;
}

// Verificar si está autenticado
function isAuthenticated() {
    return isset($_SESSION['authenticated']) && $_SESSION['authenticated'] === true;
}
?>