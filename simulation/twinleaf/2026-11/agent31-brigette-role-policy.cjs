'use strict';
const path=require('node:path');
const V='Shadow Rider Calyrex V',MAX='Shadow Rider Calyrex VMAX',C="Lillie's Clefairy ex",M='Mimikyu',L='Latias ex',U='Tapu Lele-GX',B='Brigette';
const pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name??'',cards=x=>x?.cards??[];
/** Public-state setup allocation: do not infer opposing list or hidden energy. */
function desiredBasics(x){
 if(x.turn<=1||x.turn>5||x.room<=0||x.supportUsed)return [];
 const order=[];
 // A public Thorns wall invalidates Rule Box engine until removed. Secure
 // the non-Rule Box attack/immunity axis, not three inactive abilities.
 if(x.thorns){
   if(x.mimikyu===0&&x.heldMimikyu===0&&x.knownMimikyu<2)order.push(M);
   if(x.mimikyu===0&&x.heldMimikyu===0&&x.knownMimikyu<1&&x.room>=2)order.push(M);
   if(!order.length)return [];
   return order.slice(0,x.room);
 }
 if(x.stall){
   if(x.core===0&&x.heldCore===0&&x.knownCore<4)return [V];
   return [];
 }
 const need=Math.max(0,2-x.core-x.heldCore),available=Math.max(0,4-x.knownCore);
 for(let i=0;i<Math.min(need,available);i++)order.push(V);
 if(x.dragon&&!x.clef&&!x.heldClef&&x.knownClef<2)order.push(C);
 if(!x.dragon&&x.ruleBoxThreat&&!x.mimikyu&&!x.heldMimikyu&&x.knownMimikyu<2)order.push(M);
 // A stranded starting Basic with no Float Stone can use Latias if live;
 // do not allocate to this liability solely to use a free slot.
 if(x.mobilityNeeded&&!x.latias&&!x.heldLatias&&x.knownLatias<1)order.push(L);
 return order.slice(0,Math.min(3,x.room));
}
/** Select actual physical cards from the authorized deck prompt. */
function chooseRoles(deck,roles,validate){
 const pool=deck.filter(c=>roles.includes(c.name)),wanted=[];
 for(const n of roles){const c=pool.find(c=>c.name===n&&!wanted.includes(c));if(c)wanted.push(c);}
 // A constrained search can fail to find any. Never substitute arbitrary
 // liabilities to satisfy a numerical target.
 for(let k=wanted.length;k>=0;k--){
   function rec(i,sel){if(sel.length===k)return validate(sel)?sel:undefined;for(let j=i;j<wanted.length;j++){const v=rec(j+1,[...sel,wanted[j]]);if(v!==undefined)return v;}}
   const v=rec(0,[]);if(v!==undefined)return v;
 }
}
function shouldSpendSupport(x,roles){
 if(!roles.length||x.supportUsed||x.turn<=1)return false;
 if(x.thorns)return roles.includes(M);
 if(x.stall)return x.core===0;
 if(x.core===0&&roles.includes(V))return true;
 if(x.itemLock&&roles.length>=1&&(roles.includes(V)||roles.includes(C)||roles.includes(M)))return true;
 if(x.heldDraw&&!x.fuel&&!x.heldMax)return false;
 if(roles.filter(n=>n===V).length>=2)return true;
 if(roles.length>=2&&(x.fuel||x.heldMax||!x.heldDraw))return true;
 if(x.core<=1&&roles.includes(V)&&(x.heldMax||!x.heldDraw))return true;
 return false;
}
function installBrigetteRoles(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ConfirmPrompt}=native('game/store/prompts/confirm-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {CardType}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {GameMessage}=native('game/game-message');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const rows=p=>[p.active,...p.bench].filter(pk),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},tgt=i=>({player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:i});
 const hand=(p,n)=>cards(p.hand).filter(c=>c.name===n);
 const known=(p,n)=>[...rows(p).flatMap(cards),...cards(p.hand),...cards(p.discard),...cards(p.lostzone)].filter(c=>c.name===n).length;
 const free=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(StateUtils.getStadiumCard(s)?.name==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length).map(x=>x.i);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const available=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const play=(s,p,c,target,why,extra={})=>{if(!c)return;const a=new PlayCardAction(id,cards(p.hand).indexOf(c),target);if(valid(s,a)){audit.push({turn:s.turn,why,card:c.name,...extra});return a;}};
 function view(s,p){
   const o=s.players.find(x=>x.id!==id),r=rows(p),e=rows(o),st=StateUtils.getStadiumCard(s)?.name??'';
   const count=n=>r.filter(x=>name(x)===n).length;
   const thorns=e.length>0&&e.every(x=>name(x)==='Iron Thorns ex');
   const stall=e.some(x=>name(x)==='Snorlax'&&pk(x)?.powers?.some(q=>q.name==='Block'))&&!e.some(x=>/ V(?:STAR|MAX)?$| ex$|-GX$/.test(name(x)));
   const mobilityNeeded=!['Silent Lab','Path to the Peak'].includes(st)&&!thorns&&pk(p.active)?.retreat?.length>0&&!p.active.energies?.cards?.length&&!p.active.tools?.some(c=>c.name==='Float Stone')&&[U,'Wobbuffet','Marshadow'].includes(name(p.active));
   return {turn:s.turn,room:free(s,p).length,supportUsed:!available(s,p),thorns,stall,dragon:e.some(x=>pk(x)?.cardType?.includes(CardType.DRAGON)),ruleBoxThreat:e.some(x=>/ V(?:STAR|MAX)?$| ex$|-GX$/.test(name(x))),core:count(V)+count(MAX),heldCore:hand(p,V).length,knownCore:known(p,V),clef:count(C),heldClef:hand(p,C).length,knownClef:known(p,C),mimikyu:count(M),heldMimikyu:hand(p,M).length,knownMimikyu:known(p,M),latias:count(L),heldLatias:hand(p,L).length,knownLatias:known(p,L),mobilityNeeded,itemLock:!!p.cannotPlayItemCards,heldMax:hand(p,MAX).length>0,fuel:hand(p,'Psychic Energy').length>0,heldDraw:hand(p,"Lillie's Determination").length+hand(p,'Iono').length>0};
 }
 let pending=null,turn=-1,attempted=false;
 for(const tactic of ai.tactics??[]){
   if(typeof tactic.useTactic!=='function')continue;
   const use=tactic.useTactic.bind(tactic);
   tactic.useTactic=function(s,p,...args){
     const a=use(s,p,...args);
     if(p?.id===id&&a?.constructor.name==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name===B)return;
     return a;
   };
 }
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id);if(!p)return old(s);
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
   if(q){
     if(pending==='wonder'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY)return new ResolvePromptAction(q.id,true);
     if(q instanceof ChooseCardsPrompt&&q.cards===p.deck){
       const validate=x=>{try{return q.validate(x,s)}catch{return false}};
       if(pending==='brigette'){
         // Supporter use is now spent, but the authorized search remains legal.
         const x={...view(s,p),supportUsed:false},roles=desiredBasics(x);
         const sel=chooseRoles(cards(q.cards),roles,validate);
         if(sel!==undefined){audit.push({turn:s.turn,why:'brigette-search',roles,selected:sel.map(c=>c.fullName)});return new ResolvePromptAction(q.id,sel);}
       }
       if(pending==='wonder'&&available(s,p)){
         const x=view(s,p),roles=desiredBasics(x),b=cards(q.cards).find(c=>c.name===B);
         if(b&&shouldSpendSupport(x,roles)&&validate([b])){audit.push({turn:s.turn,why:'wonder-to-brigette',roles});return new ResolvePromptAction(q.id,[b]);}
       }
     }
     return old(s);
   }
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
   if(turn!==s.turn){turn=s.turn;attempted=false;}
   pending=null;
   const x=view(s,p),f=free(s,p),roles=desiredBasics(x);
   // Deploy a held required core/wall before the Supporter, freeing the
   // search allocation to fill the missing roles instead of duplicating it.
   if(s.turn<=5&&f.length>0){
     const n=x.thorns&&x.mimikyu===0?M:!x.thorns&&!x.stall&&x.core<2?V:x.stall&&x.core===0?V:null;
     if(n&&hand(p,n).length){const a=play(s,p,hand(p,n)[0],tgt(f[0]),'brigette-prior-held-role');if(a)return a;}
   }
   if(!attempted&&shouldSpendSupport(x,roles)){
     const b=hand(p,B)[0];
     if(b){const a=play(s,p,b,board,'setup-support-play',{roles,context:x});if(a){pending='brigette';attempted=true;return a;}}
     const lele=hand(p,U)[0];
     // No Lele when it would consume the only required bench slot; never
     // assume a blocked ability will fetch a Supporter.
     const stadium=StateUtils.getStadiumCard(s)?.name??'',o=s.players.find(p=>p.id!==id);
     const lock=['Silent Lab','Path to the Peak'].includes(stadium)||['Iron Thorns ex','Galarian Weezing','Klefki'].includes(name(o.active))||rows(o).some(r=>pk(r)?.powers?.some(q=>q.name==='Garbotoxin')&&r.tools?.length);
     if(!b&&lele&&!lock&&f.length>=2&&roles.includes(V)&&x.core===0){const a=play(s,p,lele,tgt(f[0]),'wonder-for-core',{roles});if(a){pending='wonder';return a;}}
   }
   const a=old(s);
   if(a?.constructor.name==='PlayCardAction'){
     const n=cards(p.hand)[a.handIndex]?.name;
     if(n===U)pending='wonder';
     if(n===B)pending='brigette';
   }
   if(a?.constructor.name==='UseAbilityAction'&&a.name==='Wonder Tag')pending='wonder';
   return a;
 };
 return audit;
}
module.exports={desiredBasics,chooseRoles,shouldSpendSupport,installBrigetteRoles};
