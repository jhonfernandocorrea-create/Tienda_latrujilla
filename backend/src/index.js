import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { randomUUID } from 'node:crypto';
import { pool } from './db.js';
import { INITIAL_MENU } from '../../src/data/initialData.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || '*',
  })
);
app.use(express.json());

const sessions = new Map();
app.post('/api/admin/login', (req, res) => {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return res.status(503).json({ error: 'ADMIN_PASSWORD no está configurada' });
  if (req.body?.password !== password) return res.status(401).json({ error: 'Clave incorrecta' });
  const token = randomUUID();
  sessions.set(token, Date.now() + 8 * 60 * 60 * 1000);
  res.json({ token });
});

function requireAdmin(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  const expiry = sessions.get(token);
  if (!expiry || expiry < Date.now()) {
    if (token) sessions.delete(token);
    return res.status(401).json({ error: 'Acceso de administrador requerido' });
  }
  next();
}

// Verificar estado del servidor y conexión a MySQL
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: 'connected' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Obtener todos los productos del menú
app.get('/api/productos', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM productos ORDER BY category, name');
    if (rows.length === 0) {
      for (const dish of INITIAL_MENU) {
        await pool.query(
          'INSERT IGNORE INTO productos (id, name, category, price, image, short_desc, badge, available) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [dish.id, dish.name, dish.category, dish.price, dish.image, dish.shortDesc, dish.badge, dish.available]
        );
      }
      const [seeded] = await pool.query('SELECT * FROM productos ORDER BY category, name');
      return res.json(seeded.map((row) => ({ ...row, shortDesc: row.short_desc })));
    }
    res.json(rows.map((row) => ({ ...row, shortDesc: row.short_desc })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crear o actualizar disponibilidad de un producto
app.patch('/api/productos/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { available, price } = req.body;
  try {
    await pool.query(
      'UPDATE productos SET available = COALESCE(?, available), price = COALESCE(?, price) WHERE id = ?',
      [available ?? null, price ?? null, id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/productos', requireAdmin, async (req, res) => {
  const d = req.body;
  try {
    await pool.query(
      'INSERT INTO productos (id, name, category, price, image, short_desc, badge, available) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [d.id, d.name, d.category, d.price, d.image, d.shortDesc, d.badge || null, d.available ?? true]
    );
    res.status(201).json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/productos/:id', requireAdmin, async (req, res) => {
  try { await pool.query('DELETE FROM productos WHERE id = ?', [req.params.id]); res.json({ ok: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// Listar pedidos recientes
app.get('/api/pedidos', requireAdmin, async (_req, res) => {
  try {
    const [pedidos] = await pool.query('SELECT * FROM pedidos ORDER BY created_at DESC LIMIT 50');
    const result = [];
    for (const p of pedidos) {
      const [items] = await pool.query('SELECT producto_id, product_name, quantity, unit_price FROM pedido_items WHERE pedido_id = ?', [p.id]);
      result.push({ id: `LT-${p.id}`, createdAt: p.created_at, customerName: p.customer_name, phone: p.phone, deliveryType: p.delivery_type, neighborhood: p.neighborhood, address: p.address, notes: p.notes, paymentMethod: p.payment_method, cashWith: p.cash_with, total: p.total, status: p.status, items: items.map((i) => ({ id: i.producto_id, name: i.product_name, price: i.unit_price, quantity: i.quantity })) });
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crear un nuevo pedido con sus ítems
app.post('/api/pedidos', async (req, res) => {
  const { customerName, phone, deliveryType, neighborhood, address, notes, paymentMethod, cashWith, total, items = [] } = req.body;

  if (!customerName || !phone || !Array.isArray(items)) {
    return res.status(400).json({ error: 'Datos del pedido incompletos' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO pedidos (customer_name, phone, delivery_type, neighborhood, address, notes, payment_method, cash_with, total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [customerName, phone, deliveryType || 'recoger', neighborhood || null, address || null, notes || null, paymentMethod || null, cashWith || null, total || 0]
    );

    const pedidoId = result.insertId;

    for (const item of items) {
      await conn.query(
        'INSERT INTO pedido_items (pedido_id, producto_id, quantity, unit_price, product_name) VALUES (?, ?, ?, ?, ?)',
        [pedidoId, item.id, item.quantity, item.price, item.name]
      );
    }

    await conn.commit();
    res.status(201).json({ ...req.body, id: `LT-${pedidoId}`, createdAt: new Date().toISOString(), status: 'nuevo' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// Actualizar estado de un pedido
app.patch('/api/pedidos/:id/status', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    await pool.query('UPDATE pedidos SET status = ? WHERE id = ?', [status, id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor backend escuchando en http://localhost:${PORT}`);
});
