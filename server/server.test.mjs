import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { after, before, describe, it } from 'node:test';
import { createApiHandler } from './app.mjs';
import { createProductDatabase } from './database.mjs';

function invokeHandler(handler, { method, path, headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const rawBody =
      body === undefined
        ? ''
        : typeof body === 'string'
          ? body
          : JSON.stringify(body);

    const req = Readable.from(rawBody ? [Buffer.from(rawBody, 'utf8')] : []);
    req.method = method;
    req.url = `/ipf-msa-productosfinancieros${path}`;
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value])
    );

    const responseHeaders = {};
    let statusCode = 200;
    const chunks = [];

    const res = {
      setHeader(name, value) {
        responseHeaders[name.toLowerCase()] = value;
      },
      writeHead(code, hdrs = {}) {
        statusCode = code;
        for (const [k, v] of Object.entries(hdrs)) {
          responseHeaders[k.toLowerCase()] = v;
        }
      },
      end(chunk) {
        if (chunk) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        }
        const text = Buffer.concat(chunks).toString('utf8');
        resolve({
          status: statusCode,
          headers: responseHeaders,
          text,
          json() {
            return JSON.parse(text);
          },
        });
      },
    };

    Promise.resolve(handler(req, res)).catch(reject);
  });
}

describe('SQLite Backend API (server/app.mjs + server/database.mjs)', () => {
  let db;
  let handler;

  before(() => {
    db = createProductDatabase(':memory:');
    handler = createApiHandler(db);
  });

  after(() => {
    db.close();
  });

  it('should seed 6 realistic Banco Pichincha products and return them with authorId', async () => {
    const res = await invokeHandler(handler, {
      method: 'GET',
      path: '/bp/products',
      headers: { authorId: 'bp-officer-2026' },
    });
    assert.equal(res.status, 200);
    const products = res.json();
    assert.equal(products.length, 6);
    assert.equal(products[0].id, 'bp-vsig-01');
  });

  it('should return 400 when authorId header is missing', async () => {
    const res = await invokeHandler(handler, {
      method: 'GET',
      path: '/bp/products',
    });
    assert.equal(res.status, 400);
    assert.equal(res.text, "Header 'authorId' is missing");
  });

  it('should verify existing and available IDs', async () => {
    const taken = await invokeHandler(handler, {
      method: 'GET',
      path: '/bp/products/verification?id=bp-vsig-01',
    });
    assert.equal(taken.status, 200);
    assert.equal(taken.json(), true);

    const free = await invokeHandler(handler, {
      method: 'GET',
      path: '/bp/products/verification?id=bp-new-77',
    });
    assert.equal(free.status, 200);
    assert.equal(free.json(), false);
  });

  it('should reject invalid ID format, SQL injection, and malicious logo URLs', async () => {
    const badId = await invokeHandler(handler, {
      method: 'POST',
      path: '/bp/products',
      headers: { 'Content-Type': 'application/json', authorId: 'owner-1' },
      body: {
        id: 'sdasdsadsa',
        name: 'Producto Prueba',
        description: 'Descripción suficientemente larga para prueba.',
        logo: 'https://www.visa.com.ec/logo.png',
        date_release: '2026-12-01',
        date_revision: '2027-12-01',
      },
    });
    assert.equal(badId.status, 400);

    const sqli = await invokeHandler(handler, {
      method: 'POST',
      path: '/bp/products',
      headers: { 'Content-Type': 'application/json', authorId: 'owner-1' },
      body: {
        id: 'bp-sql-01',
        name: "Tarjeta '; DROP TABLE products; --",
        description: 'Descripción suficientemente larga para prueba.',
        logo: 'https://www.visa.com.ec/logo.png',
        date_release: '2026-12-01',
        date_revision: '2027-12-01',
      },
    });
    assert.equal(sqli.status, 400);

    const xssLogo = await invokeHandler(handler, {
      method: 'POST',
      path: '/bp/products',
      headers: { 'Content-Type': 'application/json', authorId: 'owner-1' },
      body: {
        id: 'bp-xss-01',
        name: 'Tarjeta Segura',
        description: 'Descripción suficientemente larga para prueba.',
        logo: 'javascript:alert(1)',
        date_release: '2026-12-01',
        date_revision: '2027-12-01',
      },
    });
    assert.equal(xssLogo.status, 400);
  });

  it('should perform full CRUD with prepared statements and ownership enforcement', async () => {
    const product = {
      id: 'bp-sql-99',
      name: 'Fondo SQLite',
      description: 'Fondo de inversión persistido en base de datos SQLite.',
      logo: 'https://www.visa.com.ec/logo.png',
      date_release: '2026-12-01',
      date_revision: '2027-12-01',
    };

    const createRes = await invokeHandler(handler, {
      method: 'POST',
      path: '/bp/products',
      headers: { 'Content-Type': 'application/json', authorId: 'owner-1' },
      body: product,
    });
    assert.equal(createRes.status, 200);
    assert.deepEqual(createRes.json(), product);

    const unauthorizedUpdate = await invokeHandler(handler, {
      method: 'PUT',
      path: '/bp/products',
      headers: { 'Content-Type': 'application/json', authorId: 'other-user' },
      body: { ...product, name: 'Cambio no permitido' },
    });
    assert.equal(unauthorizedUpdate.status, 401);

    const updateRes = await invokeHandler(handler, {
      method: 'PUT',
      path: '/bp/products',
      headers: { 'Content-Type': 'application/json', authorId: 'owner-1' },
      body: { ...product, name: 'Fondo SQLite Plus' },
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.json().name, 'Fondo SQLite Plus');

    const deleteRes = await invokeHandler(handler, {
      method: 'DELETE',
      path: '/bp/products?id=bp-sql-99',
      headers: { authorId: 'owner-1' },
    });
    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.text, 'Product successfully removed');

    const missingDelete = await invokeHandler(handler, {
      method: 'DELETE',
      path: '/bp/products?id=bp-sql-99',
      headers: { authorId: 'owner-1' },
    });
    assert.equal(missingDelete.status, 404);
  });

  it('should seed idempotently on first boot without overwriting or duplicating on reopen', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'bp-sqlite-'));
    const tempDbPath = join(tempDir, 'products.db');

    try {
      const db1 = createProductDatabase(tempDbPath);
      const initial = db1.getAllProducts();
      assert.equal(initial.length, 6);
      assert.equal(db1.getProductOwner('bp-vsig-01'), 'bp-officer-2026');

      db1.updateProduct({
        ...initial[0],
        name: 'Visa Signature Editada',
      });
      db1.deleteProduct('bp-micr-06');
      db1.close();

      const db2 = createProductDatabase(tempDbPath);
      const reopened = db2.getAllProducts();
      assert.equal(reopened.length, 5);
      assert.equal(reopened[0].name, 'Visa Signature Editada');
      assert.equal(db2.productExists('bp-micr-06'), false);
      db2.close();
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
