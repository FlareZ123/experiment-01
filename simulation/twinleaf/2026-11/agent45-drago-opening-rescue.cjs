'use strict';
// Opt-in source pilot v4: convert a stalled opening into a real engine,
// and avoid gifting lone-Budew board-outs. No deck order or opponent hand
// access. Installed AFTER the existing v3 source pilot; old roots remain
// intact unless an explicitly scoped rescue has a native-legal alternative.
const path=require('node:path');
const V='Regidrago V',STAR='Regidrago VSTAR',SQUAWK='Squawkabilly ex',DEDE='Dedenne-GX',CROBAT='Crobat V';
const DRAW=[SQUAWK,DEDE,CROBAT];
const DONORS=new Set(['Dialga-GX','Dragapult ex','Noivern ex','Hisuian Goodra VSTAR','Mega Dragonite ex','Salamence ex','Kyurem','Koraidon ex']);
const name=x=>x?.getPokemonCard?.()?.name??'';
const cards=x=>x?.cards??[];
const occupied=x=>!!x?.getPokemonCard?.();
const all=p=>[p.active,...p.bench].filter(occupied);
const missingEngine=(boardNames,handNames)=>!boardNames.some(n=>n===V||n===STAR)||
  !boardNames.includes(STAR)&&!handNames.includes(STAR);
function canDraw({kind,turn,deckRemaining,handSize,boardNames,handNames,abilityLive}){
  if(!DRAW.includes(kind)||!abilityLive||deckRemaining<6||!missingEngine(boardNames,handNames))return false;
  if(kind===SQUAWK)return turn<=2&&handSize>=0;
  if(kind===DEDE)return handSize>=0;
  return handSize<=4; // Dark Asset draws at least two after benching.
}
function needsSurvivalBody({turn,boardCount,activeName,activeHP,oppClefairy}){
  if(boardCount!==1||turn>4)return false;
  const dragon=[V,STAR].includes(activeName);
  return activeHP<=80||oppClefairy&&dragon||turn<=2&&!dragon&&activeHP<=180;
}
const survivalPriority=n=>n===V?1000:n==='Latias ex'?500:n==='Wobbuffet'?400:n==='Marshadow'?350:n==='Budew'?300:
  DRAW.includes(n)?200:DONORS.has(n)?0:100;
