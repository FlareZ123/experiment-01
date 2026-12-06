'use strict';
// Actor-visible physical resource allocation; hidden deck inspected only through authorized prompts.
function funding({need,current,active,manual,held,patches,discard,compressor,switches,donor,benchDonor,locked=false}) {
 const deficit=Math.max(0,need-current);if(!deficit||locked)return null;let best=null;
 for(let m=0;m<=Number(manual&&held>0);m++)for(let q=0;q<=patches;q++)for(let w=0;w<=Math.min(switches,1);w++){
  if(active&&q>w||!active&&w>donor||active&&w>donor+q||active&&q&&!benchDonor)continue;
  if(!active&&q+w===0||active&&w===0)continue;
  if(m+(active?w:q+w)!==deficit)continue;
  const c=Math.max(0,q-discard);if(c&&(!compressor||c>3))continue;
  const score=q*2+w*3+Number(c>0)*2+Number(m>0)*0.25;
  if(!best||score<best.score)best={manual:m,patch:q,move:w,compress:c,score};
 }
 return best;
}
function attackCost(name,stadium){return Math.max(1,(name==="Lillie's Clefairy ex"?2:name==='Shadow Rider Calyrex VMAX'?3:Infinity)-(stadium==='Dimension Valley'?1:0)+(stadium==='Wondrous Labyrinth Prism Star'?1:0))}
function damage({name,ownBench,opBench,totalPsychic,fairy,dragon,glasses=false,weaknessBlocked=false}){const raw=name==="Lillie's Clefairy ex"?20+20*(ownBench+opBench):name==='Shadow Rider Calyrex VMAX'?10+30*totalPsychic:0;return raw*(fairy&&dragon&&!weaknessBlocked?(glasses?3:2):1)}

