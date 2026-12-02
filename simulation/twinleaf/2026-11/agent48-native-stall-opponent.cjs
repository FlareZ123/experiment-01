'use strict';
/* Original rank-3/7 developmental opponent. Source-only decisions based on
 * own hand, public board/discard and counts; deck identities are inspected
 * exclusively inside an engine-authorized nonsecret search prompt.
 * Not a tournament-strength attestation. */
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=x=>x?.getPokemonCard?.();
const name=x=>pokemon(x)?.name;
const occupied=x=>!!pokemon(x);
const energy=x=>x?.energies?.cards??[];
const tools=x=>Array.isArray(x?.tools)?x.tools:(x?.tools?.cards??[]);
const hp=x=>Math.max(0,(pokemon(x)?.hp??0)-(x?.damage??0));
const SNOR='Snorlax',MIM='Mimikyu',WOB='Wobbuffet',GIR='Girafarig',BUN='Bunnelby';
const hasTool=(x,n)=>tools(x).some(c=>c.name===n);
const escapeTools=new Set(['Stealthy Hood','Float Stone','Forest Seal Stone']);
const denialTargets=new Set(['Guzma','Switch','Escape Rope','Switch Cart','Penny','Acerola','VS Seeker','Field Blower','Night Stretcher','Pokémon Ranger','Lusamine']);
const refillNames=new Set(["Lillie's Determination",'N','Iono']);
function trapScore({name,printing='',energyCount=0,hood=false,jammer=false,freeRetreat=false,stadium='',hp=100,damage=0,benchEnergy=0}) {
  if(hood&&!jammer)return -80;
  if(freeRetreat&&!jammer)return -30;
  // Trap a liability, not a fully-funded one-hit attacker. Future manual
  // attachment and Dimension Valley materially affect the expected trap.
  const dv=stadium==='Dimension Valley';
  if(name==='Shadow Rider Calyrex VMAX')return energyCount>=(dv?1:2)?-110:5;
  if(name==="Lillie's Clefairy ex")return energyCount>=(dv?0:1)?-85:10;
  if(name==='Shadow Rider Calyrex V')return energyCount>=(dv?1:2)?-50:35;
  if(name==='Mimikyu'&&/PAL/.test(printing))return energyCount>=(dv?0:1)?-50:45;
  if(name==='Gengar & Mimikyu-GX')return energyCount>=1?-70:30;
  if(name==='Latias ex')return energyCount>=2?-50:80;
  if(name==='Radiant Eternatus')return energyCount>=2?-20:125;
  if(name==='Dialga-GX')return energyCount>=2?-40:105;
  if(name==='Tapu Lele-GX')return energyCount>=1?-45:90;
  if(name==='Girafarig')return energyCount>=1?40:95;
  if(name==='Wobbuffet')return energyCount>0?5:95;
  if(name==='Mimikyu')return energyCount>0?15:80;
  return Math.max(-40,80-45*energyCount+Math.min(15,Math.max(0,hp-damage)/20)+Math.min(15,benchEnergy));
}
function refillGain({deck,hand,prizes,card}) {
  const draw=card==='N'||card==='Iono'?prizes:card==="Lillie's Determination"?(prizes===6?8:6):0;
  // Iono/N recycle all cards in hand except resolving supporter.
  return Math.max(0,hand-1)-draw;
}
function millChoice({ownDeck,opponentDeck,active,ownDiscard=0,canAttack=true}) {
  if(!canAttack)return null;
  if(active===BUN){
    if(opponentDeck<=1&&ownDeck>0)return 'Burrow';
    if(ownDiscard&&(ownDeck<=3||ownDeck<=opponentDeck+2))return 'Rototiller';
    if(ownDeck>opponentDeck+1)return 'Burrow';
  }
  return null;
}
function bestSelection(cards,score,validate,{min=0,max=1,positive=true}={}) {
  // Native validate enforces exact filters, combinations and blocked indices.
  // Never reuse a physical object. Rank at most 18 plausible candidates; the
  // mandatory-size fallback covers cards below the strategic cutoff.
  const ranked=[...new Set(cards)].map((c,i)=>({c,i,v:score(c)})).sort((a,b)=>b.v-a.v||a.i-b.i);
  const pool=ranked.slice(0,Math.max(18,min));
  let best=null,visited=0;
  const rec=(i,arr,v)=>{
    if(++visited>20000)return;
    if(arr.length>=min&&validate(arr.map(x=>x.c))&&(!best||v>best.v||(v===best.v&&arr.length<best.arr.length)))best={arr:arr.slice(),v};
    if(arr.length>=max||i>=pool.length)return;
    for(let j=i;j<pool.length;j++){
      if(positive&&pool[j].v<=0&&arr.length>=min)break;
      rec(j+1,[...arr,pool[j]],v+pool[j].v);
    }
  };rec(0,[],0);
  return best?.arr.map(x=>x.c);
}
function installStallOpponent(ai,seat,rank,deckIds){
  if(![3,7].includes(rank))throw Error('Stall source rank mismatch');
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction,UseAbilityAction,UseStadiumAction,PassTurnAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt,matchesPromptFilter}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {SelectPrompt}=engine('game/store/prompts/select-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {StateUtils}=engine('game/store/state-utils');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {SuperType,Stage,TrainerType,EnergyType}=engine('game/store/card/card-types');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  let turn=-1,pending=null,failed=new Set(),searches=0;
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const rows=p=>[{x:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i)}))].filter(r=>occupied(r.x));
  const other=(s,p)=>s.players.find(x=>x.id!==p.id);
  const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
  const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
  const count=(p,n)=>rows(p).filter(r=>name(r.x)===n).length;
  const have=(p,n)=>!!get(p,n)||count(p,n)>0;
  const free=p=>p.bench.findIndex(x=>!occupied(x)&&x.cards.length===0);
  const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
  const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
  const play=(p,c,t)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t??board);
  const canSupport=(s,p)=>s.turn>1&&p.supporterTurn===0&&!p.cannotPlaySupporterCards;
  const root=(s,p,n,why,t,plan)=>{const c=get(p,n);if(!c||failed.has(n+JSON.stringify(t??board)))return;
    const a=emit(s,play(p,c,t),why,{card:n,...(plan??{})});if(a){pending={card:n,...(plan??{})};return a;}failed.add(n+JSON.stringify(t??board));};
  const rem=p=>p.getPrizeLeft?.()??p.prizes.cards.filter(x=>x.cards?.length).length;
  const isBasic=c=>c?.superType===SuperType.POKEMON&&c.stage===Stage.BASIC;
  const inDeckList=n=>deckIds.some(c=>c.startsWith(n+' ')||c===n);
  const hasFreeRetreat=(s,o,x)=>hasTool(x,'Float Stone')||((pokemon(x)?.retreat??[]).length===0)||pokemon(x)?.stage===Stage.BASIC&&rows(o).some(r=>name(r.x)==='Latias ex');
  const trap=(s,p,x,host=p.active)=>trapScore({name:name(x),printing:pokemon(x)?.fullName,energyCount:energy(x).length,hood:hasTool(x,'Stealthy Hood'),jammer:hasTool(host,'Tool Jammer'),freeRetreat:hasFreeRetreat(s,other(s,p),x),stadium:stadium(s),hp:hp(x),benchEnergy:rows(other(s,p)).filter(r=>r.x!==x).reduce((a,r)=>a+energy(r.x).length,0)});
  // Block still prevents normal retreat even if the retreat cost is zero.
  // Only a live Hood exemption matters while Snorlax is the Active.
  const trapFor=(s,p,x,host)=>trapScore({name:name(x),printing:pokemon(x)?.fullName,energyCount:energy(x).length,hood:hasTool(x,'Stealthy Hood'),jammer:hasTool(host,'Tool Jammer'),freeRetreat:false,stadium:stadium(s),hp:hp(x),benchEnergy:0});
  const energyThreat=(s,p,x)=>energy(x).length===0?-1:(x===other(s,p).active?80:0)+(name(x)==='Shadow Rider Calyrex VMAX'?80:0)+(name(x)==="Lillie's Clefairy ex"?65:0)+(name(x)==='Mimikyu'?60:0)+Math.min(5,energy(x).length)*5;
  const cardLossValue=c=>c.name==='Stealthy Hood'?130:c.name==='Float Stone'?90:c.name==='Forest Seal Stone'?55:denialTargets.has(c.name)?110:refillNames.has(c.name)?85:c.superType===SuperType.ENERGY?20:5;
  function bestTrap(s,p,host){
    const opp=other(s,p);return opp.bench.map((x,i)=>({x,i,v:occupied(x)?trapFor(s,p,x,host):-Infinity})).filter(q=>q.v>=55).sort((a,b)=>b.v-a.v)[0];
  }
  function fabaScore(s,p){
    const o=other(s,p);
    if(rows(o).some(r=>hasTool(r.x,'Stealthy Hood')&&(r.x===o.active&&name(p.active)===SNOR||trapScore({name:name(r.x),printing:pokemon(r.x)?.fullName,energyCount:energy(r.x).length,stadium:stadium(s)})>=70)))return 150;
    if(stadium(s)==='Dimension Valley')return 110;
    if(rows(o).some(r=>hasTool(r.x,'Float Stone')))return 65;
    if(rows(o).some(r=>energy(r.x).some(c=>c.energyType===EnergyType.SPECIAL)))return 55;
    return 0;
  }
  function supporterScore(s,p,n){
    const o=other(s,p),d=p.deck.cards.length,od=o.deck.cards.length,h=p.hand.cards.length;
    const current=trapFor(s,p,o.active,p.active);
    const snorBench=p.bench.filter(x=>name(x)===SNOR);
    if(n==='Guzma'&&snorBench.length){
      const host=snorBench.sort((a,b)=>Number(hasTool(b,'Tool Jammer'))-Number(hasTool(a,'Tool Jammer')))[0],q=bestTrap(s,p,host);
      if(q&&(name(p.active)!==SNOR||q.v>=current+30))return 180+q.v/10;
    }
    if(n==='Faba')return fabaScore(s,p);
    if(n==='Team Flare Grunt'&&energy(o.active).length&&current<75)return 138;
    if(n==='Plumeria'&&h>=4&&rows(o).some(r=>energy(r.x).length)&&current<100)return 122;
    if(n==='Bellelba & Brycen-Man'&&d>3&&od<=3)return 500;
    if(n==="Team Rocket's Handiwork"&&od<=4&&d>1)return 220;
    if(n==='Bellelba & Brycen-Man'&&d>od+4&&od<=12)return 125;
    if(n==="Team Rocket's Handiwork"&&od<=9&&d>od+1)return 100;
    if(n==='Penny'&&name(p.active)!==SNOR&&hp(p.active)<=70&&snorBench.length)return 105;
    if(n==='Lusamine'){
      const ds=p.discard.cards.filter(c=>c.trainerType===TrainerType.SUPPORTER||c.trainerType===TrainerType.STADIUM);
      if(ds.length>=2&&ds.some(c=>c.name==='Lusamine')&&(d<=10||!p.hand.cards.some(c=>c.name==='Lusamine')&&h<5))return 116;
      if(ds.length>=2&&h<6&&ds.some(c=>denialTargets.has(c.name)||c.name==='Faba'||c.name==="Team Rocket's Handiwork"))return 85;
    }
    if(refillNames.has(n)){
      const gain=refillGain({deck:d,hand:h,prizes:rem(p),card:n});
      if(gain>0&&d<=8)return 145+gain;
      if(d>=12&&h<=4)return n==='N'&&o.hand.cards.length>=8?113:87;
    }
    if(n==='Arven'&&d>=7&&(count(p,SNOR)<1||!hasTool(p.active,'Tool Jammer')&&!get(p,'Tool Jammer')||h<5))return 86;
    if(n==='Teammates'&&d>=5&&h<=6)return 88;
    if(n==="Steven's Resolve"&&d>=7&&(h<=5||!have(p,SNOR)))return 75;
    if(n==='Eri'&&d>3&&o.hand.cards.length>=5)return 44;
    return 0;
  }
  function resourceScore(s,p,c){
    const n=c.name,o=other(s,p),copies=p.hand.cards.filter(x=>x.name===n).length;
    if(n===SNOR)return count(p,SNOR)===0?170:count(p,SNOR)===1?80:0;
    if(n===MIM)return count(p,MIM)===0?90:0;
    if(n===GIR)return count(p,GIR)===0?70:0;
    if(n===BUN&&rank===3)return count(p,BUN)===0?65:0;
    if(n==='Rotom V')return rank===3&&count(p,'Rotom V')===0&&p.hand.cards.length<=4?45:0;
    if(n==='Tool Jammer')return !get(p,n)&&!rows(p).some(r=>hasTool(r.x,n))?160:0;
    if(n==='Float Stone')return !get(p,n)&&!rows(p).some(r=>hasTool(r.x,n))?90:0;
    if(n==='Counter Catcher')return rem(p)>rem(o)&&name(p.active)===SNOR&&bestTrap(s,p,p.active)&&!get(p,n)?150:copies===0?70:0;
    if(n==='Nest Ball'||n==='Quick Ball')return !have(p,SNOR)&&free(p)>=0?155:copies===0&&count(p,SNOR)<2?65:0;
    if(n==='VS Seeker')return copies===0&&p.discard.cards.some(c=>supporterScore(s,p,c.name)>70)?140:copies<2?60:0;
    if(n==='Forest Seal Stone')return count(p,'Rotom V')>0&&!p.usedVSTAR&&!get(p,n)?100:0;
    if(n==='Capture Energy')return !get(p,n)&&count(p,SNOR)===0?130:copies===0?75:0;
    if(c.superType===SuperType.ENERGY)return copies===0?60:0;
    if(n==='Rescue Stretcher'||n==='Night Stretcher')return p.discard.cards.some(c=>c.name===SNOR)&&!get(p,n)?120:copies===0?55:0;
    if(n==='Field Blower'||n==='Megaton Blower')return rows(o).some(r=>tools(r.x).some(c=>escapeTools.has(c.name)))&&copies===0?120:copies===0?40:0;
    if(n==='Scoop Up Cyclone')return copies===0?75:0;
    if(c.trainerType===TrainerType.SUPPORTER)return copies===0?Math.max(30,supporterScore(s,p,n)):copies<2&&n==='Lusamine'?75:0;
    if(c.trainerType===TrainerType.STADIUM)return copies===0&&stadium(s)==='Dimension Valley'?70:0;
    return copies===0?12:0;
  }
  function choose(s,p,q){
    const o=other(s,p),src=pending?.card;
    const resolve=v=>new ResolvePromptAction(q.id,v);
    if(q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS&&q.cards===p.hand){
      const bs=p.hand.cards.filter(isBasic),first=[SNOR,MIM,WOB,GIR,BUN,'Regirock','Rotom V'].map(n=>bs.find(c=>c.name===n)).find(Boolean)??bs[0];
      if(first){const second=bs.find(c=>c!==first&&c.name===SNOR);const xs=second&&q.options.max>=2?[first,second]:[first];if(q.validate(xs,s))return resolve(xs);if(q.validate([first],s))return resolve([first]);}
    }
    if(q instanceof ChoosePokemonPrompt){
      if(q.options.min===1&&q.options.max===1&&q.playerType===PlayerType.TOP_PLAYER){
        const xs=[...(q.slots.includes(SlotType.ACTIVE)?[o.active]:[]),...(q.slots.includes(SlotType.BENCH)?o.bench:[])].filter(x=>occupied(x)&&q.validate([x],s));
        let best;
        if(['Guzma','Counter Catcher'].includes(src)||q.message===GameMessage.CHOOSE_POKEMON_TO_SWITCH){
          const host=src==='Guzma'?p.bench.find(x=>name(x)===SNOR&&hasTool(x,'Tool Jammer'))??p.bench.find(x=>name(x)===SNOR)??p.active:p.active;
          best=xs.sort((a,b)=>trapFor(s,p,b,host)-trapFor(s,p,a,host))[0];
        }else if(src==='Plumeria')best=xs.sort((a,b)=>energyThreat(s,p,b)-energyThreat(s,p,a))[0];
        else if(src==='Faba'||src==='Field Blower'||src==='Megaton Blower')best=xs.sort((a,b)=>Math.max(0,...tools(b).map(cardLossValue))-Math.max(0,...tools(a).map(cardLossValue)))[0];
        if(best){audit.push({turn:s.turn,why:'stall-opponent-target',card:src,target:name(best)});return resolve([best]);}
      }
      if(q.playerType===PlayerType.BOTTOM_PLAYER&&q.slots.includes(SlotType.BENCH)&&q.options.min===1&&q.options.max===1&&[GameMessage.CHOOSE_NEW_ACTIVE_POKEMON,GameMessage.CHOOSE_POKEMON_TO_SWITCH].includes(q.message)){
        const xs=p.bench.filter(x=>occupied(x)&&q.validate([x],s));
        const score=x=>name(x)===SNOR&&trapFor(s,p,o.active,x)>=55?180: name(x)===MIM&&/VMAX| ex$| V$/.test(pokemon(o.active)?.name??'')?145:name(x)===SNOR?105:name(x)===GIR&&energy(x).length&&o.discard.cards.some(c=>denialTargets.has(c.name))?95:name(x)===BUN&&energy(x).length&&p.deck.cards.length>o.deck.cards.length?90:name(x)===MIM?80:30;
        xs.sort((a,b)=>score(b)-score(a));if(xs.length)return resolve([xs[0]]);
      }
    }
    if(q instanceof SelectPrompt&&src==='Faba'&&q.message===GameMessage.DISCARD_STADIUM_OR_TOOL_OR_SPECIAL_ENERGY){
      const preferred=rows(o).some(r=>hasTool(r.x,'Stealthy Hood'))?GameMessage.CHOICE_TOOL:stadium(s)==='Dimension Valley'?GameMessage.CHOICE_STADIUM:GameMessage.CHOICE_TOOL;
      const i=q.values.indexOf(preferred);if(i>=0)return resolve(i);
    }
    if(q instanceof ConfirmPrompt&&src==='Bellelba & Brycen-Man'&&q.message===GameMessage.WANT_TO_DISCARD_CARDS)return resolve(false);
    if(!(q instanceof ChooseCardsPrompt)||q.options.isSecret)return;
    const all=q.cards.cards,eligible=all.filter((c,i)=>!q.options.blocked.includes(i)&&matchesPromptFilter(c,q.filter)),opts={min:q.options.min,max:Math.min(q.options.max,src==="Steven's Resolve"?3:src==='Arven'||src==='Lusamine'||src==='Plumeria'||src==='Get Lost'?2:1)};
    let score=null,positive=true;
    if(q.cards===p.deck&&[GameMessage.CHOOSE_CARD_TO_HAND,GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND,GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH,GameMessage.CHOOSE_CARD_TO_ATTACH].includes(q.message)){
      score=c=>resourceScore(s,p,c);
      if(src==='Capture Energy'||src==='Nest Ball'||src==='Quick Ball')score=c=>c.name===SNOR?180:c.name===MIM?90:c.name===GIR?70:c.name===BUN?60:10;
    }else if(q.cards===p.discard&&[GameMessage.CHOOSE_CARD_TO_HAND,GameMessage.CHOOSE_CARD_TO_DECK].includes(q.message)){
      score=c=>src==='Lusamine'&&c.name==='Lusamine'?500:src==='Rototiller'&&c.name==='Lusamine'?160:c.name==='SNOR'?150:src==='VS Seeker'?supporterScore(s,p,c.name):resourceScore(s,p,c);
      if(src==='Rototiller')score=c=>c.name==='Lusamine'?200:c.name==="Team Rocket's Handiwork"?175:resourceScore(s,p,c);
    }else if(src==='Get Lost'&&q.cards===o.discard&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
      score=c=>cardLossValue(c);positive=false;
    }else if(['Plumeria','Quick Ball'].includes(src)&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&all.every(c=>p.hand.cards.includes(c))){
      score=c=>p.hand.cards.filter(x=>x.name===c.name).length>=2?65:c.name==='Enhanced Hammer'&&!rows(o).some(r=>energy(r.x).some(e=>e.energyType===EnergyType.SPECIAL))?90:c.name==='Rotom V'&&count(p,'Rotom V')?70:c.name==='Arven'&&p.deck.cards.length<8?45:c.name==='Tool Jammer'||c.name==='Lusamine'||c.name===SNOR||c.name==='Guzma'||c.name==='Counter Catcher'?-60:10;positive=false;
    }else if(['Plumeria','Team Flare Grunt','Faba','Field Blower','Megaton Blower'].includes(src)&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&rows(o).some(r=>all.every(c=>r.x.cards.includes(c)||energy(r.x).includes(c)||tools(r.x).includes(c)))){
      score=c=>cardLossValue(c);positive=false;
    }
    if(score&&opts.max>=opts.min){
      const sel=bestSelection(eligible,score,x=>q.validate(x,s),{...opts,positive});
      if(sel){audit.push({turn:s.turn,why:'stall-opponent-selection',card:src,message:q.message,cards:sel.map(c=>c.name)});return resolve(sel);}
    }
  }
  function plan(s,p){
    const o=other(s,p),d=p.deck.cards.length,od=o.deck.cards.length,h=p.hand.cards.length,active=name(p.active);
    const snors=rows(p).filter(r=>name(r.x)===SNOR);
    // Exact guaranteed mill terminal, only when we survive the next draw.
    if(canSupport(s,p)&&od<=3&&d>3){const a=root(s,p,'Bellelba & Brycen-Man','stall-terminal-mill');if(a)return a;}
    if(free(p)>=0&&snors.length<2){
      const n=get(p,SNOR)?SNOR:snors.length===0&&get(p,MIM)&&count(p,MIM)===0?MIM:null;
      if(n){const a=root(s,p,n,'stall-deploy-lock',tgt(SlotType.BENCH,free(p)));if(a)return a;}
      if(!get(p,SNOR)&&searches<2&&d>5&&!p.cannotPlayItemCards){
        for(const n of ['Nest Ball','Quick Ball']){if(n==='Quick Ball'&&h<4)continue;const a=root(s,p,n,'stall-search-lock');if(a){searches++;return a;}}
      }
    }
    if(get(p,'Tool Jammer'))for(const r of snors.filter(r=>!tools(r.x).length)){
      const a=root(s,p,'Tool Jammer','stall-equip-jammer',r.t);if(a)return a;
    }
    if(get(p,'Float Stone'))for(const r of rows(p).filter(r=>name(r.x)!==SNOR&&!tools(r.x).length)){
      const a=root(s,p,'Float Stone','stall-pivot-tool',r.t);if(a)return a;
    }
    if(!p.usedVSTAR&&d>5&&h<=6){
      const host=rows(p).find(r=>name(r.x)==='Rotom V'&&hasTool(r.x,'Forest Seal Stone'));
      if(host){const a=emit(s,new UseAbilityAction(id,'Star Alchemy',host.t),'stall-star-alchemy');if(a){pending={card:'Star Alchemy'};return a;}}
      const f=rows(p).find(r=>name(r.x)==='Rotom V'&&!tools(r.x).length);
      if(f){const a=root(s,p,'Forest Seal Stone','stall-equip-alchemy',f.t);if(a)return a;}
    }
    if(active===SNOR&&rem(p)>rem(o)&&!p.cannotPlayItemCards){
      const q=bestTrap(s,p,p.active);
      if(q&&q.v>=trapFor(s,p,o.active,p.active)+25){
        const a=root(s,p,'Counter Catcher','stall-gust-trap',undefined,{target:q.i,score:q.v});if(a)return a;
      }
    }
    // Preserve a high-value lock. Retreat only when the replacement improves
    // the current matchup or gets Snorlax into an already favorable trap.
    if(p.retreatedTurn!==s.turn&&active!==SNOR){
      const i=p.bench.findIndex(x=>name(x)===SNOR&&trapFor(s,p,o.active,x)>=65);
      if(i>=0){const a=emit(s,new RetreatAction(id,i),'stall-pivot-to-block');if(a)return a;}
    }
    if(p.retreatedTurn!==s.turn&&active===SNOR&&trapFor(s,p,o.active,p.active)<20){
      const i=p.bench.findIndex(x=>name(x)===MIM&&/VMAX| ex$| V$/.test(name(o.active)??''));
      if(i>=0){const a=emit(s,new RetreatAction(id,i),'stall-pivot-to-safeguard');if(a)return a;}
    }
    if(!p.cannotPlayItemCards&&rows(o).some(r=>tools(r.x).some(c=>escapeTools.has(c.name)))){
      for(const n of ['Megaton Blower','Field Blower']){const a=root(s,p,n,'stall-remove-escape-tools');if(a)return a;}
    }
    if(!p.cannotPlayItemCards&&rows(o).some(r=>energy(r.x).some(c=>c.energyType===EnergyType.SPECIAL))){
      const a=root(s,p,'Enhanced Hammer','stall-deny-special');if(a)return a;
    }
    if(stadium(s)==='Dimension Valley')for(const n of ['Chaotic Swell','Temple of Sinnoh','Artazon','Tropical Beach',"Player's Ceremony"]){
      const a=root(s,p,n,'stall-replace-energy-discount');if(a)return a;
    }
    if(canSupport(s,p)){
      const candidates=p.hand.cards.filter(c=>c.trainerType===TrainerType.SUPPORTER&&c.name!=="Steven's Resolve").map(c=>({n:c.name,v:supporterScore(s,p,c.name)})).sort((a,b)=>b.v-a.v);
      const best=candidates[0]?.v??0;
      const recovery=p.discard.cards.filter(c=>c.trainerType===TrainerType.SUPPORTER&&c.name!=="Steven's Resolve").map(c=>({n:c.name,v:supporterScore(s,p,c.name)})).sort((a,b)=>b.v-a.v)[0];
      if(recovery&&recovery.v>Math.max(70,best+20)&&!p.cannotPlayItemCards){
        const a=root(s,p,'VS Seeker','stall-recover-supporter',undefined,{wanted:recovery.n});if(a)return a;
      }
      for(const {n,v} of candidates.filter(x=>x.v>0)){const a=root(s,p,n,'stall-play-supporter',undefined,{score:v});if(a)return a;}
    }
    // Do not feed resources into useless attacks. Fund Bunnelby/Girafarig
    // for the control endgame, or the active retreat when Capture Energy
    // can find the missing Snorlax.
    if(p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards){
      const es=p.hand.cards.filter(c=>c.superType===SuperType.ENERGY);
      const fund=rows(p).filter(r=>([BUN,GIR].includes(name(r.x))&&energy(r.x).length===0)||r.x===p.active&&active!==SNOR&&snors.length&&energy(r.x).length<(pokemon(r.x)?.retreat??[]).length);
      for(const r of fund)for(const e of es.sort((a,b)=>Number(b.name==='Capture Energy')-Number(a.name==='Capture Energy'))){
        const a=root(s,p,e.name,'stall-fund-utility',r.t);if(a)return a;
      }
      if(!snors.length&&free(p)>=0&&get(p,'Capture Energy')){const a=root(s,p,'Capture Energy','stall-capture-lock',tgt(SlotType.ACTIVE));if(a)return a;}
    }
    if(free(p)>=0&&d>6&&count(p,GIR)===0&&get(p,GIR)&&o.discard.cards.some(c=>denialTargets.has(c.name))){
      const a=root(s,p,GIR,'stall-deploy-recovery-denial',tgt(SlotType.BENCH,free(p)));if(a)return a;
    }
    if(free(p)>=0&&rank===3&&count(p,BUN)===0&&get(p,BUN)&&od<=15){
      const a=root(s,p,BUN,'stall-deploy-mill',tgt(SlotType.BENCH,free(p)));if(a)return a;
    }
    if(s.turn>=2&&active===GIR&&o.discard.cards.filter(c=>denialTargets.has(c.name)).length>=2){
      const a=emit(s,new AttackAction(id,'Get Lost'),'stall-deny-recovery');if(a){pending={card:'Get Lost'};return a;}
    }
    if(s.turn>=2&&active===BUN){
      const n=millChoice({ownDeck:d,opponentDeck:od,active,ownDiscard:p.discard.cards.length});
      if(n){const a=emit(s,new AttackAction(id,n),'stall-mill-or-recycle',{attack:n});if(a){pending={card:n};return a;}}
    }
    if(s.turn>=2&&active===MIM&&hp(o.active)<=70){
      const a=emit(s,new AttackAction(id,'Ghost Eye'),'stall-pick-off');if(a)return a;
    }
    if(canSupport(s,p)&&supporterScore(s,p,"Steven's Resolve")>0){
      const a=root(s,p,"Steven's Resolve",'stall-prepare-next-turn');if(a)return a;
    }
    if(d>=8&&h<=4&&!p.cannotPlayItemCards){const a=root(s,p,'Palace Book','stall-safe-draw');if(a)return a;}
    if(d>=8&&h<=4&&active==='Rotom V'){
      const a=emit(s,new UseAbilityAction(id,'Instant Charge',tgt(SlotType.ACTIVE)),'stall-safe-charge');if(a)return a;
    }
    if(d>=8&&h<=4&&/Tropical Beach|Player.s Ceremony/.test(stadium(s))){
      const a=emit(s,new UseStadiumAction(id),'stall-safe-stadium-draw');if(a)return a;
    }
    // Source policy does not blindly spend gusts, supporter recursion or
    // special energy in the generic fallback. A quiet pass is a real move
    // in the deckout race, not a missing policy response.
    const a=original(s);
    if(a instanceof PlayCardAction){
      const c=p.hand.cards[a.handIndex];
      if(c&&['Robo Substitute',"Lillie's Poké Doll",'Night Stretcher','Rescue Stretcher','Scoop Up Cyclone','Hisuian Heavy Ball',"Trainers' Mail"].includes(c.name)&&d>3&&valid(s,a)){
        pending={card:c.name};return a;
      }
    }
    if(a instanceof AttackAction&&active!==GIR&&active!==BUN&&valid(s,a)){pending={card:a.name};return a;}
    return new PassTurnAction(id);
  }
  ai.decodeNextAction=function(state){
    const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const q=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(q)return choose(state,p,q)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;failed=new Set();searches=0;}
    return plan(state,p)||original(state);
  };
  return audit;
}
module.exports={installStallOpponent,trapScore,refillGain,millChoice,bestSelection};
