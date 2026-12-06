'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  MATRIX,
  ARMS,
  CANDIDATES,
  buildPlan,
  buildOptions
} = require('../simulation/twinleaf/2026-12/agent31-source-shock-cross-architecture.cjs');

test('source-shock plan contains 48 unique matched cells', () => {
  const plan = buildPlan();
  assert.equal(plan.length, 48);
  assert.equal(new Set(plan.map(row => [row.rank, row.seed, row.seat, row.arm].join(':'))).size, 48);
  for (const block of MATRIX) {
    assert.equal(plan.filter(row => row.rank === block.rank).length, 12);
    for (const seed of block.seeds) {
      assert.equal(plan.filter(row => row.rank === block.rank && row.seed === seed).length, 6);
    }
  }
  assert.deepEqual(ARMS, ['labLean', 'espathraCompact', 'fangV16e']);
});

test('each authenticated source uses its strongest registered native policy', () => {
  const expected = new Map([
    [30, 'engine2'],
    [31, 'lock-bomb-v5'],
    [10, 'v6'],
    [29, 'v4']
  ]);
  for (const block of MATRIX) {
    const cell = buildPlan().find(row => row.rank === block.rank);
    const options = buildOptions({
      rank: cell.rank,
      seed: cell.seed,
      seat: cell.seat,
      arm: cell.arm,
      outDir: 'artifacts/test'
    });
    if (block.rank === 30) assert.equal(options.rank30Tactics, expected.get(30));
    if (block.rank === 31) assert.equal(options.rank31Pilot, expected.get(31));
    if (block.rank === 10) assert.equal(options.regidragoPilot, expected.get(10));
    if (block.rank === 29) assert.equal(options.thornsPilot, expected.get(29));
  }
});

test('Shadow Rider candidates share the v15 policy stack and Compact slot alignment', () => {
  for (const arm of ['labLean', 'espathraCompact']) {
    const options = buildOptions({ rank: 31, seed: MATRIX[1].seeds[0], seat: 0, arm, outDir: 'artifacts/test' });
    assert.equal(options.pressurePolicy, 'v15');
    assert.equal(options.connectorV16, true);
    assert.equal(options.regidragoTempoV17, true);
    assert.equal(options.regidragoTempoV19, true);
    assert.equal(options.wallRecursionV18, true);
    assert.equal(options.wallEscapeV20, true);
    assert.equal(options.wallFirstV23, true);
    assert.equal(options.rank31Defense, 'reserve');
    assert.equal(options.energyPromptRepair, true);
  }
  const compact = buildOptions({ rank: 31, seed: MATRIX[1].seeds[0], seat: 0, arm: 'espathraCompact', outDir: 'artifacts/test' });
  assert.equal(compact.alignCandidateTo, 'labLean');
  assert.equal(CANDIDATES.espathraCompact.manifest, 'results/aichi-2026/2026-12/agent45-espathra-compact-v1.json');
});

test('Fang uses its own policy without Shadow Rider overlays or slot alignment', () => {
  const options = buildOptions({
    rank: 31,
    seed: MATRIX[1].seeds[0],
    seat: 1,
    arm: 'fangV16e',
    outDir: 'artifacts/test'
  });
  assert.equal(options.crossArchitecture, true);
  assert.equal(options.energyPromptRepair, true);
  assert.equal(options.rank31Pilot, 'lock-bomb-v5');
  assert.equal(options.pressurePolicy, undefined);
  assert.equal(options.alignCandidateTo, undefined);
  assert.equal(options.rank31Defense, undefined);
  assert.equal(CANDIDATES.fangV16e.manifest, 'results/decks/2026-12/agent13/direct-fang-v16-poison-hybrid-60.json');
});


test('public CI disables private full-state capture and uploads summary files only', () => {
  const root = path.resolve(__dirname, '..');
  const runnerSource = fs.readFileSync(path.join(root, 'simulation/twinleaf/2026-12/agent31-source-shock-cross-architecture.cjs'), 'utf8');
  const workflowSource = fs.readFileSync(path.join(root, '.github/workflows/agent31-source-shock-cross-architecture.yml'), 'utf8');
  const reportSource = fs.readFileSync(path.join(root, 'scripts/agent31-source-shock-report.cjs'), 'utf8');
  assert.ok(runnerSource.includes('captureTrace:false'));
  assert.ok(!runnerSource.includes('captureTrace:true'));
  assert.ok(workflowSource.includes('registration.json'));
  assert.ok(workflowSource.includes('summary.json'));
  assert.ok(!workflowSource.includes('path: artifacts/source-shock/'));
  assert.ok(reportSource.includes('fullStateTraceCaptureEnabled: false'));
});
