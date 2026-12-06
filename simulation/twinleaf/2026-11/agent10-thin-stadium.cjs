'use strict';
// A thin opening has a distinct Stadium opportunity cost: Sky Field adds
// no useful slot now, whereas Lab may deny opposing Basic setup abilities.
// Public board + own hand only; no source hand identity or deck peek.
const path=require('node:path');
const load=p=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',p));
const pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name,rows=p=>[p.active,...p.bench].filter(pk);
function choice(x,mode){
 if(x.turn>3||!x.dragon||x.ownBench!==0||!['Latias ex','Shadow Rider Calyrex V','Girafarig'].includes(x.active)||!x.stadiumUnused||x.stadium==='Temple of Sinnoh'||x.stadium==='Silent Lab')return null;
 if(x.action==='sky-field'){
  if(mode==='lab'&&x.heldLab&&!x.heldLele)return 'lab';
  return 'hold';
 }
 if(mode==='lab'&&x.heldLab&&!x.heldLele&&['pass','shadow-mist'].includes(x.action))return 'lab';
 return null;
}
function installThinStadium(ai,seat,mode){
 const {PlayCardAction,PlayerType,SlotType}=load('game/store/actions/play-card-action');
 const {AttackAction,PassTurnAction}=load('game/store/actions/game-actions');
 const {GamePhase}=load('game/store/state/state');
 const {StateUtils}=load('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 let turn=-1,disabled=false;
 // For hold mode filter only the exact unnecessary Sky Field in generic
 // tactic selection. Do not terminate an otherwise productive turn.
 const project=(s,p,o,action)=>({turn:s.turn,dragon:rows(o).some(x=>/^Regidrago V(?:STAR)?$/.test(name(x)??'')),ownBench:p.bench.filter(pk).length,active:name(p.active),stadium:st(s),stadiumUnused:p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards,heldLab:p.hand.cards.some(c=>c.name==='Silent Lab'),heldLele:p.hand.cards.some(c=>c.name==='Tapu Lele-GX'),action});
 for(const tactic of ai.tactics??[]){
  const use=tactic.useTactic?.bind(tactic);if(!use)continue;
  tactic.useTactic=function(s,p){const a=use(s,p);if(p.id!==id||!(a instanceof PlayCardAction)||p.hand.cards[a.handIndex]?.name!=='Sky Field')return a;
   const o=s.players.find(x=>x.id!==id);
   if(o&&choice(project(s,p,o,'sky-field'),mode)==='hold'){audit.push({turn:s.turn,why:'hold-unneeded-sky-field',active:name(p.active)});return undefined;}
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;disabled=false;}
  const a=old(s);if(disabled)return a;
  const action=a instanceof PlayCardAction&&p.hand.cards[a.handIndex]?.name==='Sky Field'?'sky-field':a instanceof PassTurnAction?'pass':a instanceof AttackAction&&(a.name??a.attackName??a.attack)==='Shadow Mist'?'shadow-mist':'other';
  const x=project(s,p,o,action);
  if(choice(x,mode)!=='lab')return a;
  const lab=p.hand.cards.find(c=>c.name==='Silent Lab');
  if(lab){const b=new PlayCardAction(id,p.hand.cards.indexOf(lab),board);if(valid(s,b)){audit.push({turn:s.turn,why:'thin-lab-before-setup',baseline:action,active:x.active,opponentActive:name(o.active)});return b;}}
  disabled=true;return a;
 };
 return audit;
}
module.exports={choice,installThinStadium};
