'use strict';

const fs = require('node:fs');
const path = require('node:path');

const CANDIDATES = ['labLean', 'espathraCompact', 'fangV16e'];
const LABELS = {
  labLean: 'LabLean Shadow Rider',
  espathraCompact: 'Compact Espathra Shadow Rider',
  fangV16e: 'Direct Fang V16E'
};

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function collect(root) {
  const files = walk(root).filter(file =>
    path.basename(file) === 'summary.json' &&
    fs.existsSync(path.join(path.dirname(file), 'registration.json'))
  );
  const blocks = files.map(file => {
    const dir = path.dirname(file);
    return {
      registration: JSON.parse(fs.readFileSync(path.join(dir, 'registration.json'), 'utf8')),
      summary: JSON.parse(fs.readFileSync(file, 'utf8'))
    };
  });
  const rows = blocks.flatMap(block => block.summary.rows || []);
  rows.sort((a, b) =>
    a.rank - b.rank ||
    a.seed - b.seed ||
    a.seat - b.seat ||
    CANDIDATES.indexOf(a.arm) - CANDIDATES.indexOf(b.arm)
  );
  return { blocks, rows };
}

function count(rows) {
  return {
    wins: rows.filter(row => row.status === 'win').length,
    losses: rows.filter(row => row.status === 'loss').length,
    unresolved: rows.filter(row => row.status === 'unresolved').length,
    terminalOther: rows.filter(row => row.status === 'terminal-other').length,
    fullStateTraceCapturedAtRuntime: rows.filter(row => row.fullStateTraceCapturedAtRuntime).length,
    decisionTraceEnabled: rows.filter(row => row.decisionTraceEnabled).length,
    publicAttackEvents: rows.reduce((sum, row) => sum + (row.publicAttackEvents || 0), 0),
    total: rows.length
  };
}

function aggregate(rows) {
  const ranks = [...new Set(rows.map(row => row.rank))].sort((a, b) => a - b);
  const perRank = ranks.map(rank => {
    const rankRows = rows.filter(row => row.rank === rank);
    const sourcePolicy = rankRows[0] && rankRows[0].sourcePolicy;
    return {
      rank,
      sourcePolicy,
      candidates: CANDIDATES.map(arm => ({
        arm,
        label: LABELS[arm],
        ...count(rankRows.filter(row => row.arm === arm))
      }))
    };
  });

  const pairs = [];
  for (const rank of ranks) {
    for (let i = 0; i < CANDIDATES.length; i++) {
      for (let j = i + 1; j < CANDIDATES.length; j++) {
        const a = CANDIDATES[i];
        const b = CANDIDATES[j];
        const index = new Map(rows
          .filter(row => row.rank === rank && row.arm === a)
          .map(row => [row.seed + ':' + row.seat, row]));
        const matched = rows.filter(row =>
          row.rank === rank &&
          row.arm === b &&
          index.has(row.seed + ':' + row.seat)
        );
        let aWinBLoss = 0, aLossBWin = 0, same = 0, unresolved = 0;
        for (const rowB of matched) {
          const rowA = index.get(rowB.seed + ':' + rowB.seat);
          if (!['win', 'loss'].includes(rowA.status) || !['win', 'loss'].includes(rowB.status)) {
            unresolved++;
          } else if (rowA.status === 'win' && rowB.status === 'loss') {
            aWinBLoss++;
          } else if (rowA.status === 'loss' && rowB.status === 'win') {
            aLossBWin++;
          } else {
            same++;
          }
        }
        pairs.push({ rank, a, b, matched: matched.length, aWinBLoss, aLossBWin, same, unresolved });
      }
    }
  }

  return { perRank, pairs };
}

