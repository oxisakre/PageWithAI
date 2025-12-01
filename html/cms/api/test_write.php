<?php
header('Content-Type: application/json');

$testFile = '../data/test_write.txt';
$result = [];

try {
    // Intentar escribir un archivo de prueba
    $content = "Test write at " . date('Y-m-d H:i:s');
    $writeResult = file_put_contents($testFile, $content);
    
    if ($writeResult === false) {
        throw new Exception('Could not write test file');
    }
    
    // Leer el contenido de vuelta
    $readBack = file_get_contents($testFile);
    
    // Eliminar el archivo de prueba
    unlink($testFile);
    
    $result = [
        'success' => true,
        'message' => 'Write test successful',
        'details' => [
            'bytes_written' => $writeResult,
            'content_matches' => ($readBack === $content),
            'php_user' => get_current_user(),
            'file_permissions' => decoct(fileperms(dirname($testFile)))
        ]
    ];
} catch (Exception $e) {
    $result = [
        'success' => false,
        'error' => $e->getMessage(),
        'details' => [
            'php_user' => get_current_user(),
            'error_info' => error_get_last()
        ]
    ];
}

echo json_encode($result, JSON_PRETTY_PRINT);
?> 