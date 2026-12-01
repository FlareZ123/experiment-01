'use strict';
// A22 developmental opening recovery. All choices use owner-visible cards
// and actual offered tokens, never a hidden future draw or a guessed action.
const has=(x,n)=>typeof x==='string'&&x.includes(n);
const basicEnergy=x=>has(x,'Basic Psychic Energy')||x==='Psychic Energy SVE';
const tele=x=>has(x,'Telepathic Psychic Energy')||x==='Telepath [P] Energy M3';
const energy=x=>basicEnergy(x)||tele(x);
const slots=o=>[o?.active,...(Array.isArray(o?.bench)?o.bench:[])].filter(Boolean);
const attacker=p=>has(p,'Gengar & Mimikyu-GX')||has(p,'Mewtwo & Mew-GX')||has(p,'Trevenant & Dusknoir-GX');
const gengar=p=>has(p,'Gengar & Mimikyu-GX');
const mewtwo=p=>has(p,'Mewtwo & Mew-GX');
const basicNames=['Gengar & Mimikyu-GX','Mewtwo & Mew-GX','Trevenant & Dusknoir-GX','Tapu Lele-GX','Galarian Articuno V','Latias ex',"Lillie's Clefairy ex",'Squawkabilly ex','Unown','Duskull','Solrock','Lunatone','Klefki'];
const basic=p=>basicNames.some(n=>has(p,n));
const action=(x,reason)=>x?{decision:{kind:'select-action',token:x.token},reason}:null;
const choices=(xs,reason)=>xs.length?{decision:{kind:'select-choices',tokens:xs.map(x=>x.token)},reason}:null;
const handHas=(v,n)=>v.ownHand.some(x=>has(x,n));
const boardHas=(v,n)=>slots(v.ownPublic).some(s=>has(s.printing,n));
const donor=(v,n)=>v.ownPublic.bench.some(x=>has(x?.printing,n))||(v.ownPublic.discard??[]).some(x=>has(x,n));
const item=(items,n)=>items.find(x=>x.kind==='play-card'&&has(x.actorPrinting,n));
const benchPlay=(items,n)=>items.find(x=>x.kind==='play-card'&&x.publicMetadata?.cardType==='pokemon'&&x.publicMetadata.targetZone==='bench'&&has(x.actorPrinting,n));
const openBench=o=>o.bench.filter(x=>!x).length;
const pEnergy=(v,s)=>Array.isArray(s?.energies)?s.energies.filter(x=>basicEnergy(x)||tele(x)&&![...(v.ownPublic.stadium??[]),...(v.opponentPublic?.stadium??[])].some(n=>has(n,'Temple of Sinnoh'))).length:0;
function native(v){return v?.phase===2&&Number.isSafeInteger(v.globalTurn)&&v.globalTurn>=1&&v.turnSeat===v.actorSeat&&Array.isArray(v.ownHand)&&Array.isArray(v.ownPublic?.bench)&&v.ownPublic.active&&v.ownTurnResources;}
function deckCards(p){const m=p?.publicMetadata;return p?.promptType==='ChooseCardsPrompt'&&p.source?.classification==='actor-choice'&&p.source?.sourceKind==='card-effect'&&m?.selectionType==='card-combination'&&m.sourceZone==='deck'&&m.ownerSeat==='actor'&&m.isOwnerVisible===true&&Array.isArray(p.choices)?p.choices.filter(x=>x.kind==='card'&&x.publicMetadata?.sourceZone==='deck'&&x.publicMetadata.ownerSeat==='actor'&&x.publicMetadata.isOwnerVisible===true):null;}
function findBenchSearch(v,p){
 const cards=deckCards(p),source=p?.source?.sourcePrinting,m=p?.publicMetadata;
 if(!cards||!(has(source,'Battle VIP Pass')||tele(source))||m.maximumCount>2)return null;
 const n=Math.min(openBench(v.ownPublic),m.maximumCount);
 if(n<1||n<m.minimumCount)return null;
 const existing=slots(v.ownPublic).map(x=>x.printing);
 const picked=[],known=(name)=>[...existing,...picked.map(x=>x.printing)].some(x=>has(x,name));
 const active=v.ownPublic.active.printing;
 const score=c=>{
  const x=c.printing;if(!basic(x)||tele(source)&&has(x,'Squawkabilly ex'))return -1000;
  if(known(x))return -40;
  const anyAtk=[...existing,...picked.map(x=>x.printing)].some(attacker);
  if(!attacker(active)&&!known('Latias ex')&&!handHas(v,'Latias ex')&&has(x,'Latias ex'))return 240;
  if(!anyAtk&&gengar(x))return 230;
  if(!anyAtk&&mewtwo(x))return 195;
  if(mewtwo(active)&&!donor(v,'Gengar & Mimikyu-GX')&&gengar(x))return 220;
  if(gengar(x)&&!known('Gengar & Mimikyu-GX'))return 150;
  if(mewtwo(x))return 145;
  if(has(x,'Duskull'))return known('Duskull')?45:130;
  if(has(x,'Lunatone'))return known('Solrock')?155:75;
  if(has(x,'Solrock'))return known('Lunatone')?155:75;
  if(has(x,'Galarian Articuno V'))return handHas(v,'Forest Seal Stone')?140:65;
  if(has(x,'Unown'))return 90;
  if(has(x,"Lillie's Clefairy ex"))return 85;
  if(has(x,'Latias ex'))return 60;
  if(has(x,'Trevenant & Dusknoir-GX'))return mewtwo(active)?140:50;
  if(has(x,'Tapu Lele-GX')||has(x,'Squawkabilly ex'))return 5;
  return has(x,'Klefki')?40:0;
 };
 for(let i=0;i<n;i++){
  const ranked=cards.filter(x=>!picked.some(y=>y.token===x.token)).map(x=>({x,s:score(x)})).filter(y=>y.s>0).sort((a,b)=>b.s-a.s);
  if(!ranked.length)break;picked.push(ranked[0].x);
 }
 if(picked.length>=m.minimumCount&&picked.length>0)return choices(picked,'A22_DIVERSE_BENCH_SEARCH_PIVOT_AND_ATTACKER');
 const empty=p.choices.find(x=>x.kind==='empty-selection');
 return m.minimumCount===0&&empty?{decision:{kind:'select-choice',token:empty.token},reason:'A22_DECLINE_REDUNDANT_BENCH_FILL'}:null;
}
function findFog(v,p){
 const cards=deckCards(p),m=p?.publicMetadata;
 if(!cards||!has(p.source.sourcePrinting,'Fog Crystal')||m.maximumCount!==1)return null;
 const own=v.ownPublic,active=own.active,benchAtk=own.bench.some(x=>attacker(x?.printing));
 const choose=n=>cards.find(x=>n(x.printing));let c=null;
 if(!attacker(active.printing)&&benchAtk&&!boardHas(v,'Latias ex')&&!handHas(v,'Latias ex'))c=choose(x=>has(x,'Latias ex'));
 if(!c&&!attacker(active.printing)&&!benchAtk&&!v.ownHand.some(attacker))c=choose(gengar)??choose(mewtwo);
 if(!c&&v.ownTurnResources.energyPlayedTurn!==v.globalTurn&&!v.ownHand.some(energy))c=choose(basicEnergy);
 if(!c&&mewtwo(active.printing)&&!donor(v,'Gengar & Mimikyu-GX')&&!handHas(v,'Gengar & Mimikyu-GX'))c=choose(gengar);
 if(!c&&openBench(own)>0&&!boardHas(v,'Duskull')&&!handHas(v,'Duskull'))c=choose(x=>has(x,'Duskull'));
 if(!c&&openBench(own)>0)c=choose(x=>has(x,'Unown'));
 if(!c)c=choose(basicEnergy);
 return c?choices([c],'A22_FOG_CRYSTAL_VISIBLE_MISSING_RESOURCE'):null;
}

