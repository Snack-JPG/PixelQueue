import express from 'express';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.ASSET_SERVER_PORT || 3001;

// Serve static assets
app.use('/assets', express.static(join(__dirname, '../assets')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', server: 'pixelqueue-assets' });
});

// List recent assets
app.get('/list', async (req, res) => {
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const assetsDir = path.join(__dirname, '../assets');
    const files = await fs.readdir(assetsDir);
    const assets = await Promise.all(
      files
        .filter(f => f.match(/\.(png|jpg|jpeg|webp)$/i))
        .map(async (file) => {
          const stat = await fs.stat(path.join(assetsDir, file));
          return {
            filename: file,
            url: `http://localhost:${PORT}/assets/${file}`,
            size: stat.size,
            created: stat.birthtime,
          };
        })
    );
    
    res.json({ assets: assets.sort((a, b) => b.created.getTime() - a.created.getTime()) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to list assets' });
  }
});

app.listen(PORT, () => {
  console.log(`🖼️  Asset server running on http://localhost:${PORT}`);
  console.log(`📁 Serving assets from: ${join(__dirname, '../assets')}`);
});

export default app;