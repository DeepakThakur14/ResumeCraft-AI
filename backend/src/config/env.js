import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env from an absolute path resolved relative to this module,
// so the app works regardless of the process working directory.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'resumecraft_ai',
    ssl: process.env.DB_SSL === 'true',
    sslRejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
    sslCaPath: process.env.DB_SSL_CA_PATH || '',
    allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'dev_only_change_this_secret_before_production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  ai: {
    provider: (process.env.AI_PROVIDER || 'openai').toLowerCase(),
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  },
  pdfBrowserPath: process.env.PDF_BROWSER_PATH || '',
  validation: {
    googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
    githubToken: process.env.GITHUB_TOKEN || '',
    enableNetworkChecks: process.env.DISABLE_NETWORK_VALIDATION !== 'true',
  },
};

// Production configuration guardrails (fail fast without exposing any secret values).
if (isProduction) {
  const errors = [];
  if (!process.env.JWT_SECRET || env.jwt.secret.length < 32) {
    errors.push('JWT_SECRET must be set to a strong random value (>= 32 characters)');
  }
  if (!process.env.CLIENT_URL) {
    errors.push('CLIENT_URL must be set to the deployed frontend origin(s)');
  }
  if (!process.env.DB_HOST || ['127.0.0.1', 'localhost', '::1'].includes(env.db.host.toLowerCase())) {
    errors.push('DB_HOST must point to the managed MySQL provider (localhost is not allowed in production)');
  }
  if (!process.env.DB_PASSWORD) {
    errors.push('DB_PASSWORD must be set');
  }
  if (errors.length > 0) {
    throw new Error(`Production configuration invalid: ${errors.join('; ')}`);
  }
}
