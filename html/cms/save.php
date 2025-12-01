<?php
header('Content-Type: application/json');
error_reporting(E_ALL);
ini_set('display_errors', 1);

try {
    // Get the JSON content from the request
    $json = file_get_contents('php://input');
    if ($json === false) {
        throw new Exception('Could not read input data: ' . error_get_last()['message']);
    }
    
    // Decode it to verify it's valid JSON
    $data = json_decode($json, true);
    if ($data === null) {
        throw new Exception('Invalid JSON data received: ' . json_last_error_msg());
    }
    
    // Make sure the directory exists
    $dir = dirname(__FILE__) . '/data';
    if (!is_dir($dir)) {
        if (!mkdir($dir, 0777, true)) {
            throw new Exception('Failed to create directory: ' . $dir);
        }
    }
    
    // Full path to the file
    $file = $dir . '/content.json';
    
    // Create backup of existing file
    if (file_exists($file)) {
        $backup = $file . '.bak';
        if (!copy($file, $backup)) {
            throw new Exception('Failed to create backup file');
        }
    }
    
    // Save the content to the file with pretty print
    $jsonData = json_encode($data, JSON_PRETTY_PRINT);
    if ($jsonData === false) {
        throw new Exception('Failed to encode data: ' . json_last_error_msg());
    }
    
    // Write to a temporary file first
    $tempFile = $file . '.tmp';
    $result = file_put_contents($tempFile, $jsonData);
    if ($result === false) {
        $error = error_get_last();
        throw new Exception('Failed to write to temporary file: ' . ($error ? $error['message'] : 'Unknown error'));
    }
    
    // Verify the written data
    $writtenContent = file_get_contents($tempFile);
    if ($writtenContent === false) {
        unlink($tempFile);
        throw new Exception('Failed to verify written content');
    }
    
    $writtenData = json_decode($writtenContent, true);
    if ($writtenData === null) {
        unlink($tempFile);
        throw new Exception('Written content is not valid JSON');
    }
    
    // Rename temporary file to final file
    if (!rename($tempFile, $file)) {
        unlink($tempFile);
        throw new Exception('Failed to rename temporary file to final file');
    }
    
    // Set permissions
    chmod($file, 0666);
    
    echo json_encode(['success' => true]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'file' => __FILE__,
        'line' => $e->getLine()
    ]);
}
?> 