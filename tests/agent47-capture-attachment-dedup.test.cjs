'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {installCaptureAttachmentDedup}=require('../simulation/twinleaf/2026-12/agent47-capture-attachment-dedup.cjs');
class CaptureEnergy{reduceEffect(store,state,effect){state.calls++;return state;}}
class AttachEnergyEffect{constructor(player,energyCard){this.player=player;this.energyCard=energyCard;}}
test('same physical effect traversed twice triggers once, distinct attachments remain distinct',()=>{
 const c=new CaptureEnergy(),p={id:101,hand:{cards:[c]},deck:{cards:[{}]}},s={turn:3,calls:0},audit=[];
 const restore=installCaptureAttachmentDedup(audit,{CaptureEnergy,AttachEnergyEffect});
 try{
  const a=new AttachEnergyEffect(p,c),store={};
  c.reduceEffect(store,s,a);c.reduceEffect(store,s,a);
  assert.equal(s.calls,1);assert.equal(audit.length,1);
  c.reduceEffect(store,s,new AttachEnergyEffect(p,c));assert.equal(s.calls,2);
  const empty={id:101,hand:{cards:[c]},deck:{cards:[]}};
  c.reduceEffect(store,s,new AttachEnergyEffect(empty,c));assert.equal(s.calls,2);
  const notHand={id:101,hand:{cards:[]},deck:{cards:[{}]}};
  c.reduceEffect(store,s,new AttachEnergyEffect(notHand,c));assert.equal(s.calls,2);
  c.reduceEffect(store,s,{});assert.equal(s.calls,3);
 }finally{restore();}
 c.reduceEffect({},s,{});assert.equal(s.calls,4);
});