function chooseOptional(p,selected,reason){
 const min=p.publicMetadata?.minimumCount??0,max=p.publicMetadata?.maximumCount??0;
 if(selected.length>=min&&selected.length>0&&selected.length<=max)return choices(selected,reason);
 if(min===0){const empty=p.choices.find(x=>x.kind==='empty-selection');if(empty)return {decision:{kind:'select-choice',token:empty.token},reason:'A22_DECLINE_OPTIONAL_SEARCH'};}
 return null;
}
function hasPair(v){return boardHas(v,'Solrock')&&boardHas(v,'Lunatone');}
function isTrev(p){return has(p,'Trevenant & Dusknoir-GX');}
function usefulDonor(v,name){return slots(v.ownPublic).some(s=>mewtwo(s.printing))||v.ownHand.some(mewtwo);}
function reserveBasic(v){return !v.ownPublic.discard.some(basicEnergy);}
function compressorTargets(v,cs){
 const result=[],own=v.ownPublic;
 if(usefulDonor(v)&&!donor(v,'Gengar & Mimikyu-GX')&&!handHas(v,'Gengar & Mimikyu-GX')&&!gengar(own.active.printing)){const c=cs.find(x=>gengar(x.printing));if(c)result.push(c);}
 if(usefulDonor(v)&&!donor(v,'Trevenant & Dusknoir-GX')&&!handHas(v,'Trevenant & Dusknoir-GX')&&!isTrev(own.active.printing)){const c=cs.find(x=>isTrev(x.printing));if(c)result.push(c);}
 // Preserve the last Basic Psychic in the deck for Fog Crystal unless a
 // manual attachment is already funded; unknown Prize cards are not assumed.
 const basics=cs.filter(x=>basicEnergy(x.printing));
 if(reserveBasic(v)&& (basics.length>1||v.ownHand.some(energy))&&
   (handHas(v,'Powerglass')||own.active.tools?.some(x=>has(x,'Powerglass'))||handHas(v,'Adventure Bag'))&&basics.length)result.push(basics[0]);
 return result;
}
function usefulCompressor(v){const own=v.ownPublic;return usefulDonor(v)&&(!donor(v,'Trevenant & Dusknoir-GX')&&!handHas(v,'Trevenant & Dusknoir-GX')||!donor(v,'Gengar & Mimikyu-GX')&&!handHas(v,'Gengar & Mimikyu-GX')&&!gengar(own.active.printing))||reserveBasic(v)&&v.ownHand.some(energy)&&(handHas(v,'Powerglass')||handHas(v,'Adventure Bag')||own.active.tools?.some(x=>has(x,'Powerglass')));}
function toolTargets(v,cs){
 const own=v.ownPublic,held=v.ownHand,chosen=[];
 if(attacker(own.active.printing)&&own.active.tools?.length===0&&!held.some(x=>has(x,'Powerglass'))){const c=cs.find(x=>has(x.printing,'Powerglass'));if(c)chosen.push(c);}
 if(!v.ownTurnResources.vstarUsed&&!held.some(x=>has(x,'Forest Seal Stone'))&&boardHas(v,'Galarian Articuno V')){const c=cs.find(x=>has(x.printing,'Forest Seal Stone'));if(c)chosen.push(c);}
 return chosen;
}

