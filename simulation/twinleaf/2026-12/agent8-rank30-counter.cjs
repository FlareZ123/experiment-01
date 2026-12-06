'use strict';
// Candidate-side tactical shelter from a visible Clefairy-led Rondo board.
// Only public board + own hand; never inspect hidden zones or seed/rank.
const path=require('node:path');
const CLEF="Lillie's Clefairy ex",MAX='Shadow Rider Calyrex VMAX',WALL='Mimikyu PAL';
const pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name,full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const energy=x=>(x?.energies?.cards??[]).map(c=>c.name);
const psych=x=>energy(x).filter(n=>n==='Psychic Energy'||n==='Basic Psychic Energy').length;
const tools=x=>Array.isArray(x?.tools)?x.tools:(x?.tools?.cards??[]);
function shelter({rondoThreat,wallLive,activeMulti,activeRemaining,replyDamage,pass,lethal,hasWall,wallActive,retreat,retreatLethal,bypass}){
 if(!rondoThreat||!wallLive||bypass)return false;
 if(wallActive)return retreat&&!retreatLethal;
 return activeMulti&&hasWall&&!lethal&&(pass||activeRemaining<=replyDamage);
}
function installRank30Counter(ai,seat){
 const e=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=e('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,PassTurnAction}=e('game/store/actions/game-actions');
 const {ResolvePromptAction}=e('game/store/actions/resolve-prompt-action');
 const {ChoosePokemonPrompt}=e('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=e('game/store/state/state');
 const {StateUtils}=e('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const hp=x=>Math.max(0,(pk(x)?.hp??0)+(x?.hpBonus??0)-(x?.damage??0));
 const hand=(p,n)=>p.hand.cards.find(c=>c.name===n);
 const readyMax=(s,x)=>name(x)===MAX&&psych(x)>=(st(s)==='Dimension Valley'?2:3)&&!x.cannotAttackNextTurn&&!x.cannotAttack;
 const wall=x=>full(x)===WALL;
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a}};
 let turn=-1,pending=null,tried=new Set();
 const canWall=(s,x,p,o)=>!x?.noAbilities&&!['Silent Lab'].includes(st(s))&&!['Empoleon V','Galarian Weezing','Garbodor','Wobbuffet'].includes(name(o.active))&&!rows(o).some(y=>name(y)==='Garbodor'&&tools(y).length);
 function resolve(s,p,q){
  if(!pending||!(q instanceof ChoosePokemonPrompt)||!q.slots.includes(SlotType.BENCH))return;
  const o=s.players.find(x=>x.id!==id),side=q.playerType;
  const x=side===PlayerType.TOP_PLAYER?o.bench[pending.opp]:side===PlayerType.BOTTOM_PLAYER?p.bench[pending.own]:null;
  if(pk(x)&&q.validate([x],s)){if(side===PlayerType.BOTTOM_PLAYER)pending=null;return new ResolvePromptAction(q.id,[x])}
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;tried=new Set()}
  const o=s.players.find(x=>x.id!==id),own=p.active,opp=o.active,enemy=rows(o),stad=st(s);
  const threat=enemy.some(x=>name(x)===CLEF&&energy(x).length>=1)&&!enemy.some(x=>/Shadow Rider|Regidrago/.test(name(x)??''));
  const walls=p.bench.map((x,i)=>({x,i})).filter(r=>wall(r.x)&&canWall(s,r.x,p,o)).sort((a,b)=>hp(b.x)-hp(a.x)||psych(b.x)-psych(a.x));
  const w=walls[0];
  const wallLive=wall(own)?canWall(s,own,p,o):!!w;
  const bypass=enemy.some(x=>(['Minior','Mimikyu'].includes(name(x))&&energy(x).length>=1)||(['Tapu Lele-GX','Dialga-GX','Dedenne GX'].includes(name(x))&&energy(x).length>=2));
  if(!threat||!wallLive||bypass)return old(s);
  const maxDamage=10+30*rows(p).reduce((n,x)=>n+psych(x),0);
  // Don't shelter instead of an obvious knockout. This is intentionally a
  // conservative normal-damage comparison, not a general attack evaluator.
  const targetHP=hp(opp),lethalMax=x=>readyMax(s,x)&&maxDamage>=targetHP;
  const reply=20*(1+p.bench.filter(pk).length+o.bench.filter(pk).length);
  // Call baseline once, and substitute only its end-of-turn or retreat intent.
  const a=old(s);
  const pass=a instanceof PassTurnAction,att=a instanceof AttackAction,ret=a instanceof RetreatAction;
  if(wall(own)&&ret){
   // A powered VMAX that can immediately take prizes is an acceptable exit.
   const dest=p.bench[a.benchIndex??a.index??a.target];
   if(shelter({rondoThreat:threat,wallLive,wallActive:true,retreat:ret,retreatLethal:dest?lethalMax(dest):p.bench.some(lethalMax),bypass})){
    const ghost=new AttackAction(id,'Ghost Eye');
    return emit(s,ghost,'r30-counter-hold-wall-attack')||emit(s,new PassTurnAction(id),'r30-counter-hold-wall-pass')||a;
   }
  }
  if(!(pass||att)||!w)return a;
  const lethal=att&&(a.name==='Max Geist'||a.attack==='Max Geist'||a.attackName==='Max Geist')&&lethalMax(own);
  const multi=/ VMAX$| VSTAR$| V$| ex$|-GX$/.test(name(own)??'');
  if(!shelter({rondoThreat:threat,wallLive,activeMulti:multi,activeRemaining:hp(own),replyDamage:reply,pass,lethal,hasWall:true,wallActive:false,bypass}))return a;
  const extra={from:name(own),remaining:hp(own),reply,baseline:a.constructor.name,wallIndex:w.i};
  const move=emit(s,new RetreatAction(id,w.i),'r30-counter-retreat-wall',extra);if(move)return move;
  if(!tools(own).length&&hand(p,'Float Stone')&&!tried.has('float')){
   tried.add('float');const x=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(hand(p,'Float Stone')),active),'r30-counter-float',extra);if(x)return x;
  }
  if(o.bench.some(pk)&&p.supporterTurn<s.turn&&s.turn>1&&!p.cannotPlaySupporterCards&&!tried.has('gust')){
   const card=hand(p,'Guzma')??hand(p,'Prime Catcher');
   if(card){tried.add('gust');const targets=o.bench.map((x,i)=>({x,i})).filter(r=>pk(r.x)).sort((a,b)=>energy(a.x).length-energy(b.x).length||Number(name(a.x)===CLEF)-Number(name(b.x)===CLEF));const x=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(card),board),'r30-counter-gust-wall',extra);if(x){pending={own:w.i,opp:targets[0].i};return x}}
  }
  return a;
 };
 return audit;
}
module.exports={shelter,installRank30Counter};
