import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..', '..');
const projectRoot = path.resolve(backendRoot, '..');

dotenv.config({ path: path.join(backendRoot, '.env') });

export const config = {
  port: Number(process.env.PORT || 3001),
  dbMode: (process.env.DB_MODE || 'mysql').toLowerCase(),
  mysql: {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'olala_user',
    password: process.env.MYSQL_PASSWORD || 'olala_password',
    database: process.env.MYSQL_DATABASE || 'olala_bakery_db',
    allowPublicKeyRetrieval: process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL !== 'false',
  },
  jwtSecret: process.env.JWT_SECRET || 'olala-dev-jwt-secret-change-in-prod',
  adminDefaultLogin: process.env.ADMIN_DEFAULT_LOGIN || 'olala_admin',
  adminDefaultPassword: process.env.ADMIN_DEFAULT_PASSWORD || 'olala2026',
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    adminChatId: process.env.TELEGRAM_ADMIN_CHAT_ID || '',
    botUsername: process.env.TELEGRAM_BOT_USERNAME || '',
  },
  appBaseUrl: process.env.APP_BASE_URL || 'http://localhost:5173',
  paths: {
    backendRoot,
    projectRoot,
    uploadsDir: path.join(backendRoot, 'storage', 'uploads'),
    migrationsFile: path.join(projectRoot, 'database', 'migrations', '001_init.sql'),
    frontendDist: path.join(projectRoot, 'frontend', 'dist'),
  },
};
