'use strict';
// Candidate-side execution of the rank30 bench/energy reply budget. Public
// matchup evidence only. No arbitrary rank switch or opponent card identities.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[],rows=p=>[p.active,...p.bench].filter(pk),nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function rondoCeiling(ownBench,enemyBench){return 20+20*(ownBench+enemyBench);}
function crossesBenchKO({ownBench,enemyBenchCap,remaining,optional,activeReady,rondoThreat}){return optional&&activeReady&&rondoThreat&&rondoCeiling(ownBench,enemyBenchCap)<remaining&&rondoCeiling(ownBench+1,enemyBenchCap)>=remaining;}
function backupIndex({activeEnergy,bench,need=3}){if(activeEnergy<need)return -1;return bench.filter(x=>x.vmax&&x.energy<need&&x.eligible!==false).sort((a,b)=>b.energy-a.energy||a.i-b.i)[0]?.i??-1;}
function chooseStadium({current,held,activeEnergy,opponentBench,ownBench,remaining,rondoThreat,genesectThreat}){
 if(activeEnergy<3)return null;
 if(held.includes('Parallel City')&&current!=='Parallel City'&&opponentBench>=4&&(rondoThreat||genesectThreat))return 'Parallel City';
 if(current==='Sky Field'&&rondoThreat&&rondoCeiling(ownBench,8)>=remaining){for(const n of ['Temple of Sinnoh','Silent Lab','Dimension Valley'])if(held.includes(n))return n;}
 return null;
}
function installRondoDefense(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {AttackAction}=native('game/store/actions/game-actions');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {SelectPrompt}=native('game/store/prompts/select-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {CardType}=native('game/store/card/card-types');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const backup=p=>backupIndex({activeEnergy:full(p.active)===MAX?nP(p.active):0,bench:p.bench.map((x,i)=>({i,vmax:full(x)===MAX,energy:nP(x)}))});
 function ctx(s,p){
  const o=s.players.find(x=>x.id!==id),e=rows(o),own=rows(p);
  const ownBench=p.bench.filter(pk).length,enemyBench=o.bench.filter(pk).length;
  const clefs=e.filter(x=>full(x)===CLEF),dragon=e.some(x=>pk(x)?.cardType?.includes(CardType.DRAGON)),shadow=e.some(x=>[V,MAX].includes(full(x)));
  // A Clefairy-led board, not the ubiquitous Fairy Zone donor in Drago
  // or opposing Shadow Rider. One attached energy plus next manual is live.
  const rondoThreat=clefs.length>0&&!dragon&&!shadow&&clefs.some(x=>cards(x.energies).length>=1);
  const genesectThreat=e.some(x=>pk(x)?.name==='Mew VMAX'||pk(x)?.name==='Mew V')&&e.filter(x=>pk(x)?.name==='Genesect V').length>=2;
  const remaining=(pk(p.active)?.hp??Infinity)+(p.active?.hpBonus??0)-(p.active?.damage??0);
  return {rondoThreat,genesectThreat,ownBench,enemyBench,remaining,enemyBenchCap:st(s)==='Sky Field'?8:5,activeReady:full(p.active)===MAX&&nP(p.active)>=3,activeEnergy:full(p.active)===MAX?nP(p.active):0,own,opponent:o};
 }
 // Suppress only optional bench bodies that create a new immediate Rondo
 // knockout on a funded active VMAX. Do not prohibit a required core.
 for(const t of ai.tactics??[]){
  if(t.constructor.name!=='PlayBasicTactic'||typeof t.useTactic!=='function')continue;
  const use=t.useTactic.bind(t);
  t.useTactic=function(s,p,...args){
   const a=use(s,p,...args);if(!a||p.id!==id||a.constructor.name!=='PlayCardAction'||a.target?.slot!==SlotType.BENCH)return a;
   const c=cards(p.hand)[a.handIndex],x=ctx(s,p);
   const optional=!!c&&c.fullName!==V&&c.fullName!==MAX;
   if(crossesBenchKO({...x,optional})){audit.push({turn:s.turn,why:'rondo-bench-budget-veto',card:c.fullName,ownBench:x.ownBench,ceiling:rondoCeiling(x.ownBench+1,x.enemyBenchCap)});return;}
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(q instanceof SelectPrompt&&q.message===GameMessage.WHICH_DIRECTION_TO_PLACE_STADIUM&&st(s)==='Parallel City'){
    // Pinned reducer maps option 0/UP to non-owner cap=3. Our
    // Psychic attacker is unaffected by owner-side GRW damage reduction.
    if(q.validate(0,s)){audit.push({turn:s.turn,why:'parallel-opponent-cap'});return new ResolvePromptAction(q.id,0);}
   }
   if(q instanceof AttachEnergyPrompt&&q.cardList===p.hand&&q.message===GameMessage.ATTACH_ENERGY_TO_BENCH&&ctx(s,p).rondoThreat){
    const i=backup(p);
    if(i>=0){const to=tgt(SlotType.BENCH,i),e=cards(q.cardList).find(c=>c.name==='Psychic Energy'&&q.validate([{to,card:c}],s));
     if(e){audit.push({turn:s.turn,why:'rondo-door-backup',index:i,energy:nP(p.bench[i])});return new ResolvePromptAction(q.id,[{to,card:e}]);}}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  const x=ctx(s,p),a=old(s);
  if(s.turn<3)return a;
  const target=x.opponent.active,remainingOpp=(pk(target)?.hp??Infinity)+(target?.hpBonus??0)-(target?.damage??0);
  const maxDamage=10+30*x.own.reduce((n,r)=>n+nP(r),0);
  const immediateFinal=full(p.active)===MAX&&nP(p.active)>=3&&a?.constructor.name==='AttackAction'&&a.attackName==='Max Geist'&&maxDamage>=remainingOpp&&cards(p.prizes).length<=2&&!target.preventDamageNextTurn;
  if(immediateFinal)return a;
  if(p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards){
   const n=chooseStadium({...x,current:st(s),held:cards(p.hand).map(c=>c.name),opponentBench:x.enemyBench});
   if(n){const b=play(s,p,n,'rondo-stadium-compress');if(b)return b;}
  }
  if(!x.rondoThreat)return a;
  if(a?.constructor.name==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name==='Psychic Energy'&&a.target?.slot===SlotType.ACTIVE&&p.energyPlayedTurn<s.turn){
   const i=backup(p);if(i>=0){const b=emit(s,new PlayCardAction(id,a.handIndex,tgt(SlotType.BENCH,i)),'rondo-manual-backup',{index:i,energy:nP(p.bench[i])});if(b)return b;}
  }
  return a;
 };
 return audit;
}
module.exports={rondoCeiling,crossesBenchKO,backupIndex,chooseStadium,installRondoDefense};
