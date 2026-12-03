'use strict';
// Candidate-side, actor-visible tactical counterline to Covert Flight and
// Rolling Iron. Only spend a Supporter if removal restores a visible Rondo KO.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=x=>x?.getPokemonCard?.(),occupied=x=>!!pokemon(x);
const cards=x=>Array.isArray(x)?x:(x?.cards??[]);
const CLEF="Lillie's Clefairy ex",RANGER="Pokémon Ranger",LELE="Tapu Lele-GX";
const get=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n||n===RANGER&&c.fullName==='Pokemon Ranger STS');
function removalWins({rawDamage,remainingHP,preventBasic=false,reduction=0,weaknessLive=true,funded=true}){
  if(!funded||!weaknessLive||remainingHP<=0||rawDamage<remainingHP)return false;
  return preventBasic||Math.max(0,rawDamage-reduction)<remainingHP;
}
function installRangerBreak(ai,seat,deckIds){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {UseAbilityAction,AttackAction,RetreatAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {Stage,CardType}=engine('game/store/card/card-types');
  const {StateUtils}=engine('game/store/state-utils');
  const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
  const hasRanger=deckIds.some(n=>/Pok[eé]mon Ranger/i.test(n));
  if(!hasRanger)return audit;
  let turn=-1,pending=null,tried=new Set(),rangerPlayed=false;
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const rows=p=>[{x:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i)}))].filter(r=>occupied(r.x));
  const other=(s,p)=>s.players.find(x=>x.id!==p.id);
  const st=s=>StateUtils.getStadiumCard(s)?.name??'';
  const name=x=>pokemon(x)?.name;
  const tools=x=>cards(x?.tools);
  const need=s=>st(s)==='Dimension Valley'?1:st(s)==='Wondrous Labyrinth Prism Star'?3:2;
  const funded=(s,x)=>cards(x.energies).filter(c=>c.name==='Psychic Energy').length>=need(s);
  const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const free=p=>p.bench.findIndex(x=>!occupied(x)&&cards(x).length===0);
  const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
  const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
  const play=(s,p,n,why,t=board)=>{const c=get(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName});};
  function abilityLive(s,p,x){
    const o=other(s,p),hood=tools(x).some(c=>c.name==='Stealthy Hood');
    if(x?.noAbilities||['Path to the Peak','Silent Lab'].includes(st(s)))return false;
    if(!hood&&['Iron Thorns ex','Galarian Weezing','Klefki'].includes(name(o.active)))return false;
    if(!hood&&[...rows(p),...rows(o)].some(r=>pokemon(r.x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&tools(r.x).length>0)))return false;
    return true;
  }
  function projection(s,p,clef){
    const o=other(s,p),x=o.active,c=pokemon(x);
    if(!c||!/^Regidrago V(?:STAR)?$/.test(c.name)||!c.cardType?.includes(CardType.DRAGON))return null;
    const prevent=x.preventDamageNextTurn;
    // Only the simple, known Basic-source prevention filter (Covert Flight).
    const preventBasic=!!prevent&&prevent.sourceStage===Stage.BASIC&&Object.keys(prevent).every(k=>k==='sourceStage');
    const reduction=x.damageReductionNextTurnFilter?0:(x.damageReductionNextTurn??0);
    const rawDamage=(20+20*(p.bench.filter(occupied).length+o.bench.filter(occupied).length))*2;
    const remainingHP=Math.max(c.hp??0,(c.hp??0)+(x.hpBonus??0),x.hp??0)-(x.damage??0);
    const weaknessLive=abilityLive(s,p,clef)&&!x.noWeaknessNextTurn&&!tools(x).some(c=>c.name==='Stealthy Hood');
    return {rawDamage,remainingHP,preventBasic,reduction,weaknessLive,funded:funded(s,clef)};
  }
  function choose(s,p,q){
    if(!pending)return;
    const k=pending;
    if(k==='lele'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY){
      audit.push({turn:s.turn,why:'ranger-confirm-wonder-tag'});
      return new ResolvePromptAction(q.id,true);
    }
    if(q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const source=k==='seeker'?p.discard:p.deck;
      if(q.cards!==source)return;
      const wanted=k==='fog'?LELE:RANGER;
      const chosen=cards(q.cards).find(c=>(c.name===wanted||wanted===RANGER&&c.fullName==='Pokemon Ranger STS')&&q.validate([c],s));
      const fallback=k==='alchemy'?cards(q.cards).find(c=>q.validate([c],s)&&c.name==='Psychic Energy'):null;
      const value=chosen?[chosen]:q.validate([],s)?[]:fallback?[fallback]:null;
      pending=null;
      if(value){audit.push({turn:s.turn,why:'ranger-legal-search',connector:k,selected:value.map(c=>c.fullName)});return new ResolvePromptAction(q.id,value);}
    }
  }
  function root(s,p){
    if(rangerPlayed&&name(p.active)===CLEF){
      const q=projection(s,p,p.active);
      if(q&&q.weaknessLive&&q.funded&&q.rawDamage>=q.remainingHP&&!q.preventBasic&&q.reduction===0){
        const a=emit(s,new AttackAction(id,'Full Moon Rondo'),'ranger-restore-rondo-ko',q);if(a)return a;
      }
    }
    if(!support(s,p))return;
    const clef=rows(p).find(r=>name(r.x)===CLEF&&removalWins(projection(s,p,r.x)??{}));
    if(!clef)return;
    const ranger=get(p,RANGER);
    if(clef.x!==p.active){
      // Do not pay a retreat or expose Clefairy on a speculative connector.
      if(ranger&&p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,clef.t.index),'ranger-pivot-funded-clefairy');if(a)return a;}
      return;
    }
    if(ranger&&!tried.has('ranger')){
      const a=play(s,p,RANGER,'ranger-remove-blocking-attack-effect');tried.add('ranger');
      if(a){rangerPlayed=true;return a;}
    }
    if(!tried.has('seeker')&&!p.cannotPlayItemCards&&cards(p.discard).some(c=>c.name===RANGER||c.fullName==='Pokemon Ranger STS')){
      tried.add('seeker');const a=play(s,p,'VS Seeker','ranger-vs-seeker');if(a){pending='seeker';return a;}
    }
    if(!p.usedVSTAR&&!tried.has('alchemy')){
      for(const r of rows(p).filter(r=>/ V(?:MAX|STAR)?$/.test(name(r.x))&&tools(r.x).some(c=>c.name==='Forest Seal Stone'))){
        tried.add('alchemy');const a=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'ranger-star-alchemy');if(a){pending='alchemy';return a;}
      }
    }
    if(free(p)<0||['Path to the Peak','Silent Lab'].includes(st(s)))return;
    if(!abilityLive(s,p,p.active))return;
    if(get(p,LELE)&&!tried.has('lele')){
      tried.add('lele');const a=play(s,p,LELE,'ranger-wonder-tag',target(SlotType.BENCH,free(p)));if(a){pending='lele';return a;}
    }
    if(!rows(p).some(r=>name(r.x)===LELE)&&!tried.has('fog')&&!p.cannotPlayItemCards){
      tried.add('fog');const a=play(s,p,'Fog Crystal','ranger-fog-to-lele');if(a){pending='fog';return a;}
    }
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id);if(!p)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choose(s,p,q)||original(s);
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;rangerPlayed=false;}
    pending=null;
    return root(s,p)||original(s);
  };
  return audit;
}
module.exports={installRangerBreak,removalWins};
