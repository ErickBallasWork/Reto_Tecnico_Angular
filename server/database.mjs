import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

function formatLocalIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(baseDate, days) {
  const copy = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + days
  );
  return formatLocalIsoDate(copy);
}

function addOneYear(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const probe = new Date(y + 1, m - 1, d);
  const day = probe.getMonth() !== m - 1 ? 28 : d;
  return `${String(y + 1).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function buildSeedProducts() {
  const now = new Date();
  const rel1 = addDays(now, 0);
  const rel2 = addDays(now, 5);
  const rel3 = addDays(now, 10);
  const rel4 = addDays(now, 15);
  const rel5 = addDays(now, 20);
  const rel6 = addDays(now, 30);

  return [
    {
      id: 'bp-vsig-01',
      name: 'Tarjetas de Crédito Visa Signature',
      description:
        'Tarjeta premium con acceso ilimitado a salas VIP internacionales, acumulación de millas y seguros de viaje.',
      logo: '/logos/visa-signature.svg',
      date_release: rel1,
      date_revision: addOneYear(rel1),
    },
    {
      id: 'bp-ahfl-02',
      name: 'Cuenta Ahorros Flexible',
      description:
        'Cuenta de ahorros 100% digital sin monto mínimo de apertura con rentabilidad escalonada y retiros sin costo.',
      logo: '/logos/ahorros-flexible.svg',
      date_release: rel2,
      date_revision: addOneYear(rel2),
    },
    {
      id: 'bp-hipo-03',
      name: 'Crédito Hipotecario',
      description:
        'Financiamiento para vivienda nueva o usada con tasa preferencial fija y plazos flexibles de hasta 20 años.',
      logo: '/logos/credito-hipotecario.svg',
      date_release: rel3,
      date_revision: addOneYear(rel3),
    },
    {
      id: 'bp-plaz-04',
      name: 'Inversiones Plazo Fijo',
      description:
        'Depósito a plazo fijo con tasa garantizada desde 31 días, respaldo sólido y opción de renovación automática.',
      logo: '/logos/plazo-fijo.svg',
      date_release: rel4,
      date_revision: addOneYear(rel4),
    },
    {
      id: 'bp-ccem-05',
      name: 'Cuenta Corriente Empresarial',
      description:
        'Solución integral de liquidez corporativa con pagos masivos, recaudación en línea y banca empresarial.',
      logo: '/logos/cuenta-empresarial.svg',
      date_release: rel5,
      date_revision: addOneYear(rel5),
    },
    {
      id: 'bp-micr-06',
      name: 'Microcrédito Impulso',
      description:
        'Capital de trabajo e inversión productiva para emprendedores y microempresarios con aprobación ágil.',
      logo: '',
      date_release: rel6,
      date_revision: addOneYear(rel6),
    },
  ];
}

export function createProductDatabase(
  dbPath,
  defaultAuthorId = 'bp-officer-2026'
) {
  if (dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      logo TEXT NOT NULL,
      date_release TEXT NOT NULL,
      date_revision TEXT NOT NULL,
      author_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS total FROM products').get();
  if (countRow.total === 0) {
    const insertSeed = db.prepare(`
      INSERT OR IGNORE INTO products (id, name, description, logo, date_release, date_revision, author_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec('BEGIN TRANSACTION;');
    try {
      for (const item of buildSeedProducts()) {
        insertSeed.run(
          item.id,
          item.name,
          item.description,
          item.logo,
          item.date_release,
          item.date_revision,
          defaultAuthorId
        );
      }
      db.exec('COMMIT;');
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    }
  }

  const selectAllStmt = db.prepare(`
    SELECT id, name, description, logo, date_release, date_revision
    FROM products
    ORDER BY rowid ASC
  `);
  const existsStmt = db.prepare('SELECT 1 AS found FROM products WHERE id = ? LIMIT 1');
  const ownerStmt = db.prepare('SELECT author_id FROM products WHERE id = ? LIMIT 1');
  const insertStmt = db.prepare(`
    INSERT INTO products (id, name, description, logo, date_release, date_revision, author_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const updateStmt = db.prepare(`
    UPDATE products
    SET name = ?, description = ?, logo = ?, date_release = ?, date_revision = ?, updated_at = datetime('now')
    WHERE id = ?
  `);
  const deleteStmt = db.prepare('DELETE FROM products WHERE id = ?');

  return {
    getAllProducts() {
      return selectAllStmt.all().map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        logo: row.logo,
        date_release: row.date_release,
        date_revision: row.date_revision,
      }));
    },

    productExists(id) {
      return Boolean(existsStmt.get(id));
    },

    getProductOwner(id) {
      const row = ownerStmt.get(id);
      return row ? row.author_id : null;
    },

    createProduct(product, authorId) {
      insertStmt.run(
        product.id,
        product.name,
        product.description,
        product.logo,
        product.date_release,
        product.date_revision,
        authorId
      );
      return product;
    },

    updateProduct(product) {
      updateStmt.run(
        product.name,
        product.description,
        product.logo,
        product.date_release,
        product.date_revision,
        product.id
      );
      return product;
    },

    deleteProduct(id) {
      return deleteStmt.run(id).changes > 0;
    },

    close() {
      db.close();
    },
  };
}
