'use strict';
// Immediate terminal two-prize conversion, no opponent hidden information.
// Restricted to ordinary tool-free support targets whose HP is covered even
// after a conservative resistance allowance. Native legality still required.
const path=require('node:path');
const MAX='Shadow Rider Calyrex VMAX CRE';
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const rows=p=>[p.active,...p.bench].filter(pk);
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
const supportName=n=>['Dedenne-GX','Dedenne GX','Latias ex','Tapu Lele-GX','Tapu Lele GX','Fezandipiti ex'].includes(n);
function eligible({prizes,active,psychic,total,targetName,hp,damage=0,tools=0,activeTools=0,stadium}){
 return prizes>0&&prizes<=2&&active===MAX&&psychic>=3&&supportName(targetName)&&tools===0&&activeTools===0&&
   ['Silent Lab','Temple of Sinnoh','Dimension Valley','Sky Field',''].includes(stadium)&&
   hp>damage&&10+30*total-30>=hp-damage;
}
function installTerminalGust(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,orig=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 let turn=-1,pending=null;
 const attack=()=>new AttackAction(id,'Max Geist');
 function can(s,p,x){
   // FSS, Float Stone and Stealthy Hood do not reduce attack damage.
   const activeTools=toolCards(p.active).filter(c=>!['Forest Seal Stone','Float Stone','Stealthy Hood'].includes(c.name)).length;
   return eligible({prizes:p.getPrizeLeft?.()??99,active:full(p.active),psychic:nP(p.active),total:rows(p).reduce((a,r)=>a+nP(r),0),targetName:pk(x)?.name,hp:pk(x)?.hp??Infinity,damage:x.damage??0,tools:toolCards(x).length,activeTools,stadium:st(s)});
 }
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return orig(s);
   if(turn!==s.turn){turn=s.turn;pending=null;}
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
   if(q){
     if(pending&&!pending.selected&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.TOP_PLAYER&&q.slots.includes(SlotType.BENCH)){
       const x=o.bench[pending.index];
       if(full(x)===pending.name&&can(s,p,x)&&q.validate([x],s)){pending.selected=true;audit.push({turn:s.turn,why:'terminal-gust-target',name:full(x),index:pending.index});return new ResolvePromptAction(q.id,[x]);}
     }
     return orig(s);
   }
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return orig(s);
   if(!rows(o).some(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'')))return orig(s);
   // No need to risk a gust when the current active is already an eligible
   // final support. Native attack legality checked before every action.
   if(can(s,p,o.active)&&valid(s,attack())){
      audit.push({turn:s.turn,why:pending?'terminal-gust-attack':'terminal-support-attack',name:full(o.active)});
      pending=null;return attack();
   }
   if(pending){pending=null;return orig(s);}
   if(s.turn<=1||p.supporterTurn>=s.turn||p.cannotPlaySupporterCards||!valid(s,attack()))return orig(s);
   const boss=cards(p.hand).find(c=>c.name==="Boss's Orders");
   if(!boss)return orig(s);
   const index=o.bench.findIndex(x=>pk(x)&&can(s,p,x));
   if(index<0)return orig(s);
   const a=new PlayCardAction(id,p.hand.cards.indexOf(boss),board);
   if(valid(s,a)){pending={index,name:full(o.bench[index]),selected:false};audit.push({turn:s.turn,why:'terminal-boss',name:pending.name,index});return a;}
   return orig(s);
 };
 return audit;
}
module.exports={eligible,installTerminalGust};
