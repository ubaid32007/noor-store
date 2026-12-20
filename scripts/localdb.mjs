// Local Postgres (PGlite over a socket) so Next.js pages and the API share one database in development.
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { mkdirSync } from 'node:fs';
mkdirSync('./data', { recursive: true });
const db = await PGlite.create('./data/pglite');
const server = new PGLiteSocketServer({ db, port: 5544, host: '127.0.0.1' });
await server.start();
console.log('Local Postgres on postgres://postgres:postgres@127.0.0.1:5544/postgres?sslmode=disable');
