<?php
header('Content-Type: application/json');

// Permitir solicitudes desde el servidor de desarrollo
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Si es una solicitud OPTIONS (preflight), terminar aquí
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Verificar que sea una solicitud POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'error' => 'Invalid request method']);
    exit;
}

try {
    // Log del inicio de la operación
    error_log('Starting save operation...');
    
    // Obtener el contenido JSON enviado
    $jsonContent = file_get_contents('php://input');
    if ($jsonContent === false) {
        throw new Exception('Failed to read input data');
    }
    
    error_log('Received content length: ' . strlen($jsonContent));
    
    // Verificar que el JSON sea válido
    $data = json_decode($jsonContent, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception('Invalid JSON: ' . json_last_error_msg());
    }

    // Verificar que el contenido tenga la estructura esperada
    if (!isset($data['categories']) || !isset($data['categoryContents'])) {
        throw new Exception('Invalid content structure');
    }

    // Verificar permisos del directorio
    $contentFile = '../data/content.json';
    $dataDir = dirname($contentFile);
    
    error_log('Content file path: ' . $contentFile);
    error_log('Data directory: ' . $dataDir);
    
    if (!is_dir($dataDir)) {
        throw new Exception('Data directory does not exist: ' . $dataDir);
    }
    
    if (!is_writable($dataDir)) {
        throw new Exception('Data directory is not writable: ' . $dataDir);
    }

    // Verificar si el archivo existe y sus permisos
    if (file_exists($contentFile)) {
        error_log('File exists, checking permissions...');
        if (!is_writable($contentFile)) {
            throw new Exception('Content file exists but is not writable: ' . $contentFile);
        }
        // Crear backup
        $backupFile = $contentFile . '.backup';
        if (!copy($contentFile, $backupFile)) {
            throw new Exception('Failed to create backup file');
        }
        error_log('Backup created at: ' . $backupFile);
    }

    // Intentar escribir el archivo
    error_log('Writing content to file...');
    $writeResult = file_put_contents($contentFile, $jsonContent);
    if ($writeResult === false) {
        throw new Exception('Failed to write content file. Check permissions.');
    }

    error_log('Bytes written: ' . $writeResult);

    // Verificar que el archivo se escribió correctamente
    if (!file_exists($contentFile)) {
        throw new Exception('File was not created successfully');
    }

    $writtenContent = file_get_contents($contentFile);
    if ($writtenContent === false) {
        throw new Exception('Failed to read back the written content');
    }

    if ($writtenContent !== $jsonContent) {
        error_log('Content verification failed. Written length: ' . strlen($writtenContent) . ', Original length: ' . strlen($jsonContent));
        throw new Exception('File content verification failed');
    }

    error_log('Save operation completed successfully');

    echo json_encode([
        'success' => true,
        'message' => 'Content saved successfully',
        'bytes_written' => $writeResult,
        'file_path' => $contentFile,
        'permissions' => decoct(fileperms($contentFile))
    ]);

} catch (Exception $e) {
    error_log('CMS Save Error: ' . $e->getMessage());
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'details' => [
            'file' => $contentFile ?? 'not set',
            'php_user' => get_current_user(),
            'file_perms' => file_exists($contentFile) ? decoct(fileperms($contentFile)) : 'file does not exist',
            'dir_perms' => is_dir($dataDir) ? decoct(fileperms($dataDir)) : 'directory does not exist',
            'error_log' => error_get_last()
        ]
    ]);
}
?> 