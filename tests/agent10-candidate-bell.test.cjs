'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {bellOpportunity:b}=require('../simulation/twinleaf/2026-11/agent10-candidate-bell.cjs');
test('real early evolution-entry denial',()=>{a.equal(b({turn:2,opponentNames:['Regidrago V SIT']}),true);a.equal(b({turn:2,opponentNames:['Shadow Rider Calyrex V CRE']}),true);a.equal(b({turn:2,opponentNames:['Duskull PRE']}),true);});
test('do not overstay or stop non-hand evolution',()=>{for(const x of [{turn:6,opponentNames:['Regidrago V SIT']},{turn:2,opponentNames:['Regidrago V SIT','Regidrago VSTAR SIT']},{turn:2,opponentNames:['Regidrago V SIT'],grandTree:true},{turn:2,opponentNames:['Regidrago V SIT'],ownMaxReady:true},{turn:2,opponentNames:['Iron Thorns ex TWM']},{turn:2,opponentNames:['Regidrago V SIT'],opponentSpecialBlocked:true}])a.equal(b(x),false);});
