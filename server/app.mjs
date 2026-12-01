import { isSafeTextInput, validateProductPayload } from './validators.mjs';

const API_BASE = '/ipf-msa-productosfinancieros';
const MAX_BODY_BYTES = 1024 * 1024;

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, authorId');
}

function sendJson(res, status, payload) {
  setCorsHeaders(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function sendText(res, status, text) {
  setCorsHeaders(res);
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', reject);
  });
}

export function createApiHandler(db) {
  return async (req, res) => {
    setCorsHeaders(res);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const requestUrl = new URL(req.url ?? '/', 'http://localhost');
    const pathname = requestUrl.pathname;

    if (pathname === `${API_BASE}/health` && req.method === 'GET') {
      sendJson(res, 200, { status: 'ok', engine: 'sqlite' });
      return;
    }

    if (pathname === `${API_BASE}/bp/products/verification` && req.method === 'GET') {
      const id = requestUrl.searchParams.get('id')?.trim() ?? '';
      if (!id || !isSafeTextInput(id)) {
        sendJson(res, 200, false);
        return;
      }
      sendJson(res, 200, db.productExists(id));
      return;
    }

    if (pathname !== `${API_BASE}/bp/products`) {
      sendJson(res, 404, { message: 'Endpoint not found' });
      return;
    }

    const rawAuthorId = req.headers['authorid'];
    const authorId =
      typeof rawAuthorId === 'string' ? rawAuthorId.trim() : '';

    if (!authorId) {
      sendText(res, 400, "Header 'authorId' is missing");
      return;
    }

    if (!isSafeTextInput(authorId)) {
      sendText(res, 400, "Invalid 'authorId' header");
      return;
    }

    try {
      if (req.method === 'GET') {
        sendJson(res, 200, db.getAllProducts());
        return;
      }

      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const validation = validateProductPayload(body);
        if (!validation.ok) {
          sendText(res, validation.status, validation.message);
          return;
        }

        if (db.productExists(validation.data.id)) {
          sendText(res, 400, 'Product already exists with that id');
          return;
        }

        const created = db.createProduct(validation.data, authorId);
        sendJson(res, 200, created);
        return;
      }

      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const validation = validateProductPayload(body);
        if (!validation.ok) {
          sendText(res, validation.status, validation.message);
          return;
        }

        const owner = db.getProductOwner(validation.data.id);
        if (!owner) {
          sendText(res, 404, 'Not product found with that id');
          return;
        }

        if (owner !== authorId) {
          sendText(res, 401, 'You must be the owner');
          return;
        }

        const updated = db.updateProduct(validation.data);
        sendJson(res, 200, updated);
        return;
      }

      if (req.method === 'DELETE') {
        const id = requestUrl.searchParams.get('id')?.trim() ?? '';
        if (!id || !isSafeTextInput(id)) {
          sendText(res, 400, "Query param 'id' is required");
          return;
        }

        const owner = db.getProductOwner(id);
        if (!owner) {
          sendText(res, 404, 'Not product found with that id');
          return;
        }

        if (owner !== authorId) {
          sendText(res, 401, 'You must be the owner');
          return;
        }

        db.deleteProduct(id);
        sendText(res, 200, 'Product successfully removed');
        return;
      }

      sendText(res, 405, 'Method not allowed');
    } catch (error) {
      if (error instanceof Error && error.message === 'INVALID_JSON') {
        sendText(res, 400, 'Invalid JSON payload');
        return;
      }
      if (error instanceof Error && error.message === 'PAYLOAD_TOO_LARGE') {
        sendText(res, 413, 'Payload too large');
        return;
      }
      sendText(res, 500, 'Internal SQLite server error');
    }
  };
}
