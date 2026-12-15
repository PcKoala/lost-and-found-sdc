// Settings from server/.env (always that file, whichever folder the process starts in).
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

const env = process.env;

export const config = {
  port: Number(env.PORT) || 3001,
  frontendOrigin: env.FRONTEND_ORIGIN || 'http://localhost:5173',
  isProduction: env.NODE_ENV === 'production',
  // Only the exact string "true" turns demo mode on.
  demoMode: env.DEMO_MODE === 'true',
};

// Read on first use, so scripts that never sign sessions (migrate, seed) do not need it.
let secret;
export function sessionSecret() {
  if (secret) return secret;
  const s = env.SESSION_SECRET ?? '';
  if (s.length < 32 || s.includes('<')) {
    console.error('SESSION_SECRET in server/.env is missing or too short (min 32 characters). See server/.env.example.');
    process.exit(1);
  }
  return (secret = s);
}
