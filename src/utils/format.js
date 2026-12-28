export function formatCOP(amount) {
  const numeric = Number(amount) || 0;
  return '$' + numeric.toLocaleString('es-CO');
}

export function formatCOPForSpeech(amount) {
  const numeric = Math.round(Number(amount) || 0);
  if (numeric === 1) return '1 peso colombiano';
  return `${numeric} pesos colombianos`;
}

export function formatTime(isoString) {
  const date = new Date(isoString);
  return date.toLocaleTimeString('es-CO', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function minutesSince(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(0, Math.floor(diff / 60000));
  if (mins === 0) return 'Hace un momento';
  if (mins === 1) return 'Hace 1 minuto';
  if (mins < 60) return `Hace ${mins} minutos`;
  const hours = Math.floor(mins / 60);
  if (hours === 1) return 'Hace 1 hora';
  return `Hace ${hours} horas`;
}

export function paymentLabel(method) {
  if (method === 'efectivo') return 'Efectivo';
  if (method === 'nequi') return 'Nequi / Bancolombia';
  if (method === 'datafono') return 'Datáfono (tarjeta)';
  return method;
}
