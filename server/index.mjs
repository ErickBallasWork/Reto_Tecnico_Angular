import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { createApiHandler } from './app.mjs';
import { createProductDatabase } from './database.mjs';

const port = Number(process.env.PORT ?? 3000);
const dbPath = resolve(process.cwd(), 'data', 'products.db');
const db = createProductDatabase(dbPath);
const server = createServer(createApiHandler(db));

server.listen(port, '127.0.0.1', () => {
  console.log(`[SQLite API] Escuchando en http://127.0.0.1:${port}`);
  console.log(`[SQLite API] Base de datos persistente: ${dbPath}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
