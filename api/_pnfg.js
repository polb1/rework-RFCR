// Client i lectors del portal PNFG de la RFEF (marcadores.rfef.es), Segona Federació Grup 2.
// Compartit per api/rfef.js (temps real) i scripts/fetch-rfef.mjs (JSON locals).
// El "_" del nom fa que Vercel no el publiqui com a funció.

export const COMP_ID = '33836091';
export const GROUP_ID = '33836093';
const PRIMARIA = '1000120';
const BASE = 'https://marcadores.rfef.es/pnfg';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// El PNFG redirigeix a /NLogin per crear la sessió i després torna a la pàgina.
// fetch() segueix redireccions però perd la cookie, per això les seguim a mà.
async function getWithCookies(url, jar) {
  for (let hop = 0; hop < 6; hop++) {
    const r = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': UA, ...(jar.cookie ? { Cookie: jar.cookie } : {}) } });
    const sid = (r.headers.get('set-cookie') || '').match(/JSESSIONID=([^;]+)/)?.[1];
    if (sid) jar.cookie = `JSESSIONID=${sid}`;
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) { url = new URL(loc, url).href; continue; }
    return new TextDecoder('iso-8859-15').decode(await r.arrayBuffer());
  }
  return '';
}

// Sense jornada: el PNFG torna la jornada en curs (classificació + partits d'aquella jornada).
export async function fetchClasificacion(jornada, jar = {}) {
  const j = jornada ? `&codjornada=${jornada}` : '';
  const url = `${BASE}/NPcd/NFG_VisClasificacion?cod_primaria=${PRIMARIA}${j}&codgrupo=${GROUP_ID}&codcompeticion=${COMP_ID}`;
  let html = '';
  for (let attempt = 0; attempt < 3 && html.length < 2000; attempt++) {
    try { html = await getWithCookies(url, jar); } catch { /* reintenta */ }
  }
  return html;
}

const decode = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#(\d+);/g, (_, c) => String.fromCharCode(+c)).replace(/\s+/g, ' ').trim();
const strip = s => decode(s.replace(/<[^>]*>/g, ' '));

// Columnes PNFG: pos, equip, Pts, [J G E P] a casa, [J G E P] fora, GF, GC, ratxa, sanció.
export function parseStandings(html) {
  const start = html.indexOf('Ordenar por');
  const end = html.indexOf('Jornada Siguiente');
  if (start < 0) return [];
  const rows = [];
  for (const tr of html.slice(start, end > start ? end : undefined).split(/<tr[\s>]/).slice(1)) {
    const cells = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => strip(m[1]));
    // cel·la 0 = marca de color, 1 = posició, 2 = equip, 3.. = números
    if (cells.length < 14 || !/^\d+$/.test(cells[1])) continue;
    const [points, hp, hw, hd, hl, ap, aw, ad, al, gf, ga] = cells.slice(3, 14).map(Number);
    rows.push({
      position: +cells[1], team: cells[2],
      played: hp + ap, wins: hw + aw, draws: hd + ad, losses: hl + al,
      gf, ga, points,
    });
  }
  return rows;
}

export function parseJornada(html) {
  const m = html.match(/Jornada\s+(\d+)\s*\((\d{2})-(\d{2})-(\d{4})\)/);
  return m ? { number: +m[1], date: `${m[4]}-${m[3]}-${m[2]}` } : null;
}

// Partits de la jornada mostrada. Sense marcador = pendent (score null).
export function parseMatches(html) {
  const j = html.search(/Jornada\s+\d+\s*\(/);
  if (j < 0) return [];
  const out = [];
  for (const tr of html.slice(j).split(/<tr[\s>]/).slice(1)) {
    const teams = [...tr.matchAll(/Codigo_Equipo=\d+"[^>]*>([^<]+)<\/a>/g)].map(m => decode(m[1]));
    if (teams.length !== 2) continue;
    const score = tr.match(/<b>\s*(\d+)\s*<\/b>\s*-\s*<b>\s*(\d+)\s*<\/b>/);
    out.push({ home: teams[0], away: teams[1], homeScore: score ? +score[1] : null, awayScore: score ? +score[2] : null });
  }
  return out;
}
