'use strict';
// Preserve an already paid first-turn Ho-Oh bank by converting the body into
// a real attacker. Actor-visible only. Do not spend Supporter on a speculative
// swap when no legal near-term attack is available.
const path=require('node:path'),native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.();
const V='Shadow Rider Calyrex V',MAX='Shadow Rider Calyrex VMAX',C="Lillie's Clefairy ex",H='Ho-Oh V';
const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function planConversion({turn,paid,damage,dragon,heldVMAX,oldEnough,manual,heldEnergy,valley,tax,otherReady,blocked}){
 if(turn<3||paid<2||blocked||otherReady)return [];
 const budget=paid+Number(manual&&heldEnergy);
 const out=[];
 if(dragon&&damage<190&&budget>=Math.max(1,2+tax-valley))out.push(C);
 if(oldEnough&&heldVMAX&&damage<280&&budget>=Math.max(1,3+tax-valley))out.push(V);
 return out;
}
function installPhoenixConvert(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state'),{GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils'),{CardType}=native('game/store/card/card-types');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 let turn=-1,pending=null,tried=new Set();
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}},ok=(q,a,s)=>{try{return q.validate(a,s)===true}catch{return false}};
 const log=(s,why,extra={})=>audit.push({turn:s.turn,why,...extra});
 const play=(s,p,name,plan)=>{const i=cards(p.hand).findIndex(c=>c.name===name);if(i<0||tried.has(name))return null;const a=new PlayCardAction(id,i,board);if(!valid(s,a))return null;tried.add(name);pending=plan;log(s,'conversion-play',{card:name,donor:plan.donor});return a;};
 function body(p){return [p.active,...p.bench].find(x=>pk(x)?.name===H&&energy(x)>=2);}
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;tried=new Set();}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q&&pending){
   if(pending.kind==='thorton'&&q instanceof ChoosePokemonPrompt){const b=body(p);if(b&&ok(q,[b],s)){log(s,'conversion-target',{energy:energy(b)});return new ResolvePromptAction(q.id,[b]);}}
   if(q instanceof ChooseCardsPrompt){
    const pool=cards(q.cards);
    if(pending.kind==='thorton'&&q.cards===p.discard){const c=pool.find(c=>c.name===pending.donor);if(c&&ok(q,[c],s)){log(s,'conversion-swap',{donor:c.name});pending=null;return new ResolvePromptAction(q.id,[c]);}}
    if(pending.kind==='vs'&&q.cards===p.discard){const c=pool.find(c=>c.name==='Thorton');if(c&&ok(q,[c],s)){log(s,'conversion-vs');pending=null;return new ResolvePromptAction(q.id,[c]);}}
    if(pending.kind==='compress'&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){const desired=[...(pending.needDonor?[pending.donor]:[]),...(pending.needThorton?['Thorton']:[])];const found=desired.map(n=>pool.find(c=>c.name===n)).filter(Boolean);if(found.length&&ok(q,found,s)){log(s,'conversion-compressed',{donor:found.some(c=>c.name===pending.donor),supporter:found.some(c=>c.name==='Thorton')});pending=null;return new ResolvePromptAction(q.id,found);}}
   }
  }
  if(q||s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(pending)pending=null;
  const b=body(p);if(!b||p.supporterTurn===s.turn||p.cannotPlaySupporterCards||turn>9)return old(s);
  const hh=cards(p.hand),dd=cards(p.discard),has=n=>hh.some(c=>c.name===n),discard=n=>dd.some(c=>c.name===n),stadium=StateUtils.getStadiumCard(s)?.name??'';
  const dragon=pk(o.active)?.cardType?.includes(CardType.DRAGON)??false;
  const valley=Number(stadium==='Dimension Valley'),tax=Number(stadium==='Wondrous Labyrinth Prism Star');
  const otherReady=[p.active,...p.bench].some(x=>x!==b&&((pk(x)?.name===MAX&&energy(x)>=3+tax-valley)||(dragon&&pk(x)?.name===C&&energy(x)>=2+tax-valley)));
  const blocked=['Wobbuffet','Galarian Weezing','Iron Thorns ex','Klefki'].includes(pk(o.active)?.name)||['Mimikyu','Suicune'].includes(pk(o.active)?.name);
  const targets=planConversion({turn,paid:energy(b),damage:b.damage??0,dragon,heldVMAX:has(MAX),oldEnough:b.pokemonPlayedTurn<s.turn,manual:p.energyPlayedTurn<s.turn,heldEnergy:has('Psychic Energy'),valley,tax,otherReady,blocked});
  for(const donor of targets){
   const canSupport=has('Thorton')||(has('VS Seeker')&&discard('Thorton'));
   if(discard(donor)&&has('Thorton')){const a=play(s,p,'Thorton',{kind:'thorton',donor});if(a)return a;}
   if(discard(donor)&&has('VS Seeker')&&discard('Thorton')&&!p.cannotPlayItemCards){const a=play(s,p,'VS Seeker',{kind:'vs',donor});if(a)return a;}
   if(!p.cannotPlayItemCards&&has('Battle Compressor')&&((!discard(donor)&&canSupport)||(!canSupport&&has('VS Seeker')))){
    const a=play(s,p,'Battle Compressor',{kind:'compress',donor,needDonor:!discard(donor),needThorton:!canSupport});if(a)return a;
   }
  }
  return old(s);
 };
 return audit;
}
module.exports={planConversion,installPhoenixConvert};
