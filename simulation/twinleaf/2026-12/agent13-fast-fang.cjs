'use strict';
// Immediate first attacking-turn Fang. All decisions use own hand, public
// board, and owner-authorized effect prompts; no prize/deck peeking.
const path=require('node:path');
const B='Alolan Rattata',R='Alolan Raticate',S='Salvatore',L='Hypnotoxic Laser',X='Secret Box',M="Trainers' Mail",Q='Quick Ball',U='Ultra Ball',LE='Tapu Lele-GX',SQ='Squawkabilly ex',DE='Dedenne-GX';
const F=['Ignition Energy','Triple Acceleration Energy'],P=['Switch','Float Stone'];
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name;
function missingAxes({activeRat=false,benchRat=false,hand=[],pivot=false,poisoned=false}){
 const has=n=>hand.includes(n),a=[];
 if(!activeRat&&!benchRat&&!has(B)&&!has('Buddy-Buddy Poffin')&&!has('Artazon'))a.push('basic');
 if(!activeRat&&!pivot&&!P.some(has))a.push('pivot');
 if(!has(S))a.push('supporter');
 if(!poisoned&&!has(L))a.push('poison');
 if(!F.some(has))a.push('fuel');
 return a;
}
function boxCanClose(missing){return missing.length>0&&!missing.includes('fuel');}
function protectCosts(hand,exclude,{activeRat,benchRat,pivot,poisoned},amount){
 const pool=hand.filter(c=>c!==exclude),protectedSet=new Set();
 const keep=ns=>{const c=pool.find(c=>ns.includes(c.name));if(c)protectedSet.add(c);};
 keep([S]);if(!poisoned)keep([L]);keep(F);
 if(!activeRat&&!benchRat)keep([B,'Buddy-Buddy Poffin','Artazon']);
 if(!activeRat&&!pivot)keep(P);
 const score=c=>{
 const n=c.name,k=pool.filter(x=>x.name===n).length;
 if(k>1)return 100;
 if([R,'Machoke','Mightyena','Lana\'s Aid'].includes(n))return 70;
 if([LE,DE,SQ,'VS Seeker','Field Blower','Lillie\'s Determination','Koga\'s Trap'].includes(n))return 20;
 if([B,'Machop','Mimikyu','Poochyena','Brute Bonnet','Ancient Booster Energy Capsule'].includes(n))return 0;
 return 40;};
 const pick=pool.filter(c=>!protectedSet.has(c)).sort((a,b)=>score(b)-score(a)).slice(0,amount);
 return pick.length===amount?pick:null;
}
function targetBlocked({stadium='',energy=[],tools=[],abilities=[],espeon=false,metalProtected=false}){
 return ['Temple of Sinnoh','Wondrous Labyrinth Prism Star','Wondrous Labyrinth'].includes(stadium)||
 energy.includes('Mist Energy')||energy.includes('Wash Water Energy')||abilities.includes('Unaware')||
 (stadium!=='Jamming Tower'&&tools.some(n=>n==='Big Parasol'||n==='Ancient Booster Energy Capsule'))||
 (espeon&&energy.length>0)||metalProtected;
}
function installFastFang(ai,seat,{directFastRulebox=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {RetreatAction,UseAbilityAction,AttackAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {ConfirmPrompt}=native('game/store/prompts/confirm-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {GameMessage}=native('game/game-message');
 const {TrainerType,SpecialCondition,CardType}=native('game/store/card/card-types');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},at=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),active=at(SlotType.ACTIVE);
 const valid=(s,a)=>{try{return !!ai.isValidAction(s,a)}catch{return false}};
 const qvalid=(q,s,a)=>{try{return !!q.validate(a,s)}catch{return false}};
 const own=p=>[p.active,...p.bench].filter(pk),hand=p=>cards(p.hand),held=(p,n)=>hand(p).some(c=>c.name===n);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const free=p=>p.bench.findIndex(x=>!pk(x)&&!cards(x).length);
 const disabled=(s,o)=>['Silent Lab','Path to the Peak','Power Plant'].includes(st(s))||['Wobbuffet','Galarian Weezing','Iron Thorns ex','Klefki','Flutter Mane'].includes(name(o.active))||own(o).some(x=>name(x)==='Alolan Muk'||name(x)==='Garbodor'&&(pk(x)?.powers??[]).some(a=>a.name==='Garbotoxin')&&cards(x.tools).length);
 const toolBlocked=(s,o)=>st(s)==='Jamming Tower'||s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0)||cards(o.active?.tools).some(c=>c.name==='Tool Jammer');
 const visibleEvo=p=>[...hand(p),...cards(p.discard),...cards(p.lostzone),...own(p).flatMap(cards)].filter(c=>c.name===R).length;
 let turn=-1,pending=null,tried=new Set(),drawUsed=false,absent=new Set();
 const context=(s,p,o)=>{
 const i=p.bench.findIndex(x=>name(x)===B),activeRat=name(p.active)===B;
 const pivot=activeRat||i>=0&&p.retreatedTurn!==s.turn&&valid(s,new RetreatAction(id,i))||!toolBlocked(s,o)&&cards(p.active?.tools).some(c=>c.name==='Float Stone')||!pk(p.active)?.retreat?.length;
 const hh=hand(p).map(c=>c.name).filter(n=>!(toolBlocked(s,o)||cards(p.active?.tools).length)&&n==='Float Stone'?true:n!=='Float Stone');
 return {activeRat,benchRat:i>=0,ratIndex:i,pivot:!!pivot,poisoned:o.active?.specialConditions?.includes(SpecialCondition.POISONED),hand:hh};
 };
 const open=(s,p,o)=>!p.cannotPlaySpecialEnergyCards&&!targetBlocked({stadium:st(s),energy:cards(o.active?.energies).map(c=>c.name),tools:cards(o.active?.tools).map(c=>c.name),abilities:o.active.noAbilities?[]:(pk(o.active)?.powers??[]).map(a=>a.name),espeon:own(o).some(x=>name(x)==='Espeon VMAX'&&!x.noAbilities),metalProtected:own(o).some(x=>name(x)==='Cobalion-GX'&&!x.noAbilities)&&(pk(o.active)?.cardType??[]).includes(CardType.METAL)});
 const propose=(s,p,n,target,kind,extra={})=>{
 const k=n+':'+kind;if(tried.has(k))return null;
 const i=hand(p).findIndex(c=>c.name===n);if(i<0)return null;
 tried.add(k);const a=new PlayCardAction(id,i,target);
 if(!valid(s,a))return null;pending={kind,...extra};audit.push({turn:s.turn,why:kind});return a;
 };
 const emit=(s,a,why)=>{if(tried.has(why)||!valid(s,a))return null;tried.add(why);audit.push({turn:s.turn,why});return a;};
 const select=(q,s,choices)=>qvalid(q,s,choices)?new ResolvePromptAction(q.id,choices):null;
 const cancel=(q,s)=>select(q,s,[])||(q.options?.allowCancel?select(q,s,null):null);
 const take=(q,s,n)=>{const c=cards(q.cards).find(c=>c.name===n&&qvalid(q,s,[c]));return c?select(q,s,[c]):null;};
 // Prevent the generic heuristic from playing the evolution Supporter on an
 // ability-bearing evolution (the pinned native prompt has permissive filtering).
 for(const t of ai.tactics??[]){if(typeof t.useTactic!=='function')continue;const use=t.useTactic.bind(t);t.useTactic=function(s,p,...args){
 const a=use(s,p,...args),n=hand(p)[a?.handIndex]?.name;
 if(p?.id===id&&(a?.constructor.name==='PlayCardAction'&&[S,X,LE,DE,SQ].includes(n)||a?.constructor.name==='UseAbilityAction'&&a.name==='Squawk and Seize'))return undefined;
 return a;};}
 ai.decodeNextAction=function(s){
 const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
 const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
 if(q){
  if(pending&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY&&['lele','dedenne'].includes(pending.kind))return new ResolvePromptAction(q.id,true);
  if(pending&&q instanceof ChoosePokemonPrompt){
   if(pending.kind==='salvatore'&&q.message===GameMessage.CHOOSE_POKEMON_TO_EVOLVE&&name(p.active)===B){const a=select(q,s,[p.active]);if(a)return a;throw Error('fast-salvatore-host-invalid');}
   if(pending.kind==='pivot'){const x=p.bench.find(x=>name(x)===B&&qvalid(q,s,[x]));if(x)return select(q,s,[x]);}
  }
  if(pending&&q instanceof ChooseCardsPrompt&&!q.options?.isSecret){
   const pool=cards(q.cards);
   if(pending.costs&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&pool.every(c=>hand(p).includes(c))){
    const a=select(q,s,pending.costs);if(a)return a;throw Error('fast-protected-payment-invalid');
   }
   if(q.cards===p.deck){
    if(pending.kind==='salvatore'&&q.message===GameMessage.CHOOSE_CARD_TO_EVOLVE){
     const c=pool.find(c=>c.name===R&&!(c.powers??[]).some(x=>x.powerType==='ABILITY'||String(x.name).length)&&qvalid(q,s,[c]));
     if(c){audit.push({turn:s.turn,why:'salvatore-raticate-selected'});return select(q,s,[c]);}
     absent.add(R);const a=cancel(q,s);if(a)return a;throw Error('fast-salvatore-no-paper-legal-choice');
    }
    if(['ball','lele'].includes(pending.kind)&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const n=pending.target,a=take(q,s,n);if(a)return a;
     absent.add(n);const b=cancel(q,s);if(b)return b;
    }
    if(pending.kind==='box'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const {missing}=pending,has=n=>held(p,n),groups=[
      [TrainerType.ITEM,missing.includes('poison')?[L,'Buddy-Buddy Poffin','Ultra Ball']:missing.includes('basic')?['Buddy-Buddy Poffin',L,'Ultra Ball']:missing.includes('pivot')?['Switch',L,'Buddy-Buddy Poffin']:[L,'Buddy-Buddy Poffin','Field Blower','VS Seeker']],
      [TrainerType.TOOL,missing.includes('pivot')?['Float Stone','Ancient Booster Energy Capsule']:['Ancient Booster Energy Capsule','Float Stone']],
      [TrainerType.SUPPORTER,missing.includes('supporter')?[S,"Lillie's Determination","Koga's Trap"]:["Lillie's Determination","Koga's Trap","Lana's Aid"]],
      [TrainerType.STADIUM,missing.includes('basic')?['Artazon','Dimension Valley']:['Dimension Valley','Artazon']]
     ];
     let a=[];for(const [ty,ns] of groups){const c=ns.flatMap(n=>pool.filter(c=>c.name===n&&c.trainerType===ty&&!has(n))).find(c=>qvalid(q,s,[...a,c]));if(c)a.push(c);}
     if(qvalid(q,s,a)){audit.push({turn:s.turn,why:'secret-box-resolved',count:a.length});return select(q,s,a);}
     const b=cancel(q,s);if(b)return b;
    }
   }
   if(pending.kind==='mail'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&q.cards!==p.deck&&q.cards!==p.hand){
    const missing=pending.missing,ns=[];
    if(missing.includes('basic'))ns.push('Buddy-Buddy Poffin','Artazon');
    if(missing.includes('pivot'))ns.push('Switch','Float Stone');
    if(missing.includes('supporter'))ns.push(S);
    if(missing.includes('poison'))ns.push(L);
    ns.push(X,"Lillie's Determination",'VS Seeker','Field Blower');
    for(const n of ns){if(!held(p,n)){const a=take(q,s,n);if(a)return a;}}
    const a=cancel(q,s);if(a)return a;
   }
  }
  return old(s);
 }
 if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
 if(turn!==s.turn){turn=s.turn;tried=new Set();drawUsed=false;}
 pending=null;
 const c=context(s,p,o),missing=missingAxes(c),hh=hand(p),i=free(p),support=s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const attach=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards,items=!p.cannotPlayItemCards,live=directFastRulebox&&!disabled(s,o);
 const early=s.turn===2&&support&&attach&&open(s,p,o)&&visibleEvo(p)<4&&!absent.has(R);
 const later=s.turn>2&&support&&attach&&open(s,p,o)&&visibleEvo(p)<4&&!absent.has(R);
 const viable=early||later;
 const costs=(n,k)=>protectCosts(hh,hh.find(c=>c.name===n),c,k);
 const ball=(n,target)=>{const k=n===Q?1:2,pay=costs(n,k);if(!pay||absent.has(target))return null;return propose(s,p,n,board,'ball',{target,costs:pay});};
 const canBench=i>=0;
 if(viable&&name(p.active)!==R){
  // If a Rattata is already in hand, establish it before a redraw or search.
  if(!c.activeRat&&!c.benchRat&&canBench&&held(p,B)&&(!missing.includes('pivot')||s.turn===2)){
   const a=propose(s,p,B,at(SlotType.BENCH,i),'fast-bench-rattata');if(a)return a;
  }
  if(!missing.length){
   if(c.activeRat){
    const hp=(pk(o.active)?.hp??0)-(o.active?.damage??0);
    if(hp>20||!valid(s,new AttackAction(id,'Gnaw'))){
     const a=propose(s,p,S,board,'salvatore');if(a)return a;
    }
   }else if(c.benchRat){
    if(c.pivot&&p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,c.ratIndex),'fast-retreat-to-rattata');if(a)return a;}
    if(items){const a=propose(s,p,'Switch',board,'pivot');if(a)return a;}
    if(!toolBlocked(s,o)&&!cards(p.active?.tools).length){const a=propose(s,p,'Float Stone',active,'fast-float');if(a)return a;}
   }
  }
  if(early&&items){
   if(boxCanClose(missing)&&held(p,X)){
    const pay=costs(X,3);if(pay){const a=propose(s,p,X,board,'box',{missing,costs:pay});if(a)return a;}
   }
   if(missing.length&&held(p,M)){const a=propose(s,p,M,board,'mail',{missing});if(a)return a;}
   if(missing.includes('basic')&&canBench&&missing.length<=2&&!held(p,B)){for(const n of [Q,U]){const a=ball(n,B);if(a)return a;}}
  }
  if(early&&live&&canBench&&missing.includes('supporter')&&missing.length<=2){
   if(held(p,LE)&&!absent.has(S)){const a=propose(s,p,LE,at(SlotType.BENCH,i),'lele',{target:S});if(a)return a;}
   if(items&&!absent.has(S)&&!own(p).some(x=>name(x)===LE))for(const n of [Q,U]){const a=ball(n,LE);if(a)return a;}
  }
 }
 // Redraw only a non-complete opening, after deterministic connectors.
 if(live&&s.turn<=2&&!drawUsed&&(s.turn===1?hh.length<=4||!c.activeRat&&!c.benchRat&&!held(p,B)&&!held(p,'Buddy-Buddy Poffin'):early&&missing.length>=2)){
  // Convert a visible Rattata to board state before a hand reset.
  if(!c.activeRat&&!c.benchRat&&canBench&&held(p,B)){const a=propose(s,p,B,at(SlotType.BENCH,i),'fast-bench-rattata');if(a)return a;}
  const j=p.bench.findIndex(x=>name(x)===SQ),sq=name(p.active)===SQ?p.active:j>=0?p.bench[j]:null;
  if(sq&&!p.usedSquawkAndSeizeThisTurn){const a=emit(s,new UseAbilityAction(id,'Squawk and Seize',sq===p.active?active:at(SlotType.BENCH,j)),'fast-squawk-draw');if(a){drawUsed=true;return a;}}
  if(canBench){
   if(held(p,SQ)&&!own(p).some(x=>name(x)===SQ)){const a=propose(s,p,SQ,at(SlotType.BENCH,i),'fast-bench-squawk');if(a)return a;}
   if(held(p,DE)){const a=propose(s,p,DE,at(SlotType.BENCH,i),'dedenne');if(a){drawUsed=true;return a;}}
   if(items)for(const target of [SQ,DE])if(!own(p).some(x=>name(x)===target))for(const n of [Q,U]){const a=ball(n,target);if(a)return a;}
  }
 }
 // After evolution the incumbent's exact native Fang payment / poison / KO
 // logic owns the attack. No shortcut applies damage or awards prizes.
 return old(s);
 };
 return audit;
}
module.exports={missingAxes,boxCanClose,protectCosts,targetBlocked,installFastFang};
