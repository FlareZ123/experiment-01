'use strict';
// Candidate-only, opt-in thin opening rescue. All root decisions use the
// acting hand, public board and turn counters; deck identities are read only
// in the corresponding validated native search prompt.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',LELE='Tapu Lele-GX GRI';
const CLEF="Lillie's Clefairy ex JTG",WALL='Mimikyu PAL';
const DRAW=["Lillie's Determination",'Iono'];
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
const cards=x=>x?.cards??[];
const rows=p=>[p.active,...p.bench].filter(x=>pokemon(x));
const drawName=c=>DRAW.includes(c.name);
function routeFor({turn,visibleDrago,boardNames,handNames,freeSlots,canSupport,canItem,entryLive,usedVSTAR}) {
  if(turn!==2||!visibleDrago||!canSupport||freeSlots<1||boardNames.length!==1||
     boardNames.includes(V)||boardNames.includes(MAX)||handNames.length>7||
     DRAW.some(n=>handNames.includes(n)))return null;
  const fog=canItem&&handNames.includes('Fog Crystal');
  if(!usedVSTAR&&handNames.includes('Forest Seal Stone')&&(handNames.includes(V)||fog))return 'stone';
  if(entryLive&&!boardNames.includes(LELE)&&(handNames.includes(LELE)||fog))return 'wonder';
  return null;
}
function chooseNamed(options,names,validate,allowEmpty=true){
  for(const name of names)for(const card of options)if((card.fullName===name||card.name===name)&&validate([card]))return [card];
  if(allowEmpty&&validate([]))return [];
  const c=options.find(c=>validate([c]));return c?[c]:null;
}
function preserveOpeningFloat({active,toolFree,floatHeld,retreatCost,stadium,jammer,latias}){
  return active===LELE&&toolFree&&floatHeld&&retreatCost>0&&stadium!=='Jamming Tower'&&!jammer&&!latias;
}
function installThinOpeningRescue(ai,seat,audit=[],{preserveFloat=false}={}){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {UseAbilityAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const {toolCards}=require('./agent48-control-mobility.cjs');
  const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai);
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const get=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
  const opponent=(s,p)=>s.players.find(x=>x.id!==p.id);
  const free=p=>p.bench.findIndex(x=>!pokemon(x)&&cards(x).length===0);
  const canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
  const entryLive=(s,p)=>!['Path to the Peak','Silent Lab'].includes(stadium(s))&&
    !['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pokemon(opponent(s,p)?.active)?.name)&&
    ![...rows(p),...rows(opponent(s,p))].some(x=>pokemon(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'));
  const emit=(s,a,why,extra={})=>{try{if(a&&ai.isValidAction(s,a)){audit.push({turn:s.turn,why:'thin-opening-'+why,...extra});return a;}}catch{}};
  const play=(s,p,n,why,t=board)=>{const c=get(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName});};
  let route=null,pending=null,finished=false,fogTried=false,abilityTried=false;
  function resolve(s,p,q){
    if(!pending)return;
    if(pending==='wonder'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY){
      if(q.validate(true,s))return new ResolvePromptAction(q.id,true);
      return;
    }
    if(!(q instanceof ChooseCardsPrompt)||q.cards!==p.deck||q.message!==GameMessage.CHOOSE_CARD_TO_HAND)return;
    const k=pending;pending=null;
    const names=k==='fog'?(route==='stone'?[V,CLEF,WALL]:[LELE,V,CLEF,WALL]):
      k==='wonder'?[...DRAW,'Arven']: [...DRAW,'Temple of Sinnoh',MAX,V];
    const chosen=chooseNamed(cards(q.cards),names,x=>q.validate(x,s),k!=='stone');
    if(!chosen){finished=true;return;}
    audit.push({turn:s.turn,why:'thin-opening-'+k+'-search',selected:chosen.map(c=>c.fullName)});
    if(k==='fog'&&!chosen.some(c=>c.fullName===(route==='stone'?V:LELE)))finished=true;
    if(k!=='fog'&&!chosen.some(drawName))finished=true;
    return new ResolvePromptAction(q.id,chosen);
  }
  function root(s,p){
    if(finished||s.turn!==2||!canSupport(s,p)||cards(p.deck).length<=8)return;
    if(!route){
      const o=opponent(s,p);if(!o)return;
      // One physical hand card counts once; aliases are used only for names.
      const names=cards(p.hand).map(c=>[V,LELE].includes(c.fullName)?c.fullName:c.name);
      route=routeFor({turn:s.turn,visibleDrago:rows(o).some(x=>/^Regidrago V(?:STAR)?$/.test(pokemon(x)?.name??'')),
        boardNames:rows(p).map(full),handNames:names,freeSlots:p.bench.filter(x=>!pokemon(x)&&cards(x).length===0).length,
        canSupport:canSupport(s,p),canItem:!p.cannotPlayItemCards,entryLive:entryLive(s,p),usedVSTAR:p.usedVSTAR});
      if(!route)return;
      audit.push({turn:s.turn,why:'thin-opening-route',route,active:full(p.active),handCount:cards(p.hand).length});
    }
    // Preserve a held V before the hand is shuffled by a retrieved draw Supporter.
    if(get(p,V)&&free(p)>=0&&!rows(p).some(x=>full(x)===V)){
      const a=play(s,p,V,'bench-engine',target(SlotType.BENCH,free(p)));if(a)return a;
    }
    // The draw Supporter is already held/retrieved. Reserve the active
    // Lele exit before shuffling it away, without altering FSS target.
    if(preserveFloat&&DRAW.some(n=>get(p,n))&&preserveOpeningFloat({
      active:full(p.active),toolFree:!toolCards(p.active).length,floatHeld:!!get(p,'Float Stone'),
      retreatCost:pokemon(p.active)?.retreat?.length??0,stadium:stadium(s),
      jammer:toolCards(opponent(s,p).active).some(c=>c.name==='Tool Jammer'),
      latias:rows(p).some(x=>full(x)==='Latias ex SSP')
    })){
      const a=play(s,p,'Float Stone','preserve-float',target(SlotType.ACTIVE));if(a)return a;
    }
    for(const n of DRAW){
      const a=play(s,p,n,'draw-supporter');if(a){finished=true;return a;}
    }
    if(route==='wonder'){
      if(!entryLive(s,p)){finished=true;return;}
      if(!rows(p).some(x=>full(x)===LELE)&&get(p,LELE)&&free(p)>=0){
        const a=play(s,p,LELE,'bench-wonder',target(SlotType.BENCH,free(p)));
        if(a){pending='wonder';return a;}
      }
      if(rows(p).some(x=>full(x)===LELE)){finished=true;return;}
    }else if(route==='stone'){
      if(p.usedVSTAR){finished=true;return;}
      const host=p.bench.findIndex(x=>full(x)===V||full(x)===MAX);
      if(host>=0){
        const r=p.bench[host],t=target(SlotType.BENCH,host);
        if(!toolCards(r).length&&get(p,'Forest Seal Stone')){
          const a=play(s,p,'Forest Seal Stone','stone-host',t);if(a)return a;
        }
        if(toolCards(r).some(c=>c.name==='Forest Seal Stone')&&!abilityTried){
          abilityTried=true;const a=emit(s,new UseAbilityAction(id,'Star Alchemy',t),'star-alchemy');
          if(a){pending='stone';return a;}
        }
        finished=true;return;
      }
    }
    if(!fogTried&&!p.cannotPlayItemCards&&free(p)>=0&&get(p,'Fog Crystal')){
      fogTried=true;const a=play(s,p,'Fog Crystal','fog-route');
      if(a){pending='fog';return a;}
    }
    finished=true;
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id);if(!p)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(q)return resolve(s,p,q)||original(s);
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    // A settled action with no corresponding search means the connector
    // failed to open that prompt. Never hijack a later unrelated search.
    if(pending){pending=null;finished=true;}
    return root(s,p)||original(s);
  };
  return audit;
}
module.exports={routeFor,chooseNamed,preserveOpeningFloat,installThinOpeningRescue};
