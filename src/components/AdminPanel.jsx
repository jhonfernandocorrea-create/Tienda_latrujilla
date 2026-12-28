import React, { useState, useMemo } from 'react';
import {
  Lock,
  LogOut,
  ClipboardList,
  UtensilsCrossed,
  PhoneCall,
  Printer,
  PlusCircle,
  BellRing,
  Check,
  XCircle,
  Trash2,
  ImagePlus,
} from 'lucide-react';
import { ORDER_STATUSES } from '../data/initialData';
import { formatCOP, formatTime, minutesSince, paymentLabel } from '../utils/format';

export default function AdminPanel({
  orders,
  menu,
  onUpdateOrderStatus,
  onToggleDishAvailability,
  onUpdateDishPrice,
  onAddDish,
  onDeleteDish,
  latestAlert,
  onDismissAlert,
  onAuthenticate,
}) {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState('pedidos'); // pedidos | menu
  const [statusFilter, setStatusFilter] = useState('todos');

  // Formulario para agregar un nuevo plato
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDishName, setNewDishName] = useState('');
  const [newDishPrice, setNewDishPrice] = useState('');
  const [newDishCategory, setNewDishCategory] = useState('fritos');
  const [newDishDesc, setNewDishDesc] = useState('');
  const [newDishImage, setNewDishImage] = useState('');

  const handleUnlock = async (e) => {
    e.preventDefault();
    try {
      const accepted = await onAuthenticate(pinInput.trim());
      if (accepted) {
      setUnlocked(true);
      setPinError('');
      setPinInput('');
      } else setPinError('Clave incorrecta.');
    } catch {
      setPinError('No se pudo verificar la clave. Revise la conexión e inténtelo de nuevo.');
    }
  };

  const stats = useMemo(() => {
    const nuevo = orders.filter((o) => o.status === 'nuevo').length;
    const preparando = orders.filter((o) => o.status === 'preparando').length;
    const enCamino = orders.filter((o) => o.status === 'en_camino').length;
    const ventas = orders
      .filter((o) => o.status !== 'cancelado')
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    return { nuevo, preparando, enCamino, ventas };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const sorted = [...orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (statusFilter === 'todos') return sorted;
    return sorted.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxW = 640;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setNewDishImage(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleCreateDish = (e) => {
    e.preventDefault();
    if (!newDishName.trim() || !Number(newDishPrice)) return;
    onAddDish({
      id: `plato-${Date.now()}`,
      name: newDishName.trim(),
      category: newDishCategory,
      price: Number(newDishPrice),
      image: newDishImage || '/images/logo.jpg',
      shortDesc: newDishDesc.trim() || 'Preparado con la receta tradicional de La Trujilla.',
      badge: 'Nuevo',
      available: true,
    });
    setNewDishName('');
    setNewDishPrice('');
    setNewDishDesc('');
    setNewDishImage('');
    setShowAddForm(false);
  };

  if (!unlocked) {
    return (
      <section className="panel-card pin-gate" aria-label="Acceso administrador">
        <div className="confirm-icon" style={{ background: 'var(--brand-espresso)' }}>
          <Lock size={38} aria-hidden="true" />
        </div>
        <h2>Panel Administrador</h2>
        <p className="section-lead">
          Área exclusiva del restaurante <strong>La Trujilla</strong> para ver pedidos, cambiar estados
          y administrar precios del menú.
        </p>
        <form onSubmit={handleUnlock} className="field" style={{ gap: '0.85rem' }}>
          <label htmlFor="admin-pin">Ingrese la clave de administrador</label>
          <input
            id="admin-pin"
            type="password"
            inputMode="numeric"
            className="pin-input"
            maxLength={6}
            placeholder="••••"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
          />
          {pinError && <span className="field-error">{pinError}</span>}
          <button type="submit" className="btn-giant btn-primary">
            Entrar al panel
          </button>
        </form>
      </section>
    );
  }

  return (
    <section aria-label="Panel Administrador de La Trujilla">
      <div className="admin-header-bar">
        <div>
          <h2>Panel Administrador — La Trujilla</h2>
          <span className="field-hint">Sabaneta, Antioquia · Pedidos sincronizados en tiempo real</span>
        </div>
        <button type="button" className="btn-small" onClick={() => setUnlocked(false)}>
          <LogOut size={18} aria-hidden="true" />
          <span>Bloquear panel</span>
        </button>
      </div>

      {latestAlert && (
        <div className="live-alert" role="status" aria-live="polite">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <BellRing size={22} aria-hidden="true" />
            {latestAlert}
          </span>
          <button type="button" className="btn-small" onClick={onDismissAlert}>
            Entendido
          </button>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <span>Pedidos nuevos</span>
          <strong>{stats.nuevo}</strong>
        </div>
        <div className="stat-card">
          <span>En cocina</span>
          <strong>{stats.preparando}</strong>
        </div>
        <div className="stat-card">
          <span>Listos / En camino</span>
          <strong>{stats.enCamino}</strong>
        </div>
        <div className="stat-card">
          <span>Ventas registradas</span>
          <strong>{formatCOP(stats.ventas)}</strong>
        </div>
      </div>

      <div className="admin-tabs">
        <button
          type="button"
          className={`cat-btn ${activeTab === 'pedidos' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('pedidos')}
        >
          <ClipboardList size={19} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} />
          Pedidos ({orders.length})
        </button>
        <button
          type="button"
          className={`cat-btn ${activeTab === 'menu' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('menu')}
        >
          <UtensilsCrossed size={19} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} />
          Menú y precios ({menu.length})
        </button>
      </div>

      {activeTab === 'pedidos' && (
        <>
          <div className="category-row" style={{ marginBottom: '1.1rem' }}>
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'nuevo', label: `Nuevos (${stats.nuevo})` },
              { id: 'preparando', label: `En cocina (${stats.preparando})` },
              { id: 'en_camino', label: `En camino (${stats.enCamino})` },
              { id: 'entregado', label: 'Entregados' },
              { id: 'cancelado', label: 'Cancelados' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`btn-small ${statusFilter === f.id ? 'is-active' : ''}`}
                style={
                  statusFilter === f.id
                    ? { background: 'var(--brand-espresso)', color: '#fff', borderColor: 'var(--brand-espresso)' }
                    : undefined
                }
                onClick={() => setStatusFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="panel-card" style={{ textAlign: 'center' }}>
              <p className="section-lead" style={{ marginBottom: 0 }}>
                No hay pedidos en este estado por el momento.
              </p>
            </div>
          ) : (
            <div className="orders-grid">
              {filteredOrders.map((order) => {
                const statusInfo = ORDER_STATUSES[order.status] || ORDER_STATUSES.nuevo;
                const changeNeeded =
                  order.paymentMethod === 'efectivo' && Number(order.cashWith) > order.total
                    ? Number(order.cashWith) - order.total
                    : 0;

                return (
                  <article key={order.id} className={`order-card status-${order.status}`}>
                    <div className="order-card-top">
                      <div>
                        <div className="order-id">{order.id}</div>
                        <span className="field-hint">
                          {formatTime(order.createdAt)} · {minutesSince(order.createdAt)}
                        </span>
                      </div>
                      <span className={`status-chip ${statusInfo.color}`}>{statusInfo.label}</span>
                    </div>

                    <div>
                      <div className="order-customer">{order.customerName}</div>
                      <div className="order-meta">
                        <span>
                          <PhoneCall size={14} style={{ display: 'inline', marginRight: 4 }} />
                          <a href={`tel:${order.phone}`}>{order.phone}</a>
                        </span>
                        <span>
                          <strong>
                            {order.deliveryType === 'presencial'
                              ? 'Atención presencial:'
                              : order.deliveryType === 'domicilio'
                              ? 'Domicilio:'
                              : 'Recoge en local:'}
                          </strong>{' '}
                          {order.deliveryType === 'presencial'
                            ? order.address
                            : order.deliveryType === 'domicilio'
                            ? `${order.neighborhood} — ${order.address}`
                            : 'Restaurante La Trujilla'}
                        </span>
                        <span>
                          <strong>Pago:</strong> {paymentLabel(order.paymentMethod)}
                          {order.cashWith ? ` (paga con ${formatCOP(order.cashWith)})` : ''}
                          {changeNeeded > 0 ? ` — Llevar devueltas: ${formatCOP(changeNeeded)}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="order-items-box">
                      <ul>
                        {order.items.map((item) => (
                          <li key={item.id}>
                            <strong>{item.quantity}x</strong> {item.name} —{' '}
                            {formatCOP(item.price * item.quantity)}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {order.notes && (
                      <div className="order-note-box">
                        <strong>Nota del cliente:</strong> {order.notes}
                      </div>
                    )}

                    <div className="order-card-total">
                      <span>Total del pedido</span>
                      <span>{formatCOP(order.total)}</span>
                    </div>

                    <div className="order-actions">
                      {statusInfo.next && (
                        <button
                          type="button"
                          className="btn-giant btn-green"
                          onClick={() => onUpdateOrderStatus(order.id, statusInfo.next)}
                        >
                          <Check size={18} aria-hidden="true" />
                          <span>{statusInfo.nextLabel}</span>
                        </button>
                      )}
                      <button type="button" className="btn-small" onClick={() => window.print()}>
                        <Printer size={18} aria-hidden="true" />
                        <span>Imprimir</span>
                      </button>
                      {order.status !== 'entregado' && order.status !== 'cancelado' && (
                        <button
                          type="button"
                          className="btn-small"
                          style={{ color: 'var(--brand-cherry)', borderColor: 'var(--brand-cherry)' }}
                          onClick={() => onUpdateOrderStatus(order.id, 'cancelado')}
                        >
                          <XCircle size={18} aria-hidden="true" />
                          <span>Cancelar</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {activeTab === 'menu' && (
        <div className="panel-card">
          <div className="admin-header-bar" style={{ marginBottom: '1rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.35rem' }}>Administrar platos y precios</h3>
              <span className="field-hint">
                Los cambios se reflejan de inmediato en el panel de clientes.
              </span>
            </div>
            <button
              type="button"
              className="btn-small"
              style={{ background: 'var(--brand-olive)', color: '#fff', borderColor: 'var(--brand-olive)' }}
              onClick={() => setShowAddForm((v) => !v)}
            >
              <PlusCircle size={18} aria-hidden="true" />
              <span>{showAddForm ? 'Cerrar formulario' : 'Agregar plato'}</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateDish}
              className="summary-box"
              style={{ marginBottom: '1.25rem', marginTop: 0 }}
            >
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="new-dish-name">Nombre del plato *</label>
                  <input
                    id="new-dish-name"
                    required
                    value={newDishName}
                    onChange={(e) => setNewDishName(e.target.value)}
                    placeholder="Ej: Mondongo tradicional"
                  />
                </div>
                <div className="field">
                  <label htmlFor="new-dish-price">Precio (COP) *</label>
                  <input
                    id="new-dish-price"
                    type="number"
                    min="1000"
                    step="500"
                    required
                    value={newDishPrice}
                    onChange={(e) => setNewDishPrice(e.target.value)}
                    placeholder="Ej: 26000"
                  />
                </div>
                <div className="field">
                  <label htmlFor="new-dish-cat">Categoría</label>
                  <select
                    id="new-dish-cat"
                    value={newDishCategory}
                    onChange={(e) => setNewDishCategory(e.target.value)}
                  >
                    <option value="fritos">Chunchurria, oreja y butifarra</option>
                    <option value="chuzos">Chuzos</option>
                    <option value="bebidas">Bebidas</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="new-dish-desc">Descripción corta</label>
                  <input
                    id="new-dish-desc"
                    value={newDishDesc}
                    onChange={(e) => setNewDishDesc(e.target.value)}
                    placeholder="Ej: Con arroz, aguacate, banano y arepa."
                  />
                </div>
                <div className="field field-full">
                  <label htmlFor="new-dish-image">Foto del producto (opcional)</label>
                  <span className="field-hint">
                    Puede subir una foto desde su computador o celular. Si no sube una, se usará el logo de La Trujilla.
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.85rem' }}>
                    <label
                      htmlFor="new-dish-image"
                      className="btn-small"
                      style={{ cursor: 'pointer', margin: 0 }}
                    >
                      <ImagePlus size={18} aria-hidden="true" />
                      <span>{newDishImage ? 'Cambiar foto' : 'Subir foto del producto'}</span>
                    </label>
                    <input
                      id="new-dish-image"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      style={{ display: 'none' }}
                    />
                    {newDishImage && (
                      <img
                        src={newDishImage}
                        alt="Vista previa del producto"
                        style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--border-soft)' }}
                      />
                    )}
                  </div>
                </div>
              </div>
              <button
                type="submit"
                className="btn-giant btn-green"
                style={{ maxWidth: 280, marginTop: '1rem' }}
              >
                Guardar plato en el menú
              </button>
            </form>
          )}

          <div className="admin-menu-list">
            {menu.map((dish) => (
              <div key={dish.id} className="admin-menu-row">
                <img src={dish.image} alt={dish.name} />
                <div>
                  <strong style={{ fontSize: '1.1rem' }}>{dish.name}</strong>
                  <p className="field-hint" style={{ margin: '0.2rem 0 0' }}>
                    {dish.shortDesc}
                  </p>
                </div>
                <div className="admin-menu-controls">
                  <label className="sr-only" htmlFor={`price-${dish.id}`}>
                    Precio de {dish.name}
                  </label>
                  <input
                    id={`price-${dish.id}`}
                    type="number"
                    min="0"
                    step="500"
                    className="price-edit-input"
                    value={dish.price}
                    onChange={(e) => onUpdateDishPrice(dish.id, Number(e.target.value))}
                  />
                  <button
                    type="button"
                    className="btn-small"
                    style={
                      dish.available
                        ? { background: 'var(--brand-olive)', color: '#fff', borderColor: 'var(--brand-olive)' }
                        : { background: 'var(--brand-cherry)', color: '#fff', borderColor: 'var(--brand-cherry)' }
                    }
                    onClick={() => onToggleDishAvailability(dish.id)}
                  >
                    {dish.available ? 'Disponible' : 'Agotado'}
                  </button>
                  <button
                    type="button"
                    className="btn-small"
                    style={{ color: 'var(--brand-cherry)', borderColor: 'var(--brand-cherry)' }}
                    onClick={() => onDeleteDish(dish.id)}
                    aria-label={`Eliminar ${dish.name}`}
                  >
                    <Trash2 size={17} aria-hidden="true" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
