'use strict';
/* V8 Fang native development pilot. Actor hand, public board and only
 * legitimately opened own search/discard prompts. Not a qualification bot. */
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const name=s=>pokemon(s)?.name??'';
const has=(xs,n)=>xs.some(x=>x?.name===n);
const BASIC='Alolan Rattata', RAT='Alolan Raticate', TRUB='Trubbish', GARB='Garbodor', BON='Brute Bonnet';
const GH='Guzma & Hala', TM='Technical Machine: Evolution', CAP='Ancient Booster Energy Capsule', FLOAT='Float Stone';
const IGN='Ignition Energy', TAE='Triple Acceleration Energy', CAPE='Capture Energy', JET='Jet Energy';
const TREE='Grand Tree', ART='Artazon', VALLEY='Dimension Valley';
const EVO=new Map([[BASIC,RAT],[TRUB,GARB],['Machop','Machoke'],['Poochyena','Mightyena']]);
const isFuel=c=>[IGN,TAE].includes(c?.name);
const tools=s=>Array.isArray(s.tools)?s.tools:(s.tools?.cards??[]);
const energies=s=>s.energies?.cards??[];
const occupied=s=>!!pokemon(s);
const ownBoard=p=>[p.active,...p.bench].filter(occupied);
const count=(p,n)=>ownBoard(p).filter(s=>name(s)===n).length;
const hand=(p,n)=>p.hand.cards.find(c=>c.name===n);
const held=(p,n)=>!!hand(p,n);
const free=p=>p.bench.findIndex(x=>!occupied(x)&&x.cards.length===0);
const stageCount=(p,b,e)=>count(p,b)+count(p,e);
const hasCapsule=s=>has(tools(s),CAP);
const poisonEngine=(p,stadium)=>ownBoard(p).some(s=>
  !s.noAbilities&&((name(s)===GARB&&!!stadium)||(name(s)===BON&&hasCapsule(s))));
