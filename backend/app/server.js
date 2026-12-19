import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { config } from './core/config.js';
import { createRepository } from './services/repositoryFactory.js';
import { createTelegramService } from '../bot/telegramBot.js';
import { createPublicRouter } from './api/publicRoutes.js';
import { createAdminRouter } from './api/adminRoutes.js';

export async function createApp({ dbMode = null, disableTelegram = false } = {}) {
  const { repo, mode } = await createRepository(dbMode);
  const telegramService = createTelegramService(repo, { disabled: disableTelegram });

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.use('/uploads', express.static(config.paths.uploadsDir));
  app.use('/api', createPublicRouter(repo, telegramService, mode));
  app.use('/api/admin', createAdminRouter(repo));

  if (fs.existsSync(config.paths.frontendDist)) {
    app.use(express.static(config.paths.frontendDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
      return res.sendFile(path.join(config.paths.frontendDist, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(400).json({ error: err.message || 'Ошибка сервера' });
  });

  return { app, repo, telegramService, dbMode: mode };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isMain) {
  const { app, dbMode } = await createApp();
  app.listen(config.port, () => {
    console.log(`OLALAВкусная страна API запущен на http://localhost:${config.port} (DB_MODE=${dbMode})`);
  });
}
