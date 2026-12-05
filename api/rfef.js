// Proxy Vercel: classificació i partits de Segona Federació Grup 2 des de la RFEF (PNFG).
// Sense ?jornada torna la jornada en curs. Si la RFEF falla, 502 i el frontend usa els JSON locals.
import { fetchClasificacion, parseStandings, parseMatches, parseJornada } from './_pnfg.js';

export default async function handler(req, res) {
  const jornada = req.query.jornada === undefined ? null : Number(req.query.jornada);
  if (jornada !== null && !(Number.isInteger(jornada) && jornada >= 1 && jornada <= 38)) {
    return res.status(400).json({ error: 'Invalid jornada' });
  }

  const html = await fetchClasificacion(jornada);
  const standings = parseStandings(html);
  if (!standings.length) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: 'RFEF unavailable' });
  }

  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=86400');
  return res.status(200).json({
    source: 'marcadores.rfef.es',
    jornada: parseJornada(html)?.number ?? jornada,
    updatedAt: new Date().toISOString(),
    standings,
    results: parseMatches(html),
  });
}
