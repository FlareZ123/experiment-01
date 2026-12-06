'use strict';
const path=require('node:path');
const WALL='Mimikyu PAL';
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk),energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
function stockAfterIono(deck,hand,prizes,played=0){const stock=deck+Math.max(0,hand-played);return Math.max(0,stock-prizes)}
function ionoGain({deck,hand,prizes,oppDeck,oppHand,oppPrizes}){
 const after=stockAfterIono(deck,hand,prizes,1),oppAfter=stockAfterIono(oppDeck,oppHand,oppPrizes);
 return {own:after-deck,gap:(after-oppAfter)-(deck-oppDeck),after,oppAfter};
}
function turnsToPrizes(targets,prizes){
 const n=Math.min(targets.length,Math.ceil(prizes/2));
 return targets.map(x=>Math.max(1,Math.ceil(x/70))).sort((a,b)=>a-b).slice(0,n).reduce((s,x)=>s+x,0);
}
function installStockWall(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action'),{AttackAction}=native('game/store/actions/game-actions'),{ResolvePromptAction}=native('game/store/actions/resolve-prompt-action'),{ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt'),{GamePhase}=native('game/store/state/state'),{StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'',active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0},board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n),valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const pure=o=>rows(o).length>0&&rows(o).every(x=>pk(x)?.name==='Iron Thorns ex');
 const live=(s,p,o)=>pure(o)&&full(p.active)===WALL&&st(s)!=='Silent Lab'&&!p.active?.specialConditions?.length;
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 let turn=-1,tried=new Set(),pending=null;
 const emit=(s,a,why)=>{if(tried.has(why)||!valid(s,a))return null;tried.add(why);audit.push({turn:s.turn,why});return a};
 const play=(s,p,n,t,why)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why)};
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&[p.deck,p.discard].includes(q.cards)){
    const k=pending;pending=null;
    const wanted=cards(q.cards).filter(c=>c.name===k.name).slice(0,k.max);
    if(wanted.length&&q.validate(wanted,s)){audit.push({turn:s.turn,why:'stock-search-settled',kind:k.kind,count:wanted.length});return new ResolvePromptAction(q.id,wanted)}
   }return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null}
  if(!live(s,p,o))return old(s);
  const deck=cards(p.deck).length,oppDeck=cards(o.deck).length,prizes=p.getPrizeLeft(),oppPrizes=o.getPrizeLeft(),h=cards(p.hand).length,oh=cards(o.hand).length;
  const wallEnergy=energy(p.active),discard=cards(p.discard).filter(c=>c.name==='Psychic Energy').length;
  const clock=turnsToPrizes(rows(o).map(x=>Math.max(1,(pk(x)?.hp??230)+(x.hpBonus??0)-(x.damage??0))),prizes);
  const atk=new AttackAction(id,'Ghost Eye'),ready=valid(s,atk);
  // Wall fuel is worth more than speculative draw while the immunity is live.
  if(!ready&&wallEnergy<2&&manual(s,p)){
   const a=play(s,p,'Psychic Energy',active,'fund-live-wall');if(a)return a;
   if(!hand(p,'Psychic Energy')&&!p.cannotPlayItemCards){
    if(discard){const a=play(s,p,'Night Stretcher',board,'recover-wall-energy');if(a){pending={kind:'stretcher',name:'Psychic Energy',max:1};return a}}
    if(deck>1){const a=play(s,p,'Fog Crystal',board,'search-wall-energy');if(a){pending={kind:'fog',name:'Psychic Energy',max:1};return a}}
   }
  }
  if(!p.cannotPlayItemCards&&discard>=2&&(deck<=clock+5||!ready&&!hand(p,'Psychic Energy'))){
   const a=play(s,p,'Energy Recycler',board,'recycle-psychic-stock');if(a){pending={kind:'recycler',name:'Psychic Energy',max:5};return a}
  }
  const gain=ionoGain({deck,hand:h,prizes,oppDeck,oppHand:oh,oppPrizes});
  if(deck<=Math.max(4,clock+2)&&gain.own>0&&(deck<=2||gain.own>=3&&gain.gap>0)){
   const a=play(s,p,'Iono',board,'iono-stock-reset');if(a)return a;
   if(!hand(p,'Iono')&&!p.cannotPlayItemCards&&cards(p.discard).some(c=>c.name==='Iono')){
    const next=play(s,p,'VS Seeker',board,'recover-iono-stock');if(next){pending={kind:'vs',name:'Iono',max:1};return next}
   }
  }
  const a=old(s),kind=a?.constructor.name,c=kind==='PlayCardAction'?cards(p.hand)[a.handIndex]:null;
  // Do not consume the last mandatory draws on optional searches or a
  // net-negative hand shuffle when a safe damaging attack is available.
  const danger=deck<=Math.max(clock+4,oppDeck+1);
  const drawDown=c?.name==="Lillie's Determination"&&h-1<6||['Mysterious Treasure','Fog Crystal','Arven','Hisuian Heavy Ball'].includes(c?.name);
  if(ready&&(kind==='PassTurnAction'||danger&&drawDown)){
   const next=emit(s,atk,'preserve-stock-ghost-eye');if(next)return next;
  }
  return a;
 };
 return audit;
}
function observeStock(store,seat,ordinal,action,turnBefore,out){
 const s=store.state,p=s.players?.[seat],o=s.players?.[1-seat];if(!p||!o)return;
 const x={turn:s.turn,active:full(p.active),energy:energy(p.active),deck:cards(p.deck).length,oppDeck:cards(o.deck).length,hand:cards(p.hand).length,oppHand:cards(o.hand).length,prizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft(),discardPsychic:cards(p.discard).filter(c=>c.name==='Psychic Energy').length,activeDamage:p.active?.damage??0};
 if(JSON.stringify(out.at(-1)?.public)!==JSON.stringify(x))out.push({ordinal,turnBefore,action:action?.constructor.name,public:x});
}
module.exports={stockAfterIono,ionoGain,turnsToPrizes,installStockWall,observeStock};
