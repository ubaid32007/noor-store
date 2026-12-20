// Loads .env (if present) before anything else reads process.env.
try { process.loadEnvFile('.env'); } catch { /* no .env file: use real environment variables */ }
