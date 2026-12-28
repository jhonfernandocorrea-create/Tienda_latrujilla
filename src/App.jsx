import React, { useState, useEffect, useCallback } from 'react';
import { Utensils, ShieldCheck } from 'lucide-react';
import AccessibilityBar from './components/AccessibilityBar';
import CustomerPanel from './components/CustomerPanel';
import AdminPanel from './components/AdminPanel';
import HelpModal from './components/HelpModal';
import { RESTAURANT_INFO } from './data/initialData';
import {
  loadMenu,
  saveMenu,
  loadOrders,
  saveOrders,
  getNextOrderId,
  loadPrefs,
  savePrefs,
  subscribeSync,
} from './utils/storage';
import { speakText, stopSpeaking } from './utils/speech';

export default function App() {
  const [panel, setPanel] = useState('cliente'); // cliente | admin
  const [menu, setMenu] = useState(() => loadMenu());
  const [orders, setOrders] = useState(() => loadOrders());
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [customerStep, setCustomerStep] = useState(1);
  const [latestAlert, setLatestAlert] = useState('');

  // Aplicar preferencias de accesibilidad en <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-text-size', prefs.textSize || 'normal');
    document.documentElement.setAttribute('data-contrast', prefs.highContrast ? 'high' : 'normal');
    savePrefs(prefs);
  }, [prefs]);

  // Sincronización en tiempo real entre pestañas del navegador
  useEffect(() => {
    const unsubscribe = subscribeSync((msg) => {
      if (msg?.type === 'ORDERS_UPDATED' && Array.isArray(msg.orders)) {
        setOrders(msg.orders);
        const newest = msg.orders[0];
        if (newest?.status === 'nuevo') {
          setLatestAlert(`Nuevo pedido recibido: ${newest.id} de ${newest.customerName}`);
        }
      }
      if (msg?.type === 'MENU_UPDATED' && Array.isArray(msg.menu)) {
        setMenu(msg.menu);
      }
    });
    return unsubscribe;
  }, []);

  const handleSpeak = useCallback((text) => {
    setIsSpeaking(true);
    const started = speakText(text, () => setIsSpeaking(false));
    if (!started) setIsSpeaking(false);
  }, []);

  const handleStopSpeaking = useCallback(() => {
    stopSpeaking();
    setIsSpeaking(false);
  }, []);

  const handleReadPage = () => {
    if (panel === 'admin') {
      const pending = orders.filter((o) => o.status === 'nuevo').length;
      handleSpeak(
        `Está en el panel administrador de La Trujilla. Actualmente hay ${pending} pedidos nuevos por atender.`
      );
      return;
    }

    if (customerStep === 1) {
      handleSpeak(
        `Bienvenido a Restaurante La Trujilla en Sabaneta. Está en el paso 1: elegir comida. Toque el botón Agregar al pedido en los platos que desee.`
      );
    } else if (customerStep === 2) {
      handleSpeak(
        `Está en el paso 2: revisar su pedido. Puede cambiar cantidades, elegir domicilio o recoger en el restaurante y continuar.`
      );
    } else if (customerStep === 3) {
      handleSpeak(
        `Está en el paso 3: escribir sus datos. Ingrese su nombre, teléfono, dirección y cómo va a pagar.`
      );
    } else {
      handleSpeak(`Su pedido en La Trujilla ya fue enviado. Muchas gracias por su compra.`);
    }
  };

  const handlePlaceOrder = (orderData) => {
    const newOrder = {
      ...orderData,
      id: getNextOrderId(),
      createdAt: new Date().toISOString(),
      status: 'nuevo',
    };
    const nextOrders = [newOrder, ...orders];
    setOrders(nextOrders);
    saveOrders(nextOrders);
    setLatestAlert(`Nuevo pedido recibido: ${newOrder.id} de ${newOrder.customerName}`);
    return newOrder;
  };

  const handleUpdateOrderStatus = (orderId, nextStatus) => {
    const nextOrders = orders.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o));
    setOrders(nextOrders);
    saveOrders(nextOrders);
  };

  const handleToggleDishAvailability = (dishId) => {
    const nextMenu = menu.map((d) => (d.id === dishId ? { ...d, available: !d.available } : d));
    setMenu(nextMenu);
    saveMenu(nextMenu);
  };

  const handleUpdateDishPrice = (dishId, nextPrice) => {
    const nextMenu = menu.map((d) =>
      d.id === dishId ? { ...d, price: Math.max(0, Number(nextPrice) || 0) } : d
    );
    setMenu(nextMenu);
    saveMenu(nextMenu);
  };

  const handleAddDish = (dish) => {
    const nextMenu = [...menu, dish];
    setMenu(nextMenu);
    saveMenu(nextMenu);
  };

  const handleDeleteDish = (dishId) => {
    const nextMenu = menu.filter((d) => d.id !== dishId);
    setMenu(nextMenu);
    saveMenu(nextMenu);
  };

  const newOrdersCount = orders.filter((o) => o.status === 'nuevo').length;

  return (
    <div className="app-shell">
      <AccessibilityBar
        textSize={prefs.textSize}
        onTextSizeChange={(textSize) => setPrefs((p) => ({ ...p, textSize }))}
        highContrast={prefs.highContrast}
        onToggleContrast={() => setPrefs((p) => ({ ...p, highContrast: !p.highContrast }))}
        isSpeaking={isSpeaking}
        onReadPage={handleReadPage}
        onStopSpeaking={handleStopSpeaking}
        onOpenHelp={() => setHelpOpen(true)}
      />

      <header className="site-header">
        <div className="site-header-inner">
          <button
            type="button"
            className="brand-lockup"
            onClick={() => setPanel('cliente')}
            aria-label="Ir al inicio de pedidos de Restaurante La Trujilla"
          >
            <span className="brand-logo-wrap">
              <img src="/images/logo.jpg" alt="Logo Restaurante La Trujilla" />
            </span>
            <div>
              <h1 className="brand-title">La Trujilla</h1>
              <p className="brand-subtitle">
                {RESTAURANT_INFO.tagline} · {RESTAURANT_INFO.city}
              </p>
            </div>
          </button>

          <nav className="panel-switcher" aria-label="Cambiar de panel">
            <button
              type="button"
              className={`switch-btn ${panel === 'cliente' ? 'is-active' : ''}`}
              onClick={() => setPanel('cliente')}
              aria-pressed={panel === 'cliente'}
            >
              <Utensils size={19} aria-hidden="true" />
              <span>Pedir comida</span>
            </button>
            <button
              type="button"
              className={`switch-btn ${panel === 'admin' ? 'is-active' : ''}`}
              onClick={() => setPanel('admin')}
              aria-pressed={panel === 'admin'}
            >
              <ShieldCheck size={19} aria-hidden="true" />
              <span>Administrador</span>
              {newOrdersCount > 0 && (
                <span className="badge-count" aria-label={`${newOrdersCount} pedidos nuevos`}>
                  {newOrdersCount}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      <main className="main-container">
        {panel === 'cliente' ? (
          <CustomerPanel
            menu={menu}
            onPlaceOrder={handlePlaceOrder}
            onSpeakText={handleSpeak}
            onStepChange={setCustomerStep}
          />
        ) : (
          <AdminPanel
            orders={orders}
            menu={menu}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onToggleDishAvailability={handleToggleDishAvailability}
            onUpdateDishPrice={handleUpdateDishPrice}
            onAddDish={handleAddDish}
            onDeleteDish={handleDeleteDish}
            latestAlert={latestAlert}
            onDismissAlert={() => setLatestAlert('')}
          />
        )}
      </main>

      <footer className="site-footer">
        <strong>Restaurante {RESTAURANT_INFO.name}</strong> — {RESTAURANT_INFO.address},{' '}
        {RESTAURANT_INFO.city} · Teléfono: {RESTAURANT_INFO.phoneDisplay} · {RESTAURANT_INFO.hours}
      </footer>

      <HelpModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
