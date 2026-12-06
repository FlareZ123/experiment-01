'use strict';
// A separate one-Prize evolution-entry lock. Actual root and prompt
// validation, no hidden opponent hand, no deck membership inspection.
const path=require('node:path');
const CH='Chimecho CIN',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE';
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
function bellOpportunity({turn,opponentNames,ownMaxReady=false,grandTree=false,opponentSpecialBlocked=false}){
 if(turn<2||turn>4||ownMaxReady||grandTree)return false;
 const seen=n=>opponentNames.includes(n);
 const drago=opponentNames.some(n=>/^Regidrago V(?: |$)/.test(n));
 const dragoReady=opponentNames.some(n=>/^Regidrago VSTAR(?: |$)/.test(n));
 if(drago&&!dragoReady&&!opponentSpecialBlocked)return true;
 if(seen(V)&&!seen(MAX))return true;
 if(seen('Duskull PRE')&&!seen('Dusknoir PRE')&&!seen('Dusknoir BCR'))return true;
 return false;
}
function installCandidateBell(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {Stage}=native('game/store/card/card-types');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
 const loc=(p,x)=>x===p.active?{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0}:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:p.bench.indexOf(x)};
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 let turn=-1,tried=new Set(),pending=null;
 const emit=(s,a,k,why,extra={},next=null)=>{if(tried.has(k))return null;tried.add(k);if(!valid(s,a))return null;pending=next;audit.push({turn:s.turn,why,...extra});return a;};
 const play=(s,p,c,x,why,next=null)=>c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),x?loc(p,x):board),c.fullName+':'+JSON.stringify(x?loc(p,x):board),why,{card:c.fullName,target:x?full(x):undefined},next);
 function resolve(s,p,q){
  if(q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS&&q.cards===p.hand&&!pk(p.active)&&s.activePlayer!==seat&&hand(p,'Psychic Energy')){
   const pool=cards(p.hand).filter(c=>c.stage===Stage.BASIC),ch=pool.find(c=>c.fullName===CH),v=pool.find(c=>c.fullName===V);
   if(ch&&v){
    const others=pool.filter(c=>c!==ch&&c!==v&&[V,"Lillie's Clefairy ex JTG",'Latias ex SSP'].includes(c.fullName));
    const picks=[ch,v,...others].slice(0,6);
    for(let n=picks.length;n>=2;n--)if(q.validate(picks.slice(0,n),s)){audit.push({turn:s.turn,why:'bell-opening',cards:picks.slice(0,n).map(c=>c.fullName)});return new ResolvePromptAction(q.id,picks.slice(0,n));}
   }
  }
  if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const wanted=pending;pending=null;
   const c=cards(q.cards).find(c=>(c.fullName===wanted||c.name===wanted)&&q.validate([c],s));
   if(c){audit.push({turn:s.turn,why:'bell-search-result',wanted,card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  const own=rows(p),opp=rows(o);
  const ownMaxReady=full(p.active)===MAX&&valid(s,new AttackAction(id,'Max Geist'));
  // An existing special-energy lock is the competing plan. Don't infer
  // hidden energy availability from the opponent's deck label.
  const mist=full(p.active)===V&&valid(s,new AttackAction(id,'Shadow Mist'))&&opp.some(x=>/^Regidrago V/.test(full(x)))&&opp.every(x=>cards(x.energies).length===0);
  const opportunity=bellOpportunity({turn:s.turn,opponentNames:opp.map(full),ownMaxReady,grandTree:st(s)==='Grand Tree',opponentSpecialBlocked:mist});
  const engine=own.some(x=>[V,MAX].includes(full(x)));
  if(!opportunity||!engine)return old(s);
  const c=own.find(x=>full(x)===CH);
  const manual=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
  const freePivot=(pk(p.active)?.retreat?.length??99)===0||toolCards(p.active).some(c=>c.name==='Float Stone')||(pk(p.active)?.stage===Stage.BASIC&&own.some(x=>full(x)==='Latias ex SSP'));
  if(c===p.active||c&&freePivot){
   if(!energy(c)&&manual){
    const e=hand(p,'Psychic Energy');
    if(e){const a=play(s,p,e,c,'bell-fund');if(a)return a;}
    if(!p.cannotPlayItemCards&&hand(p,'Fog Crystal')){const a=play(s,p,hand(p,'Fog Crystal'),null,'bell-search-energy','Psychic Energy');if(a)return a;}
   }
   if(energy(c)>0&&c!==p.active){
    const a=emit(s,new RetreatAction(id,p.bench.indexOf(c)),'pivot','bell-free-pivot');if(a)return a;
   }
   if(c===p.active&&energy(c)>0){
    // Let ordinary setup establish core and spend useful Trainers first.
    // Replace only an attack/pass/retreat root after the native policy has
    // exhausted its own setup, keeping the real Bell action legal.
    const a=old(s);
    if(['AttackAction','PassTurnAction','RetreatAction'].includes(a?.constructor.name)){
     const q=emit(s,new AttackAction(id,'Bell of Silence'),'bell','bell-attack',{opponent:opp.map(full)});if(q)return q;
    }
    return a;
   }
  }
  const free=p.bench.filter((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
  if(!c&&freePivot&&manual&&hand(p,'Psychic Energy')&&free.length>=2){
   const ch=hand(p,CH);
   if(ch){const a=play(s,p,ch,free[0],'bell-deploy');if(a)return a;}
   if(!p.cannotPlayItemCards&&hand(p,'Fog Crystal')){const a=play(s,p,hand(p,'Fog Crystal'),null,'bell-search-host',CH);if(a)return a;}
  }
  return old(s);
 };
 return audit;
}
module.exports={bellOpportunity,installCandidateBell};
