'use strict';
/* Thorns v3: build a second attacker rather than concede to a wall.
 * Root decisions use own hand/discard and public field/counts only. The
 * actual search prompt is the only location inspecting revealed deck cards.
 * Layered over v2's gust, movement, mill and draw-conservation pilot. */
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {installThornsPilot:installV2,power}=require('./agent48-native-thorns-pilot-v2.cjs');
const pokemon=s=>s?.getPokemonCard?.();
const isThorns=s=>pokemon(s)?.name==='Iron Thorns ex';
const wall=s=>pokemon(s)?.fullName==='Mimikyu PAL';
const energy=s=>s?.energies?.cards??[];
const hp=s=>Math.max(0,(pokemon(s)?.hp??0)-(s?.damage??0));
function discardScore(c,hand){
  if(['Iron Thorns ex','Capture Energy','Speed Lightning Energy','Double Colorless Energy','Guzma','VS Seeker','Lusamine','Team Flare Grunt','Plumeria','Guzma & Hala','Cynthia & Caitlin',"Lillie's Determination","Team Rocket's Handiwork",'Bellelba & Brycen-Man','Tag Call','Camping Gear','Nest Ball','Heavy Ball'].includes(c.name))return -100;
  if(['Enhanced Hammer','Handheld Fan','Team Skull Grunt','Sidney','Eri','Spiky Energy'].includes(c.name))return 20;
  if(['Echoing Horn','Target Whistle','Captivating Poké Puff','Tool Jammer'].includes(c.name))return 5;
  return hand.filter(x=>x.name===c.name).length>=2?10:0;
}
function installThornsPilot(ai,seat){
  const audit=installV2(ai,seat);
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {SelectOptionPrompt}=engine('game/store/prompts/select-option-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {ChooseEnergyPrompt}=engine('game/store/prompts/choose-energy-prompt');
  const {StateUtils}=engine('game/store/state-utils');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {SuperType,TrainerType}=engine('game/store/card/card-types');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202;
  let turn=-1,pending=null,failed=new Set();
  const other=(state,p)=>state.players.find(x=>x.id!==p.id);
  const stadium=state=>StateUtils.getStadiumCard(state)?.name??'';
  const has=(p,n)=>p.hand.cards.some(c=>c.name===n);
  const count=(p,n)=>p.hand.cards.filter(c=>c.name===n).length;
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const action=(p,c,t=board)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const valid=(state,a)=>{try{return ai.isValidAction(state,a)}catch{return false}};
  const playable=(state,p,n,t=board,kind=n)=>{
    const c=p.hand.cards.find(c=>c.name===n);if(!c||failed.has(n))return;
    const a=action(p,c,t);if(!valid(state,a)){failed.add(n);return;}
    pending={kind,card:n};audit.push({turn:state.turn,why:'v3-'+kind,card:n});return a;
  };
  const fodder=(p,exclude)=>p.hand.cards.filter(c=>c!==exclude&&discardScore(c,p.hand)>0).sort((a,b)=>discardScore(b,p.hand)-discardScore(a,p.hand));
  const open=p=>p.bench.some(s=>!pokemon(s)&&s.cards.length===0);
  const ready=(s,state)=>power(energy(s),stadium(state)).ready;
  const backup=p=>p.bench.filter(isThorns);
  const gustTargets=opp=>opp.bench.filter(s=>pokemon(s)&&!wall(s));
  const neededWallEnergy=state=>stadium(state)==='Dimension Valley'?1:stadium(state).startsWith('Wondrous Labyrinth')?3:2;
  const supportAvailable=(state,p)=>state.turn>1&&p.supporterTurn<state.turn&&!p.cannotPlaySupporterCards;
  const stadiumPriority=(state,p,n)=>{
    if(n.startsWith('Wondrous Labyrinth'))return 100;
    if(n==='Tropical Beach'||n==="Player's Ceremony")return p.hand.cards.length<5?70:35;
    if(n.startsWith('Thunder Mountain'))return backup(p).some(s=>power(energy(s),n).ready)?80:30;
    return 0;
  };
  const recoverPriority=(state,p,n)=>{
    const opp=other(state,p);
    if(gustTargets(opp).length&&backup(p).some(s=>ready(s,state))&&n==='Guzma')return 200;
    if(energy(opp.active).length&&n==='Team Flare Grunt')return 160;
    if(energy(opp.active).length&&n==='Plumeria'&&fodder(p,null).length>=2)return 150;
    if(!backup(p).length&&n==="Lillie's Determination")return 140;
    if(!backup(p).length&&n==='Guzma & Hala'&&!has(p,'Capture Energy'))return 130;
    if(!gustTargets(opp).length&&["Team Rocket's Handiwork","Bellelba & Brycen-Man"].includes(n))return 120;
    return n==='Lusamine'?95:n==='Guzma'?80:n==='Plumeria'?65:30;
  };
  function choose(state,p,prompt){
    if(!pending)return;
    const k=pending.kind;
    if(prompt instanceof SelectOptionPrompt&&prompt.message===GameMessage.CHOOSE_OPTION){
      const card=p.hand.cards.find(c=>c.name===pending.card);
      if(k==='hala'){
        // A Stadium-only search is allowed when Capture Energy is already
        // held or the actual discard cost would destroy the recovery line.
        const chooseAll=fodder(p,card).length>=2&&!has(p,'Capture Energy')&&!backup(p).length;
        return new ResolvePromptAction(prompt.id,chooseAll?1:0);
      }
      if(k==='caitlin')return new ResolvePromptAction(prompt.id,fodder(p,card).length&&p.deck.cards.length>4?1:0);
    }
    if(prompt instanceof ChooseCardsPrompt){
      if(prompt.cards===p.hand&&prompt.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&['hala','caitlin','deny'].includes(k)){
        const exclude=p.hand.cards.find(c=>c.name===pending.card);
        const choice=fodder(p,exclude).slice(0,prompt.options.min);
        if(prompt.validate(choice,state))return new ResolvePromptAction(prompt.id,choice);
      }
      if(prompt.cards===p.discard&&prompt.message===GameMessage.CHOOSE_CARD_TO_HAND&&['caitlin','recover'].includes(k)){
        const opts=p.discard.cards.filter(c=>prompt.validate([c],state));
        opts.sort((a,b)=>recoverPriority(state,p,b.name)-recoverPriority(state,p,a.name));
        if(opts.length){pending=null;return new ResolvePromptAction(prompt.id,[opts[0]]);}
      }
      if(prompt.cards===p.deck){
        const cards=prompt.cards.cards;
        const chooseFirst=(list,chosen=[])=>list.find(c=>!chosen.includes(c)&&prompt.validate([...chosen,c],state));
        let out=null;
        if(k==='tag'){
          const opts=cards.filter(c=>['Guzma & Hala','Cynthia & Caitlin','Bellelba & Brycen-Man'].includes(c.name));
          const score=c=>(c.name==='Cynthia & Caitlin'?80:c.name==='Guzma & Hala'?75:10)-count(p,c.name)*100;
          opts.sort((a,b)=>score(b)-score(a));out=[];
          for(const c of opts)if(out.length<prompt.options.max&&prompt.validate([...out,c],state))out.push(c);
        }else if(k==='hala'){
          const opts=cards.filter(c=>c.trainerType===TrainerType.STADIUM&&c.name!==stadium(state)).sort((a,b)=>stadiumPriority(state,p,b.name)-stadiumPriority(state,p,a.name));
          out=[];const st=chooseFirst(opts);if(st)out.push(st);
          if(prompt.options.max>=3){
            const en=chooseFirst(cards.filter(c=>c.name==='Capture Energy').concat(cards.filter(c=>c.name==='Speed Lightning Energy'),cards.filter(c=>c.name==='Double Colorless Energy')),out);
            if(en)out.push(en);
            const tool=chooseFirst(cards.filter(c=>c.trainerType===TrainerType.TOOL),out);if(tool)out.push(tool);
          }
        }else if(k==='capture'||k==='ball'){
          const c=chooseFirst(cards.filter(c=>c.name==='Iron Thorns ex'));out=c?[c]:[];
        }else if(k==='camp'){
          const names=!backup(p).length?['Iron Thorns ex','Capture Energy','Nest Ball','Heavy Ball',"Lillie's Determination",'Guzma & Hala']:['Guzma','VS Seeker','Speed Lightning Energy','Double Colorless Energy'];
          const c=chooseFirst(names.flatMap(n=>cards.filter(c=>c.name===n)));out=c?[c]:null;
        }
        if(out&&prompt.validate(out,state)){
          audit.push({turn:state.turn,why:'v3-search-'+k,cards:out.map(c=>c.name)});
          pending=null;return new ResolvePromptAction(prompt.id,out);
        }
      }
    }
    // Plumeria's target and Energy are public. Prefer the Active wall,
    // where removing one attachment interrupts its actual clock.
    if(k==='deny'&&prompt instanceof ChoosePokemonPrompt&&prompt.playerType===PlayerType.TOP_PLAYER&&prompt.validate([other(state,p).active],state))
      return new ResolvePromptAction(prompt.id,[other(state,p).active]);
    if(k==='deny'&&prompt instanceof ChooseEnergyPrompt){
      const opts=energy(other(state,p).active);
      for(const c of opts)if(prompt.validate([c],state)){pending=null;return new ResolvePromptAction(prompt.id,[c]);}
    }
  }
  ai.decodeNextAction=function(state){
    const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const prompt=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(prompt)return choose(state,p,prompt)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;failed=new Set();}
    else if(pending)pending=null;
    const opp=other(state,p);
    if(!isThorns(p.active)||!wall(opp?.active))return original(state);
    const targets=gustTargets(opp), benches=backup(p), st=stadium(state);
    if(targets.length&&benches.some(s=>ready(s,state))&&(has(p,'Guzma')||has(p,'VS Seeker')&&p.discard.cards.some(c=>c.name==='Guzma')))return original(state);
    // Bench the only available backup Basic without exposing it through
    // an unnecessary discard or delaying for a generic score.
    if(open(p)&&has(p,'Iron Thorns ex')&&!benches.length){
      const i=p.bench.findIndex(s=>!pokemon(s)&&s.cards.length===0);
      const a=playable(state,p,'Iron Thorns ex',target(SlotType.BENCH,i),'deploy-backup');if(a)return a;
    }
    // A replacement Stadium denies the one-Psychic attack and may
    // restore Capture Energy through Temple. Do not inspect future draws.
    if(st==='Dimension Valley'||st==='Temple of Sinnoh'){
      const opts=p.hand.cards.filter(c=>c.trainerType===TrainerType.STADIUM&&c.name!==st).sort((a,b)=>stadiumPriority(state,p,b.name)-stadiumPriority(state,p,a.name));
      for(const c of opts){const a=playable(state,p,c.name,board,'replace-stadium');if(a)return a;}
    }
    if(!benches.length&&open(p)&&targets.length){
      if(p.energyPlayedTurn<state.turn&&!p.cannotPlayEnergyCards&&st!=='Temple of Sinnoh'){
        const a=playable(state,p,'Capture Energy',target(SlotType.ACTIVE),'capture');if(a)return a;
      }
      if(!p.cannotPlayItemCards&&state.turn>=1){
        for(const n of ['Nest Ball','Heavy Ball']){const a=playable(state,p,n,board,'ball');if(a)return a;}
      }
    }
    if(!p.cannotPlayItemCards&&state.turn>=1&&targets.length&&!benches.length&&!has(p,'Cynthia & Caitlin')){
      const a=playable(state,p,'Tag Call',board,'tag');if(a)return a;
    }
    if(supportAvailable(state,p)){
      const n=energy(opp.active).length, need=neededWallEnergy(state), lethal=hp(p.active)<=70;
      if(n>0&&(n>=need||lethal)){
        const a=playable(state,p,'Team Flare Grunt',board,'deny');if(a)return a;
        if(fodder(p,p.hand.cards.find(c=>c.name==='Plumeria')).length>=2){
          const a=playable(state,p,'Plumeria',board,'deny');if(a)return a;
        }
        if(!p.cannotPlayItemCards&&p.discard.cards.some(c=>c.name==='Team Flare Grunt')&&!has(p,'Team Flare Grunt')){
          const a=playable(state,p,'VS Seeker',board,'recover');if(a)return a;
        }
      }
      if(targets.length&&!benches.length&&p.deck.cards.length>8){
        if(!has(p,'Capture Energy')&&fodder(p,p.hand.cards.find(c=>c.name==='Guzma & Hala')).length>=2){
          const a=playable(state,p,'Guzma & Hala',board,'hala');if(a)return a;
        }
        for(const n of ["Lillie's Determination",'N','Cynthia & Caitlin']){
          if(n==='Cynthia & Caitlin'&&!fodder(p,p.hand.cards.find(c=>c.name===n)).length)continue;
          const a=playable(state,p,n,board,n==='Cynthia & Caitlin'?'caitlin':'draw');if(a)return a;
        }
        if(!p.cannotPlayItemCards&&p.discard.cards.some(c=>["Lillie's Determination",'Cynthia & Caitlin','Guzma & Hala'].includes(c.name))){
          const a=playable(state,p,'VS Seeker',board,'recover');if(a)return a;
        }
      }
    }
    if(targets.length&&!benches.length&&!p.cannotPlayItemCards&&!has(p,'Capture Energy')&&!has(p,'Iron Thorns ex')&&p.deck.cards.length>1){
      // Camping Gear ends the turn. Use it only after the above
      // legal non-turn-ending recovery and denial actions are exhausted.
      const a=playable(state,p,'Camping Gear',board,'camp');if(a)return a;
    }
    return original(state);
  };
  return audit;
}
module.exports={installThornsPilot,discardScore};
