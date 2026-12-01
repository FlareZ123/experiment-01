'use strict';
const assert=require('node:assert/strict');
const {POLICY_VERSION,createPolicy}=require('../../simulation/evaluation/2026-11/agent22-newmoon-v3-countercatcher-worker-standalone.cjs');
const request={
  "role": "candidate",
  "seat": 1,
  "observation": {
    "phase": 2,
    "globalTurn": 2,
    "actorSeat": 1,
    "turnSeat": 1,
    "decisionKind": "owner-prompt",
    "ownHand": [
      "Field Blower GRI",
      "Lillie's Determination M1L",
      "Fog Crystal CRE",
      "Unown AOR"
    ],
    "ownPublic": {
      "active": {
        "printing": "Duskull VIV",
        "energies": []
      },
      "bench": [
        {
          "printing": "Unown AOR"
        },
        {
          "printing": "Unown AOR"
        },
        null,
        null,
        null
      ],
      "discard": [],
      "deckCount": 46,
      "prizeCount": 6,
      "publicTurnRestrictions": {
        "gxUsed": false
      }
    },
    "opponentPublic": {
      "active": {
        "printing": "Latias ex SSP",
        "hp": 210,
        "damage": 0
      },
      "bench": [],
      "prizeCount": 6,
      "handCount": 2
    },
    "ownTurnResources": {
      "energyPlayedTurn": 0,
      "supporterPlayedTurn": 0
    }
  },
  "prompt": {
    "actingSeat": 1,
    "promptType": "ChooseCardsPrompt",
    "source": {
      "classification": "actor-choice",
      "sourceKind": "card-effect",
      "sourcePrinting": "Battle VIP Pass FST",
      "effectName": "Battle VIP Pass"
    },
    "publicMetadata": {
      "sourceZone": "deck",
      "ownerSeat": "actor",
      "isOwnerVisible": true,
      "minimumCount": 0,
      "maximumCount": 2,
      "selectionType": "card-combination"
    },
    "choices": [
      {
        "kind": "card",
        "printing": "Dusknoir SFA",
        "token": "p-0",
        "publicMetadata": {
          "sourceZone": "deck",
          "ownerSeat": "actor",
          "isOwnerVisible": true
        }
      },
      {
        "kind": "card",
        "printing": "Gengar & Mimikyu-GX TEU",
        "token": "p-1",
        "publicMetadata": {
          "sourceZone": "deck",
          "ownerSeat": "actor",
          "isOwnerVisible": true
        }
      },
      {
        "kind": "card",
        "printing": "Latias ex SSP",
        "token": "p-2",
        "publicMetadata": {
          "sourceZone": "deck",
          "ownerSeat": "actor",
          "isOwnerVisible": true
        }
      },
      {
        "kind": "card",
        "printing": "Mewtwo & Mew-GX UNM",
        "token": "p-3",
        "publicMetadata": {
          "sourceZone": "deck",
          "ownerSeat": "actor",
          "isOwnerVisible": true
        }
      },
      {
        "kind": "card",
        "printing": "Mewtwo & Mew-GX UNM",
        "token": "p-4",
        "publicMetadata": {
          "sourceZone": "deck",
          "ownerSeat": "actor",
          "isOwnerVisible": true
        }
      },
      {
        "kind": "card",
        "printing": "Psychic Energy SVE",
        "token": "p-5",
        "publicMetadata": {
          "sourceZone": "deck",
          "ownerSeat": "actor",
          "isOwnerVisible": true
        }
      }
    ]
  },
  "actionFrontier": null
};
const policy=createPolicy({role:'candidate',seat:1,policyVersion:POLICY_VERSION,config:{}});
assert.deepEqual(policy.decide(request),{kind:'select-choices',tokens:['p-2','p-1']});
const v=request.observation;v.decisionKind='owner-root';request.prompt=null;
v.ownPublic.bench=[{printing:'Unown AOR'},{printing:'Latias ex SSP'},{printing:'Gengar & Mimikyu-GX TEU'},null,null];
request.actionFrontier={items:[{kind:'retreat',token:'r',targetPrinting:'Gengar & Mimikyu-GX TEU'},{kind:'pass',token:'p'}]};
assert.equal(policy.decide(request).token,'r');
v.ownPublic.active={printing:'Gengar & Mimikyu-GX TEU',energies:[],specialConditions:[]};
request.actionFrontier.items=[{kind:'play-card',token:'e',actorPrinting:'Psychic Energy SVE',publicMetadata:{cardType:'energy',targetSeat:'actor',targetZone:'active'}},{kind:'pass',token:'p'}];
assert.equal(policy.decide(request).token,'e');
