'use strict';
// Candidate-side, actor-visible control breaker. Get Lost priorities are
// based on PUBLIC opposing discard, never unseen hand/deck/prize identities.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.(),name=s=>pokemon(s)?.fullName;
const GIR='Girafarig LOT', WOB='Wobbuffet PHF', WALL='Mimikyu PAL',
  VMAX='Shadow Rider Calyrex VMAX CRE', V='Shadow Rider Calyrex V CRE',
  HOOD='Stealthy Hood', FLOAT='Float Stone';
const cards=s=>s?.cards??[];
const energy=s=>cards(s?.energies).length;
const pEnergy=s=>cards(s?.energies).filter(c=>c.name==='Psychic Energy').length;
const hp=s=>Math.max(0,(pokemon(s)?.hp??0)-(s?.damage??0));
const controlNames=new Set(['Snorlax PGO','Vileplume AOR','Vileplume BUS','Vileplume-GX CEC','Stoutland BCR','Galarian Stunfisk SSH','Bunnelby PRC']);
const dragoNames=new Set(['Regidrago V SIT','Regidrago VSTAR SIT']);
const donationWeights={'Dialga-GX':105,'Dragapult ex':96,'Mega Dragonite ex':94,'Noivern ex':86,'Hisuian Goodra VSTAR':78,'Giratina VSTAR':76,'Salamence ex':73,'Kyurem':72,'Koraidon ex':68,'Garchomp & Giratina-GX':67};
const controlWeights={'Lusamine':100,"Team Rocket's Handiwork":93,'Team Flare Grunt':84,'Plumeria':84,'Faba':82,"Team Yell's Cheer":81,'Guzma':76,'Counter Catcher':68,'Team Yell Grunt':67,'Bellelba & Brycen-Man':65,'Galarian Stunfisk':60,'Enhanced Hammer':55,'Eri':50,'Peonia':36,'Gladion':33,'Steven\'s Resolve':31,'VS Seeker':26};
function lostScore(c,{control=false,drago=false,usedGX=false}={}){
  if(drago&&donationWeights[c.name]!==undefined)return c.name==='Dialga-GX'&&usedGX?55:donationWeights[c.name];
  if(control&&controlWeights[c.name]!==undefined)return controlWeights[c.name];
  return 0;
}
function bestLost(cs,ctx){return cs.map((c,i)=>({c,i,score:lostScore(c,ctx)})).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,2);}
function denialPennyEligible({oppActive,activeBasic,activeEnergy,girEnergy,stadium,value,refill,supporterLegal}){
  const need=Math.max(0,1-(stadium==='Dimension Valley'?1:0)+(stadium.startsWith('Wondrous Labyrinth')?1:0));
  return oppActive==='Snorlax PGO'&&activeBasic&&activeEnergy===0&&girEnergy>=need&&value>=85&&!refill&&supporterLegal;
}
function installControlBreakPilot(ai,seat,deckIds,{deferDenial=false,denialPenny=false}={}){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction,UseAbilityAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const {Stage}=engine('game/store/card/card-types');
  const {refillChoice}=require('./agent48-stall-resilience.cjs');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  let turn=-1,pending=null,failed=new Set();
  const other=(s,p)=>s.players.find(x=>x.id!==p.id);
  const own=p=>[p.active,...p.bench].filter(x=>pokemon(x));
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const get=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
  const action=(p,c,t=board)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const valid=(s,a)=>{try{return ai.isValidAction(s,a)}catch{return false}};
  const emit=(s,a,why,extra={})=>{if(a&&valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
  const play=(s,p,n,why,t=board)=>{const c=get(p,n);if(c)return emit(s,action(p,c,t),why,{card:c.fullName});};
  const on=(s,p)=>{
    const o=other(s,p),xs=own(o).map(name);
    return {control:xs.some(n=>controlNames.has(n)),drago:xs.some(n=>dragoNames.has(n)),usedGX:o.usedGX};
  };
  const nPrizes=p=>p.getPrizeLeft?.()??6;
  const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
  const need=(s,x)=>name(x)===GIR?(stadium(s)==='Dimension Valley'?0:1):name(x)===WALL?(stadium(s)==='Dimension Valley'?1:2):name(x)===VMAX?(stadium(s)==='Dimension Valley'?2:3):1;
  const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const idx=(p,n)=>p.bench.findIndex(x=>name(x)===n);
  const maxDamage=p=>10+30*own(p).reduce((n,x)=>n+pEnergy(x),0);
  const activeAttack=(s,p)=>name(p.active)===VMAX&&pEnergy(p.active)>=need(s,p.active)&&name(other(s,p).active)!==WALL&&maxDamage(p)>=hp(other(s,p).active);
  const attach=(s,p,slot,index=0)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards?play(s,p,'Psychic Energy','control-energy',tgt(slot,index)):undefined;
  const fog=(s,p,wanted)=>{
    if(failed.has(wanted)||p.cannotPlayItemCards||!deckIds.includes(wanted)&&wanted!=='Psychic Energy')return;
    if(wanted!=='Psychic Energy'&&[...cards(p.discard),...cards(p.lostzone)].some(c=>c.fullName===wanted))return;
    const a=play(s,p,'Fog Crystal','control-search');if(a){pending={kind:'fog',wanted};return a;}
  };
  const bench=(s,p,n)=>{
    const i=p.bench.findIndex(x=>!pokemon(x)&&cards(x).length===0);
    if(i<0)return;
    const a=play(s,p,n,'control-deploy',tgt(SlotType.BENCH,i));if(a)return a;
    return fog(s,p,n);
  };
  function choose(s,p,q){
    const o=other(s,p),ctx=on(s,p);
    if(q instanceof ChooseCardsPrompt&&q.cards===o.discard&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&name(p.active)===GIR){
      const picks=bestLost(cards(o.discard),ctx).map(x=>x.c);
      if(picks.length===2&&q.validate(picks,s)){audit.push({turn:s.turn,why:'get-lost-targets',cards:picks.map(c=>c.fullName)});return new ResolvePromptAction(q.id,picks);}
    }
    if(pending?.kind==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const wanted=pending.wanted;pending=null;
      const c=cards(q.cards).find(c=>(wanted==='Psychic Energy'?c.name===wanted:c.fullName===wanted)&&q.validate([c],s));
      if(c)return new ResolvePromptAction(q.id,[c]);
      failed.add(wanted);if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
    }
    if(denialPenny&&pending?.kind==='denial-penny'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER){
      if(q.message===GameMessage.CHOOSE_POKEMON_TO_PICK_UP&&q.slots.includes(SlotType.ACTIVE)&&q.validate([p.active],s))return new ResolvePromptAction(q.id,[p.active]);
      if(q.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON&&q.slots.includes(SlotType.BENCH)){
        const x=p.bench.find(x=>name(x)===GIR&&q.validate([x],s));if(x){pending=null;return new ResolvePromptAction(q.id,[x]);}
      }
    }
    if(pending?.kind==='guzma'&&q instanceof ChoosePokemonPrompt){
      if(q.playerType===PlayerType.TOP_PLAYER){const xs=o.bench.filter(x=>pokemon(x)&&q.validate([x],s));xs.sort((a,b)=>hp(a)-hp(b));if(xs.length)return new ResolvePromptAction(q.id,[xs[0]]);}
      if(q.playerType===PlayerType.BOTTOM_PLAYER){const x=p.bench.find(x=>name(x)===pending.wanted&&q.validate([x],s));if(x){pending=null;return new ResolvePromptAction(q.id,[x]);}}
    }
    if(ctx.control&&q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON&&q.playerType===PlayerType.BOTTOM_PLAYER){
      // A loaded single-prize attacker against wall, or Wobbuffet to
      // temporarily disable public Item lock, is a purposeful promotion.
      const oAct=name(o.active),want=oAct===WALL?WALL:own(o).some(x=>name(x)==='Vileplume AOR'&&!cards(x.tools).some(c=>c.name===HOOD))?WOB:null;
      const x=want&&p.bench.find(x=>name(x)===want&&q.validate([x],s));if(x)return new ResolvePromptAction(q.id,[x]);
    }
  }
  function pivot(s,p,wanted,why){
    const i=idx(p,wanted);if(i<0)return;
    const a=emit(s,new RetreatAction(id,i),why,{wanted});if(a)return a;
    if(denialPenny&&wanted===GIR){
      const o=other(s,p),ranked=bestLost(cards(o.discard),on(s,p)),value=ranked.length===2?ranked.reduce((n,x)=>n+x.score,0):0;
      const refill=refillChoice({deck:cards(p.deck).length,hand:cards(p.hand).length,prizes:nPrizes(p),held:cards(p.hand).map(c=>c.name),discard:cards(p.discard).map(c=>c.name),canRecover:!p.cannotPlayItemCards&&!!get(p,'VS Seeker')});
      if(denialPennyEligible({oppActive:name(o.active),activeBasic:pokemon(p.active)?.stage===Stage.BASIC,activeEnergy:energy(p.active),girEnergy:energy(p.bench[i]),stadium:stadium(s),value,refill:!!refill,supporterLegal:support(s,p)})){
        const x=play(s,p,'Penny','control-denial-penny');if(x){pending={kind:'denial-penny'};return x;}
      }
    }
    if(!cards(p.active.tools).length){
      const n=name(other(s,p).active)==='Snorlax PGO'?HOOD:FLOAT;
      const tool=play(s,p,n,'control-mobility-tool',tgt(SlotType.ACTIVE));if(tool)return tool;
    }
    if(support(s,p)&&other(s,p).bench.some(x=>pokemon(x))){const g=play(s,p,'Guzma','control-pivot-guzma');if(g){pending={kind:'guzma',wanted};return g;}}
  }
  function plan(s,p){
    const o=other(s,p),ctx=on(s,p),a=name(p.active),opp=name(o.active);
    if(!ctx.control&&!ctx.drago)return;
    if(activeAttack(s,p))return; // preserve immediately available KO
    const ranked=bestLost(cards(o.discard),ctx),value=ranked.reduce((n,x)=>n+x.score,0);
    const dangerous=own(o).some(x=>name(x)==='Regidrago VSTAR SIT'&&energy(x)>=2)||own(o).some(x=>name(x)==='Vileplume-GX CEC'&&energy(x)>=1);
    // Disrupt a recursion engine only when there are two legal targets.
    // Against Drago remove top payloads before Apex is funded; don't
    // sacrifice Girafarig to an already funded attacker unless active.
    const wantLost=ranked.length===2&&value>=(ctx.control?85:150)&&(!dangerous||a===GIR);
    if(ctx.control&&opp===WALL&&deckIds.includes(WALL)){
      if(a===WALL){if(pEnergy(p.active)<need(s,p.active)){const x=attach(s,p,SlotType.ACTIVE)||fog(s,p,'Psychic Energy');if(x)return x;}const x=emit(s,new AttackAction(id,'Ghost Eye'),'control-wall-counter');if(x)return x;}
      else {const i=idx(p,WALL);if(i>=0){if(pEnergy(p.bench[i])<need(s,p.bench[i])){const x=attach(s,p,SlotType.BENCH,i);if(x)return x;}const x=pivot(s,p,WALL,'control-wall-pivot');if(x)return x;}else if(!dangerous){const x=bench(s,p,WALL);if(x)return x;}}
    }
    if(wantLost&&deckIds.includes(GIR)){
      if(a===GIR){if(energy(p.active)<need(s,p.active)){const x=attach(s,p,SlotType.ACTIVE)||fog(s,p,'Psychic Energy');if(x)return x;}
        const x=emit(s,new AttackAction(id,'Get Lost'),'control-remove-recovery-or-payload',{value,targets:ranked.map(x=>x.c.name)});if(x)return x;}
      else {const i=idx(p,GIR);if(i>=0){if(energy(p.bench[i])<need(s,p.bench[i])){const x=attach(s,p,SlotType.BENCH,i);if(x)return x;}const x=pivot(s,p,GIR,'control-pivot-get-lost');if(x)return x;}
        else if(ctx.control||!dangerous){const x=bench(s,p,GIR);if(x)return x;}}
    }
    // A live non-Psychic Item locker can be shut off by Bide Barricade,
    // but Stealthy Hood on that opponent is a visible exception.
    const itemLock=ctx.control&&own(o).some(x=>name(x)==='Vileplume AOR'&&!cards(x.tools).some(c=>c.name===HOOD));
    if(itemLock&&a!==WOB&&deckIds.includes(WOB)&&idx(p,WOB)>=0&&p.deck.cards.length>4){
      const x=pivot(s,p,WOB,'control-break-item-lock');if(x)return x;
    }
    // Never use Float Stone as an answer to Block itself.
    if(ctx.control&&opp==='Snorlax PGO'&&a!==WOB&&p.bench.some(x=>name(x)===VMAX&&pEnergy(x)>=need(s,x))&&
      (a!==VMAX||pEnergy(p.active)<need(s,p.active))){
      const x=pivot(s,p,VMAX,'control-escape-block');if(x)return x;
    }
    // Against Drago or control Special Energy, preserve a powered
    // Shadow Mist attacker while there is no immediate Prize KO.
    if(!deferDenial&&a===V&&s.turn>=2&&pEnergy(p.active)>0&&ctx.drago&&own(o).some(x=>dragoNames.has(name(x))&&energy(x)<2)){
      const x=emit(s,new AttackAction(id,'Shadow Mist'),'control-deny-dde');if(x)return x;
    }
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id);if(!p)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choose(s,p,q)||original(s);
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    if(turn!==s.turn){turn=s.turn;pending=null;failed=new Set();}
    return plan(s,p)||original(s);
  };
  return audit;
}
module.exports={installControlBreakPilot,lostScore,bestLost,denialPennyEligible};