function basicPriority(p,n,selected=[]){
  const rs=stageCount(p,BASIC,RAT)+selected.filter(c=>c.name===BASIC).length;
  const gs=stageCount(p,TRUB,GARB)+selected.filter(c=>c.name===TRUB).length;
  if(n===BASIC)return rs===0?100:rs===1?72:rs===2&&gs>0?18:-20;
  if(n===TRUB)return gs===0?90:gs===1?12:-20;
  if(n==='Machop')return stageCount(p,'Machop','Machoke')+selected.filter(c=>c.name===n).length===0?50:-20;
  if(n===BON)return !count(p,BON)&&!selected.some(c=>c.name===n)&&(held(p,CAP)||!gs)?58:-20;
  if(n==='Mimikyu')return !count(p,n)&&!selected.some(c=>c.name===n)?20:-20;
  if(n==='Poochyena')return !stageCount(p,'Poochyena','Mightyena')?8:-20;
  if(n==='Bunnelby'||n==='Girafarig')return 1;
  return -50;
}
function bestSet(pool,min,max,score,valid){
  let best=null,high=-Infinity;
  // Search prompts here require at most three cards. Keep physical copies.
  const sorted=pool.slice().sort((a,b)=>score(b)-score(a)).slice(0,30);
  function visit(i,sel,total){
    if(sel.length>=min&&valid(sel)&&total>high){best=sel.slice();high=total;}
    if(sel.length===max)return;
    for(let j=i;j<sorted.length;j++){const v=score(sorted[j]);visit(j+1,[...sel,sorted[j]],total+v);}
  }
  visit(0,[],0);return best;
}
function installFangPilot(ai,seat){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction,UseAbilityAction,UseStadiumAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {SelectOptionPrompt}=engine('game/store/prompts/select-option-prompt');
  const {Stage,SuperType,SpecialCondition}=engine('game/store/card/card-types');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const rows=p=>[{s:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((s,i)=>({s,t:tgt(SlotType.BENCH,i)}))].filter(x=>occupied(x.s));
  const other=(s,p)=>s.players.find(x=>x.id!==p.id);
  const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
  const poisoned=s=>s.specialConditions?.includes(SpecialCondition.POISONED);
  const action=(p,c,t=board)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false;}};
  let turn=-1,pending=null,failed=new Set(),searched=new Set(),poisonAttempts=new Set(),stadiumTried=false;
  const emit=(s,a,why,extra={})=>{if(!valid(s,a))return; audit.push({turn:s.turn,why,...extra});return a;};
  function play(s,p,n,why,t=board,ctx=null){
    const c=hand(p,n),key=n+':'+t.slot+':'+t.index;
    if(!c||failed.has(key))return;
    const a=emit(s,action(p,c,t),why,{card:n});
    if(a){pending=ctx;return a;}failed.add(key);
  }
  const ordinary=c=>c.superType===SuperType.ENERGY&&!isFuel(c);
  const fuel=s=>energies(s).reduce((sum,c)=>sum+(isFuel(c)&&name(s)===RAT?3:1),0);
  const attackPaid=(s,p)=>valid(s,new AttackAction(p.id,'Super Fang'));
  const evolutionScore=(p,x)=>{
    const n=name(x);
    if(n===BASIC)return count(p,RAT)===0?120:75;
    if(n===TRUB)return count(p,GARB)===0?115:25;
    if(n==='Machop')return count(p,'Machoke')===0?80:15;
    if(n==='Poochyena')return 20;
    return -100;
  };
  function discardValue(p,c){
    const n=c.name,k=p.hand.cards.filter(x=>x.name===n).length;
    if(isFuel(c))return k>1?12:-120;
    if(n===GH||n==='Tag Call')return k>1?100:10;
    if(n==='Mimikyu'&&count(p,n)>0)return 65;
    if(n===JET&&turn===2&&pending?.kind==='gh')return 22;
    if(n===BASIC||n===RAT)return k>2?30:-110;
    if(n===TRUB||n===GARB)return k>1||count(p,GARB)>0?65:-100;
    if(n===BON||n===CAP)return count(p,GARB)>0?35:-80;
    if(n===TM)return turn>2?70:k>1?20:-90;
    if(n==='Lillie'+String.fromCharCode(39)+'s Determination')return k>1?20:-70;
    if(n===TREE||n===ART||n===VALLEY)return k>1?70:-50;
    if(n==='Mightyena'||n==='Poochyena'||n==='Girafarig')return 80;
    if(n==='Gladion'||n==='Counter Catcher'||n==='Guzma')return 50;
    if(n==='Cynthia & Caitlin')return 60;
    if(c.superType===SuperType.ENERGY)return k>1?45:-50;
    if(c.superType===SuperType.POKEMON)return k>1?30:-35;
    return k>1?50:5;
  }
  const discardable=(p,exclude)=>p.hand.cards.filter(c=>c!==exclude).sort((a,b)=>discardValue(p,b)-discardValue(p,a));
  function needPokemon(p){
    if(stageCount(p,BASIC,RAT)===0&&!held(p,BASIC))return BASIC;
    if(!count(p,GARB)&&!count(p,BON)&&!count(p,TRUB)&&!held(p,TRUB))return TRUB;
    if(count(p,BASIC)&&!count(p,RAT)&&!held(p,RAT))return RAT;
    if(count(p,TRUB)&&!count(p,GARB)&&!held(p,GARB))return GARB;
    if(!poisonEngine(p,true)&&held(p,CAP)&&!count(p,BON)&&!held(p,BON))return BON;
    if(stageCount(p,BASIC,RAT)<2&&!held(p,BASIC))return BASIC;
    if(stageCount(p,'Machop','Machoke')===0&&!held(p,'Machop'))return 'Machop';
    if(count(p,'Machop')&&!count(p,'Machoke')&&!held(p,'Machoke'))return 'Machoke';
    if(count(p,BASIC)&&count(p,RAT)<2&&!held(p,RAT))return RAT;
  }
  function searchScore(s,p,c){
    const n=c.name;
    if(pending?.kind==='tag')return n===GH?(held(p,GH)?65:100):n==='Cynthia & Caitlin'?55:-100;
    if(pending?.kind==='gh'){
      if(n===ART)return s.turn<=2&&!held(p,ART)&&(!stageCount(p,TRUB,GARB)||stageCount(p,BASIC,RAT)+stageCount(p,TRUB,GARB)<3)?125:25;
      if(n===TREE)return !held(p,TREE)&&stadium(s)!==TREE?90:10;
      if(n===VALLEY)return !held(p,VALLEY)&&stadium(s)!==VALLEY?35:5;
      if(n===TM)return s.turn===2&&!held(p,TM)&&!has(tools(p.active),TM)?120:10;
      if(n===CAP)return !held(p,CAP)&&!ownBoard(p).some(hasCapsule)&&!count(p,GARB)?(count(p,BON)?112:70):5;
      if(n===FLOAT)return !held(p,FLOAT)&&!has(tools(p.active),FLOAT)&&name(p.active)!==RAT?95:30;
      if(n===CAPE)return s.turn===2&&!held(p,CAPE)&&(!energies(p.active).length||!stageCount(p,TRUB,GARB))?160:30;
      if(isFuel(c))return p.hand.cards.some(isFuel)?65:110;
      if(n===JET)return name(p.active)!==RAT?45:10;
      return 5;
    }
    const wanted=pending?.wanted??needPokemon(p);
    if(n===wanted)return 150;
    if(isFuel(c)&&!p.hand.cards.some(isFuel))return 130;
    if(n===CAP&&count(p,BON)&&!ownBoard(p).some(hasCapsule)&&!held(p,CAP))return 120;
    if(n===TREE&&!stadium(s)&&!held(p,TREE))return 100;
    if(n===RAT||n===BASIC)return 75;
    if(n===TRUB||n===GARB)return 70;
    if(isFuel(c))return 65;
    if(n===GH&&!held(p,GH))return 60;
    if(n==='Lillie'+String.fromCharCode(39)+'s Determination')return 55;
    if(n===FLOAT&&name(p.active)!==RAT)return 50;
    return 8;
  }
  function choose(s,p,q){
    if(q.playerId!==p.id)return;
    if(q instanceof SelectOptionPrompt&&pending?.kind==='gh'){
      const pay=discardable(p,null).slice(0,2);
      const opening=turn===2&&p.bench.some(x=>EVO.has(name(x)))&&!has(tools(p.active),TM)&&!held(p,TM);
      // A real first-turn evolution attack may justify sacrificing a spare
      // energy or draw Supporter, but never both unique core evolution pieces.
      const threshold=opening?-75:0;
      const option=pay.length===2&&pay.every(c=>discardValue(p,c)>=threshold)?1:0;
      if(q.validate(option,s))return new ResolvePromptAction(q.id,option);
    }
    if(q instanceof ChooseCardsPrompt&&!q.options.isSecret){
      const pool=q.cards.cards;
      if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
        const basics=pool.filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
        const start=['Bunnelby','Mimikyu','Girafarig','Poochyena',BASIC,TRUB,'Machop',BON].map(n=>basics.find(c=>c.name===n)).find(Boolean);
        if(start){let chosen=[start];for(const c of basics.filter(c=>c!==start).sort((a,b)=>basicPriority(p,b.name)-basicPriority(p,a.name))){
          if(chosen.length>=Math.min(5,q.options.max))break;
          if(basicPriority(p,c.name,chosen)>=40)chosen.push(c);
        }if(q.validate(chosen,s))return new ResolvePromptAction(q.id,chosen);}
      }
      if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&q.options.max<=3){
        const a=bestSet(pool,q.options.min,q.options.max,c=>discardValue(p,c),x=>q.validate(x,s));
        if(a)return new ResolvePromptAction(q.id,a);
      }
      if(q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
        let a=[];
        for(let i=0;i<Math.min(q.options.max,Math.max(0,p.bench.filter(x=>!occupied(x)&&!x.cards.length).length));i++){
          const c=pool.filter(c=>!a.includes(c)&&c.stage===Stage.BASIC&&basicPriority(p,c.name,a)>0&&q.validate([...a,c],s)).sort((x,y)=>basicPriority(p,y.name,a)-basicPriority(p,x.name,a))[0];
          if(!c)break;a.push(c);
        }
        if(q.validate(a,s)){audit.push({turn:s.turn,why:'fang-bench-search',selected:a.map(c=>c.name)});return new ResolvePromptAction(q.id,a);}
      }
      if(q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_EVOLVE){
        const a=pool.filter(c=>[...EVO.values()].includes(c.name)&&q.validate([c],s)).sort((a,b)=>searchScore(s,p,b)-searchScore(s,p,a))[0];
        if(a)return new ResolvePromptAction(q.id,[a]);
        if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
        if(q.options.allowCancel&&q.validate(null,s))return new ResolvePromptAction(q.id,null);
      }
      if(q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&q.options.max<=3){
        // Native validator knows exact card filters and mutually exclusive search classes.
        const eligible=pool.filter(c=>!q.options.blocked.includes(pool.indexOf(c)));
        const a=bestSet(eligible,q.options.min,q.options.max,c=>searchScore(s,p,c),x=>q.validate(x,s));
        if(a){audit.push({turn:s.turn,why:'fang-hand-search',source:pending?.kind??'generic',selected:a.map(c=>c.name)});return new ResolvePromptAction(q.id,a);}
      }
      if(q.cards===p.discard&&q.options.max<=3&&pending?.kind==='lana'){
        const a=bestSet(pool,q.options.min,q.options.max,c=>searchScore(s,p,c),x=>q.validate(x,s));
        if(a)return new ResolvePromptAction(q.id,a);
      }
    }
    if(q instanceof ChoosePokemonPrompt){
      if(q.playerType===PlayerType.BOTTOM_PLAYER&&q.message===GameMessage.CHOOSE_POKEMON_TO_EVOLVE){
        const pool=(q.slots.includes(SlotType.ACTIVE)?[p.active,...p.bench]:p.bench).filter(x=>occupied(x)&&EVO.has(name(x)));
        const a=bestSet(pool,q.options.min,q.options.max,x=>evolutionScore(p,x),x=>q.validate(x,s));
        if(a){audit.push({turn:s.turn,why:'fang-evolution-targets',selected:a.map(name)});return new ResolvePromptAction(q.id,a);}
      }
      if(q.playerType===PlayerType.BOTTOM_PLAYER&&q.slots.includes(SlotType.BENCH)&&[GameMessage.CHOOSE_NEW_ACTIVE_POKEMON,GameMessage.CHOOSE_POKEMON_TO_SWITCH].includes(q.message)){
        const rank=x=>name(x)===RAT?200+fuel(x):name(x)==='Mimikyu'?120:name(x)==='Mightyena'?100:name(x)===BASIC?70:10;
        const a=p.bench.filter(x=>occupied(x)&&q.validate([x],s)).sort((a,b)=>rank(b)-rank(a))[0];
        if(a)return new ResolvePromptAction(q.id,[a]);
      }
      if(q.playerType===PlayerType.TOP_PLAYER&&q.slots.includes(SlotType.BENCH)&&q.message===GameMessage.CHOOSE_POKEMON_TO_SWITCH){
        const o=other(s,p),rank=x=>(pokemon(x)?.hasRuleBox?.()?100:0)+((pokemon(x)?.name??'').includes('VMAX')?50:0)-(has(energies(x),'Mist Energy')?300:0);
        const a=o.bench.filter(x=>occupied(x)&&q.validate([x],s)).sort((a,b)=>rank(b)-rank(a))[0];if(a)return new ResolvePromptAction(q.id,[a]);
      }
    }
  }
  function plan(s,p){
    const o=other(s,p),st=stadium(s),active=name(p.active),rs=rows(p);
    const canSupport=s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
    const canAttach=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
    const liveRat=active===RAT&&s.turn>=2;
    // Finish now when the legal attack and poison state already exist.
    if(liveRat&&poisoned(o.active)&&attackPaid(s,p))return emit(s,new AttackAction(id,'Super Fang'),'fang-poisoned-finisher');
    // Build the primary and reserve evolution lines before exposing optional tech.
    if(free(p)>=0){
      const c=p.hand.cards.filter(c=>c.stage===Stage.BASIC&&basicPriority(p,c.name)>=40).sort((a,b)=>basicPriority(p,b.name)-basicPriority(p,a.name))[0];
      if(c){const a=play(s,p,c.name,'fang-bench-core',tgt(SlotType.BENCH,free(p)));if(a)return a;}
      if(!p.cannotPlayItemCards&&stageCount(p,BASIC,RAT)+stageCount(p,TRUB,GARB)<4){
        const a=play(s,p,'Buddy-Buddy Poffin','fang-poffin',board,{kind:'bench'});if(a)return a;
      }
    }
    if(s.turn>=3){
      const options=rs.filter(x=>EVO.has(name(x.s))&&held(p,EVO.get(name(x.s)))).sort((a,b)=>evolutionScore(p,b.s)-evolutionScore(p,a.s));
      for(const x of options){const a=play(s,p,EVO.get(name(x.s)),'fang-evolve',x.t);if(a)return a;}
    }
    // Stadium selection is conditional on the board, not the unseen deck.
    if(st!==ART&&s.turn<=2&&free(p)>=0&&(!stageCount(p,TRUB,GARB)||stageCount(p,BASIC,RAT)+stageCount(p,TRUB,GARB)<3)){const a=play(s,p,ART,'fang-artazon');if(a)return a;}
    if(s.turn>=3&&st!==TREE&&rs.some(x=>EVO.has(name(x.s))&&x.s.pokemonPlayedTurn<s.turn&&!held(p,EVO.get(name(x.s))))){const a=play(s,p,TREE,'fang-grand-tree');if(a)return a;}
    if(!st&&!(canSupport&&held(p,GH)&&s.turn===2))for(const n of [ART,TREE,VALLEY]){const a=play(s,p,n,'fang-stadium');if(a)return a;}
    if(!stadiumTried&&((st===ART&&free(p)>=0&&stageCount(p,BASIC,RAT)+stageCount(p,TRUB,GARB)<4)||(st===TREE&&s.turn>=3&&rs.some(x=>EVO.has(name(x.s))&&x.s.pokemonPlayedTurn<s.turn)))){
      stadiumTried=true;const a=emit(s,new UseStadiumAction(id),'fang-stadium-ability',{stadium:st});if(a){pending={kind:'stadium'};return a;}
    }
    if(!p.cannotPlayItemCards&&!held(p,GH)&&!searched.has('tag')){
      searched.add('tag');const a=play(s,p,'Tag Call','fang-tag-call',board,{kind:'tag'});if(a)return a;
    }
    const needGH=s.turn===2&&!has(tools(p.active),TM)&&!held(p,TM)||
      !st||(!p.hand.cards.some(isFuel)&&!attackPaid(s,p))||
      (count(p,BON)&&!ownBoard(p).some(hasCapsule)&&!held(p,CAP)&&!count(p,GARB));
    if(canSupport&&needGH){
      const a=play(s,p,GH,'fang-guzma-hala',board,{kind:'gh'});if(a)return a;
    }
    if(!p.cannotPlayItemCards){
      const wanted=needPokemon(p),ub=hand(p,'Ultra Ball');
      if(wanted&&ub&&!searched.has(wanted)&&discardable(p,ub).slice(0,2).filter(c=>discardValue(p,c)>=0).length>=2){
        searched.add(wanted);const a=play(s,p,'Ultra Ball','fang-targeted-ultra-ball',board,{kind:'ultra',wanted});if(a)return a;
      }
    }
    for(const x of rs.filter(x=>name(x.s)===BON&&!tools(x.s).length)){const a=play(s,p,CAP,'fang-capsule',x.t);if(a)return a;}
    // First attacking turn: get the entire evolution package if TM can act.
    if(s.turn===2&&p.bench.some(x=>EVO.has(name(x)))){
      if(!tools(p.active).length){const a=play(s,p,TM,'fang-first-turn-tm',tgt(SlotType.ACTIVE));if(a)return a;}
      if(has(tools(p.active),TM)){
        if(canAttach&&!energies(p.active).length){
          for(const n of [CAPE,'Psychic Energy','Blend Energy GRPD',JET,IGN]){
            const a=play(s,p,n,'fang-tm-attachment',tgt(SlotType.ACTIVE));if(a)return a;
          }
        }
        const a=emit(s,new AttackAction(id,'Evolution'),'fang-first-turn-evolution');if(a)return a;
      }
    }
    // If Rat is not active, spend a real retreat route only with a ready
    // attacker or held one-attachment fuel and a prospective poison source.
    const ratBench=p.bench.findIndex(x=>name(x)===RAT&&(fuel(x)>=3||p.hand.cards.some(isFuel)&&canAttach));
    if(active!==RAT&&ratBench>=0&&s.turn>=2&&poisonEngine(p,st)){
      if(!tools(p.active).length){const a=play(s,p,FLOAT,'fang-float-to-attacker',tgt(SlotType.ACTIVE));if(a)return a;}
      if(p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,ratBench),'fang-pivot-to-rat');if(a)return a;}
      if(canSupport&&o.bench.some(occupied)){const a=play(s,p,'Guzma','fang-gust-and-pivot',board,{kind:'guzma'});if(a)return a;}
    }
    if(liveRat&&poisonEngine(p,st)){
      if(canAttach&&!attackPaid(s,p)){
        for(const n of [TAE,IGN]){const a=play(s,p,n,'fang-one-attachment-fuel',tgt(SlotType.ACTIVE));if(a)return a;}
      }
      if(attackPaid(s,p)){
        if(!poisoned(o.active))for(const x of rs.filter(x=>name(x.s)===GARB&&st||name(x.s)===BON&&hasCapsule(x.s))){
          if(poisonAttempts.has(x.s))continue;poisonAttempts.add(x.s);
          const power=name(x.s)===GARB?'Poisonous Puddle':'Toxic Powder';
          const a=emit(s,new UseAbilityAction(id,power,x.t),'fang-poison-target',{power});if(a)return a;
        }
        if(poisoned(o.active))return emit(s,new AttackAction(id,'Super Fang'),'fang-poisoned-finisher');
      }
    }
    if(canSupport){
      if(p.discard.cards.some(c=>[BASIC,RAT,TRUB,GARB].includes(c.name))&&stageCount(p,BASIC,RAT)<2){
        const a=play(s,p,"Lana's Aid",'fang-recover-lines',board,{kind:'lana'});if(a)return a;
      }
      if(needPokemon(p)||!p.hand.cards.some(isFuel)){
        const a=play(s,p,'Teammates','fang-teammates',board,{kind:'teammates',wanted:needPokemon(p)});if(a)return a;
      }
      if(p.hand.cards.length<=5||!count(p,RAT)||!poisonEngine(p,st)){
        const a=play(s,p,"Lillie's Determination",'fang-refill');if(a)return a;
      }
    }
    // Prepare persistent retreat/fallback energy without burning a one-shot
    // fuel when poison is unavailable. Prefer Capture on the opening Basic.
    if(canAttach&&s.turn<=4&&!energies(p.active).length&&active!==RAT){
      for(const n of [CAPE,'Psychic Energy','Blend Energy GRPD',JET]){
        const a=play(s,p,n,'fang-persistent-pivot-energy',tgt(SlotType.ACTIVE));if(a)return a;
      }
    }
  }
  ai.decodeNextAction=function(state){
    const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const q=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(q)return choose(state,p,q)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;failed=new Set();searched=new Set();poisonAttempts=new Set();stadiumTried=false;}
    const planned=plan(state,p);if(planned)return planned;
    const a=original(state);
    // Do not fill the last setup slot with an unrelated Basic merely because
    // generic tactics can play it. Reserve that slot for a missing engine.
    if(a instanceof PlayCardAction&&free(p)>=0&&p.bench.filter(x=>!occupied(x)).length===1){
      const c=p.hand.cards[a.handIndex];
      if(c?.superType===SuperType.POKEMON&&c.stage===Stage.BASIC&&basicPriority(p,c.name)<40&&(!count(p,GARB)&&!count(p,TRUB)||stageCount(p,BASIC,RAT)<2)){
        const {PassTurnAction}=engine('game/store/actions/game-actions');
        const atk=valid(state,new AttackAction(id,'Ghost Eye'))?new AttackAction(id,'Ghost Eye'):null;
        return atk||new PassTurnAction(id);
      }
    }
    return a;
  };
  return audit;
}
module.exports={installFangPilot,bestSet,basicPriority,poisonEngine};
