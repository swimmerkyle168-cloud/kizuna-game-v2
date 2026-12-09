import express from 'express';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Serve KIZUNA_CREATOR_SANDBOX.html directly on / so the AI Studio preview opens the clean Creator Sandbox
  app.get('/', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(path.join(process.cwd(), 'KIZUNA_CREATOR_SANDBOX.html'));
  });

  app.use(express.static(path.join(process.cwd(), 'public')));
  app.use(express.static(process.cwd()));

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kizuna playable arena running on http://localhost:${PORT}`);
  });
}

startServer();
