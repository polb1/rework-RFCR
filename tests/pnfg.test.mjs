import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseStandings, parseMatches, parseJornada } from '../api/_pnfg.js';

// Pàgina real de la RFEF (jornada 13, 2026-27) desada tal com arriba, en ISO-8859-15.
const html = new TextDecoder('iso-8859-15').decode(readFileSync(new URL('./fixtures/pnfg-j13.html', import.meta.url)));

test('llegeix la jornada', () => {
  assert.deepEqual(parseJornada(html), { number: 13, date: '2026-11-29' });
});

test('llegeix la classificació amb totals de casa + fora', () => {
  const rows = parseStandings(html);
  assert.equal(rows.length, 18);
  assert.deepEqual(rows.find(r => r.team === 'Reus FC Reddis'),
    { position: 9, team: 'Reus FC Reddis', played: 13, wins: 5, draws: 3, losses: 5, gf: 13, ga: 15, points: 18 });
});

test('llegeix els partits i els marcadors', () => {
  const m = parseMatches(html);
  assert.equal(m.length, 9);
  assert.deepEqual(m[0], { home: 'CD Arnedo', away: 'Reus FC Reddis', homeScore: 1, awayScore: 1 });
});
