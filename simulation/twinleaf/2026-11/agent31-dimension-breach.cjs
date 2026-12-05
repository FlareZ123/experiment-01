'use strict';
// A non-attack, non-Supporter denial route. Only actor hand, public board,
// public discard and authorized search/prompt contents are observed.
const path=require('node:path');
const TECH='Giratina UNM', V='Shadow Rider Calyrex V',MAX='Shadow Rider Calyrex VMAX',CLEF="Lillie's Clefairy ex";
const DDE='Double Dragon Energy',DRAGO=/^Regidrago V(?:STAR)?$/;
const cards=x=>Array.isArray(x)?x:(x?.cards??[]);
const pc=x=>x?.getPokemonCard?.(), rows=p=>[p.active,...p.bench].filter(pc);
const names=x=>cards(x?.energies).map(c=>c.name.replace(/^Basic /,''));
const count=(xs,n)=>xs.filter(x=>x===n).length;
function missing(names,temple=false){
 const g=count(names,'Grass Energy'), f=count(names,'Fire Energy');
 return Math.max(0,Math.max(0,2-g)+Math.max(0,1-f)-(temple?0:2*count(names,DDE)));
}
function thornsMissing(names,stadium){
 const temple=stadium==='Temple of Sinnoh';
 const mountain=stadium.startsWith('Thunder Mountain');
 const l=count(names,'Lightning Energy');
 const units=names.reduce((a,n)=>a+(!temple&&['Double Colorless Energy','Double Turbo Energy'].includes(n)?2:1),0);
 return Math.max(0,(mountain?2:3)-units,(!mountain&&l===0)?1:0);
}
function removeOne(xs,n){const i=xs.indexOf(n);return i<0?xs:xs.filter((_,j)=>j!==i);}
function chooseBreach({active,bench=[],stadium='',abilityBlocked=false,freeSlots=1,ownLethal=false}){
 if(!active||abilityBlocked||freeSlots<1||ownLethal)return null;
 const e=active.energies??[];
 if(DRAGO.test(active.name)&&e.includes(DDE)&&stadium!=='Temple of Sinnoh'){
  const before=missing(e),after=missing(removeOne(e,DDE));
  // A second ready VSTAR is an alternative attacker, not a denial win.
  if(before<=1&&after>before&&!bench.some(b=>b.name==='Regidrago VSTAR'&&missing(b.energies??[])===0))
   return {card:DDE,before,after,reason:'apex-funding'};
 }
 if(active.name==='Iron Thorns ex'&&stadium!=='Temple of Sinnoh'){
  const before=thornsMissing(e,stadium);
  for(const n of ['Double Colorless Energy','Double Turbo Energy']){
   if(!e.includes(n))continue;
   const after=thornsMissing(removeOne(e,n),stadium);
   if(before<=1&&after>=2&&!bench.some(b=>b.name==='Iron Thorns ex'&&thornsMissing(b.energies??[],stadium)===0))
    return {card:n,before,after,reason:'thorns-funding'};
  }
 }
 return null;
}
function allowSearch({freeSlots,hosts,vmax,energyInHand,energyInPlay}){
 return freeSlots>=2&&(vmax>0||hosts>=2)&&energyInHand+energyInPlay>0;
}
function installBreach(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ConfirmPrompt}=native('game/store/prompts/confirm-prompt');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const tgt=i=>({player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:i});
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const isTech=c=>c?.fullName===TECH;
 const hasPower=(x,n)=>pc(x)?.powers?.some(q=>q.name===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const qvalid=(q,a,s)=>{try{return q.validate(a,s)===true}catch{return false}};
 const free=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(st(s)==='Sky Field'?8:5)&&!pc(x)&&!cards(x).length).map(r=>r.i);
 const blocked=(s,p,o)=>st(s)==='Silent Lab'||hasPower(p.active,'Mischievous Lock')||hasPower(o.active,'Mischievous Lock')||hasPower(o.active,'Neutralizing Gas')||[...rows(p),...rows(o)].some(x=>hasPower(x,'Power of Alchemy')||hasPower(x,'Garbotoxin')&&toolCards(x).length>0);
 const target=x=>({name:pc(x)?.name,energies:names(x)});
 const psychic=x=>count(names(x),'Psychic Energy');
 // Upper-bound lethal gate: don't spend a slot for denial when a legal
 // currently available Rondo/Max Geist may already KO the Active.
 function lethal(s,p,o){
  const n=pc(p.active)?.name,opp=pc(o.active);
  if(!opp||!DRAGO.test(opp.name)&&opp.name!=='Iron Thorns ex')return false;
  const hp=(Number(opp.hp)||0)+Math.max(0,Number(o.active.hpBonus)||0)-(Number(o.active.damage)||0);
  if(hp<=0)return true;
  const b=p.bench.filter(pc).length+o.bench.filter(pc).length;
  const e=rows(p).reduce((a,x)=>a+psychic(x),0);
  const a=n===CLEF?['Full Moon Rondo',20+20*b]:n===MAX?['Max Geist',10+30*e]:null;
  return !!a&&a[1]*(DRAGO.test(opp.name)?3:1)>=hp&&valid(s,new AttackAction(id,a[0]));
 }
 function view(s,p,o,{entry=false}={}){
  return chooseBreach({active:target(o.active),bench:o.bench.filter(pc).map(target),stadium:st(s),abilityBlocked:blocked(s,p,o),freeSlots:entry?1:free(s,p).length,ownLethal:entry?false:lethal(s,p,o)});
 }
 function play(s,p,n,loc,why,extra={}){
  const c=hand(p,n);if(!c)return;
  const a=new PlayCardAction(id,cards(p.hand).indexOf(c),loc);
  if(valid(s,a)){audit.push({turn:s.turn,why,card:c.fullName,...extra});return a;}
 }
 let turn=-1,pending=null,tried=new Set(),settling=null;
 // Reserve an unspent hand-entry tech in early Drago positions; don't
 // change opening setup or prevent a necessary second board body.
 for(const t of ai.tactics??[]){
  if(typeof t.useTactic!=='function')continue;
  const use=t.useTactic.bind(t);
  t.useTactic=function(s,p,...args){
   const a=use(s,p,...args);
   if(p?.id!==id||a?.constructor.name!=='PlayCardAction'||!isTech(cards(p.hand)[a.handIndex])||s.phase!==GamePhase.PLAYER_TURN)return a;
   const o=s.players.find(x=>x.id!==id);
   if(o&&s.turn<=8&&rows(p).length>=2&&rows(o).some(x=>DRAGO.test(pc(x)?.name??''))&&!view(s,p,o)){
    audit.push({turn:s.turn,why:'reserve-entry-tech'});return;
   }
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;tried=new Set();}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending?.kind==='entry'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY){
    const plan=view(s,p,o,{entry:true});
    audit.push({turn,why:'breach-confirm',accepted:!!plan,plan});
    pending=plan?{kind:'discard',plan}:null;
    return new ResolvePromptAction(q.id,!!plan);
   }
   if(pending?.kind==='discard'&&q instanceof ChooseCardsPrompt&&q.cards===o.active&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
    const plan=pending.plan;pending=null;
    const c=cards(q.cards).find(c=>c.name===plan.card&&qvalid(q,[c],s));
    if(c){
     settling={name:plan.card,activeCount:count(names(o.active),plan.card),discardCount:count(cards(o.discard).map(c=>c.name),plan.card)};
     audit.push({turn,why:'breach-select',card:c.fullName,plan});
     return new ResolvePromptAction(q.id,[c]);
    }
   }
   if(pending?.kind==='search'&&q instanceof ChooseCardsPrompt&&q.cards===pending.zone&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    const source=pending.source;pending=null;
    const c=cards(q.cards).find(c=>isTech(c)&&qvalid(q,[c],s));
    if(c){audit.push({turn,why:'breach-search-select',source,card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    audit.push({turn,why:'breach-search-miss',source});
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(settling){
   const z=settling;settling=null;
   const removed=count(names(o.active),z.name)<z.activeCount&&count(cards(o.discard).map(c=>c.name),z.name)>z.discardCount;
   audit.push({turn,why:'breach-settlement',card:z.name,removed});
  }
  if(pending?.kind==='entry')audit.push({turn,why:'breach-no-native-confirm'});
  pending=null;
  const plan=view(s,p,o);
  const open=free(s,p),hosts=rows(p).filter(x=>[V,MAX].includes(pc(x)?.name)).length,vmax=rows(p).filter(x=>pc(x)?.name===MAX).length;
  if(plan&&open.length){
   // Hand-entry is the actual ability trigger. Never bench directly from deck.
   if(hand(p,TECH)&&(hosts>0||rows(p).length===1||open.length>=2)){
    const a=play(s,p,TECH,tgt(open[0]),'breach-deploy',{plan});if(a){pending={kind:'entry'};return a;}
   }
   const access=allowSearch({freeSlots:open.length,hosts,vmax,energyInHand:cards(p.hand).filter(c=>/^(Basic )?Psychic Energy$/.test(c.name)).length,energyInPlay:rows(p).reduce((a,x)=>a+psychic(x),0)});
   if(!hand(p,TECH)&&access&&!p.cannotPlayItemCards){
    for(const [n,zone] of [['Night Stretcher',p.discard],['Fog Crystal',p.deck]]){
     if(tried.has(n)||!hand(p,n)||n==='Night Stretcher'&&!cards(p.discard).some(isTech))continue;
     tried.add(n);const a=play(s,p,n,board,'breach-search',{plan});
     if(a){pending={kind:'search',zone,source:n};return a;}
    }
   }
  }
  const a=old(s);
  if(a?.constructor.name==='PlayCardAction'&&isTech(cards(p.hand)[a.handIndex]))pending={kind:'entry'};
  return a;
 };
 return audit;
}
module.exports={TECH,missing,thornsMissing,chooseBreach,allowSearch,installBreach};
