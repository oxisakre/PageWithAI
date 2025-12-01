import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import cors from 'cors';
import fs from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

app.use(cors());
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Servir archivos estáticos desde el directorio dist
app.use(express.static('dist'));

// Servir archivos del CMS
app.use('/cms', express.static('html/cms'));

// Ruta específica para content.json
app.get('/cms/data/content.json', async (req, res) => {
  try {
    console.log('Attempting to read content.json...');
    const filePath = join(__dirname, 'html/cms/data/content.json');
    console.log('File path:', filePath);
    
    const content = await fs.readFile(filePath, 'utf-8');
    console.log('Content read successfully');
    res.json(JSON.parse(content));
  } catch (error) {
    console.error('Error reading content.json:', error);
    res.status(500).json({ 
      error: 'Error reading content',
      details: error.message,
      path: join(__dirname, 'html/cms/data/content.json')
    });
  }
});

// Ruta para guardar cambios
app.post('/cms/save.php', async (req, res) => {
  try {
    const content = JSON.stringify(req.body, null, 2);
    await fs.writeFile(join(__dirname, 'html/cms/data/content.json'), content);
    res.json({ success: true });
  } catch (error) {
    console.error('Error saving content:', error);
    res.status(500).json({ error: 'Error saving content' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  // Log the current directory and content.json path
  console.log('Current directory:', __dirname);
  console.log('Content.json path:', join(__dirname, 'html/cms/data/content.json'));
}); 