'use strict';
// Guardian V's attack is an acceleration route, not merely a passive Ability.
// Actor hand, public board and discard only; no matchup or hidden deck oracle.
const path=require('node:path');
const pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name;
const isGuardian=x=>name(x)==='Enamorus V'&&pk(x)?.set==='LOR'&&String(pk(x)?.setNumber)==='82';
const cards=x=>x?.cards??[],isP=c=>c?.name==='Psychic Energy'||c?.name==='Basic Psychic Energy';
const nP=x=>cards(x?.energies).filter(isP).length,rows=p=>[p.active,...p.bench].filter(pk);
function cost(stadium){return 3+(stadium==='Dimension Valley'?-1:stadium.startsWith('Wondrous Labyrinth')?1:0);}
function activeFunding({attached,handEnergy,attackCost,retreatCost,discardEnergy,readyBench,heldValley}){
 if(handEnergy<=0||attached>=attackCost)return false;
 const next=attached+1,need=heldValley?Math.min(attackCost,2):attackCost;
 if(next>=need&&discardEnergy>0)return true;
 return !readyBench&&(next>=retreatCost||attached<retreatCost);
}
function receiverScore({name,energy,stadium,heldEvolution,hasHood=false}){
 const mod=stadium==='Dimension Valley'?-1:stadium.startsWith('Wondrous Labyrinth')?1:0;
 const need=name==='Shadow Rider Calyrex VMAX'?3+mod:name==="Lillie's Clefairy ex"?2+mod:name==='Mimikyu'?2+mod:name==='Shadow Rider Calyrex V'?3+mod:name==='Xerneas'?3:2;
 if(energy>=need)return -100;
 const core=name==='Shadow Rider Calyrex VMAX'?100:name==='Shadow Rider Calyrex V'?70+Number(heldEvolution)*25:name==="Lillie's Clefairy ex"?80:name==='Xerneas'?70:name==='Mimikyu'?40:5;
 return core+Number(energy===need-1)*35+Number(energy===0&&!hasHood)*20-energy*5;
}
function chooseTransfers({energyCards,targets,stadium,validate}){
 const energy=energyCards.filter(isP);
 const t=targets.map(x=>({...x}));const out=[];
 for(const card of energy.slice(0,2)){
  const ordered=t.slice().sort((a,b)=>receiverScore({...b,stadium})-receiverScore({...a,stadium}));
  let added=false;
  for(const x of ordered){
   const a=[...out,{to:x.target,card}];
   if(validate(a)){out.push({to:x.target,card});x.energy++;added=true;break;}
  }
  if(!added)break;
 }
 return out.length&&validate(out)?out:undefined;
}
function installGuardianMobility(ai,seat){
 const load=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=load('game/store/actions/play-card-action');
 const {AttackAction,PassTurnAction,RetreatAction}=load('game/store/actions/game-actions');
 const {ResolvePromptAction}=load('game/store/actions/resolve-prompt-action');
 const {AttachEnergyPrompt}=load('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=load('game/store/state/state');
 const {StateUtils}=load('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const tools=x=>Array.isArray(x?.tools)?x.tools:x?.tools?.cards??[];
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const validate=(q,a,s)=>{try{return q.validate(a,s)===true}catch{return false}};
 const emit=(s,a,why,detail={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...detail});return a;}};
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
 let turn=-1,tried=new Set(),pending=false;
 function benchTargets(p){return p.bench.map((x,i)=>({x,name:name(x),energy:nP(x),heldEvolution:cards(p.hand).some(c=>c.name==='Shadow Rider Calyrex VMAX'),hasHood:tools(x).some(c=>c.name==='Stealthy Hood'),target:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:i}})).filter(r=>pk(r.x));}
 function readyBench(s,p){const stad=st(s),mod=stad==='Dimension Valley'?-1:stad.startsWith('Wondrous Labyrinth')?1:0;return p.bench.some(x=>{
  const n=name(x),e=nP(x);return (n==='Shadow Rider Calyrex VMAX'&&e>=3+mod)||(n==="Lillie's Clefairy ex"&&e>=2+mod)||(n==='Mimikyu'&&e>=2+mod)||(n==='Tapu Lele-GX'&&e>=2+mod)||(n==='Xerneas'&&e>=3);
 });}
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof AttachEnergyPrompt&&q.cardList===p.discard){
    const a=chooseTransfers({energyCards:cards(q.cardList),targets:benchTargets(p),stadium:st(s),validate:x=>validate(q,x,s)});
    if(a){audit.push({turn:s.turn,why:'guardian-blossom-attach',count:a.length,targets:a.map(x=>name(p.bench[x.to.index]))});return new ResolvePromptAction(q.id,a);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=false;}
  if(!isGuardian(p.active))return old(s);
  const own=p.active,stad=st(s),held=cards(p.hand),attached=nP(own),discardEnergy=cards(p.discard).filter(isP).length;
  const valley=held.find(c=>c.name==='Dimension Valley'),energy=held.find(isP),ready=readyBench(s,p);
  const freeRetreat=stad!=='Jamming Tower'&&tools(own).some(c=>c.name==='Float Stone')||rows(p).some(x=>name(x)==='Latias ex')&&!['Silent Lab','Path to the Peak'].includes(stad);
  const retreatCost=freeRetreat?0:2+(stad==='Galar Mine'?2:0);
  // Never consume the manual attachment merely to fund a stranded Basic if a
  // free, already-funded exit exists. Prioritize a real attack or reachable exit.
  if(energy&&!tried.has('manual')&&!(ready&&attached>=retreatCost)&&activeFunding({attached,handEnergy:held.filter(isP).length,attackCost:cost(stad),retreatCost,discardEnergy,readyBench:ready,heldValley:!!valley})){
   tried.add('manual');const a=emit(s,new PlayCardAction(id,held.indexOf(energy),active),'guardian-active-funding',{before:attached,discardEnergy,retreatCost});if(a)return a;
  }
  if(valley&&stad!=='Dimension Valley'&&attached>=2&&attached<cost(stad)&&discardEnergy>0&&benchTargets(p).length&&!tried.has('valley')){
   tried.add('valley');const a=emit(s,new PlayCardAction(id,held.indexOf(valley),board),'guardian-valley-blossom',{before:attached,discardEnergy});if(a)return a;
  }
  const a=old(s);
  if(a instanceof AttackAction&&[a.name,a.attack,a.attackName].includes('Blossom Tail')){pending=true;return a;}
  // Existing legitimate ready-attacker retreat retains priority. Replace pass
  // only by a real native legal acceleration attack, not a phantom attack.
  if(a instanceof PassTurnAction&&attached>=cost(stad)&&benchTargets(p).length){
   const b=emit(s,new AttackAction(id,'Blossom Tail'),'guardian-blossom-pass-rescue',{attached,discardEnergy});if(b){pending=true;return b;}
  }
  return a;
 };
 return audit;
}
module.exports={cost,activeFunding,receiverScore,chooseTransfers,installGuardianMobility};
