'use strict';

const fs = require('node:fs');
const path = require('node:path');

const MATRIX = [
  { rank: 30, sourcePolicy: 'rank30-engine2', sourceOptions: { rank30Tactics: 'engine2' }, seeds: [3131608985, 3923126885] },
  { rank: 31, sourcePolicy: 'rank31-lock-bomb-v5', sourceOptions: { rank31Pilot: 'lock-bomb-v5' }, seeds: [2524862693, 104689218] },
  { rank: 10, sourcePolicy: 'regidrago-v6', sourceOptions: { regidragoPilot: 'v6' }, seeds: [1057979033, 1231340873] },
  { rank: 29, sourcePolicy: 'thorns-v4', sourceOptions: { thornsPilot: 'v4' }, seeds: [704860396, 1644327894] }
];

const ARMS = ['labLean', 'espathraCompact', 'fangV16e'];

const CANDIDATES = {
  labLean: {
    label: 'LabLean Shadow Rider',
    manifest: 'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',
    policy: 'Shadow Rider v15 stack with current engine, wall, draw-access and terminal overlays'
  },
  espathraCompact: {
    label: 'Compact Espathra Shadow Rider',
    manifest: 'results/aichi-2026/2026-12/agent45-espathra-compact-v1.json',
    policy: 'Same Shadow Rider v15 stack plus Compact Espathra tax pilot; slot-aligned to LabLean before shuffle'
  },
  fangV16e: {
    label: 'Direct Fang V16E',
    manifest: 'results/decks/2026-12/agent13/direct-fang-v16-poison-hybrid-60.json',
    policy: 'Architecture-native direct-aware, tempo, Piers, attack, opening, hybrid and expiring-fuel policy'
  }
};

const SHADOW_RIDER_POLICY = {
  pressurePolicy: 'v15',
  connectorV16: true,
  regidragoTempoV17: true,
  regidragoTempoV19: true,
  wallRecursionV18: true,
  wallEscapeV20: true,
  wallFirstV23: true,
  thinOpeningRescue: true,
  exitToolPriority: true,
  thinDenial: true,
  drawAccess: true,
  labPilot: true,
  wallResponse: true,
  rondoPassRescue: true,
  terminalGust: true,
  weaknessKit: 'defended',
  strandedEngine: 'combined'
};

function findBlock(rank, seed) {
  return MATRIX.find(block => block.rank === rank && block.seeds.includes(seed));
}

function buildPlan() {
  return MATRIX.flatMap(block =>
    block.seeds.flatMap(seed =>
      [0, 1].flatMap(seat =>
        ARMS.map(arm => ({
          rank: block.rank,
          seed,
          seat,
          arm,
          sourcePolicy: block.sourcePolicy,
          candidate: CANDIDATES[arm].label,
          candidateManifest: CANDIDATES[arm].manifest,
          candidatePolicy: CANDIDATES[arm].policy
        }))
      )
    )
  );
}

function buildOptions({ rank, seed, seat, arm, outDir }) {
  const block = findBlock(rank, seed);
  if (!block) throw new Error('Unregistered source/seed block: ' + rank + '/' + seed);
  if (![0, 1].includes(seat)) throw new Error('Invalid candidate seat: ' + seat);
  if (!ARMS.includes(arm)) throw new Error('Unknown candidate arm: ' + arm);
  if (!outDir) throw new Error('Missing per-game output directory');

  const options = {
    rank,
    seed,
    seat,
    arms: [arm],
    crossArchitecture: true,
    energyPromptRepair: true,
    maxActions: 950,
    outDir,
    captureTrace: false,
    quiet: true
  };

  Object.assign(options, block.sourceOptions);

  if (arm !== 'fangV16e') {
    Object.assign(options, SHADOW_RIDER_POLICY);
    if (rank === 31) options.rank31Defense = 'reserve';
  }

  if (arm === 'espathraCompact') options.alignCandidateTo = 'labLean';
  return options;
}

function sourceAuditFor(outcome) {
  return {
    rank30Engine: outcome.rank30EngineAudit || [],
    rank30Tactics: outcome.rank30TacticsAudit || [],
    rank30Counter: outcome.rank30CounterAudit || [],
    rank31: outcome.rank31Audit || [],
    regidrago: outcome.regidragoAudit || [],
    thorns: outcome.thornsAudit || []
  };
}

function candidateAuditFor(outcome) {
  return {
    pressure: outcome.pressureAudit || [],
    engine: outcome.engineAudit || [],
    fang: outcome.fangAudit || [],
    tax: outcome.taxAudit || [],
    lab: outcome.labPilotAudit || [],
    wallResponse: outcome.wallResponseAudit || [],
    terminalGust: outcome.terminalGustAudit || [],
    rank31Defense: outcome.rank31DefenseAudit || [],
    energyPrompt: outcome.energyPromptAudit || [],
    weaknessKit: outcome.weaknessKitAudit || [],
    strandedEngine: outcome.strandedEngineAudit || [],
    rondoPassRescue: outcome.rondoPassRescueAudit || []
  };
}

