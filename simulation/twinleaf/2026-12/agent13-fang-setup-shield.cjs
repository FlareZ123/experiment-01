'use strict';
// Actor-owned opening protection. No deck inspection outside authorized search.
const path=require('node:path');
const EVO={'Alolan Rattata':'Alolan Raticate',Machop:'Machoke',Trubbish:'Garbodor',Poochyena:'Mightyena'};
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name;
function boostWindow({turn,incumbent,itemLock}){return turn>=1&&turn<=2&&incumbent==='PassTurnAction'&&!itemLock;}
function hostScore({basic,board,threat,vmax,available,active}){
 const evo=EVO[basic];if(!evo||!available||board.includes(evo))return 0;
 if(basic==='Machop')return threat?110:0;
 if(basic==='Alolan Rattata')return 90+(active?3:0);
 if(basic==='Trubbish')return board.includes('Brute Bonnet')?35:75;
 if(basic==='Poochyena')return vmax?95:0;
 return 0;
}
function shieldOpportunity({turn,threat,blocked,benchCount,active,toolEmpty,machoke,incumbent}){
 return turn<=6&&turn>=1&&threat&&!blocked&&benchCount>0&&active&&active!=='Brute Bonnet'&&toolEmpty&&!machoke&&['AttackAction','PassTurnAction'].includes(incumbent);
}
function installFangSetupShield(ai,seat,{directSetupBoost:boost,directSetupShield:shield}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
 const loc=p=>[p.active,...p.bench].filter(pk);
 const threat=o=>loc(o).some(x=>/Regidrago|Dragapult/.test(name(x)))||cards(o.discard).some(c=>/Dragapult ex/.test(c.name));
 const vmax=o=>loc(o).some(x=>/Shadow Rider Calyrex|Mew V/.test(name(x)));
 const valid=(s,a)=>{try{return !!ai.isValidAction(s,a)}catch{return false}};
 const qvalid=(q,s,a)=>{try{return !!q.validate(a,s)}catch{return false}};
 const blocked=(s,o)=>StateUtils.getStadiumCard(s)?.name==='Jamming Tower'||s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0)||cards(o.active?.tools).some(c=>c.name==='Tool Jammer');
 const caps={'Alolan Raticate':shield?3:4,Machoke:2,Garbodor:1,Mightyena:1};
 const scored=(p,o)=>{const rows=loc(p),own=[...cards(p.hand),...cards(p.discard),...cards(p.lostzone),...rows.flatMap(cards)];
 return rows.map(x=>({x,evo:EVO[name(x)],score:hostScore({basic:name(x),board:rows.map(name),threat:threat(o),vmax:vmax(o),active:x===p.active,available:own.filter(c=>c.name===EVO[name(x)]).length<(caps[EVO[name(x)]]||0)})})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score);};
 // The native heuristic must not end the turn early with Boost Shake or
 // put the tool on a benched target. This wrapper owns those two plays.
 for(const t of ai.tactics??[]){if(typeof t.useTactic!=='function')continue;const use=t.useTactic.bind(t);t.useTactic=function(s,p,...args){
 const a=use(s,p,...args),n=cards(p?.hand)[a?.handIndex]?.name;
 if(p?.id===id&&a?.constructor.name==='PlayCardAction'&&(boost&&n==='Boost Shake'||shield&&n==='Big Parasol'))return undefined;
 return a;};}
 let turn=-1,pending=null,tried=new Set();
 ai.decodeNextAction=function(s){
 const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
 const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
 if(q){
  if(pending&&q instanceof ChoosePokemonPrompt){const r=scored(p,o).find(r=>qvalid(q,s,[r.x]));if(r){pending=r.evo;return new ResolvePromptAction(q.id,[r.x]);}}
  if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&!q.options?.isSecret){
   const c=cards(q.cards).find(c=>c.name===pending&&qvalid(q,s,[c]));
   if(c){audit.push({turn:s.turn,why:'boost-search-selected',evolution:c.name});return new ResolvePromptAction(q.id,[c]);}
   if(qvalid(q,s,[]))return new ResolvePromptAction(q.id,[]);
  }
  return old(s);
 }
 if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
 if(turn!==s.turn){turn=s.turn;tried=new Set();}
 pending=null;
 const a=old(s),incumbent=a?.constructor.name,hosts=scored(p,o);
 const play=(n,target,why)=>{if(tried.has(n))return null;const i=cards(p.hand).findIndex(c=>c.name===n);if(i<0)return null;tried.add(n);const b=new PlayCardAction(id,i,target);if(!valid(s,b))return null;audit.push({turn:s.turn,why});return b;};
 const boostReady=boost&&hosts.length&&boostWindow({turn:s.turn,incumbent,itemLock:p.cannotPlayItemCards});
 if(shield&&!(boostReady&&hosts[0].evo==='Machoke')&&shieldOpportunity({turn:s.turn,threat:threat(o),blocked:blocked(s,o),benchCount:p.bench.filter(pk).length,active:name(p.active),toolEmpty:!cards(p.active?.tools).length,machoke:loc(p).some(x=>name(x)==='Machoke'&&!x.noAbilities),incumbent})){
 const b=play('Big Parasol',active,'attach-active-parasol');if(b)return b;
 }
 if(boostReady){const b=play('Boost Shake',board,'boost-shake-play');if(b){pending=hosts[0].evo;return b;}}
 return a;
 };
 return audit;
}
module.exports={boostWindow,hostScore,shieldOpportunity,installFangSetupShield};