const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const CLEF="Lillie's Clefairy ex",MAX='Shadow Rider Calyrex VMAX',V='Shadow Rider Calyrex V',PATCH='Wondrous Patch',BC='Battle Compressor',SWITCH='Energy Switch';
const mon=x=>x?.getPokemonCard?.(),name=x=>mon(x)?.name;
const basic=c=>['Psychic Energy','Basic Psychic Energy'].includes(c?.name);
const energies=x=>(x?.energies?.cards??[]).filter(basic).length;
const tools=x=>Array.isArray(x?.tools)?x.tools:(x?.tools?.cards??[]);
function installPatchRondo(ai,seat,{deferAttack=false,connector=false}={}){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt');
 const {MoveEnergyPrompt}=engine('game/store/prompts/move-energy-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {CardType}=engine('game/store/card/card-types');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const slot=i=>({player:PlayerType.BOTTOM_PLAYER,slot:i===-1?SlotType.ACTIVE:SlotType.BENCH,index:Math.max(i,0)});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const rows=p=>[{x:p.active,i:-1},...p.bench.map((x,i)=>({x,i}))].filter(r=>mon(r.x));
 const get=(p,n)=>p.hand.cards.find(c=>c.name===n&&!tried.has(c));
 const count=(p,n)=>p.hand.cards.filter(c=>c.name===n&&!tried.has(c)).length;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const ok=(q,x,s)=>{try{return q.validate(x,s)}catch{return false}};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const psychic=x=>mon(x)?.cardType?.includes(CardType.PSYCHIC);
 const safePivot=(s,p,i)=>i>=0&&(p.active.energies?.cards??[]).length===0&&p.retreatedTurn!==s.turn&&valid(s,new RetreatAction(id,i));
 let turn=-1,pending=null,tried=new Set(),committed=null,recoveryTarget=null;
 const log=(s,why,extra={})=>audit.push({turn:s.turn,why,...extra});
 function play(s,p,c,t,kind,extra={}){
  if(!c||tried.has(c))return;
  const a=new PlayCardAction(id,p.hand.cards.indexOf(c),t);tried.add(c);
  if(!valid(s,a))return;
  pending={kind,...extra};log(s,'patch-rondo-'+kind,{card:c.name,...extra});return a;
 }
 function choose(s,p,q){
  if(!pending)return;
  const z=pending;
  if(connector&&z.kind==='draw-compress'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   let xs=[];const spt=q.cards.cards.find(c=>c.name==="Lillie's Determination"&&ok(q,[c],s))??q.cards.cards.find(c=>c.name==='Iono'&&ok(q,[c],s));
   if(spt)xs.push(spt);
   for(const c of q.cards.cards.filter(basic)){if(xs.length>=3)break;if(ok(q,[...xs,c],s))xs.push(c)}
   if(ok(q,xs,s)){pending=null;recoveryTarget=spt?.name??null;log(s,'patch-rondo-draw-compressed',{supporter:recoveryTarget,energy:xs.filter(basic).length});return new ResolvePromptAction(q.id,xs)}
  }
  if(connector&&z.kind==='recover-draw'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=q.cards.cards.find(c=>c.name===recoveryTarget&&ok(q,[c],s));
   if(c){pending=null;log(s,'patch-rondo-draw-recovered',{supporter:c.name});return new ResolvePromptAction(q.id,[c])}
  }
  if(connector&&z.kind==='treasure-fuel'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const e=q.cards.cards.filter(basic);
   if(e.length>Number(manual(s,p))&&ok(q,[e[0]],s)){pending=null;log(s,'patch-rondo-treasure-fuel',{});return new ResolvePromptAction(q.id,[e[0]])}
  }
  if(z.kind==='compress'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   let xs=[];for(const c of q.cards.cards.filter(basic)){if(xs.length>=z.n)break;if(ok(q,[...xs,c],s))xs.push(c)}
   if(ok(q,xs,s)){pending=null;log(s,'patch-rondo-compressed',{n:xs.length});return new ResolvePromptAction(q.id,xs)}
  }
  if(z.kind==='patch'&&q instanceof AttachEnergyPrompt&&q.cardList===p.discard){
   const c=q.cardList.cards.find(c=>basic(c)&&ok(q,[{to:slot(z.to),card:c}],s));
   if(c){pending=null;log(s,'patch-rondo-attached',{to:z.to});return new ResolvePromptAction(q.id,[{to:slot(z.to),card:c}])}
  }
  if(z.kind==='move'&&q instanceof MoveEnergyPrompt){
   const donor=p.bench[z.from];const c=donor?.energies?.cards.find(c=>basic(c)&&ok(q,[{from:slot(z.from),to:slot(z.to),card:c}],s));
   if(c){pending=null;log(s,'patch-rondo-moved',{from:z.from,to:z.to});return new ResolvePromptAction(q.id,[{from:slot(z.from),to:slot(z.to),card:c}])}
  }
 }
 function plan(s,p,{allowAttack=true,terminalOnly=false}={}){
  const o=s.players.find(x=>x.id!==p.id),stadium=st(s),rs=rows(p),os=rows(o);
  const target=mon(o.active);if(!target)return;
  const fairy=rs.some(r=>name(r.x)===CLEF&&!r.x.noAbilities)&&!['Silent Lab','Path to the Peak'].includes(stadium)&&!os.some(r=>['Garbodor','Galarian Weezing','Alolan Muk','Iron Thorns ex','Klefki'].includes(name(r.x)));
  const dragon=target.cardType?.includes(CardType.DRAGON),hood=tools(o.active).some(c=>c.name==='Stealthy Hood');
  const unknownTools=tools(o.active).some(c=>!['Stealthy Hood','Float Stone','Forest Seal Stone','Supereffective Glasses','Muscle Band','Choice Band','Air Balloon'].includes(c.name));
  const blocked=unknownTools||o.active.preventDamageNextTurn||o.active.noWeaknessNextTurn;
  const remaining=Number(target.hp)+(Number(o.active.hpBonus)||0)-(Number(o.active.damage)||0)+(Number(o.active.damageReductionNextTurn)||0);
  const total=rs.reduce((n,r)=>n+energies(r.x),0),bench=rs.length-1,obench=os.length-1,canAttack=s.turn>1;
  const getDamage=(r,added)=>damage({name:name(r.x),ownBench:bench,opBench:obench,totalPsychic:total+added,fairy,dragon,glasses:tools(r.x).some(c=>c.name==='Supereffective Glasses'),weaknessBlocked:hood});
  const attackName=r=>name(r.x)===CLEF?'Full Moon Rondo':'Max Geist';
  const core=rs.filter(r=>[CLEF,MAX].includes(name(r.x))&&(r.i===-1||safePivot(s,p,r.i))&&!r.x.cannotAttackNextTurn&&!r.x.cannotAttack);
  const ready=core.filter(r=>energies(r.x)>=attackCost(name(r.x),stadium));
  if(allowAttack&&committed!==null&&canAttack&&!blocked&&dragon&&fairy&&!hood){
   const r=ready.find(r=>r.i===committed);
   if(r&&getDamage(r,0)>=remaining){
    const a=r.i===-1?new AttackAction(id,attackName(r)):new RetreatAction(id,r.i);
    if(valid(s,a)){committed=-1;log(s,r.i===-1?'patch-rondo-attack':'patch-rondo-pivot',{attack:attackName(r)});return a}
   }
  }
  if(terminalOnly||p.cannotPlayItemCards)return;
  // Compressor + Seeker is a deterministic access chain, not draw luck.
  // Reserve existing legal draw/Arven options and require a thin hand.
  const support=s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const drawNames=["Lillie's Determination",'Iono'];
  if(connector&&support){
   if(recoveryTarget&&p.discard.cards.some(c=>c.name===recoveryTarget)&&get(p,'VS Seeker')){
    const a=play(s,p,get(p,'VS Seeker'),board,'recover-draw');if(a)return a
   }
   if(!recoveryTarget&&p.hand.cards.length<=6&&get(p,'VS Seeker')&&get(p,BC)&&
      !p.hand.cards.some(c=>drawNames.includes(c.name)||c.name==='Arven')&&
      !p.discard.cards.some(c=>drawNames.includes(c.name)||c.name==='Arven')){
    const a=play(s,p,get(p,BC),board,'draw-compress');if(a)return a
   }
  }
  const held=p.hand.cards.filter(basic).length,patches=count(p,PATCH),discard=p.discard.cards.filter(basic).length;
  const switches=count(p,SWITCH),compressor=!!get(p,BC);
  const donors=rs.filter(r=>r.i>=0&&psychic(r.x)&&![CLEF,MAX,V].includes(name(r.x)));
  const donor=donors.find(r=>energies(r.x)>0),blank=donors.find(r=>!energies(r.x));
  if(canAttack&&!blocked&&dragon&&fairy&&!hood&&!ready.some(r=>getDamage(r,0)>=remaining)){
   const plans=core.map(r=>{
    const f=funding({need:attackCost(name(r.x),stadium),current:energies(r.x),active:r.i<0,manual:manual(s,p),held,patches,discard,compressor,switches,donor:donor?1:0,benchDonor:!!blank});
    return f&&getDamage(r,f.patch+f.manual)>=remaining?{r,f}:null;
   }).filter(Boolean).sort((a,b)=>a.f.score-b.f.score||a.r.i-b.r.i);
   if(plans.length){
    const {r,f}=plans[0];committed=r.i;
    if(f.compress){const a=play(s,p,get(p,BC),board,'compress',{n:f.compress});if(a)return a}
    // Attach manually first if required, otherwise a partially completed
    // item route may leave only a manual attachment and be abandoned.
    if(f.manual){const a=play(s,p,p.hand.cards.find(c=>basic(c)&&!tried.has(c)),slot(r.i),'manual',{to:r.i});if(a)return a}
    if(f.patch){const dest=r.i>=0?r.i:blank?.i;if(dest!==undefined){const a=play(s,p,get(p,PATCH),board,'patch',{to:dest});if(a)return a}}
    if(f.move&&donor){const a=play(s,p,get(p,SWITCH),board,'move',{from:donor.i,to:r.i});if(a)return a}
   }
  }
  // Early investment into a repeatable attacker or evolving engine.
  if(s.turn<=6&&patches){
   const heldMax=p.hand.cards.some(c=>c.name===MAX);
   const reserve=rs.filter(r=>r.i>=0&&psychic(r.x)&&(name(r.x)===CLEF||name(r.x)===MAX||name(r.x)===V&&heldMax))
    .map(r=>({...r,need:Math.max(0,attackCost(name(r.x)===V?MAX:name(r.x),stadium)-energies(r.x))}))
    .filter(r=>r.need>0).sort((a,b)=>Number(name(b.x)===CLEF)-Number(name(a.x)===CLEF)||a.need-b.need);
   if(reserve.length){
    const r=reserve[0];
    if(discard){const a=play(s,p,get(p,PATCH),board,'patch',{to:r.i});if(a)return a}
    if(compressor){const a=play(s,p,get(p,BC),board,'compress',{n:Math.min(3,patches,r.need)});if(a)return a}
   }
  }
 }
 ai.decodeNextAction=s=>{
  const p=s.players.find(x=>x.id===id);if(!p)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;committed=null;recoveryTarget=null}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choose(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  const early=plan(s,p,{allowAttack:!deferAttack});if(early)return early;
  const a=old(s);
  // Never preempt productive setup for an early projected KO. At the
  // attack/pass boundary the opponent cannot respond before the attack.
  if(deferAttack&&committed!==null&&['AttackAction','PassTurnAction'].includes(a?.constructor?.name)){
   const finish=plan(s,p,{allowAttack:true,terminalOnly:true});if(finish)return finish
  }
  if(connector&&a?.constructor?.name==='PlayCardAction'&&p.hand.cards[a.handIndex]?.name==='Mysterious Treasure'&&
     !p.cannotPlayItemCards&&get(p,PATCH)&&!p.discard.cards.some(basic)&&p.hand.cards.filter(basic).length>Number(manual(s,p))&&
     rows(p).some(r=>r.i>=0&&psychic(r.x)&&[CLEF,MAX,V].includes(name(r.x)))){
   pending={kind:'treasure-fuel'};
  }
  return a;
 };
 return audit;
}
module.exports={funding,attackCost,damage,installPatchRondo};