const ITEM_NAMES=['Battle VIP Pass','Fog Crystal','Mysterious Treasure','Hisuian Heavy Ball','Rescue Carrier','Battle Compressor','Adventure Bag','Escape Rope','Counter Catcher','Field Blower','Canceling Cologne'];
const SUPPORTER_NAMES=["Lillie's Determination",'Ace Trainer'];
const TOOL_NAMES=['Powerglass','Forest Seal Stone'];
const STADIUM_NAMES=['Sky Field','Path to the Peak'];
const category=p=>[ITEM_NAMES,TOOL_NAMES,SUPPORTER_NAMES,STADIUM_NAMES].findIndex(ns=>ns.some(n=>has(p,n)));
function discardScore(v,p){
 const own=v.ownPublic,held=v.ownHand.filter(x=>x===p).length;
 if(has(p,'Battle VIP Pass')&&v.globalTurn>2)return 100;
 if(gengar(p)&&usefulDonor(v)&&!donor(v,'Gengar & Mimikyu-GX')&&!gengar(own.active.printing))return 95;
 if(isTrev(p)&&usefulDonor(v)&&!donor(v,'Trevenant & Dusknoir-GX')&&!isTrev(own.active.printing))return 95;
 if(basicEnergy(p)&&reserveBasic(v)&&v.ownHand.filter(energy).length>=2&&(handHas(v,'Powerglass')||own.active.tools?.some(x=>has(x,'Powerglass'))||handHas(v,'Secret Box')))return 85;
 if(has(p,'Battle VIP Pass')&&v.globalTurn<=2&&openBench(own)===0)return 80;
 if(has(p,'Forest Seal Stone')&&v.ownTurnResources.vstarUsed)return 90;
 if(has(p,'Powerglass')&&own.active.tools?.some(x=>has(x,'Powerglass'))&&held>1)return 65;
 if(has(p,'Ace Trainer')&&held>1)return 70;
 if(has(p,'Duskull')&&boardHas(v,'Duskull')&&held>1)return 65;
 if(has(p,'Dusclops')&&held>1)return 65;
 if(has(p,'Fog Crystal')&&held>1&&v.ownHand.some(energy))return 60;
 if(has(p,'Path to the Peak')&&held>1)return 60;
 if(has(p,'Hisuian Heavy Ball')&&held>1)return 55;
 if(has(p,'Rescue Carrier')&&held>1)return 55;
 if(has(p,'Battle Compressor')&&held>1)return 55;
 if(has(p,'Mewtwo & Mew-GX')&&boardHas(v,'Mewtwo & Mew-GX')&&held>1)return 55;
 return -1;
}
function safePayments(v,cs,count){
 const ranked=cs.map((x,i)=>({x,i,s:discardScore(v,x.printing)})).filter(y=>y.s>=0).sort((a,b)=>b.s-a.s||a.i-b.i);
 const out=[],used={};
 for(const y of ranked){
   const p=y.x.printing,limit=has(p,'Battle VIP Pass')&&v.globalTurn>2?99:1;
   if((used[p]??0)>=limit)continue;
   out.push(y.x);used[p]=(used[p]??0)+1;
   if(out.length===count)break;
 }
 return out;
}
function searchScore(v,p){
 const own=v.ownPublic,a=own.active,energyNeed=pEnergy(v,a)<(gengar(a.printing)?2:3),c=category(p);
 if(c===0){
  if(has(p,'Battle VIP Pass'))return v.globalTurn<=2&&openBench(own)>0?115:-1;
  if(has(p,'Fog Crystal'))return energyNeed&&!v.ownHand.some(energy)?110:50;
  if(has(p,'Battle Compressor'))return usefulCompressor(v)?120:10;
  if(has(p,'Mysterious Treasure'))return safePayments(v,v.ownHand.map(printing=>({printing})),1).length?80:30;
  if(has(p,'Field Blower'))return v.opponentPublic.stadium?.length||v.opponentPublic.bench.some(x=>x?.tools?.length)?105:50;
  if(has(p,'Hisuian Heavy Ball'))return 65;
  if(has(p,'Adventure Bag'))return a.tools?.length===0?75:20;
  if(has(p,'Rescue Carrier'))return own.discard.some(x=>has(x,'Unown')||has(x,'Duskull'))?70:25;
  if(has(p,'Counter Catcher'))return own.prizeCount>v.opponentPublic.prizeCount?75:40;
  if(has(p,'Canceling Cologne'))return a.abilitySuppressions?.some(x=>x.suppressed===true)?125:35;
  return 20;
 }
 if(c===1){if(has(p,'Powerglass'))return a.tools?.length===0&&energyNeed?100:10;return v.ownTurnResources.vstarUsed?-1:boardHas(v,'Galarian Articuno V')?120:60;}
 if(c===2){if(has(p,'Ace Trainer'))return own.prizeCount>v.opponentPublic.prizeCount?115:30;return 100;}
 if(c===3){if(has(p,'Path to the Peak'))return hasPair(v)||gengar(a.printing)||isTrev(a.printing)?120:20;return openBench(own)===0?115:80;}
 return -1;
}
function trainerSearch(v,p){
 const m=p?.publicMetadata,src=p?.source?.sourcePrinting,cs=p?.choices?.filter(x=>x.kind==='card'&&x.publicMetadata?.ownerSeat==='actor'&&x.publicMetadata?.isOwnerVisible===true);
 if(!cs||p.promptType!=='ChooseCardsPrompt'||m?.selectionType!=='card-combination'||p.source?.classification!=='actor-choice')return null;
 if(has(src,'Secret Box')){
  if(m.sourceZone==='hand'&&m.minimumCount===3&&m.maximumCount===3){const pay=safePayments(v,cs,3);return pay.length===3?choices(pay,'A22_SECRET_BOX_CONTEXTUAL_DISCARD_PAYMENT'):null;}
  if(m.sourceZone==='deck'){
   const picked=[];
   for(let c=0;c<4;c++){
    const ranked=cs.filter(x=>category(x.printing)===c).map(x=>({x,s:searchScore(v,x.printing)})).filter(y=>y.s>=0).sort((a,b)=>b.s-a.s);
    if(ranked.length)picked.push(ranked[0].x);
   }
   return chooseOptional(p,picked.slice(0,m.maximumCount),'A22_SECRET_BOX_FOUR_COMPLEMENTARY_RESOURCES');
  }
 }
 if(has(src,'Mysterious Treasure')){
  if(m.sourceZone==='hand'){const pay=safePayments(v,cs,1);return choices(pay,'A22_TREASURE_CONTEXTUAL_DISCARD_PAYMENT');}
  if(m.sourceZone==='deck'){
   const own=v.ownPublic,a=own.active;
   const targets=[];
   if(mewtwo(a.printing)&&!donor(v,'Gengar & Mimikyu-GX')&&!handHas(v,'Gengar & Mimikyu-GX'))targets.push('Gengar & Mimikyu-GX');
   if(boardHas(v,'Duskull')&&!handHas(v,'Dusclops'))targets.push('Dusclops');
   if(boardHas(v,'Dusclops')&&!handHas(v,'Dusknoir'))targets.push('Dusknoir SFA');
   if(!boardHas(v,'Duskull')&&!boardHas(v,'Dusclops')&&!boardHas(v,'Dusknoir SFA'))targets.push('Duskull');
   if(boardHas(v,'Solrock')&&!boardHas(v,'Lunatone'))targets.push('Lunatone');
   if(boardHas(v,'Lunatone')&&!boardHas(v,'Solrock'))targets.push('Solrock');
   if(!slots(own).some(x=>attacker(x.printing)))targets.unshift('Mewtwo & Mew-GX','Gengar & Mimikyu-GX');
   if(!boardHas(v,'Latias ex')&&!attacker(a.printing))targets.unshift('Latias ex');
   targets.push('Tapu Lele-GX','Unown','Galarian Articuno V');
   for(const name of targets){const c=cs.find(x=>has(x.printing,name));if(c)return choices([c],'A22_TREASURE_MISSING_ENGINE_PIECE');}
   return chooseOptional(p,[],'A22_TREASURE_NO_USEFUL_TARGET');
  }
 }
 if(has(src,'Tapu Lele-GX')&&m.sourceZone==='deck'){
  const cs2=cs.filter(x=>SUPPORTER_NAMES.some(n=>has(x.printing,n))).sort((a,b)=>searchScore(v,b.printing)-searchScore(v,a.printing));
  return chooseOptional(p,cs2.slice(0,1),'A22_WONDER_TAG_CONTEXTUAL_SUPPORTER');
 }
 if(has(src,'Rescue Carrier')&&m.sourceZone==='discard'){
  const ranked=cs.map(x=>({x,s:has(x.printing,'Duskull')&&!boardHas(v,'Duskull')?120:has(x.printing,'Unown')?100:has(x.printing,'Duskull')?30:-1})).filter(y=>y.s>=0).sort((a,b)=>b.s-a.s);
  return chooseOptional(p,ranked.slice(0,m.maximumCount).map(y=>y.x),'A22_RESCUE_REUSABLE_DRAW_AND_DUSKULL');
 }
 return null;
}
function trainerEngine(v,items){
 const own=v.ownPublic,a=own.active,energyNeed=pEnergy(v,a)<(gengar(a.printing)?2:3);
 const hand=v.ownHand.map((printing,i)=>({printing,token:String(i)}));
 const box=item(items,'Secret Box');
 if(box&&safePayments(v,hand,3).length===3&&energyNeed)return action(box,'A22_SECRET_BOX_MULTI_AXIS_SETUP');
 const treasure=item(items,'Mysterious Treasure');
 if(treasure&&safePayments(v,hand,1).length===1&&(boardHas(v,'Duskull')&&!handHas(v,'Dusclops')||mewtwo(a.printing)&&!donor(v,'Gengar & Mimikyu-GX')||!slots(own).some(x=>attacker(x.printing))||boardHas(v,'Lunatone')&&!boardHas(v,'Solrock')||boardHas(v,'Solrock')&&!boardHas(v,'Lunatone')))return action(treasure,'A22_TREASURE_MISSING_ENGINE_PIECE');
 if(openBench(own)>0&&v.ownTurnResources.supporterPlayedTurn!==v.globalTurn&&!v.ownHand.some(p=>SUPPORTER_NAMES.some(n=>has(p,n)))&&(energyNeed||v.ownHand.length<=4)){
  const lele=benchPlay(items,'Tapu Lele-GX');if(lele&&own.deckCount>1)return action(lele,'A22_BENCH_LELE_FOR_DRAW_SUPPORTER');
 }
 if(openBench(own)>0&&own.discard.some(x=>has(x,'Unown')||has(x,'Duskull')&&!boardHas(v,'Duskull'))&&v.ownHand.length<=5){
  const carrier=item(items,'Rescue Carrier');if(carrier)return action(carrier,'A22_RESCUE_ENGINE_RESOURCES');
 }
 return null;
}