function markdown(report) {
  const status = report.rows.length === 48 &&
    report.rows.every(row => row.status === 'win' || row.status === 'loss')
    ? 'All 48 games terminal'
    : 'Incomplete or unresolved cells remain';
  const lines = [
    '# Agent31 source-shock cross-architecture readout',
    '',
    '**' + status + '.** Developmental adversarial stress panel only; not a field win-rate estimate.',
    '',
    '- Workflow run: ' + (report.workflowRunIds.join(', ') || 'not recorded'),
    '- Research revisions: ' + (report.researchShas.join(', ') || 'not recorded'),
    '- Twinleaf pins: ' + (report.twinleafPins.join(', ') || 'not recorded'),
    '- Registered source/seed blocks: ' + report.blocks.length + ' of 8',
    '- Games: ' + report.rows.length + ' of 48 expected',
    '- Decision traces enabled: ' + report.overall.decisionTraceEnabled + '/' + report.rows.length,
    '- Public attack events: ' + report.overall.publicAttackEvents,
    '- Full-state capture at runtime: ' + report.overall.fullStateTraceCapturedAtRuntime + '/' + report.rows.length,
    '- Privacy: no full-state snapshots are retained in public artifacts',
    '- Unresolved: ' + report.overall.unresolved + '; terminal-other: ' + report.overall.terminalOther,
    '',
    '## Per-rank candidate outcomes',
    '',
    '| Rank | Source policy | Candidate bundle | Wins | Losses | Unresolved / other | Trace complete |',
    '|---:|---|---|---:|---:|---:|---:|'
  ];

  for (const rank of report.perRank) {
    for (const candidate of rank.candidates) {
      lines.push(
        '| ' + rank.rank + ' | ' + rank.sourcePolicy + ' | ' + candidate.label +
        ' | ' + candidate.wins + ' | ' + candidate.losses +
        ' | ' + (candidate.unresolved + candidate.terminalOther) +
        ' | ' + candidate.traceComplete + '/' + candidate.total + ' |'
      );
    }
  }

  lines.push('', '## Matched candidate discordances', '',
    '| Rank | Candidate A | Candidate B | A win / B loss | A loss / B win | Same result | Unresolved |',
    '|---:|---|---|---:|---:|---:|---:|');
  for (const pair of report.pairs) {
    lines.push(
      '| ' + pair.rank + ' | ' + LABELS[pair.a] + ' | ' + LABELS[pair.b] +
      ' | ' + pair.aWinBLoss + ' | ' + pair.aLossBWin + ' | ' + pair.same +
      ' | ' + pair.unresolved + ' |'
    );
  }

  lines.push(
    '',
    '## Interpretation',
    '',
    'The three rows are fixed deck-and-policy bundles. Candidate policies are architecture-compatible, so this is not a card-level ablation. The same source list, source policy, seed and physical candidate seat are matched across the three arms within each block.',
    '',
    'The four sources are ranks 30 (engine2), 31 (lock-bomb V5), 10 (Regidrago V6) and 29 (Iron Thorns V4). The panel is intentionally enriched for difficult opponents and contains only two seeds per rank. Do not pool it into the 29-list field cohorts, infer performance on missing ranks 23/25/28, or call any outcome a qualified paper matchup.',
    '',
    'The public readout retains attack histories and per-game policy audits only. Full native state traces are not uploaded or committed; request a private/encrypted diagnostic run if a full-state review is necessary.',
    ''
  );
  return lines.join('\n');
}

function main() {
  const root = process.argv[2] || 'collected';
  const outputDir = 'results/aichi-2026/2026-12';
  const { blocks, rows } = collect(root);
  if (!blocks.length) throw new Error('No registered source-shock artifacts found under ' + root);

  const stats = count(rows);
  const grouped = aggregate(rows);
  const report = {
    schema: 'agent31-source-shock-cross-architecture-readout-v1',
    generatedAt: new Date().toISOString(),
    blocks: blocks.map(block => block.registration),
    rows,
    overall: stats,
    privacyReview: {
      fullStateTraceCaptureEnabled: false,
      privateFullStateSnapshotsRetained: false,
      publicArtifacts: ['registration.json', 'summary.json']
    },
    ...grouped,
    workflowRunIds: [...new Set(blocks.map(block => block.registration.workflowRunId).filter(Boolean))],
    researchShas: [...new Set(rows.map(row => row.researchSha).filter(Boolean))],
    twinleafPins: [...new Set(rows.map(row => row.twinleafGitlink).filter(Boolean))]
  };

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(
    path.join(outputDir, 'agent31-source-shock-readout.json'),
    JSON.stringify(report, null, 2) + '\n'
  );
  fs.writeFileSync(
    path.join(outputDir, 'agent31-source-shock-readout.md'),
    markdown(report)
  );
  console.log(JSON.stringify({
    blocks: blocks.length,
    games: rows.length,
    wins: stats.wins,
    losses: stats.losses,
    unresolved: stats.unresolved,
    terminalOther: stats.terminalOther,
    traceComplete: stats.traceComplete
  }));
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(String(error && (error.stack || error.message) || error));
    process.exitCode = 1;
  }
}

module.exports = { collect, count, aggregate, markdown };
