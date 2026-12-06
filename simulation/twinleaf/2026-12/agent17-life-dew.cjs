'use strict';
// Recyclable one-prize reduction, not a damage-only effect. No hidden opponent cards.
function dewReason(x) {
 const {remaining,prizeValue}=x;
 if(!Number.isInteger(remaining)||remaining<1||!Number.isInteger(prizeValue)||prizeValue<1||!x.toolFree||!x.toolLive||x.ownImmediateFinish)return null;
 if(remaining===prizeValue)return 'deny-exact-closure';
 if(remaining<prizeValue||!x.threat||!x.committed)return null;
 const rest=remaining-prizeValue;
 if(prizeValue>=2&&Math.ceil((rest+1)/2)>Math.ceil(rest/2))return 'extend-two-prize-clock';
 if(prizeValue===1&&x.wall&&remaining<=3)return 'zero-prize-wall';
 return null;
}
function chooseRod(pool,valid,preferred=['Shadow Rider Calyrex VMAX','Shadow Rider Calyrex V',"Lillie's Clefairy ex",'Mimikyu']){
 const dew=pool.find(c=>c.name==='Life Dew');if(!dew)return null;
 const pk=pool.filter(c=>Array.isArray(c.attacks));
 const score=c=>{const i=preferred.indexOf(c.name);return i<0?100:i;};
 for(const c of pk.sort((a,b)=>score(a)-score(b)))if(valid([dew,c]))return [dew,c];
 return valid([dew])?[dew]:null;
}
function chooseArven(pool,valid,behind){
 const ts=['Life Dew','Forest Seal Stone','Float Stone','Stealthy Hood'].map(n=>pool.find(c=>c.name===n)).filter(Boolean);
 const is=[...(behind?['Counter Catcher']:[]),'Fog Crystal','Mysterious Treasure','Night Stretcher','Field Blower',"Lana's Fishing Rod",...(behind?[]:['Counter Catcher'])].map(n=>pool.find(c=>c.name===n)).filter(Boolean);
 for(const t of ts){for(const i of is)if(valid([t,i]))return [t,i];if(valid([t]))return [t];}
 for(const i of is)if(valid([i]))return [i];
 return null;
}
function installDewCore(ai,seat){
 const native=n=>require(require('node:path').resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name;
 const rows=p=>[p.active,...p.bench].filter(pk);
 const prizes=p=>p.getPrizeLeft?.()??p.prizes.filter(x=>x.cards?.length).length;
 const value=x=>/Pok. Doll|Robo Substitute/.test(name(x)||'')?0:/VMAX|^Mega .* ex$| & /.test(name(x)||'')?3:/(?: VSTAR| V|-GX| GX| ex|-EX)$/.test(name(x)||'')?2:1;
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
 const held=(p,n)=>cards(p.hand).find(c=>c.name===n),discarded=(p,n)=>cards(p.discard).some(c=>c.name===n);
 const attached=p=>rows(p).some(x=>toolCards(x).some(c=>c.name==='Life Dew'));
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const qvalid=(s,q,a)=>{try{return q.validate(a,s)===true}catch{return false}};
 let turn=-1,pending=null,attempted=new Set(),lastAttached=false,lastOppPrizes=null;
 const play=(s,p,n,target,why,extra={},continuation=null)=>{
  if(attempted.has(n))return null;const c=held(p,n);if(!c)return null;
  const a=new PlayCardAction(id,cards(p.hand).indexOf(c),target);
  attempted.add(n);if(!valid(s,a))return null;
  pending=continuation;audit.push({turn:s.turn,why,card:n,...extra});return a;
 };
 for(const tactic of ai.tactics??[]){
  if(tactic.constructor.name!=='AttachToolTactic')continue;
  const prior=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p){const a=prior(s,p);return a?.constructor.name==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name==='Life Dew'?undefined:a;};
 }
 function resolve(s,p,o,q){
  if(!(q instanceof ChooseCardsPrompt)||!pending)return null;
  const k=pending;let selected=null;
  if(k==='rod'&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_DECK)selected=chooseRod(cards(q.cards),a=>qvalid(s,q,a));
  else if(k==='arven'&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND)selected=chooseArven(cards(q.cards),a=>qvalid(s,q,a),prizes(p)>prizes(o));
  else return null;
  pending=null;
  if(selected){audit.push({turn:s.turn,why:'dew-'+k+'-settled',lifeDew:selected.some(c=>c.name==='Life Dew')});return new ResolvePromptAction(q.id,selected);}
  audit.push({turn:s.turn,why:'dew-'+k+'-fallback'});return null;
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const aNow=attached(p),op=prizes(o);
  if(lastAttached&&!aNow)audit.push({turn:s.turn,why:'dew-left-board',discard:discarded(p,'Life Dew'),opponentPrizeDelta:lastOppPrizes===null?0:lastOppPrizes-op});
  if(!lastAttached&&aNow)audit.push({turn:s.turn,why:'dew-attached-confirmed',remaining:op});
  lastAttached=aNow;lastOppPrizes=op;
  if(turn!==s.turn){turn=s.turn;pending=null;attempted=new Set();}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.turn<=1)return old(s);
  const a=old(s),committed=['AttackAction','PassTurnAction'].includes(a?.constructor?.name);if(!committed)return a;
  const stadium=StateUtils.getStadiumCard(s)?.name??'';
  const toolLive=stadium!=='Jamming Tower'&&!s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0)&&!toolCards(o.active).some(c=>c.name==='Tool Jammer');
  const threat=cards(o.active.energies).length>=2||rows(o).some(x=>/^Regidrago VSTAR$/.test(name(x)||'')&&cards(x.energies).length>=2);
  const v=value(p.active),reason=dewReason({remaining:op,prizeValue:v,toolFree:!!pk(p.active)&&!toolCards(p.active).length,toolLive:toolLive&&!p.cannotPlayToolCards,ownImmediateFinish:a?.constructor?.name==='AttackAction'&&prizes(p)<=value(o.active),threat,committed,wall:['Mimikyu','Wobbuffet'].includes(name(p.active))});
  if(reason&&held(p,'Life Dew')){const b=play(s,p,'Life Dew',active,reason,{remaining:op,prizeValue:v});if(b)return b;}
  if(!p.cannotPlayItemCards&&op<=4&&discarded(p,'Life Dew')&&cards(p.discard).some(c=>Array.isArray(c.attacks))&&held(p,"Lana's Fishing Rod")){
   const b=play(s,p,"Lana's Fishing Rod",board,'dew-recycle',{remaining:op},'rod');if(b)return b;
  }
  if(reason&&!attached(p)&&!held(p,'Life Dew')&&!discarded(p,'Life Dew')&&!cards(p.lostzone).some(c=>c.name==='Life Dew')&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards&&cards(p.deck).length>0){
   const b=play(s,p,'Arven',board,'dew-search',{remaining:op,prizeValue:v},'arven');if(b)return b;
  }
  return a;
 };
 return audit;
}
module.exports={dewReason,chooseRod,chooseArven,installDewCore};
