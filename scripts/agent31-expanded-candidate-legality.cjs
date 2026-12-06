#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const cardDir = path.join(root, 'resources/cards/en');
const sets = JSON.parse(fs.readFileSync(path.join(root, 'resources/sets/en.json'), 'utf8'));
const setsByCode = new Map();
for (const set of sets) {
  if (!set.ptcgoCode) continue;
  if (!setsByCode.has(set.ptcgoCode)) setsByCode.set(set.ptcgoCode, []);
  setsByCode.get(set.ptcgoCode).push(set);
}
const setById = new Map(sets.map(s => [s.id, s]));
const setCodeAliases = new Map([['SMP', 'PR-SM']]);
const cardsById = new Map();

for (const file of fs.readdirSync(cardDir).filter(name => name.endsWith('.json'))) {
  const cards = JSON.parse(fs.readFileSync(path.join(cardDir, file), 'utf8'));
  for (const card of cards) cardsById.set(card.id, card);
}

// Eight Expanded printings whose bundled API legality flags were stale in the
// 2026-11-13 official-banlist reconciliation. Keep this exact-printing overlay.
const staleBannedPrintings = [
  'sm12-83',
  'swsh2-22',
  'swsh45sv-SV013',
  'swsh10tg-TG02',
  'swshp-SWSH022',
  'swsh7-83',
  'swsh7-185',
  'swsh7-186'
];
const apiBannedPrintings = [...cardsById.values()]
  .filter(card => card.legalities?.expanded === 'Banned')
  .map(card => card.id);
const bannedPrintings = new Set([...apiBannedPrintings, ...staleBannedPrintings]);

const candidates = [
  {
    label: 'LabLean Shadow Rider',
    manifest: 'results/aichi-2026/2026-12/agent31-lab-lean-v1.json'
  },
  {
    label: 'Compact Espathra Shadow Rider',
    manifest: 'results/aichi-2026/2026-12/agent45-espathra-compact-v1.json'
  },
  {
    label: 'Direct Fang V16E',
    manifest: 'results/decks/2026-12/agent13/direct-fang-v16-poison-hybrid-60.json'
  }
];

function normalize(value) {
  return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]/g, '');
}

function auditCandidate(candidate) {
  const manifestPath = path.join(root, candidate.manifest);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const errors = [];
  const unknowns = [];
  const resolved = [];
  const copiesByName = new Map();
  let total = 0;
  let aceSpecCopies = 0;

  for (const entry of manifest.cards || []) {
    const count = Number(entry.count);
    total += count;
    const setCode = String(entry.printing?.set || '');
    const number = String(entry.printing?.number || '');
    const candidateSets = setsByCode.get(setCode) || (setById.has(setCode.toLowerCase()) ? [setById.get(setCode.toLowerCase())] : []);
    const byManifestId = entry.id ? cardsById.get(String(entry.id)) : null;
    const bySetAndNumber = candidateSets
      .map(candidateSet => cardsById.get(candidateSet.id + '-' + number))
      .filter(Boolean)
      .filter(candidateCard => normalize(candidateCard.name) === normalize(entry.name));
    const card = byManifestId || (bySetAndNumber.length === 1 ? bySetAndNumber[0] : null);
    const cardId = card?.id || (entry.id ? String(entry.id) : (candidateSets[0]?.id || setCode.toLowerCase()) + '-' + number);
    const setId = card ? card.id.slice(0, card.id.lastIndexOf('-')) : null;
    const set = setId ? setById.get(setId) : null;

    if (!Number.isInteger(count) || count < 1) {
      errors.push({type: 'invalid-count', name: entry.name, count: entry.count});
      continue;
    }
    if (!card) {
      errors.push({type: 'missing-printing', cardId, setCode, number, name: entry.name, candidateSetIds: candidateSets.map(candidateSet => candidateSet.id)});
      continue;
    }
    if (!set) {
      errors.push({type: 'missing-set', cardId, setCode, name: entry.name});
      continue;
    }
    if (card.number !== number) {
      errors.push({type: 'number-mismatch', cardId, manifestNumber: number, databaseNumber: card.number});
    }
    if (set.ptcgoCode && set.ptcgoCode !== setCode && set.ptcgoCode !== setCodeAliases.get(setCode)) {
      errors.push({type: 'set-code-mismatch', cardId, manifestSetCode: setCode, databaseSetCode: set.ptcgoCode});
    }
    if (normalize(card.name) !== normalize(entry.name)) {
      errors.push({type: 'name-mismatch', cardId, manifestName: entry.name, databaseName: card.name});
    }
    if (entry.printing?.language && entry.printing.language !== 'en') {
      errors.push({type: 'non-English-printing', cardId, language: entry.printing.language});
    }
    if (bannedPrintings.has(card.id)) {
      errors.push({type: 'expanded-banned-printing', cardId, name: card.name});
    }
    const expanded = card.legalities?.expanded;
    if (expanded !== 'Legal' && expanded !== 'Banned') {
      unknowns.push({type: 'unknown-expanded-legality', cardId, name: card.name, flag: expanded || null});
    }
    const releaseDate = String(set.releaseDate || '').replaceAll('/', '-');
    const releaseTime = Date.parse(releaseDate);
    if (!Number.isFinite(releaseTime)) {
      unknowns.push({type: 'unknown-release-date', setId, setName: set.name});
    } else if (releaseTime < Date.parse('2011-04-25T00:00:00Z')) {
      errors.push({type: 'pre-black-white-printing', cardId, setName: set.name, releaseDate});
    }
    const nameKey = normalize(card.name);
    copiesByName.set(nameKey, (copiesByName.get(nameKey) || 0) + count);
    if (card.supertype === 'Energy' && (card.subtypes || []).includes('Basic')) {
      // Basic Energy is exempt from the four-copy limit.
    } else if ((card.subtypes || []).includes('ACE SPEC')) {
      aceSpecCopies += count;
    }
    resolved.push({
      cardId,
      name: card.name,
      count,
      set: set.name,
      setCode,
      releaseDate: set.releaseDate,
      expanded
    });
  }

  for (const [name, count] of copiesByName) {
    if (count > 4) {
      const card = resolved.find(c => normalize(c.name) === name);
      const isBasicEnergy = card && cardsById.get(card.cardId)?.supertype === 'Energy'
        && (cardsById.get(card.cardId)?.subtypes || []).includes('Basic');
      if (!isBasicEnergy) errors.push({type: 'four-copy-limit', name: card?.name || name, count});
    }
  }
  if (total !== 60) errors.push({type: 'deck-size', total, expected: 60});
  if (aceSpecCopies > 1) errors.push({type: 'ace-spec-limit', copies: aceSpecCopies, expected: 1});

  return {
    label: candidate.label,
    manifest: candidate.manifest,
    status: errors.length ? 'illegal' : unknowns.length ? 'unverified' : 'legal',
    totalCards: total,
    uniquePrintings: resolved.length,
    aceSpecCopies,
    errors,
    unknowns,
    resolved
  };
}

