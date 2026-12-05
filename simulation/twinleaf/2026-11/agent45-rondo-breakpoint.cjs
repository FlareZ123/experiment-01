'use strict';
// Exact-list, actor-visible weakness damage breakpoint conversion.
// No opponent hidden cards, no deck membership inspection outside search prompts.
const path=require('node:path');
const CLEF="Lillie's Clefairy ex JTG",MAX='Shadow Rider Calyrex VMAX CRE',V='Shadow Rider Calyrex V CRE';
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const name=c=>c?.name??'';
function damage({attacker,bench,fieldEnergy,fairy,hood,glasses,noWeakness,reduction=0}){
 const base=attacker===CLEF?20+20*bench:attacker===MAX?10+30*fieldEnergy:0;
 const mult=fairy&&!hood&&!noWeakness?(glasses?3:2):1;
 return Math.max(0,base*mult-reduction);
}
function plan(x){
 if(x.blocked||!x.ready||x.hp<=0||![CLEF,MAX].includes(x.attacker))return null;
 const current=damage(x);
 if(current>=x.hp)return null;
 if(x.hood&&x.blower&&damage({...x,hood:false})>=x.hp)return {kind:'strip-hood',damage:damage({...x,hood:false})};
 if(x.attacker===MAX&&!x.fairy&&x.heldClef&&x.space&&damage({...x,fairy:true})>=x.hp)return {kind:'bench-clef',damage:damage({...x,fairy:true})};
 if(x.attacker!==CLEF)return null;
 for(let n=1;n<=Math.min(x.space,x.heldBasic);n++)if(damage({...x,bench:x.bench+n})>=x.hp)return {kind:'bench-gap',count:n,damage:damage({...x,bench:x.bench+n})};
 if(x.space>0&&x.heldBasic===0&&x.fog&&damage({...x,bench:x.bench+1})>=x.hp)return {kind:'fog-gap',damage:damage({...x,bench:x.bench+1})};
 return null;
}
function installBreakpoint(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {Stage}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const safeTools=new Set(['Stealthy Hood','Float Stone','Forest Seal Stone','Air Balloon','Supereffective Glasses','Choice Band','Choice Belt','Muscle Band']);
 const safeStadium=new Set(['','Sky Field','Dimension Valley','Temple of Sinnoh']);
 const pri=[V,CLEF,'Mimikyu PAL','Latias ex SSP','Marshadow UNB','Tapu Lele-GX GRI'];
 const basics=h=>h.filter(c=>c.stage===Stage.BASIC&&c.hp>0).sort((a,b)=>(pri.indexOf(a.fullName)+pri.length)%pri.length-(pri.indexOf(b.fullName)+pri.length)%pri.length);
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 let turn=-1,tried=new Set(),pending=null,finish=false;
 function emit(s,a,key,why,extra={},k=null){if(tried.has(key))return null;tried.add(key);if(!valid(s,a))return null;pending=k;audit.push({turn:s.turn,why,...extra});return a;}
 function play(s,p,c,t,why,extra={},k=null){return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),c.fullName+':'+JSON.stringify(t),why,{card:c.fullName,...extra},k);}
 function view(s,p,o){
  const stadium=StateUtils.getStadiumCard(s)?.name??'',attacker=full(p.active),attack=attacker===CLEF?'Full Moon Rondo':attacker===MAX?'Max Geist':'',def=o.active;
  const tools=toolCards(def),ownTools=toolCards(p.active),held=basics(cards(p.hand));
  const spaces=p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(stadium==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
  const blocked=!safeStadium.has(stadium)||!/^Regidrago V(?:STAR)?$/.test(pk(def)?.name??'')||
   !!def.preventDamageNextTurn||!!p.active.attackDamageReductionNextTurn||!!p.active.damageReductionOnAttack||
   tools.some(c=>!safeTools.has(c.name))||ownTools.some(c=>!safeTools.has(c.name))||
   [...rows(p),...rows(o)].some(y=>pk(y)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(y).length>0))||
   ['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(def)?.name);
  return {attacker,attack,ready:!!attack&&valid(s,new AttackAction(id,attack)),blocked,
   hp:Math.max(0,(pk(def)?.hp??Infinity)+(def.hpBonus??0)-(def.damage??0)),bench:p.bench.filter(pk).length+o.bench.filter(pk).length,
   fieldEnergy:rows(p).flatMap(x=>cards(x.energies)).filter(c=>c.name==='Psychic Energy').length,
   fairy:rows(p).some(x=>full(x)===CLEF),hood:tools.some(c=>c.name==='Stealthy Hood'),hoodCard:tools.find(c=>c.name==='Stealthy Hood'),
   glasses:ownTools.some(c=>c.name==='Supereffective Glasses'),noWeakness:!!def.noWeaknessNextTurn,reduction:Math.max(0,Number(def.damageReductionNextTurn)||0),
   heldBasic:held.length,held,space:spaces.length,spaces,heldClef:!!hand(p,CLEF),blower:!p.cannotPlayItemCards&&!!hand(p,'Field Blower'),fog:!p.cannotPlayItemCards&&!!hand(p,'Fog Crystal')};
 }
 function resolve(s,p,q){
  if(!(q instanceof ChooseCardsPrompt)||!pending)return null;
  const pool=cards(q.cards),validate=x=>{try{return q.validate(x,s)===true}catch{return false}};
  let chosen=null;
  if(pending.kind==='hood'){
   const c=pool.find(c=>c===pending.card||c.id===pending.card.id);
   if(c&&validate([c]))chosen=[c];
  }else if(pending.kind==='fog'&&q.cards===p.deck){
   const c=basics(pool).find(c=>validate([c]));if(c)chosen=[c];else if(validate([]))chosen=[];
  }
  if(chosen!==null){audit.push({turn:s.turn,why:'breakpoint-prompt',kind:pending.kind,selected:chosen.map(c=>c.fullName)});return new ResolvePromptAction(q.id,chosen);}
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;finish=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.turn<=1)return old(s);
  pending=null;
  const x=view(s,p,o),r=plan(x);
  if(finish&&!x.blocked&&x.ready&&damage(x)>=x.hp){
   const a=emit(s,new AttackAction(id,x.attack),'converted-attack','breakpoint-attack',{damage:damage(x),hp:x.hp});if(a)return a;
  }
  if(r){
   let a=null;
   if(r.kind==='strip-hood')a=play(s,p,hand(p,'Field Blower'),board,'breakpoint-strip-hood',{damage:r.damage,hp:x.hp},{kind:'hood',card:x.hoodCard});
   if(r.kind==='bench-clef')a=play(s,p,hand(p,CLEF),loc(SlotType.BENCH,x.spaces[0].i),'breakpoint-bench-clef',{damage:r.damage,hp:x.hp});
   if(r.kind==='bench-gap')a=play(s,p,x.held[0],loc(SlotType.BENCH,x.spaces[0].i),'breakpoint-bench-gap',{damage:r.damage,hp:x.hp,count:r.count});
   if(r.kind==='fog-gap')a=play(s,p,hand(p,'Fog Crystal'),board,'breakpoint-fog-gap',{damage:r.damage,hp:x.hp},{kind:'fog'});
   if(a){finish=true;return a;}
  }
  return old(s);
 };
 return audit;
}
module.exports={damage,plan,installBreakpoint};
