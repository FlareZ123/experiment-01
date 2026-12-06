'use strict';
// Aichi #31: actor-visible opening, bench-engine and prize-trade policy.
const path=require('node:path');
const server=()=>path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output');
const load=p=>require(path.join(server(),p));
const name=c=>c?.fullName||c?.name||'';
const cards=z=>z?.cards||[];
const pokemon=s=>s?.getPokemonCard?.();
const field=p=>[p.active,...p.bench].filter(pokemon);
const isBasic=c=>c?.stage==='BASIC'||c?.stage===0;
const isK=c=>name(c)==='Koffing CEC';
const isD=c=>name(c)==='Duskull PRE';
const isP=c=>/^(Psychic Energy|Telepathic Psychic Energy)( |$)/.test(name(c));
const isLock=c=>['Chimecho CIN','Gengar & Mimikyu-GX TEU'].includes(name(c));
const hp=s=>Math.max(0,Number(pokemon(s)?.hp||0)+Number(s.hpBonus||0)-Number(s.damage||0));
function prizes(c){const n=name(c);return /VMAX|TAG TEAM|Gengar & Mimikyu-GX|Mega .* ex/.test(n)?3:/ VSTAR| V |[- ]GX|[- ]EX| ex( |$)/.test(n)?2:1;}
function setupOrder(hand,basic=isBasic){
 const bs=hand.filter(basic), funded=hand.some(isP);
 const score=c=>name(c)==='Chimecho CIN'?(funded?100:70):name(c)==='Gengar & Mimikyu-GX TEU'?(funded?90:65):isD(c)?50:isK(c)?-40:10;
 const sorted=bs.slice().sort((a,b)=>score(b)-score(a));
 if(!sorted.length)return [];
 const active=sorted[0];
 return [active,...sorted.slice(1).filter(c=>!isK(c)&&name(c)!=='Unown AOR'&&name(c)!=='Tapu Lele-GX GRI').slice(0,5)];
}
function bombPlan({ownPrizes,oppPrizes,budget,targets}){
 if(oppPrizes<=1)return null;
 return targets.filter(t=>!t.protected&&t.hp>0&&t.hp<=budget&&(t.prizes>=2||t.prizes>=ownPrizes))
 .sort((a,b)=>b.prizes-a.prizes||a.hp-b.hp)[0]||null;
}
function withRank31Paper(fn){
 const {withRoxieTrainerDiscardType}=require('../agent4-roxie-original-effect-type-hook.cjs');
 const {withPaperRoxiePayment}=require('../agent4-roxie-paper-payment-hook.cjs');
 const {ChooseCardsPrompt}=load('game/store/prompts/choose-cards-prompt');
 const old=ChooseCardsPrompt.prototype.validate;
 ChooseCardsPrompt.prototype.validate=function(result,state){
  if(name(this.sourceCard)==='Roxie CEC'){
   const p=state.players.find(x=>x.id===this.playerId);
   if(p&&this.cards===p.hand&&Array.isArray(result)){
    const {PokemonCard}=load('game/store/card/pokemon-card');
    const {CardTag}=load('game/store/card/card-types');
    return result.length>=1&&result.length<=2&&new Set(result).size===result.length&&result.every(c=>cards(p.hand).includes(c)&&c instanceof PokemonCard&&!c.hasTag(CardTag.POKEMON_GX)&&!c.hasTag(CardTag.POKEMON_EX));
   }
  }
  return old.call(this,result,state);
 };
 try{return withRoxieTrainerDiscardType(()=>withPaperRoxiePayment(fn));}
 finally{ChooseCardsPrompt.prototype.validate=old;}
}
function installRank31Pilot(ai,seat,mode,{abilityGuard=false}={}){
 const audit=[];
 const {PlayCardAction,PlayerType,SlotType}=load('game/store/actions/play-card-action');
 const {AttackAction,UseAbilityAction,RetreatAction}=load('game/store/actions/game-actions');
 const {ResolvePromptAction}=load('game/store/actions/resolve-prompt-action');
 const {GamePhase}=load('game/store/state/state');
 const {Stage,CardTag}=load('game/store/card/card-types');
 const {GameMessage}=load('game/game-message');
 const {PokemonCard}=load('game/store/card/pokemon-card');
 const {ChooseCardsPrompt}=load('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=load('game/store/prompts/choose-pokemon-prompt');
 const {ConfirmPrompt}=load('game/store/prompts/confirm-prompt');
 
 const old=ai.decodeNextAction.bind(ai);
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true;}catch{return false;}};
 const pkm=c=>c instanceof PokemonCard;
 const basic=c=>pkm(c)&&c.stage===Stage.BASIC;
 const eligible=c=>pkm(c)&&!c.hasTag(CardTag.POKEMON_GX)&&!c.hasTag(CardTag.POKEMON_EX);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const slot=(p,x,side=PlayerType.BOTTOM_PLAYER)=>x===p.active?{player:side,slot:SlotType.ACTIVE,index:0}:{player:side,slot:SlotType.BENCH,index:p.bench.indexOf(x)};
 let pending=null,lastTurn=null;
 function log(state,kind,details){audit.push({turn:state.turn,kind,...details});}
 function root(state,a,kind,details,next=null){if(!valid(state,a))return null;pending=next;log(state,kind,details);return a;}
 function answer(state,prompt,value,kind,details){
  try{if(prompt.validate(value,state)!==true)return null;}catch{return null;}
  log(state,kind,details);return new ResolvePromptAction(prompt.id,value);
 }
 function installGuard(){
  for(const t of ai.tactics||[]){
   if(typeof t.useTactic!=='function')continue;
   const fn=t.useTactic;
   t.useTactic=function(s,p,...args){
    const before=p.supporterTurn;
    const a=fn.call(this,s,p,...args);
    if(!a)return a;
    const c=a instanceof PlayCardAction?cards(p.hand)[a.handIndex]:null;
    const badRoxie=name(c)==='Roxie CEC'&&!cards(p.hand).some(eligible);
    const badK=mode==='lock-bomb'&&isK(c)&&field(p).length>=2;
    const badBomb=mode==='lock-bomb'&&a instanceof UseAbilityAction&&a.name==='Cursed Blast';
    if(badRoxie||badK||badBomb){p.supporterTurn=before;return undefined;}
    return a;
   };
  }
 }
 installGuard();
 ai.decodeNextAction=function(state){
  const p=state.players.find(x=>x.id===(seat===0?101:202)),o=state.players.find(x=>x.id!==p?.id);
  if(!p||!o)return old(state);
  if(lastTurn!==state.turn){lastTurn=state.turn;pending=null;}
  const q=state.prompts.find(x=>x.playerId===p.id&&x.result===undefined);
  if(q){
   if(q instanceof ChooseCardsPrompt&&name(q.sourceCard)==='Roxie CEC'&&q.cards===p.hand){
    const pay=cards(p.hand).filter(eligible).sort((a,b)=>(isK(b)?100:name(b)==='Unown AOR'?50:0)-(isK(a)?100:name(a)==='Unown AOR'?50:0));
    if(mode==='baseline'){const a=old(state);try{if(a instanceof ResolvePromptAction&&q.validate(a.result,state))return a;}catch{}}
    const n=Math.min(2,pay.length,Math.max(1,Math.floor(cards(p.deck).length/3)));
    if(n){const a=answer(state,q,pay.slice(0,n),'roxie-payment',{cards:pay.slice(0,n).map(name)});if(a)return a;}
   }
   if(mode==='lock-bomb'){
    if(q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS&&q.cards===p.hand){
     const picks=setupOrder(cards(p.hand),basic);
     for(let n=picks.length;n>=1;n--){const a=answer(state,q,picks.slice(0,n),'setup-order',{cards:picks.slice(0,n).map(name)});if(a)return a;}
    }
    if(q instanceof ChooseCardsPrompt&&q.cards===p.deck){
     const empty=p.bench.filter(x=>!pokemon(x)).length;
     const fs=field(p).map(pokemon);
     const source=name(q.sourceCard);
     const pool=cards(q.cards);
     let picks=[];
     if(/Buddy-Buddy Poffin|Battle VIP Pass|Telepathic Psychic Energy/.test(source)||pending?.kind==='bench-search'){
      const score=c=>isD(c)?100-(fs.filter(isD).length*20):name(c)==='Chimecho CIN'&&!fs.some(isLock)?110:name(c)==='Radiant Alakazam SIT'?35:name(c)==='Unown AOR'?15:-50;
      picks=pool.filter(basic).filter(c=>!isK(c)).sort((a,b)=>score(b)-score(a)).slice(0,Math.min(2,empty));
      // Try legal combinations rather than assuming Poffin can fetch all Basics.
      const opts=pool.filter(basic).filter(c=>score(c)>0).sort((a,b)=>score(b)-score(a));
      for(let i=0;i<opts.length;i++)for(let j=i+1;j<opts.length&&empty>=2;j++){const a=answer(state,q,[opts[i],opts[j]],'bench-search',{cards:[name(opts[i]),name(opts[j])]});if(a)return a;}
      picks=opts;
     }else if(/Fog Crystal|Quick Ball/.test(source)||pending?.kind==='search'){
      const want=pending?.want;
      picks=pool.filter(c=>want==='energy'?isP(c):want==='koffing'?isK(c):want==='lock'?isLock(c):isD(c));
     }
     for(const c of picks){const a=answer(state,q,[c],'search-pick',{card:name(c),source});if(a)return a;}
    }
    if(q instanceof ChooseCardsPrompt&&q.cards===p.hand&&pending?.kind==='search'&&pending.quick){
     const pay=cards(p.hand).filter(c=>!pkm(c)&&!isP(c)&&name(c)!=='Quick Ball FST'&&name(c)!=='Roxie CEC');
     for(const c of pay){const a=answer(state,q,[c],'quick-ball-cost',{card:name(c)});if(a)return a;}
    }
    if(q instanceof ConfirmPrompt&&pending?.kind==='roxie'){
     const a=answer(state,q,true,'roxie-confirm',{});if(a)return a;
    }
    if(q instanceof ChoosePokemonPrompt&&pending?.kind==='bomb'){
     const x=pending.target;
     for(const pick of [[x],x]){const a=answer(state,q,pick,'blast-target',{card:name(pokemon(x))});if(a)return a;}
    }
   }
   return old(state);
  }
  pending=null;
  if(mode!=='lock-bomb'||state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==p.id)return old(state);
  const h=cards(p.hand),f=field(p),op=field(o);
  const put=(c,x,kind,next)=>root(state,new PlayCardAction(p.id,h.indexOf(c),x?slot(p,x):board),kind,{card:name(c)},next);
  const active=pokemon(p.active), free=p.bench.find(x=>!pokemon(x));
  // Immediate favorable blast only; never sacrifice the Active or give away the final prize.
  for(const x of p.bench.filter(x=>pokemon(x))){
   const n=name(pokemon(x)),budget=n==='Dusknoir PRE'?130:n==='Dusclops PRE'?50:0;
   if(!budget||f.length<=1)continue;
   const protection=abilityGuard?require('./agent10-rank31-ability-protection.cjs').nativeProtection(op,load('game/store/state-utils').StateUtils.getStadiumCard(state)?.name??''):[];
    const targets=op.map((t,i)=>({x:t,hp:hp(t),prizes:prizes(pokemon(t)),protected:protection[i]===true}));
   const t=bombPlan({ownPrizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft(),budget,targets});
   if(t){const a=root(state,new UseAbilityAction(p.id,'Cursed Blast',slot(p,x)),'blast',{source:n,target:name(pokemon(t.x)),hp:t.hp,prizes:t.prizes},{kind:'bomb',target:t.x});if(a)return a;}
  }
  // Development before draw: establish Duskull and keep the opening lock viable.
  if(free){
   const b=h.find(isD)||(!f.map(pokemon).some(isLock)?h.find(isLock):null);
   if(b){const a=put(b,free,'bench-basic');if(a)return a;}
   const item=h.find(c=>/Buddy-Buddy Poffin|Battle VIP Pass/.test(name(c)));
   if(item){const a=put(item,null,'bench-search',{kind:'bench-search'});if(a)return a;}
  }
  if(active&&isLock(active)&&!cards(p.active.energies).some(isP)){
   const energy=h.find(isP);if(energy){const a=put(energy,p.active,'fund-lock');if(a)return a;}
   const fog=h.find(c=>name(c)==='Fog Crystal CRE');
   if(fog){const a=put(fog,null,'search-energy',{kind:'search',want:'energy'});if(a)return a;}
  }
  for(const x of f){
   const n=name(pokemon(x));
   const ev=h.find(c=>n==='Duskull PRE'&&name(c)==='Dusclops PRE'||n==='Dusclops PRE'&&/^Dusknoir (PRE|BCR)$/.test(name(c)));
   if(ev){const a=put(ev,x,'evolve');if(a)return a;}
  }
  const roxie=h.find(c=>name(c)==='Roxie CEC');
  if(roxie&&h.some(isK)&&cards(p.deck).length>=3){const a=put(roxie,null,'roxie',{kind:'roxie'});if(a)return a;}
  if(roxie&&!h.some(isK)&&free){
   const quick=h.find(c=>/^Quick Ball /.test(name(c)));
   const fog=h.find(c=>name(c)==='Fog Crystal CRE');
   if(quick||fog){const a=put(fog||quick,null,'search-koffing',{kind:'search',want:'koffing',quick:!fog});if(a)return a;}
  }
  if(free&&!f.map(pokemon).some(isD)){
   const fog=h.find(c=>name(c)==='Fog Crystal CRE');
   if(fog){const a=put(fog,null,'search-duskull',{kind:'search',want:'duskull'});if(a)return a;}
  }
  if(name(active)==='Chimecho CIN'){
   const a=root(state,new AttackAction(p.id,'Bell of Silence'),'bell',{});if(a)return a;
  }
  if(name(active)==='Gengar & Mimikyu-GX TEU'&&!op.some(x=>/VMAX|VSTAR/.test(name(pokemon(x))))&&state.turn<=4){
   const a=root(state,new AttackAction(p.id,'Horror House-GX'),'horror-house',{});if(a)return a;
  }
  return old(state);
 };
 return audit;
}
module.exports={setupOrder,bombPlan,prizes,installRank31Pilot,withRank31Paper};