const decks = candidates.map(auditCandidate);
const report = {
  generatedAt: new Date().toISOString(),
  format: 'paper Expanded, Black & White onward',
  banlistSource: 'Repository official-banlist reconciliation dated 2026-11-13; official Pokémon announcement effective 2026-07-31 reported no Expanded banned-list changes.',
  officialAnnouncement: 'https://www.pokemon.com/uk/play-pokemon/about/mega-evolution/mega-evolution-pitch-black-rule-changes-announcement',
  banlistOverlay: {
    apiFlaggedPrintings: apiBannedPrintings.length,
    staleFlagCorrections: staleBannedPrintings,
    uniqueBannedPrintings: bannedPrintings.size,
    expectedPrintingsFromRepositoryReconciliation: 49
  },
  decks
};

const markdown = [
  '# Agent31 Expanded candidate legality audit',
  '',
  'Format: paper Expanded, Black & White onward. This is a printing-level audit of the three fixed 60-card candidate manifests used in the 48-game source-shock panel.',
  '',
  "Banlist basis: the repository's 2026-11-13 official-banlist reconciliation plus eight exact-printing corrections for stale bundled legality flags. The official Pokémon July 31, 2026 announcement stated that no Expanded banned-list changes were made. See the [official announcement](" + report.officialAnnouncement + ").",
  '',
  'Banned printings in the overlay: ' + bannedPrintings.size + ' (expected 49 from the repository reconciliation).',
  '',
  '| Candidate | Status | Cards | Printings | ACE SPEC copies | Errors | Unknowns |',
  '|---|---|---:|---:|---:|---:|---:|',
  ...decks.map(deck => '| ' + deck.label + ' | ' + deck.status + ' | ' + deck.totalCards + ' | ' + deck.uniquePrintings + ' | ' + deck.aceSpecCopies + ' | ' + deck.errors.length + ' | ' + deck.unknowns.length + ' |'),
  '',
  '## Exact-printing results',
  '',
  ...decks.map(deck => '### ' + deck.label + '\\n\\n' + (deck.errors.length ? deck.errors.map(e => '- ERROR: ' + JSON.stringify(e)).join('\\n') : '- No illegal printings, deck-size errors, or copy-limit violations.') + (deck.unknowns.length ? '\\n' + deck.unknowns.map(e => '- UNVERIFIED: ' + JSON.stringify(e)).join('\\n') : '\\n- All resolved printings have Expanded legality and a release date on/after Black & White.')),
  '',
  'This audit does not establish matchup strength or nominate a final deck. It validates only these three candidate manifests against the bundled English card snapshot and the documented exact-printing banlist overlay.'
].join('\\n');

if (process.argv.includes('--write')) {
  const outDir = path.join(root, 'results/aichi-2026/2026-12');
  fs.writeFileSync(path.join(outDir, 'agent31-expanded-candidate-legality.json'), JSON.stringify(report, null, 2) + '\\n');
  fs.writeFileSync(path.join(outDir, 'agent31-expanded-candidate-legality.md'), markdown + '\\n');
}
console.log(JSON.stringify({
  format: report.format,
  banlistOverlay: report.banlistOverlay,
  decks: report.decks.map(({label, manifest, status, totalCards, uniquePrintings, aceSpecCopies, errors, unknowns}) => ({label, manifest, status, totalCards, uniquePrintings, aceSpecCopies, errors, unknowns}))
}, null, 2));
if (decks.some(deck => deck.status !== 'legal')) process.exitCode = 1;