function main() {
  const { runPanel } = require('../2026-11/agent48-mew-relay-native-panel.cjs');
  const rank = Number(process.argv[2]);
  const seed = Number(process.argv[3]);
  const outputRoot = process.argv[4] || 'artifacts/source-shock';
  const block = findBlock(rank, seed);
  if (!block) throw new Error('Usage: node agent31-source-shock-cross-architecture.cjs <registered-rank> <registered-seed> [output-root]');

  const plan = buildPlan().filter(row => row.rank === rank && row.seed === seed);
  const blockDir = path.join(outputRoot, String(rank), String(seed));
  const summaryPath = path.join(blockDir, 'summary.json');
  const registrationPath = path.join(blockDir, 'registration.json');
  fs.mkdirSync(blockDir, { recursive: true });

  const registration = {
    schema: 'agent31-source-shock-cross-architecture-v1',
    status: 'registered',
    workflowRunId: process.env.GITHUB_RUN_ID || null,
    dispatchedCommit: process.env.GITHUB_SHA || null,
    registeredAt: new Date().toISOString(),
    rank,
    seed,
    sourcePolicy: block.sourcePolicy,
    sourceOptions: block.sourceOptions,
    expectedGames: 6,
    candidates: CANDIDATES,
    candidateSeats: [0, 1],
    methodology: 'Three fixed 60-card candidate/policy bundles, two fresh seeds per authenticated source, both physical seats. Stress panel only; not a field win-rate estimate. Public artifacts contain only registration and decision/attack/policy summaries; no full-state snapshots are captured or uploaded.'
  };

  fs.writeFileSync(registrationPath, JSON.stringify(registration, null, 2) + '\n');
  const rows = [];
  fs.writeFileSync(summaryPath, JSON.stringify({ schema: registration.schema, registration, rows }, null, 2) + '\n');

  for (const cell of plan) {
    const gameOutDir = path.join(blockDir, 'seat-' + cell.seat, cell.arm);
    let row;
    try {
      const result = runPanel(buildOptions({
        rank: cell.rank,
        seed: cell.seed,
        seat: cell.seat,
        arm: cell.arm,
        outDir: gameOutDir
      }));
      const outcome = result.outcomes && result.outcomes[0];
      if (!outcome) throw new Error('runPanel returned no outcome');

      let status = 'unresolved';
      if (outcome.finished) {
        if (outcome.winnerRaw === cell.seat) status = 'win';
        else if (outcome.winnerRaw === 1 - cell.seat) status = 'loss';
        else status = 'terminal-other';
      }

      row = {
        ...cell,
        status,
        finished: Boolean(outcome.finished),
        winnerRaw: outcome.winnerRaw === undefined ? null : outcome.winnerRaw,
        endReason: outcome.endReason || null,
        turns: outcome.turns === undefined ? null : outcome.turns,
        actions: outcome.actions === undefined ? null : outcome.actions,
        firstTurnSlot: outcome.firstTurnSlot === undefined ? null : outcome.firstTurnSlot,
        deckHashes: outcome.deckHashes || null,
        decisionTraceEnabled: true,
        fullStateTraceCapturedAtRuntime: false,
        publicAttackEvents: (outcome.candidateAttacks || []).length + (outcome.opponentAttacks || []).length,
        candidateAttacks: outcome.candidateAttacks || [],
        opponentAttacks: outcome.opponentAttacks || [],
        sourceAudit: sourceAuditFor(outcome),
        candidateAudit: candidateAuditFor(outcome),
        resolvedCandidateMods: outcome.resolvedCandidateMods || [],
        researchSha: result.researchSha || null,
        twinleafGitlink: result.twinleafGitlink || null,
        error: outcome.error || null
      };
    } catch (error) {
      row = {
        ...cell,
        status: 'unresolved',
        finished: false,
        decisionTraceEnabled: true,
        fullStateTraceCapturedAtRuntime: false,
        publicAttackEvents: 0,
        error: String(error && (error.stack || error.message) || error)
      };
    }

    rows.push(row);
    fs.writeFileSync(summaryPath, JSON.stringify({ schema: registration.schema, registration, rows }, null, 2) + '\n');
    console.log(JSON.stringify({
      event: 'source-shock-cell',
      rank: cell.rank,
      seed: cell.seed,
      seat: cell.seat,
      arm: cell.arm,
      status: row.status,
      turns: row.turns,
      fullStateTraceCapturedAtRuntime: row.fullStateTraceCapturedAtRuntime,
      error: row.error || null
    }));
  }

  if (rows.length !== 6) throw new Error('Expected 6 games in source/seed block; observed ' + rows.length);
  if (rows.some(row => row.status !== 'win' && row.status !== 'loss')) process.exitCode = 1;
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(String(error && (error.stack || error.message) || error));
    process.exitCode = 1;
  }
}

module.exports = { MATRIX, ARMS, CANDIDATES, buildPlan, buildOptions };
