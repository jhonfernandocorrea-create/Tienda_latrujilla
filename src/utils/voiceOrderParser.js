const NUMBER_WORDS = {
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
};

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function extractQuantityBefore(segment) {
  const tokens = segment.trim().split(/\s+/);
  for (let i = tokens.length - 1; i >= Math.max(0, tokens.length - 3); i--) {
    const t = tokens[i].replace(/[^\w]/g, '');
    if (/^\d+$/.test(t)) {
      const n = Number(t);
      if (n > 0 && n <= 30) return n;
    }
    if (NUMBER_WORDS[t]) return NUMBER_WORDS[t];
  }
  return 1;
}

/**
 * Interpreta una frase dicha por voz en español y devuelve los platos del menú encontrados.
 * Ejemplo: "dos chunchurrias de veinte mil y una gaseosa personal"
 */
export function parseVoiceOrder(transcript, menu) {
  const clean = normalizeText(transcript);
  if (!clean) return [];

  const clauses = clean.split(/\b(?:y|con|mas|ademas|tambien)\b|[,;.]/);
  const foundMap = new Map();

  for (const rawClause of clauses) {
    const clause = rawClause.trim();
    if (!clause) continue;

    let matchedDish = null;

    if (clause.includes('chunchurria')) {
      const is15 = /\b(15|quince)\b/.test(clause) || clause.includes('pequena') || clause.includes('personal');
      matchedDish = menu.find((d) => d.id === (is15 ? 'chunchurria-15000' : 'chunchurria-20000'));
    } else if (clause.includes('oreja')) {
      const is15 = /\b(15|quince)\b/.test(clause) || clause.includes('pequena') || clause.includes('personal');
      matchedDish = menu.find((d) => d.id === (is15 ? 'oreja-15000' : 'oreja-20000'));
    } else if (clause.includes('pollo') || (clause.includes('chuzo') && !clause.includes('cerdo'))) {
      matchedDish = menu.find((d) => d.id === 'chuzo-pollo');
    } else if (clause.includes('cerdo')) {
      matchedDish = menu.find((d) => d.id === 'chuzo-cerdo');
    } else if (clause.includes('gaseosa') || clause.includes('bebida') || clause.includes('refresco')) {
      matchedDish = menu.find((d) => d.id === 'gaseosa-personal');
    } else if (clause.includes('butifarra')) {
      matchedDish = menu.find((d) => d.id === 'butifarra');
    } else if (clause.includes('morcilla')) {
      matchedDish = menu.find((d) => d.id === 'morcilla-20000');
    } else if (clause.includes('chorizo')) {
      matchedDish = menu.find((d) => d.id === 'chorizo-20000');
    }

    if (matchedDish && matchedDish.available) {
      const qty = extractQuantityBefore(clause);
      const prev = foundMap.get(matchedDish.id);
      foundMap.set(matchedDish.id, {
        dish: matchedDish,
        quantity: (prev ? prev.quantity : 0) + qty,
      });
    }
  }

  return Array.from(foundMap.values());
}