const survivalOrder=(a,b)=>survivalPriority(b.name)-survivalPriority(a.name)||(b.hp??0)-(a.hp??0);
function chooseSurvivalBasic(hand){return hand.slice().sort(survivalOrder)[0];}
function shouldLaser({activeName,oldAction,oldAttack,legal,targetWall,benchDamageTarget}){
  return activeName===V&&legal&&(oldAction==='PassTurnAction'||oldAction==='AttackAction'&&oldAttack==='Celestial Roar')&&
    (!targetWall||benchDamageTarget);
}
// The native root validator can accept Squawk's root, then reject its
// deferred ShuffleDeckPrompt because the player's actual marker is spent.
function isSpentSquawk(p,a){return p?.usedSquawkAndSeizeThisTurn===true&&a?.constructor?.name==='UseAbilityAction'&&a.name==='Squawk and Seize';}
function installDragoOpeningRescue(ai,seat,audit=[],{version='v4'}={}){
  if(!['v4','v5','v6'].includes(version))throw Error('unknown Drago rescue version');
  const prefix='drago-'+version+'-';
  const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {UseAbilityAction,AttackAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {SuperType,Stage}=engine('game/store/card/card-types');
  const {StateUtils}=engine('game/store/state-utils');
  const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai);
  if(version==='v6'){
    const originalValid=ai.isValidAction.bind(ai);
    ai.isValidAction=function(s,a,...args){
      const p=s.players.find(x=>x.id===id);
      if(isSpentSquawk(p,a))return false;
      return originalValid(s,a,...args);
    };
    // Some generic tactics preselect an action before final validation.
    // Suppress only the demonstrably spent power, preserving other tactics.
    for(const tactic of ai.tactics??[]){
      if(typeof tactic.useTactic!=='function')continue;
      const use=tactic.useTactic.bind(tactic);
      tactic.useTactic=function(s,p,...args){
        const a=use(s,p,...args);
        if(p?.id===id&&isSpentSquawk(p,a)){audit.push({turn:s.turn,why:prefix+'spent-squawk-veto'});return undefined;}
        return a;
      };
    }
  }
  let turn=-1,attempted=new Set(),pending=null;
  const slot=(s,i=0)=>({player:PlayerType.BOTTOM_PLAYER,slot:s,index:i});
  const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true;}catch{return false;}};
  const get=(p,n)=>cards(p.hand).find(c=>c.name===n);
  const stage=x=>x?.getPokemonCard?.()?.stage;
  const free=p=>p.bench.findIndex(x=>!occupied(x)&&cards(x).length===0);
  const st=s=>StateUtils.getStadiumCard(s)?.name??'';
  const powerNamed=(x,n)=>(x?.getPokemonCard?.()?.powers??[]).some(a=>a.name===n);
  const toolCount=x=>Array.isArray(x?.tools)?x.tools.length:cards(x?.tools).length;
  function live(s,p,o,kind){
    const stadium=st(s);
    if(version==='v6'&&kind===SQUAWK&&p.usedSquawkAndSeizeThisTurn===true)return false;
    if(['Silent Lab','Path to the Peak'].includes(stadium)||kind===DEDE&&stadium==='Power Plant')return false;
    if([p.active,o.active].some(x=>['Iron Thorns ex','Klefki','Wobbuffet'].includes(name(x))))return false;
    if(name(o.active)==='Galarian Weezing')return false;
    if([...all(p),...all(o)].some(x=>name(x)==='Alolan Muk'||name(x)==='Garbodor'&&powerNamed(x,'Garbotoxin')&&toolCount(x)>0))return false;
    return true;
  }
  function context(s,p,o,kind,afterBench=false){
    return {kind,turn:s.turn,deckRemaining:cards(p.deck).length,
      handSize:cards(p.hand).length-Number(afterBench),boardNames:all(p).map(name),
      handNames:cards(p.hand).map(c=>c.name),abilityLive:live(s,p,o,kind)};
  }
  function playBasic(s,p,c,why,oldAction){
    const i=free(p);if(!c||i<0)return;
    const a=new PlayCardAction(id,p.hand.cards.indexOf(c),slot(SlotType.BENCH,i));
    if(!valid(s,a))return;
    if([DEDE,CROBAT].includes(c.name)&&why==='draw-bench')pending={kind:c.name,turn:s.turn};
    audit.push({turn:s.turn,why:prefix+why,card:c.fullName??c.name,replaces:oldAction?.constructor?.name??null});
    return a;
  }
  const wall=x=>x?.getPokemonCard?.()?.fullName==='Mimikyu PAL';
  function activeHP(x){return (x?.getPokemonCard?.()?.hp??0)-(x?.damage??0);}
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
    if(!p||!o)return old(s);
    if(turn!==s.turn){turn=s.turn;attempted=new Set();pending=null;}
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(q){
      if(pending&&pending.turn===s.turn&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY){
        const kind=pending.kind;pending=null;
        if(live(s,p,o,kind)&&q.validate(true,s)){audit.push({turn:s.turn,why:prefix+'confirm-draw',card:kind});return new ResolvePromptAction(q.id,true);}
      }
      return old(s);
    }
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
    pending=null;
    const a=old(s),typ=a?.constructor?.name,attack=version!=='v4'?(a?.name??a?.attackName??a?.attack?.name??a?.attack):(a?.attackName??a?.attack?.name??a?.attack);
    // The existing generic AI may bench Dedenne but decline its on-play
    // ability even when its hand cannot reach an evolution. Capture the
    // exact selected on-play root; do not activate an unrelated prompt.
    if(typ==='PlayCardAction'&&a.target?.slot===SlotType.BENCH){
      const c=p.hand.cards[a.handIndex];
      if(c&&[DEDE,CROBAT].includes(c.name)&&canDraw(context(s,p,o,c.name,true))){
        pending={kind:c.name,turn:s.turn};
        audit.push({turn:s.turn,why:prefix+'draw-root-selected',card:c.fullName??c.name});
      }
      return a;
    }
    if(!['PassTurnAction','AttackAction'].includes(typ))return a;
    // Don't override a funded Apex or any useful already selected attack.
    // Celestial Roar is an exception: an underdeveloped V can first draw,
    // find its evolution for next turn, or exploit a legal Laser now.
    if(typ==='AttackAction'&&!['Itchy Pollen','Celestial Roar'].includes(attack))return a;
    if(s.turn<=6&&missingEngine(all(p).map(name),cards(p.hand).map(c=>c.name))){
      const sq=all(p).find(x=>name(x)===SQUAWK);
      if(sq&&!attempted.has('squawk-power')&&canDraw(context(s,p,o,SQUAWK))){
        attempted.add('squawk-power');
        const t=sq===p.active?slot(SlotType.ACTIVE):slot(SlotType.BENCH,p.bench.indexOf(sq));
        const b=new UseAbilityAction(id,'Squawk and Seize',t);
        if(valid(s,b)){audit.push({turn:s.turn,why:prefix+'squawk-power',replaces:attack??typ});return b;}
      }
      for(const kind of DRAW){
        const c=get(p,kind);
        if(!c||attempted.has(kind)||kind===SQUAWK&&sq||!canDraw(context(s,p,o,kind,true)))continue;
        attempted.add(kind);
        const b=playBasic(s,p,c,'draw-bench',a);if(b)return b;
      }
    }
    if(needsSurvivalBody({turn:s.turn,boardCount:all(p).length,activeName:name(p.active),activeHP:activeHP(p.active),
      oppClefairy:all(o).some(x=>name(x)==="Lillie's Clefairy ex")})){
      const bs=cards(p.hand).filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
      for(const c of bs.slice().sort(survivalOrder)){
        const key='survive:'+c.name;if(attempted.has(key))continue;attempted.add(key);
        const b=playBasic(s,p,c,'survival-bench',a);if(b)return b;
      }
    }
    if(name(p.active)===V){
      const b=new AttackAction(id,'Dragon Laser');
      if(shouldLaser({activeName:V,oldAction:typ,oldAttack:attack,legal:valid(s,b),
        targetWall:wall(o.active)&&st(s)!=='Silent Lab',benchDamageTarget:o.bench.some(x=>occupied(x)&&!wall(x)&&activeHP(x)<=30)})){
        audit.push({turn:s.turn,why:prefix+'laser-instead-of-roar-or-pass',replaces:attack??typ});return b;
      }
    }
    return a;
  };
  return audit;
}
module.exports={installDragoOpeningRescue,missingEngine,canDraw,needsSurvivalBody,chooseSurvivalBasic,shouldLaser,isSpentSquawk};
