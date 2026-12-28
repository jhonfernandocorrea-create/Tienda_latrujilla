import { INITIAL_MENU, INITIAL_ORDERS } from '../data/initialData';

const KEYS = {
  menu: 'latrujilla_menu_v4',
  orders: 'latrujilla_orders_v3',
  prefs: 'latrujilla_a11y_v1',
  nextNum: 'latrujilla_next_order_num_v2',
};

const CHANNEL_NAME = 'latrujilla_sync_channel';

export function loadMenu() {
  try {
    const raw = localStorage.getItem(KEYS.menu);
    if (!raw) return INITIAL_MENU;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_MENU;
  } catch {
    return INITIAL_MENU;
  }
}

export function saveMenu(menu) {
  try {
    localStorage.setItem(KEYS.menu, JSON.stringify(menu));
  } catch {
    // Si el almacenamiento está lleno, mantenemos el estado en memoria
  }
  broadcast({ type: 'MENU_UPDATED', menu });
}

export function loadOrders() {
  try {
    const raw = localStorage.getItem(KEYS.orders);
    if (!raw) return INITIAL_ORDERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_ORDERS;
  } catch {
    return INITIAL_ORDERS;
  }
}

export function saveOrders(orders) {
  try {
    localStorage.setItem(KEYS.orders, JSON.stringify(orders));
  } catch {
    // Ignorar error de cuota
  }
  broadcast({ type: 'ORDERS_UPDATED', orders });
}

export function getNextOrderId() {
  try {
    const current = Number(localStorage.getItem(KEYS.nextNum)) || 104;
    localStorage.setItem(KEYS.nextNum, String(current + 1));
    return `LT-${current}`;
  } catch {
    return `LT-${Math.floor(100 + Math.random() * 900)}`;
  }
}

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(KEYS.prefs);
    if (!raw) return { textSize: 'normal', highContrast: false };
    return JSON.parse(raw);
  } catch {
    return { textSize: 'normal', highContrast: false };
  }
}

export function savePrefs(prefs) {
  localStorage.setItem(KEYS.prefs, JSON.stringify(prefs));
}

function broadcast(message) {
  if (typeof BroadcastChannel === 'undefined') return;
  const ch = new BroadcastChannel(CHANNEL_NAME);
  ch.postMessage(message);
  ch.close();
}

export function subscribeSync(callback) {
  if (typeof BroadcastChannel === 'undefined') {
    const onStorage = (e) => {
      if (e.key === KEYS.orders) callback({ type: 'ORDERS_UPDATED', orders: loadOrders() });
      if (e.key === KEYS.menu) callback({ type: 'MENU_UPDATED', menu: loadMenu() });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }

  const ch = new BroadcastChannel(CHANNEL_NAME);
  ch.onmessage = (event) => callback(event.data);
  return () => ch.close();
}
