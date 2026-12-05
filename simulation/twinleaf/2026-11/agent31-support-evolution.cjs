'use strict';
// Item-lock-independent setup: only actor hand/board/public discard until an
// authorized deck-search prompt opens. Native validation is final authority.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const B='Brigette',N="Pokémon Breeder's Nurturing";
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function setupGoal({turn,heldV,core,benchV,free,knownV,mature,heldMax,knownMax,engine,itemLock,fuel,heldDraw,canEvolve}){
 if(turn<=1||turn>8)return [];
 // Mature in-hand evolution is cheaper than consuming the Supporter.
 if(canEvolve&&turn>=3&&mature>0&&heldMax>0)return [];
 const g=[];
 if(canEvolve&&turn>=3&&mature>0&&knownMax<4&&(!engine||mature>=2)&&(fuel||itemLock||mature>=2)&&(!heldDraw||fuel||itemLock))g.push(N);
 if(turn<=4&&core<=1&&free>=1&&heldV===0&&knownV<4&&
   (free>=2||core===0)&&(fuel||itemLock||!heldDraw)&&benchV<2)g.push(B);
 return g;
}
function chooseBrigette(xs,validate,{benchV=0,hasClef=false,free=3}={}){
 const vs=xs.filter(c=>c.fullName===V),clef=xs.filter(c=>c.fullName===CLEF);
 const choices=[];
 const cap=Math.min(3,free),wantV=Math.max(1,2-benchV);
 for(let v=Math.min(cap,wantV,vs.length);v>=0;v--)
  for(let f=Math.min(cap-v,hasClef?0:1,clef.length);f>=0;f--)choices.push([...vs.slice(0,v),...clef.slice(0,f)]);
 return choices.find(a=>validate(a))??null;
}
function chooseMature(rows,validate,turn){
 const xs=rows.filter(x=>full(x)===V&&Number.isFinite(x.pokemonPlayedTurn)&&x.pokemonPlayedTurn<turn&&!x.cannotEvolveNextTurn)
  .sort((a,b)=>energy(a)-energy(b));
 for(let n=Math.min(2,xs.length);n>=1;n--)for(let i=0;i<=xs.length-n;i++){const sel=xs.slice(i,i+n);if(validate(sel))return sel;}
 return null;
}
function installSupportEvolution(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {PassTurnAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const rows=p=>[p.active,...p.bench].filter(pk);
 const free=(s,p)=>p.bench.filter((x,i)=>i<(StateUtils.getStadiumCard(s)?.name==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length).length;
 const known=(p,n)=>[...rows(p).flatMap(cards),...cards(p.hand),...cards(p.discard),...cards(p.lostzone)].filter(c=>c.fullName===n).length;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const info=(s,p)=>{
  const h=cards(p.hand),r=rows(p),b=p.bench.filter(x=>full(x)===V);
  return {turn:s.turn,heldV:h.filter(x=>x.fullName===V).length,core:r.filter(x=>[V,MAX].includes(full(x))).length,benchV:b.length,free:free(s,p),knownV:known(p,V),mature:b.filter(x=>Number.isFinite(x.pokemonPlayedTurn)&&x.pokemonPlayedTurn<s.turn&&!x.cannotEvolveNextTurn).length,heldMax:h.filter(x=>x.fullName===MAX).length,knownMax:known(p,MAX),engine:r.filter(x=>full(x)===MAX).length,itemLock:!!p.cannotPlayItemCards,fuel:h.some(c=>c.name==='Psychic Energy'),heldDraw:h.some(c=>['Iono',"Lillie's Determination"].includes(c.name)),canEvolve:p.canEvolve!==false&&!p.cannotEvolvePokemonCards};
 };
 let source=null,turn=-1,attempted=false;
 for(const tactic of ai.tactics??[]){
  if(typeof tactic.useTactic!=='function')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p,...args){
   const a=use(s,p,...args);
   if(p?.id===id&&a?.constructor.name==='PlayCardAction'&&[B,N].includes(cards(p.hand)[a.handIndex]?.name))return;
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   const validate=x=>{try{return q.validate(x,s)}catch{return false}};
   if(source===B&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const c=chooseBrigette(cards(q.cards),validate,{benchV:p.bench.filter(x=>full(x)===V).length,hasClef:rows(p).some(x=>full(x)===CLEF),free:free(s,p)});
    if(c){audit.push({turn:s.turn,why:'brigette-search',selected:c.map(x=>x.fullName)});return new ResolvePromptAction(q.id,c);}
   }
   if(source===N&&q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_POKEMON_TO_EVOLVE){
    const c=chooseMature(p.bench,validate,s.turn);
    if(c){audit.push({turn:s.turn,why:'breeder-hosts',selected:c.map(x=>p.bench.indexOf(x))});return new ResolvePromptAction(q.id,c);}
   }
   if(source===N&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const c=cards(q.cards).find(x=>x.fullName===MAX&&validate([x]));
    const sel=c?[c]:validate([])?[]:null;
    if(sel){audit.push({turn:s.turn,why:'breeder-search',selected:sel.map(x=>x.fullName)});return new ResolvePromptAction(q.id,sel);}
   }
   if(source==='Wonder'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&support(s,p)){
    for(const n of setupGoal(info(s,p))){const c=cards(q.cards).find(x=>x.name===n&&validate([x]));if(c){audit.push({turn:s.turn,why:'wonder-setup-search',selected:n});return new ResolvePromptAction(q.id,[c]);}}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;attempted=false;}
  source=null;
  if(!attempted&&support(s,p))for(const n of setupGoal(info(s,p))){
   const i=cards(p.hand).findIndex(c=>c.name===n);
   if(i<0)continue;
   const a=new PlayCardAction(id,i,board);
   if(valid(s,a)){source=n;attempted=true;audit.push({turn:s.turn,why:'setup-support-play',card:n,context:info(s,p)});return a;}
  }
  const a=old(s);
  if(a?.constructor.name==='PlayCardAction'){
   const n=cards(p.hand)[a.handIndex]?.name;
   if(n==='Tapu Lele-GX')source='Wonder';
   // If another overlay proposed this card, guard its native play as well.
   if([B,N].includes(n)&&(!support(s,p)||!setupGoal(info(s,p)).includes(n))){audit.push({turn:s.turn,why:'blocked-generic-setup-proposal',card:n});return new PassTurnAction(id);}
   if([B,N].includes(n))source=n;
  }
  if(a?.constructor.name==='UseAbilityAction'&&a.name==='Wonder Tag')source='Wonder';
  return a;
 };
 return audit;
}
module.exports={setupGoal,chooseBrigette,chooseMature,installSupportEvolution};