function resourcePrompt(v,p){
 const cs=deckCards(p),src=p?.source?.sourcePrinting,m=p?.publicMetadata;
 const trainer=trainerSearch(v,p);if(trainer)return trainer;
 if(cs&&has(src,'Battle Compressor'))return chooseOptional(p,compressorTargets(v,cs).slice(0,m.maximumCount),'A22_COMPRESSOR_DONORS_AND_GLASS_FUEL');
 if(cs&&has(src,'Adventure Bag'))return chooseOptional(p,toolTargets(v,cs).slice(0,m.maximumCount),'A22_BAG_REAL_ATTACKER_TOOLS');
 if(p?.promptType==='ChooseAttackPrompt'&&m?.selectionType==='attack'&&mewtwo(v.ownPublic.active?.printing)&&has(src,'Mewtwo & Mew-GX')&&v.ownPublic.active.abilitySuppressions?.find(x=>x.abilityName==='Perfection')?.suppressed!==true){
  const n=pEnergy(v,v.ownPublic.active),gx=v.ownPublic.publicTurnRestrictions?.gxUsed===false;
  const eligible=p.choices.filter(x=>x.kind==='attack'&&x.publicMetadata?.ownerSeat==='actor'&&x.publicMetadata?.isOwnerVisible===true&&(v.ownPublic.discard.includes(x.printing)||v.ownPublic.bench.some(b=>b?.printing===x.printing)));
  const get=(name)=>eligible.find(x=>x.publicMetadata.sourceAttack===name);
  let c=null;
  if(gx&&n>=1&&v.globalTurn<=2&&v.opponentPublic.handCount>=3)c=get('Horror House-GX');
  if(!c&&n>=3)c=get('Night Watch');
  if(!c&&n>=2&&v.opponentPublic.handCount>0)c=get('Poltergeist');
  if(!c&&gx&&n>=1&&v.globalTurn<=4)c=get('Horror House-GX');
  if(c)return {decision:{kind:'select-choice',token:c.token},reason:'A22_PERFECTION_REAL_DONOR_ATTACK'};
 }
 if(p?.promptType==='AttachEnergyPrompt'&&m?.selectionType==='energy-attachment'&&has(src,'Powerglass')&&m.sourceZone==='discard'&&m.zone==='active'){
  const c=p.choices.find(x=>x.kind==='energy'&&basicEnergy(x.printing)&&x.publicMetadata?.ownerSeat==='actor'&&x.publicMetadata?.sourceZone==='discard'&&x.publicMetadata?.zone==='active');
  if(c)return {decision:{kind:'select-choice',token:c.token},reason:'A22_POWERGLASS_BASIC_PSYCHIC_TO_ACTIVE'};
 }
 if(p?.promptType==='ConfirmPrompt'&&p.source?.classification==='actor-choice'&&(has(src,'Powerglass')||has(src,'Tapu Lele-GX'))){
  const yes=p.choices.find(x=>x.kind==='confirm'&&x.label==='Yes');if(yes)return {decision:{kind:'select-choice',token:yes.token},reason:has(src,'Powerglass')?'A22_CONFIRM_POWERGLASS':'A22_CONFIRM_WONDER_TAG'};
 }
 return null;
}
function engineRecovery(v,p){
 const m=p?.publicMetadata;
 if(!p||p.actingSeat!==v.actorSeat||!Array.isArray(p.choices))return null;
 if(has(p.source?.sourcePrinting,'Powerglass')&&v.ownPublic?.active)return resourcePrompt(v,p);
 if(p.promptType==='ChoosePrizePrompt'&&m?.selectionType==='prize-slots'&&m.ownerSeat==='actor'&&m.isOwnerVisible===false){
  const cs=p.choices.filter(x=>x.kind==='prize'&&x.publicMetadata?.ownerSeat==='actor').slice(0,m.requiredCount);
  if(cs.length===m.requiredCount&&cs.length>0)return choices(cs,'A22_TAKE_OWN_PRIZES_FIXED_ORDER');
 }
 if(p.promptType==='ChoosePokemonPrompt'&&m?.selectionType==='pokemon'&&p.source?.sourceKind==='engine'&&m.minimumCount===1&&m.maximumCount===1&&!v.ownPublic?.active){
  const cs=p.choices.filter(x=>x.kind==='pokemon'&&x.publicMetadata?.ownerSeat==='actor'&&x.publicMetadata?.targetZone==='bench');
  const rank=c=>{const b=v.ownPublic.bench[c.publicMetadata.benchIndex];if(!b)return -1;return 30*pEnergy(v,b)+(attacker(b.printing)?50:0)+(has(b.printing,'Latias ex')?10:0);};
  cs.sort((a,b)=>rank(b)-rank(a));return choices(cs.slice(0,1),'A22_PROMOTE_FUNDED_ATTACKER');
 }
 return null;
}
function engineSetupRoot(v,items){
 const own=v.ownPublic,active=own.active;
 const evolve=items.find(x=>x.kind==='play-card'&&x.publicMetadata?.cardType==='pokemon'&&has(x.actorPrinting,'Dusclops')&&has(x.targetPrinting,'Duskull'));
 if(evolve)return action(evolve,'A22_EVOLVE_CURSED_BLAST_BASE');
 // Prioritize the existing one-of pair, rather than add multiple competing
 // three-Prize attackers to the bench.
 if(openBench(own)>0){
  for(const name of ['Solrock','Lunatone']){
   if(!boardHas(v,name)&&(handHas(v,'Path to the Peak')||boardHas(v,name==='Solrock'?'Lunatone':'Solrock'))){
    const b=benchPlay(items,name);if(b)return action(b,'A22_BUILD_NEW_MOON_PAIR');
   }
  }
  if(mewtwo(active.printing)&&!donor(v,'Trevenant & Dusknoir-GX')&&pEnergy(v,active)>=2){
   const b=benchPlay(items,'Trevenant & Dusknoir-GX');if(b)return action(b,'A22_BENCH_NIGHT_WATCH_DONOR');
  }
 }
 const comp=item(items,'Battle Compressor');
 if(comp&&usefulCompressor(v))return action(comp,'A22_COMPRESSOR_TO_ENABLE_CORE_ATTACK_LINE');
 const bag=item(items,'Adventure Bag');
 if(bag&&attacker(active.printing)&&active.tools?.length===0&&!handHas(v,'Powerglass')&&(reserveBasic(v)===false||handHas(v,'Battle Compressor')))return action(bag,'A22_BAG_FOR_POWERGLASS');
 const glass=items.find(x=>x.kind==='play-card'&&has(x.actorPrinting,'Powerglass')&&x.publicMetadata?.targetZone==='active'&&x.targetPrinting===active.printing);
 if(glass&&attacker(active.printing)&&pEnergy(v,active)<(gengar(active.printing)?2:3)&&!reserveBasic(v))return action(glass,'A22_ATTACH_GLASS_BEFORE_ATTACK');
 const trainer=trainerEngine(v,items);if(trainer)return trainer;
 const path=item(items,'Path to the Peak');
 if(path&&(hasPair(v)||gengar(active.printing)||isTrev(active.printing))&&!own.stadium?.some(x=>has(x,'Path to the Peak'))&&!v.opponentPublic.stadium?.some(x=>has(x,'Path to the Peak')))return action(path,'A22_PATH_WITHOUT_SELF_LOCKING_ATTACKER');
 const ace=item(items,'Ace Trainer');
 if(ace&&own.prizeCount>v.opponentPublic.prizeCount&&v.ownTurnResources.supporterPlayedTurn!==v.globalTurn&&(v.opponentPublic.handCount>3||v.ownHand.length<=4))return action(ace,'A22_ACE_FROM_ACTUAL_PRIZE_DEFICIT');
 return null;
}

