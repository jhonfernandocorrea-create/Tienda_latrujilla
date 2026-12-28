import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || '*',
  })
);
app.use(express.json());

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
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crear o actualizar disponibilidad de un producto
app.patch('/api/productos/:id', async (req, res) => {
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

// Listar pedidos recientes
app.get('/api/pedidos', async (_req, res) => {
  try {
    const [pedidos] = await pool.query('SELECT * FROM pedidos ORDER BY created_at DESC LIMIT 50');
    res.json(pedidos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crear un nuevo pedido con sus ítems
app.post('/api/pedidos', async (req, res) => {
  const { customer_name, phone, delivery_type, neighborhood, address, notes, total, items } = req.body;

  if (!customer_name || !phone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Datos del pedido incompletos' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO pedidos (customer_name, phone, delivery_type, neighborhood, address, notes, total)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [customer_name, phone, delivery_type || 'domicilio', neighborhood || null, address || null, notes || null, total]
    );

    const pedidoId = result.insertId;

    for (const item of items) {
      await conn.query(
        'INSERT INTO pedido_items (pedido_id, producto_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [pedidoId, item.producto_id, item.quantity, item.unit_price]
      );
    }

    await conn.commit();
    res.status(201).json({ ok: true, id: pedidoId });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// Actualizar estado de un pedido
app.patch('/api/pedidos/:id/status', async (req, res) => {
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
