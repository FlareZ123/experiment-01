'use strict';
// Candidate-only Wonder Tag conversion. No rank/seed, hidden prize identities
// or deck inspection except the actual authorized search prompt.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',LELE='Tapu Lele-GX GRI';
const DRAW=["Lillie's Determination",'Iono'];
function drawAccessPlan({turn,handCount,boardEngines,boardMax,ownPrizes,canSupport,freeSlots,entryLive,heldLele,knownLele,copies,heldFog,heldVmax,heldV,heldDraw,liveRaihan,heldArven,energyCount,boardCount,treasureAccess=false,treasureDiscard=null,heldTreasure=false,heldLeleRescue=false}){
  // A held, zero-engine Lele costs no search/discard and turns excess fuel or
  // stranded VMAX into a live hand refresh. Do not extend the Fog route.
  const directRescue=heldLeleRescue&&heldLele&&!boardEngines&&turn<=4&&(!heldV||freeSlots>=2);
  const maxHand=directRescue?8:treasureAccess&&heldTreasure&&treasureDiscard&&!boardEngines?7:5;
  if(turn<2||turn>6||handCount>maxHand||boardMax>=2||ownPrizes<=2||!canSupport||freeSlots<1||!entryLive||heldDraw||liveRaihan||heldArven)return null;
  if(boardEngines>=2&&energyCount>0)return null;
  if(heldLele)return 'bench';
  if((!heldFog&&!(treasureAccess&&heldTreasure&&treasureDiscard))||knownLele>=copies)return null;
  // Do not steal the sole Basic search from an otherwise ready evolution
  // or a board whose held V should be developed before its last bench slot.
  if(!boardEngines&&heldVmax&&!heldV)return null;
  if(heldV&&freeSlots<2)return null;
  return heldFog?'fog':'treasure';
}
// Conservative discard policy: a redundant mobility/search Tool or early unused
// Battle Compressor (never a singleton energy, Pokémon, recovery or gust).
function treasureCost(hand,turn,copycatLive){
  const names=hand.map(c=>c.name);
  const duplicate=['Stealthy Hood','Float Stone','Fog Crystal','Mysterious Treasure'].find(n=>names.filter(x=>x===n).length>=(n==='Mysterious Treasure'?3:2));
  if(duplicate)return duplicate;
  if(turn<=4&&!copycatLive&&names.includes('Battle Compressor'))return 'Battle Compressor';
  return null;
}
function engineArvenPreference({turn,boardEngines,heldVmax,heldV,energyCount,itemsLive}){
  return turn>=2&&turn<=4&&boardEngines===0&&heldVmax&&!heldV&&energyCount>=1&&itemsLive;
}
function chooseDrawCard(cards,validate,preferred=DRAW){
  for(const name of preferred){const c=cards.find(x=>x.name===name&&validate([x]));if(c)return [c];}
  return validate([])?[]:null;
}
function installDrawAccess(ai,seat,audit=[],{leleCopies=1,treasureAccess=false,heldLeleRescue=false,engineArvenRescue=false}={}){
  const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const {toolCards}=require('./agent48-control-mobility.cjs');
  const pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
  const cards=x=>x?.cards??[],rows=p=>[p.active,...p.bench].filter(x=>pokemon(x));
  const get=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai);
  const free=p=>p.bench.findIndex(x=>!pokemon(x)&&cards(x).length===0);
  const entryLive=(s,p,o)=>!['Path to the Peak','Silent Lab'].includes(StateUtils.getStadiumCard(s)?.name??'')&&
    !['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pokemon(o.active)?.name)&&
    ![...rows(p),...rows(o)].some(x=>pokemon(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0))&&
    pokemon(p.active)?.name!=='Klefki';
  const canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const emit=(s,a,why,extra={})=>{try{if(ai.isValidAction(s,a)){audit.push({turn:s.turn,why:'draw-access-'+why,...extra});return a;}}catch{}};
  const play=(s,p,n,why,t=board)=>{const c=get(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName});};
  let turn=-1,attempted=false,pending=null,route=null,cost=null;
  function resolve(s,p,q){
    if(pending==='wonder'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY){
      if(q.validate(true,s))return new ResolvePromptAction(q.id,true);
    }
    if(pending==='treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
      const selected=cards(q.cards).find(c=>c.name===cost&&q.validate([c],s));
      if(selected){audit.push({turn:s.turn,why:'draw-access-treasure-discard',selected:[selected.fullName]});return new ResolvePromptAction(q.id,[selected]);}
      pending=null;route=null;attempted=true;return;
    }
    if(!['fog','treasure','wonder'].includes(pending)||!(q instanceof ChooseCardsPrompt)||q.cards!==p.deck||q.message!==GameMessage.CHOOSE_CARD_TO_HAND)return;
    const k=pending;pending=null;
    if(k==='fog'||k==='treasure'){
      const chosen=[LELE,...(rows(p).filter(x=>[V,MAX].includes(full(x))).length<2?[V]:[]),'Psychic Energy',V].map(n=>cards(q.cards).find(c=>(c.fullName===n||c.name===n)&&q.validate([c],s))).find(Boolean);
      if(!chosen){attempted=true;route=null;if(q.validate([],s))return new ResolvePromptAction(q.id,[]);return;}
      audit.push({turn:s.turn,why:'draw-access-'+k+'-search',selected:[chosen.fullName]});
      if(chosen.fullName!==LELE){attempted=true;route=null;}
      else route='bench';
      return new ResolvePromptAction(q.id,[chosen]);
    }
    const deterministic=engineArvenRescue&&engineArvenPreference({turn:s.turn,boardEngines:rows(p).filter(x=>[V,MAX].includes(full(x))).length,heldVmax:!!get(p,MAX),heldV:!!get(p,V),energyCount:cards(p.hand).filter(c=>c.name==='Psychic Energy').length,itemsLive:!p.cannotPlayItemCards});
    const selected=chooseDrawCard(cards(q.cards),x=>q.validate(x,s),deterministic?['Arven',...DRAW]:[...DRAW,'Arven']);
    attempted=true;route=selected?.some(c=>DRAW.includes(c.name))?'draw':deterministic&&selected?.some(c=>c.name==='Arven')?'arven':null;
    if(selected){audit.push({turn:s.turn,why:'draw-access-wonder-search',selected:selected.map(c=>c.fullName)});return new ResolvePromptAction(q.id,selected);}
  }
  function root(s,p,o){
    if(!canSupport(s,p)||s.turn>6)return;
    if(route==='arven'){
      const a=play(s,p,'Arven','deterministic-engine-supporter');route=null;if(a)return a;
    }
    if(route==='draw'){
      for(const n of DRAW){const a=play(s,p,n,'supporter');if(a){route=null;return a;}}
      route=null;return;
    }
    if(attempted)return;
    if(!route){
      const own=rows(p);
      const knownLele=own.filter(x=>full(x)===LELE).length+[...cards(p.hand),...cards(p.discard),...cards(p.lostzone)].filter(c=>c.fullName===LELE).length;
      cost=treasureAccess?treasureCost(cards(p.hand),s.turn,own.some(x=>full(x)==='Mimikyu GRI')||cards(p.hand).some(x=>x.fullName==='Mimikyu GRI')):null;
      route=drawAccessPlan({turn:s.turn,handCount:cards(p.hand).length,boardEngines:own.filter(x=>[V,MAX].includes(full(x))).length,boardMax:own.filter(x=>full(x)===MAX).length,ownPrizes:p.getPrizeLeft?.()??6,
        canSupport:canSupport(s,p),freeSlots:p.bench.filter(x=>!pokemon(x)&&!cards(x).length).length,entryLive:entryLive(s,p,o),heldLele:!!get(p,LELE),knownLele,copies:leleCopies,heldFog:!!get(p,'Fog Crystal')&&!p.cannotPlayItemCards,heldVmax:!!get(p,MAX),heldV:!!get(p,V),heldDraw:DRAW.some(n=>get(p,n)),liveRaihan:!!get(p,'Raihan')&&p.pokemonKnockedOutDuringOpponentsLastTurn===true&&cards(p.discard).some(c=>c.name==='Psychic Energy'),heldArven:!!get(p,'Arven'),energyCount:cards(p.hand).filter(c=>c.name==='Psychic Energy').length,boardCount:own.length,treasureAccess,heldLeleRescue,treasureDiscard:cost,heldTreasure:!!get(p,'Mysterious Treasure')&&!p.cannotPlayItemCards});
      if(!route)return;
      audit.push({turn:s.turn,why:'draw-access-plan',route,knownLele,copies:leleCopies});
    }
    if(!entryLive(s,p,o)||free(p)<0){attempted=true;route=null;return;}
    // Preserve a held engine Basic and enough space for Lele before drawing.
    if(get(p,V)&&rows(p).filter(x=>[V,MAX].includes(full(x))).length<2&&p.bench.filter(x=>!pokemon(x)&&!cards(x).length).length>=2){
      const a=play(s,p,V,'bench-engine',target(SlotType.BENCH,free(p)));if(a)return a;
    }
    if(route==='fog'){const a=play(s,p,'Fog Crystal','fog');if(a){pending='fog';return a;}}
    if(route==='treasure'&&cost){const a=play(s,p,'Mysterious Treasure','treasure');if(a){pending='treasure';return a;}}
    if(route==='bench'){
      const a=play(s,p,LELE,'wonder-bench',target(SlotType.BENCH,free(p)));if(a){pending='wonder';return a;}
    }
    attempted=true;route=null;
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||original(s);
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    if(turn!==s.turn){turn=s.turn;attempted=false;pending=null;route=null;}
    if(pending){pending=null;attempted=true;route=null;}
    return root(s,p,o)||original(s);
  };
  return audit;
}
module.exports={drawAccessPlan,chooseDrawCard,treasureCost,engineArvenPreference,installDrawAccess};