function preRoot(v,items){
 const own=v.ownPublic,active=own.active;
 
 if(v.globalTurn<=2&&openBench(own)>0&&item(items,'Battle VIP Pass'))return null;
 const benchAtk=own.bench.some(x=>attacker(x?.printing));
 if(!attacker(active.printing)&&benchAtk){
  const retreat=items.filter(x=>x.kind==='retreat'&&attacker(x.targetPrinting)&&(boardHas(v,'Latias ex')||pEnergy(v,active)>0)).sort((a,b)=>Number(gengar(b.targetPrinting))-Number(gengar(a.targetPrinting)));
  if(retreat.length)return action(retreat[0],'A22_PIVOT_STRANDED_STARTER_TO_ATTACKER');
  const latias=benchPlay(items,'Latias ex');
  if(latias&&!boardHas(v,'Latias ex'))return action(latias,'A22_BENCH_FREE_RETREAT_PIVOT');
 }
 const draw=items.find(x=>x.kind==='use-ability'&&x.publicMetadata?.abilityName==='Farewell Letter'&&x.publicMetadata.sourceZone==='bench'&&x.publicMetadata.sourceSeat==='actor');
 if(draw&&own.deckCount>1&&(v.ownHand.length<=5||openBench(own)<2))return action(draw,'A22_FAREWELL_LETTER_DRAW_AND_FREE_BENCH');
 return engineSetupRoot(v,items);
}
function fallbackRoot(v,items){
 const own=v.ownPublic,active=own.active,early=v.globalTurn<=4;
 const benchAtk=own.bench.some(x=>attacker(x?.printing));
 const activeEnergy=pEnergy(v,active);
 const goal=gengar(active.printing)?2:3;
 const hasEnergy=v.ownHand.some(energy);
 const missingFuel=activeEnergy<goal;
 const attach=items.filter(x=>x.kind==='play-card'&&x.publicMetadata?.cardType==='energy'&&x.publicMetadata.targetSeat==='actor'&&x.publicMetadata.targetZone==='active'&&energy(x.actorPrinting));
 if(attacker(active.printing)&&v.ownTurnResources.energyPlayedTurn!==v.globalTurn&&missingFuel&&attach.length){
  const pick=attach.find(x=>tele(x.actorPrinting)&&openBench(own)>0)??attach.find(x=>basicEnergy(x.actorPrinting))??attach[0];
  return action(pick,'A22_FUND_ACTIVE_ATTACKER_WITH_NATIVE_ENERGY_ALIAS');
 }
 if(openBench(own)>0){
  if(!attacker(active.printing)&&!benchAtk){
   const atk=benchPlay(items,'Gengar & Mimikyu-GX')??benchPlay(items,'Mewtwo & Mew-GX');
   if(atk)return action(atk,'A22_ESTABLISH_ATTACKER_FROM_HAND');
  }
  if(!boardHas(v,'Duskull')){const b=benchPlay(items,'Duskull');if(b)return action(b,'A22_ESTABLISH_DUSKULL_EVOLUTION_BASE');}
  const letter=benchPlay(items,'Unown');
  if(letter&&own.deckCount>1&&v.ownHand.length<=5)return action(letter,'A22_BENCH_UNOWN_FOR_DRAW');
  if(mewtwo(active.printing)&&!donor(v,'Gengar & Mimikyu-GX')){
   const b=benchPlay(items,'Gengar & Mimikyu-GX');if(b)return action(b,'A22_BENCH_GENGAR_COPY_DONOR');
  }
 }
 const glass=items.find(x=>x.kind==='play-card'&&has(x.actorPrinting,'Powerglass')&&x.publicMetadata?.targetZone==='active'&&x.targetPrinting===active.printing);
 if(attacker(active.printing)&&missingFuel&&glass&&own.discard.some(basicEnergy))return action(glass,'A22_POWERGLASS_WITH_DISCARD_FUEL');
 const fog=item(items,'Fog Crystal');
 if(fog&&(!attacker(active.printing)||v.ownTurnResources.energyPlayedTurn!==v.globalTurn&&!v.ownHand.some(energy)||mewtwo(active.printing)&&!donor(v,'Gengar & Mimikyu-GX')))return action(fog,'A22_SEARCH_MISSING_ATTACKER_PIVOT_OR_ENERGY');
 if(v.ownTurnResources.supporterPlayedTurn!==v.globalTurn&&own.deckCount>0&&(v.ownHand.length<=4||missingFuel&&!hasEnergy)){
  const lillie=item(items,"Lillie's Determination");
  if(lillie)return action(lillie,'A22_REFILL_AFTER_AVAILABLE_SETUP');
 }
 const perfection=items.find(x=>x.kind==='use-ability'&&x.publicMetadata?.abilityName==='Perfection'&&x.publicMetadata.sourceZone==='active'&&x.actorPrinting===active.printing);
 if(perfection&&mewtwo(active.printing)&&active.abilitySuppressions?.find(x=>x.abilityName==='Perfection')?.suppressed!==true){
  const n=pEnergy(v,active);
  if((n>=3&&donor(v,'Trevenant & Dusknoir-GX'))||(n>=2&&donor(v,'Gengar & Mimikyu-GX')&&v.opponentPublic.handCount>0)||(early&&n>=1&&own.publicTurnRestrictions?.gxUsed===false&&donor(v,'Gengar & Mimikyu-GX')))return action(perfection,'A22_OFFERED_FUNDED_PERFECTION');
 }
 const direct=items.find(x=>x.kind==='attack'&&x.attackName==='Horror House-GX'&&gengar(active.printing)&&own.publicTurnRestrictions?.gxUsed===false&&early);
 if(direct&&pEnergy(v,active)>=1)return action(direct,'A22_EARLY_DIRECT_HORROR_HOUSE');
 const paid=items.filter(x=>x.kind==='attack'&&x.publicMetadata?.attackCostPayable!==false&&x.publicMetadata?.damagePrevented!==true&&['Night Watch','Poltergeist','Full Moon Rondo','Shadow Bind','Will-O-Wisp','Joust','Hidden Power','Psyray','Scorching Light'].includes(x.attackName));
 if(paid.length)return action(paid.sort((a,b)=>(b.publicMetadata.damageAfterResistance??0)-(a.publicMetadata.damageAfterResistance??0))[0],'A22_NATIVE_PAID_PRESSURE_FALLBACK');
 return action(items.find(x=>x.kind==='pass'),'A22_DEV_PASS_NO_SUPPORTED_PRODUCTIVE_ACTION');
}
function openingDecision(request,stage){
 const v=request?.observation;
 if(stage==='before'&&v?.decisionKind==='owner-prompt'){const recovery=engineRecovery(v,request.prompt);if(recovery)return recovery;}
 if(!native(v))return null;
 if(v.decisionKind==='owner-prompt')return stage==='before'?(resourcePrompt(v,request.prompt)??findBenchSearch(v,request.prompt)??findFog(v,request.prompt)):null;
 if(v.decisionKind!=='owner-root'||request.prompt!==null||!Array.isArray(request.actionFrontier?.items))return null;
 return stage==='before'?preRoot(v,request.actionFrontier.items):fallbackRoot(v,request.actionFrontier.items);
}
module.exports={openingDecision,findBenchSearch,findFog,compressorTargets,resourcePrompt,engineSetupRoot,safePayments,trainerSearch,trainerEngine};
