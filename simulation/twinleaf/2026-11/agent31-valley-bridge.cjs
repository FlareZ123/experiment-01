'use strict';
// A same-turn Stadium+Energy route, not a generic stadium preference.
// Only current public board, actor hand, and authorized owner search.
const path=require('node:path');
const CLEF="Lillie's Clefairy ex JTG",WALL='Mimikyu PAL',DV='Dimension Valley',CT="Colress's Tenacity",P='Psychic Energy';
const DRAGO=/^Regidrago V(?:STAR)?$/;
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const nP=x=>cards(x?.energies).filter(c=>c.name===P).length;
function route({turn,stadium,energy,manual,energyHeld,valleyHeld,stadiumPlayable,support,tenacityHeld,pivot,lethal,wall,exposed,pickupHeld,blocked,otherEnergyRoute}){
 if(turn<=1||!pivot||blocked||(!lethal&&!wall))return null;
 if(wall&&exposed&&pickupHeld)return null;
 if(stadium==='Temple of Sinnoh'&&exposed&&wall)return null;
 if(stadium==='Dimension Valley'&&energy>=1)return null;
 if(stadium!=='Dimension Valley'&&energy>=2&&!stadium.startsWith('Wondrous Labyrinth'))return null;
 if(energy<1&&!manual)return null;
 const needValley=stadium!==DV;
 if(needValley&&!stadiumPlayable)return null;
 const needEnergy=energy<1&&!energyHeld;
 // A held Fog/Stretcher route can pay a sole missing Energy without using Supporter.
 if(!needValley&&needEnergy&&otherEnergyRoute)return null;
 const needsSearch=needValley&&!valleyHeld||needEnergy;
 if(needsSearch&&(!support||!tenacityHeld))return null;
 return {needValley,needEnergy,needsSearch};
}
function searchSelection(xs,validate,{preferValley=true}={}){
 const safe=a=>{try{return validate(a)}catch{return false}};
 const energies=xs.filter(c=>c.name===P),stads=xs.filter(c=>[DV,'Temple of Sinnoh','Sky Field'].includes(c.name)).sort((a,b)=>(preferValley?[DV,'Temple of Sinnoh','Sky Field']:['Temple of Sinnoh',DV,'Sky Field']).indexOf(a.name)-(preferValley?[DV,'Temple of Sinnoh','Sky Field']:['Temple of Sinnoh',DV,'Sky Field']).indexOf(b.name));
 // Validate both slots and then single eligible choices for split prompts.
 for(const s of stads)for(const e of energies)if(safe([s,e]))return [s,e];
 for(const c of [...stads,...energies])if(safe([c]))return [c];
 if(safe([]))return [];
 return null;
}
function installValleyBridge(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const wallMode=o=>pk(o.active)?.name==='Iron Thorns ex'&&rows(o).every(x=>pk(x)?.name==='Iron Thorns ex');
 const dragonMode=o=>rows(o).some(x=>DRAGO.test(pk(x)?.name??''));
 function projected(s,p,o,r){
   const target=o.active,n=pk(target)?.name;
   if(!DRAGO.test(n??'')&&n!=='Budew')return false;
   if(target.preventDamageNextTurn||target.noWeaknessNextTurn&&n!=='Budew')return false;
   if(toolCards(target).some(c=>!['Float Stone','Forest Seal Stone','Air Balloon','Muscle Band','Choice Band','Choice Belt'].includes(c.name)))return false;
   const bench=p.bench.filter(pk).length+o.bench.filter(pk).length;
   const reduction=Math.max(0,Number(target.damageReductionNextTurn)||0);
   const raw=(20+20*bench)*(DRAGO.test(n)?2:1)-reduction;
   // Replacing Sky Field may cause a mandatory bench discard; not a known KO.
   if(st(s)==='Sky Field'&&(p.bench.filter(pk).length>5||o.bench.filter(pk).length>5))return false;
   return raw>=(pk(target)?.hp??Infinity)+Math.max(0,target.hpBonus??0)-(target.damage??0);
 }
 function plan(s,p,o){
  const wall=wallMode(o),dragon=dragonMode(o);
  if(!wall&&!dragon)return null;
  if(dragon&&(['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||[...rows(p),...rows(o)].some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0))))return null;
  const exposed=p.bench.some(x=>pk(x)&&full(x)!==WALL);
  const candidates=[{x:p.active,t:tgt(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i),active:false}))].filter(r=>full(r.x)===(wall?WALL:CLEF));
  for(const r of candidates){
   if(wall&&!r.active)continue; // existing wall-escape policy owns movement
   const pivot=r.active||p.retreatedTurn!==s.turn&&valid(s,new RetreatAction(id,r.t.index));
   const a=route({turn:s.turn,stadium:st(s),energy:nP(r.x),manual:manual(s,p),energyHeld:!!hand(p,P),valleyHeld:!!hand(p,DV),stadiumPlayable:p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards,support:support(s,p),tenacityHeld:!!hand(p,CT),pivot,lethal:dragon&&projected(s,p,o,r),wall,exposed,pickupHeld:!!hand(p,'Penny')||!!hand(p,'Acerola')||!!hand(p,'Cassius'),blocked:false,otherEnergyRoute:!p.cannotPlayItemCards&&(!!hand(p,'Fog Crystal')||!!hand(p,'Night Stretcher')&&cards(p.discard).some(c=>c.name===P))});
   if(a)return {...r,...a,attack:wall?'Ghost Eye':'Full Moon Rondo'};
  }
  return null;
 }
 let turn=-1,pending=false,used=false;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=false;used=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const sel=searchSelection(cards(q.cards),a=>q.validate(a,s),{preferValley:!hand(p,DV)&&st(s)!==DV});
    if(sel){audit.push({turn:s.turn,why:'valley-bridge-search',selected:sel.map(c=>c.fullName)});return new ResolvePromptAction(q.id,sel);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=false;
  const r=plan(s,p,o);
  if(r){
   if(r.needsSearch&&!used){
    const a=play(s,p,CT,'valley-bridge-supporter');if(a){pending=true;used=true;return a;}
   }
   if(!r.needsSearch){
    // Attach first so a replaced Stadium is never spent without the fuel.
    if(nP(r.x)<1){const a=play(s,p,P,'valley-bridge-manual',r.t);if(a)return a;}
    if(r.needValley){const a=play(s,p,DV,'valley-bridge-stadium');if(a)return a;}
   }
  }
  // With the actual costs now met, let the existing KO/closure pilots
  // select the attack. This overlay doesn't force a lower-value target.
  return old(s);
 };
 return audit;
}
module.exports={route,searchSelection,installValleyBridge};
