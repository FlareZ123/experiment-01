'use strict';
const path=require('node:path');
const {apexMissing}=require('../2026-11/agent48-regidrago-tempo-v17.cjs');
const DRAGO=/^Regidrago V(?:STAR)?$/,THORNS='Iron Thorns ex';
const basic=/^(?:Basic )?(?:Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/;
const special=n=>!basic.test(n);
function thornsUnits(names){return names.reduce((s,n)=>s+(['Double Colorless Energy','Double Turbo Energy'].includes(n)?2:1),0);}
function chooseHammer({targets,stadium,ownPrizes,turn}){
 if(ownPrizes<=2||turn>12)return null;
 const candidates=[];
 for(const t of targets){
  for(const n of new Set(t.energies.filter(special))){
   const remaining=t.energies.filter((x,i)=>i!==t.energies.indexOf(n));
   let score=0,reason='';
   if(DRAGO.test(t.name)&&n==='Double Dragon Energy'){
    const before=apexMissing(t.energies.map(x=>x.replace(/^Basic /,'')),false),after=apexMissing(remaining.map(x=>x.replace(/^Basic /,'')),false);
    if(before<=1&&after>=2){
     const otherReady=targets.some(u=>u.index!==t.index&&DRAGO.test(u.name)&&apexMissing(u.energies.map(x=>x.replace(/^Basic /,'')),false)===0);
     score=(before===0?110:85)+(t.active?10:0)-(otherReady?25:0)-(stadium==='Temple of Sinnoh'?10:0);
     reason='dde-tempo';
    }
   }else if(t.name===THORNS&&['Double Colorless Energy','Double Turbo Energy'].includes(n)){
    if(thornsUnits(t.energies)>=2&&thornsUnits(remaining)<3){
     score=(thornsUnits(t.energies)>=3?95:70)+(t.active?10:0)-(stadium==='Temple of Sinnoh'?10:0);reason='thorns-tempo';
    }
   }
   if(score>=70)candidates.push({index:t.index,card:n,score,reason});
  }
 }
 return candidates.sort((a,b)=>b.score-a.score||a.index-b.index)[0]??null;
}
function installHammerLock(ai,seat){
 const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.();
 let turn=-1,tried=new Set(),pending=null;
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending){
    const target=[o.active,...o.bench][pending.index];
    if(q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_POKEMON_TO_DISCARD_CARDS&&target&&q.validate([target],s)){audit.push({turn:s.turn,why:'hammer-target',index:pending.index,name:pk(target)?.name});return new ResolvePromptAction(q.id,[target]);}
    if(q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&target&&(q.cards===target.energies||q.cards===target)){
     const c=cards(target.energies).find(c=>c.name===pending.card&&q.validate([c],s));
     if(c){audit.push({turn:s.turn,why:'hammer-exact-energy',card:c.fullName,index:pending.index});pending=null;return new ResolvePromptAction(q.id,[c]);}
    }
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();}pending=null;
  if(!p.cannotPlayItemCards){
   const h=cards(p.hand),hammer=h.find(c=>c.name==='Enhanced Hammer'&&!tried.has(c));
   if(hammer){
    const targets=[o.active,...o.bench].map((x,index)=>({index,active:index===0,name:pk(x)?.name,energies:cards(x.energies).map(c=>c.name)})).filter(x=>x.name);
    const plan=chooseHammer({targets,stadium:StateUtils.getStadiumCard(s)?.name??'',ownPrizes:p.getPrizeLeft?.()??0,turn:s.turn});
    if(plan){
     tried.add(hammer);const a=new PlayCardAction(id,h.indexOf(hammer),{player:PlayerType.ANY,slot:SlotType.BOARD,index:0});
     if(valid(s,a)){pending=plan;audit.push({turn:s.turn,why:'hammer-lock-play',plan});return a;}
    }
   }
  }
  return old(s);
 };
 return audit;
}
module.exports={chooseHammer,installHammerLock};
