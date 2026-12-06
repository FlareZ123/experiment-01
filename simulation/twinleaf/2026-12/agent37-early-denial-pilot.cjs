'use strict';
const path=require('node:path');
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pk=s=>s?.getPokemonCard?.(),full=s=>pk(s)?.fullName,rows=p=>[p.active,...p.bench].filter(pk),cards=x=>x?.cards??[];
const {EnergyType,Stage,CardType}=native('game/store/card/card-types');
const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
const {AttackAction,RetreatAction,PassTurnAction}=native('game/store/actions/game-actions');
const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
const {PutDamagePrompt}=native('game/store/prompts/put-damage-prompt');
const {GamePhase}=native('game/store/state/state');
const {StateUtils}=native('game/store/state-utils');
const {PokemonCard}=native('game/store/card/pokemon-card');
const techs={leanGoomy:{full:'Goomy FLI 91',search:'Mysterious Treasure',attack:null},leanShuppet:{full:'Shuppet ROS',search:'Fog Crystal',attack:'Bleh'},leanGhostly:{full:'Spiritomb CRE',search:'Level Ball',attack:'Ghostly Cries'}};
const payload=c=>c instanceof PokemonCard&&c.cardType?.includes(CardType.DRAGON)&&!c.name.startsWith('Regidrago');
const drago=x=>pk(x)?.name?.startsWith('Regidrago V');
const special=x=>cards(x.energies).filter(c=>c.energyType===EnergyType.SPECIAL);
const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
const units=(s,x)=>cards(x.energies).reduce((n,c)=>n+(c.name==='Double Dragon Energy'&&stadium(s)!=='Temple of Sinnoh'?2:1),0);
const ownTarget=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
const oppTarget=(slot,index=0)=>({player:PlayerType.TOP_PLAYER,slot,index});
const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
function threat(s,o,arm){
 const d=rows(o).filter(drago);if(!d.length)return false;
 if(arm==='leanGoomy')return stadium(s)!=='Silent Lab'&&!cards(o.active.tools).some(c=>c.name==='Stealthy Hood')&&d.every(x=>units(s,x)<=3)&&s.turn<=4;
 if(arm==='leanShuppet')return d.some(x=>special(x).some(c=>c.name==='Double Dragon Energy'))&&s.turn<=4;
 const available=cards(o.discard).filter(payload);
 return s.turn<=6&&(available.length>=2||available.some(c=>/Dialga-GX|Dragapult ex/.test(c.name)));
}
function freeHint(s,p,o){
 const x=p.active,c=pk(x);if(!c||p.retreatedTurn>=s.turn||x.specialConditions?.length)return false;
 if(c.retreat?.length===0)return true;
 if(stadium(s)!=='Jamming Tower'&&cards(x.tools).some(t=>t.name==='Float Stone'))return true;
 return c.stage===Stage.BASIC&&!['Silent Lab','Path to the Peak'].includes(stadium(s))&&!['Wobbuffet','Galarian Weezing','Iron Thorns ex'].includes(pk(o.active)?.name)&&rows(p).some(x=>pk(x)?.name==='Latias ex');
}
function installEarlyDenial(ai,seat,arm){
 const tech=techs[arm];if(!tech)throw Error('unknown early denial arm');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 let turn=-1,tried=new Set(),pending=null,attackTurn=-1;
 const hand=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const emit=(s,a,why)=>{if(tried.has(why)||!valid(s,a))return null;tried.add(why);audit.push({turn:s.turn,why});return a};
 const play=(s,p,c,t,why)=>c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why);
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){pending=null;const c=cards(q.cards).find(c=>c.fullName===tech.full&&q.validate([c],s));if(c){audit.push({turn:s.turn,why:'search-selected',card:tech.full});return new ResolvePromptAction(q.id,[c]);}if(q.validate([],s))return new ResolvePromptAction(q.id,[]);}
   if(attackTurn===s.turn&&arm==='leanShuppet'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.TOP_PLAYER){
    const target=rows(o).filter(x=>special(x).length&&q.validate([x],s)).sort((a,b)=>Number(drago(b))-Number(drago(a))||Number(special(b).some(c=>c.name==='Double Dragon Energy'))-Number(special(a).some(c=>c.name==='Double Dragon Energy'))||units(s,b)-units(s,a))[0];
    if(target){audit.push({turn:s.turn,why:'bleh-target',target:full(target)});return new ResolvePromptAction(q.id,[target]);}
   }
   if(attackTurn===s.turn&&arm==='leanShuppet'&&q instanceof ChooseCardsPrompt){const target=rows(o).find(x=>q.cards===x||q.cards===x.energies);if(target){const selected=special(target).sort((a,b)=>Number(b.name==='Double Dragon Energy')-Number(a.name==='Double Dragon Energy')).find(c=>q.validate([c],s));if(selected)return new ResolvePromptAction(q.id,[selected]);}}
   if(attackTurn===s.turn&&arm==='leanGhostly'&&q instanceof PutDamagePrompt){
    const opts=[{x:o.active,t:oppTarget(SlotType.ACTIVE)},...o.bench.map((x,i)=>({x,t:oppTarget(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
    opts.sort((a,b)=>{const hp=r=>Math.max(1,(pk(r.x).hp??0)-(r.x.damage??0));return Number(hp(a)>q.damage)-Number(hp(b)>q.damage)||Number(!drago(a.x))-Number(!drago(b.x))||hp(a)-hp(b);});
    for(const t of opts){const z=[{target:t.t,damage:q.damage}];if(q.validate(z,s)){audit.push({turn:s.turn,why:'ghostly-counters',target:full(t.x),damage:q.damage});return new ResolvePromptAction(q.id,z);}}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;attackTurn=-1;}
  if(!threat(s,o,arm))return old(s);
  const active=full(p.active)===tech.full,core=rows(p).some(x=>pk(x)?.name?.startsWith('Shadow Rider Calyrex V'));
  const a=old(s),kind=a?.constructor.name;
  if(active){
   if(!core)return a;
   if(tech.attack){
    const attack=new AttackAction(id,tech.attack);
    if(['AttackAction','PassTurnAction','RetreatAction'].includes(kind)){
     if(valid(s,attack)){const n=emit(s,attack,'denial-attack');if(n){attackTurn=s.turn;return n;}}
     if(p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards){const n=play(s,p,hand(p,'Psychic Energy'),ownTarget(SlotType.ACTIVE),'fund-denial');if(n)return n;}
    }
   }else if(['AttackAction','RetreatAction','PassTurnAction'].includes(kind)){
    const n=emit(s,new PassTurnAction(id),'sticky-membrane-pass');if(n)return n;
   }
   return a;
  }
  if(!core||!['AttackAction','PassTurnAction'].includes(kind)||pk(p.active)?.name?.includes('VMAX')||a?.name==='Full Moon Rondo')return a;
  if(tech.attack&&stadium(s)!=='Dimension Valley'&&p.energyPlayedTurn>=s.turn&&!rows(p).some(x=>full(x)===tech.full&&cards(x.energies).length))return a;
  if(arm==='leanGhostly'&&p.energyPlayedTurn>=s.turn&&!rows(p).some(x=>full(x)===tech.full&&cards(x.energies).length))return a;
  const benchIndex=p.bench.findIndex(x=>full(x)===tech.full),empty=p.bench.findIndex(x=>!pk(x));
  if(!freeHint(s,p,o)){
   if(!cards(p.active.tools).length&&p.retreatedTurn<s.turn){const n=play(s,p,hand(p,'Float Stone'),ownTarget(SlotType.ACTIVE),'prepare-free-pivot');if(n)return n;}
   return a;
  }
  if(benchIndex>=0){const n=emit(s,new RetreatAction(id,benchIndex),'pivot-denial');return n||a;}
  if(empty<0)return a;
  const c=hand(p,tech.full);if(c){const n=play(s,p,c,ownTarget(SlotType.BENCH,empty),'bench-denial');if(n)return n;}
  if(!p.cannotPlayItemCards&&cards(p.deck).length>3){
   if(tech.search==='Mysterious Treasure'&&cards(p.hand).length<4)return a;
   const n=play(s,p,hand(p,tech.search),board,'search-denial');if(n){pending=tech.full;return n;}
  }
  return a;
 };
 return audit;
}
function observeEarlyDenial(store,seat,ordinal,out){
 const s=store.state,p=s.players?.[seat],o=s.players?.[1-seat];if(!p||!o)return;
 const x={turn:s.turn,active:full(p.active),oppActive:full(o.active),bench:p.bench.filter(pk).map(full),oppDragoEnergy:rows(o).filter(drago).map(z=>({name:full(z),units:units(s,z),special:special(z).length})),payloads:cards(o.discard).filter(payload).map(c=>c.name),oppPokemonInDiscard:cards(o.discard).filter(c=>c instanceof PokemonCard).length,ownPrizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft(),stadium:stadium(s)};
 if(JSON.stringify(out.at(-1)?.public)!==JSON.stringify(x))out.push({ordinal,public:x});
}
module.exports={installEarlyDenial,observeEarlyDenial,threat};
