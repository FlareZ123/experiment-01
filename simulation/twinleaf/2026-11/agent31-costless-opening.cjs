'use strict';
// Exact-price, actor-visible early setup: direct-to-Bench Items do not
// trigger hand-entry abilities. Keep the existing policy for other actions.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE', MAX='Shadow Rider Calyrex VMAX CRE',
 WALL='Mimikyu PAL', CLEF="Lillie's Clefairy ex JTG";
const pokemon=x=>x?.getPokemonCard?.(), full=x=>pokemon(x)?.fullName;
const cards=x=>x?.cards??[], rows=p=>[p.active,...p.bench].filter(pokemon);
const count=(xs,n)=>xs.filter(x=>x===n).length;
function targetPlan({turn,board,enemy,held,free,missed=[]}){
 if(turn<1||turn>6||free<1||!board.length)return [];
 const pureThorns=enemy.length>0&&enemy.every(n=>n==='Iron Thorns ex TWM');
 const has=n=>board.includes(n)||held.includes(n)||missed.includes(n);
 if(pureThorns)return has(WALL)?[]:[WALL];
 const engine=count(board,V)+count(board,MAX), heldV=count(held,V);
 let room=Math.max(0,free-heldV);
 // At least one real host is mandatory; otherwise preserve a spare Bench
 // slot for a hand-entry support or mobility Basic. One held V is a host
 // route, not a reason to burn a second connector with only one free slot.
 const out=[];
 if(engine+heldV===0&&room>0&&!missed.includes(V)){out.push(V);room--;}
 if(turn<=4&&engine+heldV+count(out,V)<2&&room>=2&&!missed.includes(V)){
  out.push(V);room--;
 }
 // The immediate anti-Dragon threat is Clefairy, not a generic draw Basic.
 // Reserve a slot; never direct-bench Tapu Lele to fake Wonder Tag.
 if(enemy.some(n=>/^Regidrago V/.test(n??''))&&engine+heldV+count(out,V)>0&&room>=2&&!has(CLEF))out.push(CLEF);
 if(!out.length&&board.length===1&&heldV===0&&!has(WALL)&&room>0&&missed.includes(V))out.push(WALL);
 return out;
}
function chooseTargets(order,authorized,limit,validate){
 const result=[];
 for(const name of order){
  if(result.length>=limit)break;
  const c=authorized.find(c=>c.fullName===name&&!result.includes(c)&&validate([...result,c]));
  if(c)result.push(c);
 }
 return validate(result)?result:null;
}
function installCostlessOpening(ai,seat){
 const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
 const boardTarget={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 let pending=null,turn=-1,missed=[];
 const plan=(s,p)=>targetPlan({turn:s.turn,board:rows(p).map(full),
   enemy:rows(s.players.find(x=>x.id!==id)).map(full),held:cards(p.hand).map(c=>c.fullName),
   free:p.bench.filter(x=>!pokemon(x)&&cards(x).length===0).length,missed});
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return original(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&pending.turn===s.turn&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
    const wanted=pending.wanted,source=pending.source;
    pending=null;
    const max=Math.min(source==='Battle VIP Pass'?2:1,q.options.max??1);
    const chosen=chooseTargets(wanted,cards(q.cards),max,a=>q.validate(a,s));
    if(chosen){
     // Only mark a miss when the authorized prompt truly offered no
     // remaining valid card of that name. A one-target Nest is not a miss
     // on the unselected second target.
     for(const n of wanted.slice(0,max))if(!chosen.some(c=>c.fullName===n)&&!cards(q.cards).some(c=>c.fullName===n&&q.validate([c],s)))missed.push(n);
     audit.push({turn:s.turn,why:'costless-opening-settle',source,wanted,selected:chosen.map(c=>c.fullName)});
     return new ResolvePromptAction(q.id,chosen);
    }
   }
   return original(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
  if(turn!==s.turn){turn=s.turn;missed=[];}
  pending=null;
  if(!p.cannotPlayItemCards&&cards(p.deck).length>3){
   const wanted=plan(s,p);
   if(wanted.length){
    // VIP expires at the end of the first own turn. Prefer it when held.
    for(const n of [...(s.turn<=2?['Battle VIP Pass']:[]),'Nest Ball']){
     const c=cards(p.hand).find(c=>c.name===n);if(!c)continue;
     const a=new PlayCardAction(id,cards(p.hand).indexOf(c),boardTarget);
     let valid=false;try{valid=ai.isValidAction(s,a)}catch{}
     if(valid){pending={turn:s.turn,source:n,wanted};audit.push({turn:s.turn,why:'costless-opening-play',source:n,wanted});return a;}
    }
   }
  }
  return original(s);
 };
 return audit;
}
module.exports={targetPlan,chooseTargets,installCostlessOpening};
