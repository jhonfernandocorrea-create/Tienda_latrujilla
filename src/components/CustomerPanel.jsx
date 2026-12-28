import React, { useState, useMemo } from 'react';
import {
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Volume2,
  CheckCircle2,
  MapPin,
  Clock,
  PhoneCall,
  MessageCircle,
  Search,
  Store,
  Banknote,
  Smartphone,
  CreditCard,
  ShoppingBag,
  Sparkles,
  HandHelping,
} from 'lucide-react';
import { RESTAURANT_INFO } from '../data/initialData';
import { formatCOP, formatCOPForSpeech, paymentLabel } from '../utils/format';

const CATEGORIES = [
  { id: 'todo', label: 'Todo el menú' },
  { id: 'fritos', label: 'Chunchurria, oreja y butifarra' },
  { id: 'chuzos', label: 'Chuzos' },
  { id: 'bebidas', label: 'Bebidas' },
];

export default function CustomerPanel({ menu, onPlaceOrder, onSpeakText, onStepChange }) {
  const [step, setStep] = useState(1); // 1: Menú, 2: Revisar, 3: Mis datos, 4: Confirmado
  const [category, setCategory] = useState('todo');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState({}); // { [dishId]: qty }
  const [notes, setNotes] = useState('');

  // Datos del cliente
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [cashWith, setCashWith] = useState('');
  const [errors, setErrors] = useState({});
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [inPersonPlace, setInPersonPlace] = useState('');
  const [inPersonSentId, setInPersonSentId] = useState('');

  const goToStep = (nextStep) => {
    setStep(nextStep);
    if (onStepChange) onStepChange(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredMenu = useMemo(() => {
    return menu.filter((dish) => {
      const matchCat = category === 'todo' || dish.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q || dish.name.toLowerCase().includes(q) || dish.shortDesc.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [menu, category, search]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .map(([id, quantity]) => {
        const dish = menu.find((d) => d.id === id);
        if (!dish || quantity <= 0) return null;
        return { ...dish, quantity };
      })
      .filter(Boolean);
  }, [cart, menu]);

  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = 0;
  const total = subtotal;

  const updateQty = (dishId, delta) => {
    setCart((prev) => {
      const nextQty = (prev[dishId] || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[dishId];
        return copy;
      }
      return { ...prev, [dishId]: nextQty };
    });
  };

  const removeItem = (dishId) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[dishId];
      return copy;
    });
  };

  const handleRequestInPerson = async () => {
    const placeLabel = inPersonPlace.trim() || 'En el restaurante';
    const created = await onPlaceOrder({
      customerName: `Atención presencial (${placeLabel})`,
      phone: 'Presencial',
      neighborhood: 'Restaurante La Trujilla',
      address: placeLabel,
      deliveryType: 'presencial',
      paymentMethod: 'efectivo',
      cashWith: '',
      notes: 'El cliente solicita que el encargado se acerque a tomar su pedido en persona.',
      items: [],
      subtotal: 0,
      deliveryFee: 0,
      total: 0,
    });
    setInPersonSentId(created.id);
    setInPersonPlace('');
    onSpeakText(
      `Listo. Ya avisamos al encargado de La Trujilla para que se acerque a tomar su pedido en persona. Su turno es el ${created.id}.`
    );
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!customerName.trim()) {
      nextErrors.customerName = 'Por favor escriba su nombre para saber de quién es el pedido.';
    }
    if (phone.replace(/\D/g, '').length < 7) {
      nextErrors.phone = 'Por favor escriba un número de teléfono o celular válido.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      onSpeakText('Faltan algunos datos. Por favor revise los mensajes en rojo.');
      return;
    }

    const orderData = {
      customerName: customerName.trim(),
      phone: phone.trim(),
      neighborhood: 'Parque de Sabaneta / Centro',
      address: 'Recoge en el restaurante',
      deliveryType: 'recoger',
      paymentMethod,
      cashWith: paymentMethod === 'efectivo' ? cashWith.trim() : '',
      notes: notes.trim(),
      items: cartItems.map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
      })),
      subtotal,
      deliveryFee,
      total,
    };

    let created;
    try {
      created = await onPlaceOrder(orderData);
    } catch {
      setErrors({ submit: 'No se pudo enviar el pedido. Inténtelo de nuevo.' });
      return;
    }
    setConfirmedOrder(created);
    goToStep(4);
    onSpeakText(
      `¡Listo! Su pedido número ${created.id} en La Trujilla fue enviado correctamente. El total es ${formatCOPForSpeech(
        created.total
      )}.`
    );
  };

  const handleReset = () => {
    setCart({});
    setNotes('');
    setCashWith('');
    setErrors({});
    setConfirmedOrder(null);
    goToStep(1);
  };

  const buildWhatsAppLink = (order) => {
    const lines = [
      `Hola *Restaurante La Trujilla* (Sabaneta), hice el pedido *${order.id}*:`,
      '',
      ...order.items.map((i) => `• ${i.quantity}x ${i.name} (${formatCOP(i.price * i.quantity)})`),
      '',
      `Entrega: Recoger en el restaurante (${RESTAURANT_INFO.address})`,
      `Pago: ${paymentLabel(order.paymentMethod)}${
        order.cashWith ? ` (paga con ${formatCOP(order.cashWith)})` : ''
      }`,
      order.notes ? `Nota: ${order.notes}` : '',
      `*Total: ${formatCOP(order.total)}*`,
      `Cliente: ${order.customerName} (${order.phone})`,
    ].filter(Boolean);

    return `https://wa.me/${RESTAURANT_INFO.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  return (
    <section aria-label="Panel para pedir comida">
      {/* Navegación clara por pasos */}
      <nav className="steps-nav" aria-label="Pasos del pedido">
        {[
          { num: 1, label: 'Elegir comida' },
          { num: 2, label: 'Revisar pedido' },
          { num: 3, label: 'Mis datos' },
          { num: 4, label: '¡Listo!' },
        ].map((s) => {
          const isCurrent = step === s.num;
          const isDone = step > s.num;
          const canClick =
            (s.num === 1 && step !== 4) ||
            ((s.num === 2 || s.num === 3) && totalCount > 0 && step !== 4);

          return (
            <button
              key={s.num}
              type="button"
              className={`step-pill ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
              disabled={!canClick && !isCurrent}
              onClick={() => canClick && goToStep(s.num)}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span className="step-num">{isDone ? '✓' : s.num}</span>
              <span>{s.label}</span>
            </button>
          );
        })}
      </nav>

      {/* PASO 1: MENÚ */}
      {step === 1 && (
        <>
          <div className="welcome-hero">
            <div>
              <span className="hero-eyebrow">
                <Sparkles size={16} aria-hidden="true" /> Comida casera hecha en Sabaneta
              </span>
              <h2>¿Qué le provoca almorzar hoy?</h2>
              <p>
                Toque el botón grande <strong>“Agregar al pedido”</strong> debajo de cada plato. Si le
                cuesta leer, arriba puede agrandar la letra, activar alto contraste o escuchar en voz
                alta.
              </p>
              <div className="hero-quick-meta">
                <span>
                  <MapPin size={19} aria-hidden="true" /> {RESTAURANT_INFO.address}
                </span>
                <span>
                  <Clock size={19} aria-hidden="true" /> {RESTAURANT_INFO.hours}
                </span>
              </div>
            </div>
            <div className="hero-logo-card">
              <img src="/images/logo.jpg" alt="Logo oficial de Restaurante La Trujilla en Sabaneta" />
            </div>
          </div>

          <div className="voice-order-card" role="region" aria-label="Solicitar atención presencial">
            <div className="voice-order-text">
              <strong>🙋 ¿Prefiere que el encargado le tome el pedido en persona?</strong>
              <span>
                Si se le dificulta usar la página, toque este botón y alguien de La Trujilla irá a atenderlo.
              </span>
              <input
                type="text"
                className="inperson-input"
                placeholder="Su nombre o mesa (opcional, ej: Mesa 2)"
                value={inPersonPlace}
                onChange={(e) => setInPersonPlace(e.target.value)}
                aria-label="Su nombre o número de mesa (opcional)"
              />
            </div>
            <button
              type="button"
              className="btn-giant voice-order-btn"
              onClick={handleRequestInPerson}
            >
              <HandHelping size={24} aria-hidden="true" />
              <span>Pedir atención presencial</span>
            </button>
            {inPersonSentId && (
              <p className="voice-feedback" aria-live="polite">
                ¡Listo! Ya avisamos al encargado (Solicitud {inPersonSentId}). En un momento se acercan a tomar su pedido.
              </p>
            )}
          </div>

          <div className="menu-toolbar">
            <div className="category-row" role="group" aria-label="Filtrar por tipo de comida">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`cat-btn ${category === cat.id ? 'is-active' : ''}`}
                  onClick={() => setCategory(cat.id)}
                  aria-pressed={category === cat.id}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="search-box">
              <Search size={20} aria-hidden="true" />
              <label htmlFor="menu-search" className="sr-only">
                Buscar un plato
              </label>
              <input
                id="menu-search"
                type="search"
                placeholder="Buscar producto (ej: chunchurria)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {filteredMenu.length === 0 ? (
            <div className="panel-card" style={{ textAlign: 'center' }}>
              <h2>No encontramos ese plato</h2>
              <p className="section-lead">Pruebe borrando la búsqueda o tocando “Todo el menú”.</p>
              <button
                type="button"
                className="btn-giant btn-primary"
                style={{ maxWidth: 280 }}
                onClick={() => {
                  setSearch('');
                  setCategory('todo');
                }}
              >
                Ver todo el menú
              </button>
            </div>
          ) : (
            <div className="menu-grid">
              {filteredMenu.map((dish) => {
                const qty = cart[dish.id] || 0;
                return (
                  <article
                    key={dish.id}
                    className={`dish-card ${qty > 0 ? 'is-in-cart' : ''} ${
                      !dish.available ? 'is-sold-out' : ''
                    }`}
                  >
                    <div className="dish-photo-wrap">
                      <img src={dish.image} alt={dish.name} loading="lazy" />
                      <span className="dish-badge">
                        {dish.available ? dish.badge : 'Agotado hoy'}
                      </span>
                      {qty > 0 && (
                        <span className="dish-qty-corner" aria-live="polite">
                          En su pedido: {qty}
                        </span>
                      )}
                    </div>

                    <div className="dish-body">
                      <div className="dish-header-row">
                        <h3 className="dish-name">{dish.name}</h3>
                        <span className="dish-price">{formatCOP(dish.price)}</span>
                      </div>
                      <p className="dish-desc">{dish.shortDesc}</p>

                      <button
                        type="button"
                        className="dish-listen-btn"
                        onClick={() =>
                          onSpeakText(
                            `${dish.name}. Cuesta ${formatCOPForSpeech(dish.price)}. ${dish.shortDesc}${
                              !dish.available ? ' Por hoy está agotado.' : ''
                            }`
                          )
                        }
                      >
                        <Volume2 size={18} aria-hidden="true" />
                        <span>Escuchar este plato</span>
                      </button>

                      <div className="dish-actions">
                        {!dish.available ? (
                          <button type="button" className="btn-giant btn-secondary" disabled>
                            Agotado por hoy
                          </button>
                        ) : qty === 0 ? (
                          <button
                            type="button"
                            className="btn-giant btn-primary"
                            onClick={() => updateQty(dish.id, 1)}
                          >
                            <Plus size={22} aria-hidden="true" />
                            <span>Agregar al pedido</span>
                          </button>
                        ) : (
                          <div className="qty-stepper" role="group" aria-label={`Cantidad de ${dish.name}`}>
                            <button
                              type="button"
                              className="qty-btn qty-btn-minus"
                              onClick={() => updateQty(dish.id, -1)}
                              aria-label={`Quitar uno de ${dish.name}`}
                            >
                              <Minus size={22} aria-hidden="true" />
                            </button>
                            <span className="qty-value">{qty} agregado{qty > 1 ? 's' : ''}</span>
                            <button
                              type="button"
                              className="qty-btn"
                              onClick={() => updateQty(dish.id, 1)}
                              aria-label={`Agregar otro ${dish.name}`}
                            >
                              <Plus size={22} aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Barra fija inferior cuando hay platos seleccionados */}
          {totalCount > 0 && (
            <div className="sticky-cart-bar" role="region" aria-label="Resumen rápido de su pedido">
              <div className="sticky-cart-inner">
                <div className="sticky-cart-info">
                  <strong>
                    <ShoppingBag
                      size={20}
                      style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }}
                      aria-hidden="true"
                    />
                    {totalCount} {totalCount === 1 ? 'plato en su pedido' : 'platos en su pedido'} —{' '}
                    {formatCOP(subtotal)}
                  </strong>
                  <span>Toque el botón amarillo para continuar y revisar su pedido.</span>
                </div>
                <button
                  type="button"
                  className="btn-giant sticky-cart-btn"
                  onClick={() => goToStep(2)}
                >
                  <span>Ver mi pedido</span>
                  <ArrowRight size={22} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* PASO 2: REVISAR PEDIDO */}
      {step === 2 && (
        <div className="panel-card">
          <h2>Paso 2: Revise su pedido</h2>
          <p className="section-lead">
            Aquí puede cambiar cantidades, quitar algún plato o decirnos si desea algún cambio.
          </p>

          {cartItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
              <p className="section-lead">Todavía no ha agregado comida a su pedido.</p>
              <button
                type="button"
                className="btn-giant btn-primary"
                style={{ maxWidth: 280 }}
                onClick={() => goToStep(1)}
              >
                <ArrowLeft size={22} aria-hidden="true" />
                <span>Volver al menú</span>
              </button>
            </div>
          ) : (
            <>
              <div className="cart-list">
                {cartItems.map((item) => (
                  <div className="cart-item" key={item.id}>
                    <img src={item.image} alt={item.name} />
                    <div>
                      <h3>{item.name}</h3>
                      <p className="cart-item-price">
                        {formatCOP(item.price)} c/u · Subtotal: {formatCOP(item.price * item.quantity)}
                      </p>
                    </div>
                    <div className="cart-item-controls">
                      <div className="qty-stepper" aria-label={`Cantidad de ${item.name}`}>
                        <button
                          type="button"
                          className="qty-btn qty-btn-minus"
                          onClick={() => updateQty(item.id, -1)}
                          aria-label={`Quitar uno de ${item.name}`}
                        >
                          <Minus size={20} aria-hidden="true" />
                        </button>
                        <span className="qty-value">{item.quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateQty(item.id, 1)}
                          aria-label={`Agregar otro ${item.name}`}
                        >
                          <Plus size={20} aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="btn-remove"
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 size={18} aria-hidden="true" />
                        <span>Quitar</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="field" style={{ marginTop: '1.5rem' }}>
                <label htmlFor="order-notes">¿Alguna indicación especial para la cocina? (Opcional)</label>
                <span className="field-hint">
                  Ejemplo: sin cebolla, poca sal, carne bien blandita, sopa bien caliente.
                </span>
                <textarea
                  id="order-notes"
                  placeholder="Escriba aquí si desea algún cambio..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div style={{ marginTop: '1.5rem' }}>
                <strong style={{ fontSize: '1.08rem' }}>Entrega del pedido</strong>
                <div className="choice-grid">
                  <div className="choice-card is-selected" role="status">
                    <Store size={28} aria-hidden="true" />
                    <div>
                      <strong>Solo para recoger en el restaurante</strong>
                      <span>
                        {RESTAURANT_INFO.address} · Listo en {RESTAURANT_INFO.pickupEstimate} (sin costo adicional).
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="summary-box">
                <div className="summary-row">
                  <span>Valor de la comida</span>
                  <strong>{formatCOP(subtotal)}</strong>
                </div>
                <div className="summary-row">
                  <span>Recoger en el restaurante</span>
                  <strong>Gratis</strong>
                </div>
                <div className="summary-row summary-total">
                  <span>Total a pagar</span>
                  <span>{formatCOP(total)}</span>
                </div>
              </div>

              <div className="step-footer-actions">
                <button type="button" className="btn-giant btn-secondary" onClick={() => goToStep(1)}>
                  <ArrowLeft size={22} aria-hidden="true" />
                  <span>Agregar más comida</span>
                </button>
                <button type="button" className="btn-giant btn-green" onClick={() => goToStep(3)}>
                  <span>Continuar: escribir mis datos</span>
                  <ArrowRight size={22} aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* PASO 3: MIS DATOS Y ENVÍO */}
      {step === 3 && (
        <form className="panel-card" onSubmit={handleSubmitOrder} noValidate>
          <h2>Paso 3: Sus datos para entregar el pedido</h2>
          <p className="section-lead">
            Llene estos pocos datos para que La Trujilla prepare su pedido y lo tenga listo para recoger en tienda.
          </p>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="customer-name">Nombre completo *</label>
              <input
                id="customer-name"
                type="text"
                autoComplete="name"
                placeholder="Ej: Doña María López"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
              {errors.customerName && <span className="field-error">{errors.customerName}</span>}
            </div>

            <div className="field">
              <label htmlFor="customer-phone">Teléfono o celular *</label>
              <input
                id="customer-phone"
                type="tel"
                autoComplete="tel"
                placeholder="Ej: 300 123 4567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              {errors.phone && <span className="field-error">{errors.phone}</span>}
            </div>

            <div className="field field-full">
              <label>¿Cómo va a pagar?</label>
              <div className="choice-grid">
                <button
                  type="button"
                  className={`choice-card ${paymentMethod === 'efectivo' ? 'is-selected' : ''}`}
                  onClick={() => setPaymentMethod('efectivo')}
                  aria-pressed={paymentMethod === 'efectivo'}
                >
                  <Banknote size={28} aria-hidden="true" />
                  <div>
                    <strong>Efectivo</strong>
                    <span>Paga cuando reciba la comida</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`choice-card ${paymentMethod === 'nequi' ? 'is-selected' : ''}`}
                  onClick={() => setPaymentMethod('nequi')}
                  aria-pressed={paymentMethod === 'nequi'}
                >
                  <Smartphone size={28} aria-hidden="true" />
                  <div>
                    <strong>Nequi / Bancolombia</strong>
                    <span>Transferencia fácil</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`choice-card ${paymentMethod === 'datafono' ? 'is-selected' : ''}`}
                  onClick={() => setPaymentMethod('datafono')}
                  aria-pressed={paymentMethod === 'datafono'}
                >
                  <CreditCard size={28} aria-hidden="true" />
                  <div>
                    <strong>Datáfono</strong>
                    <span>Paga con tarjeta al recibir</span>
                  </div>
                </button>
              </div>
            </div>

            {paymentMethod === 'efectivo' && (
              <div className="field field-full">
                <label htmlFor="cash-with">¿Con cuánto billete paga? (Opcional)</label>
                <span className="field-hint">
                  Así nuestro domiciliario lleva sus devueltas exactas. Total a pagar: {formatCOP(total)}.
                </span>
                <input
                  id="cash-with"
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="Ej: 50000"
                  value={cashWith}
                  onChange={(e) => setCashWith(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="summary-box">
            <div className="summary-row">
              <span>Platos elegidos</span>
              <strong>{totalCount}</strong>
            </div>
            <div className="summary-row">
              <span>Entrega</span>
              <strong>Recoger en el restaurante ({RESTAURANT_INFO.address})</strong>
            </div>
            <div className="summary-row summary-total">
              <span>Total a pagar</span>
              <span>{formatCOP(total)}</span>
            </div>
          </div>

          <div className="step-footer-actions">
            <button type="button" className="btn-giant btn-secondary" onClick={() => goToStep(2)}>
              <ArrowLeft size={22} aria-hidden="true" />
              <span>Volver atrás</span>
            </button>
            <button type="submit" className="btn-giant btn-green">
              <CheckCircle2 size={24} aria-hidden="true" />
              <span>Confirmar y enviar pedido</span>
            </button>
          </div>
        </form>
      )}

      {/* PASO 4: CONFIRMACIÓN */}
      {step === 4 && confirmedOrder && (
        <div className="panel-card confirm-card">
          <div className="confirm-icon">
            <CheckCircle2 size={46} aria-hidden="true" />
          </div>
          <h2>¡Gracias, {confirmedOrder.customerName}!</h2>
          <p className="section-lead">
            Su pedido ya llegó a la cocina de <strong>La Trujilla</strong> en Sabaneta.
          </p>

          <div className="confirm-order-number">Pedido {confirmedOrder.id}</div>

          <div className="summary-box" style={{ textAlign: 'left', maxWidth: 560, margin: '0 auto' }}>
            <div className="summary-row">
              <span>Tiempo estimado</span>
              <strong>
                {confirmedOrder.deliveryType === 'domicilio'
                  ? RESTAURANT_INFO.deliveryEstimate
                  : RESTAURANT_INFO.pickupEstimate}
              </strong>
            </div>
            <div className="summary-row">
              <span>Entrega</span>
              <strong>
                {confirmedOrder.deliveryType === 'domicilio'
                  ? `${confirmedOrder.neighborhood} — ${confirmedOrder.address}`
                  : 'Recoger en el restaurante'}
              </strong>
            </div>
            <div className="summary-row">
              <span>Pago</span>
              <strong>{paymentLabel(confirmedOrder.paymentMethod)}</strong>
            </div>
            <div className="summary-row summary-total">
              <span>Total</span>
              <span>{formatCOP(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="confirm-actions">
            <button
              type="button"
              className="btn-giant btn-secondary"
              onClick={() =>
                onSpeakText(
                  `Pedido número ${confirmedOrder.id} recibido en La Trujilla. Total ${formatCOPForSpeech(
                    confirmedOrder.total
                  )}. Tiempo estimado ${
                    confirmedOrder.deliveryType === 'domicilio'
                      ? RESTAURANT_INFO.deliveryEstimate
                      : RESTAURANT_INFO.pickupEstimate
                  }.`
                )
              }
            >
              <Volume2 size={22} aria-hidden="true" />
              <span>Escuchar resumen</span>
            </button>

            <a
              className="btn-giant btn-whatsapp"
              href={buildWhatsAppLink(confirmedOrder)}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={22} aria-hidden="true" />
              <span>Enviar copia por WhatsApp</span>
            </a>

            <a className="btn-giant btn-secondary" href={RESTAURANT_INFO.phoneHref}>
              <PhoneCall size={22} aria-hidden="true" />
              <span>Llamar al restaurante</span>
            </a>

            <button type="button" className="btn-giant btn-primary" onClick={handleReset}>
              <span>Hacer otro pedido</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
