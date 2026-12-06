'use strict';
// A non-Energy tempo package, with no free sacrifice of a prize.
// Same legal public state for all opposing decks; no hidden zone inspection.
const path=require('node:path');
const {damage}=require('./agent45-rondo-breakpoint.cjs');
const {prizes}=require('./agent10-rank31-source-pilot.cjs');
const DU='Duskull PRE',DC='Dusclops PRE',DN='Dusknoir PRE',MAX='Shadow Rider Calyrex VMAX CRE',V='Shadow Rider Calyrex V CRE',CLEF="Lillie's Clefairy ex JTG";
const WALL='Mimikyu PAL';
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const hp=x=>Math.max(0,Number(pk(x)?.hp??0)+Number(x?.hpBonus??0)-Number(x?.damage??0));
function chooseCursedBlast({ownBoard,ownPrizes,oppPrizes,bombs,targets,attack}){
 if(ownBoard<=1||oppPrizes<=1)return null;
 const plans=[];
 for(const b of bombs)for(const t of targets){
  if(t.protected||t.hp<=0)continue;
  const direct=t.hp<=b.budget;
  const terminal=direct&&(targets.length===1||t.prizes>=ownPrizes);
  const existingKO=t.active&&attack?.ready&&attack.current>=t.hp;
  if(terminal){plans.push({from:b.key,to:t.key,reason:'terminal',score:1000+t.prizes,budget:b.budget,hp:t.hp});continue;}
  if(existingKO)continue;
  if(direct&&t.prizes>=2){plans.push({from:b.key,to:t.key,reason:'positive-prize-trade',score:100+t.prizes,budget:b.budget,hp:t.hp});continue;}
  if(direct&&t.active&&oppPrizes>=3&&['Budew','Chimecho'].includes(t.name)){
   plans.push({from:b.key,to:t.key,reason:'remove-locker',score:70,budget:b.budget,hp:t.hp});continue;
  }
  if(direct&&t.active&&oppPrizes>=3&&t.print===WALL&&attack?.ready&&attack.ruleBox){
   plans.push({from:b.key,to:t.key,reason:'remove-wall',score:75,budget:b.budget,hp:t.hp});continue;
  }
  if(!direct&&t.active&&attack?.ready&&attack.target===t.key&&t.prizes>=2&&attack.after?.[b.key]+b.budget>=t.hp&&attack.current<t.hp){
   plans.push({from:b.key,to:t.key,reason:'combined-ko',score:90+t.prizes,budget:b.budget,hp:t.hp,afterAttack:attack.after[b.key]});
  }
 }
 return plans.sort((a,b)=>b.score-a.score||a.budget-b.budget||a.hp-b.hp)[0]??null;
}
function projectedAfterBomb(x,b){
 return damage({...x,bench:Math.max(0,x.bench-1),fieldEnergy:Math.max(0,x.fieldEnergy-b.psychic)});
}
function optionalSearchAllowed({maxCount,fieldEnergy,heldEnergy,fundedAttacker,openBench}){
 // A single VMAX and one attached energy is not a solved engine.
 return maxCount>=1&&fieldEnergy>=4&&heldEnergy>=1&&fundedAttacker&&openBench>=2;
}
function installCursedBridge(ai,seat,{stage2=false,engineFirst=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const loc=(p,x)=>x===p.active?{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0}:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:p.bench.indexOf(x)};
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
 const protectedByHood=x=>toolCards(x).some(c=>c.name==='Stealthy Hood');
 const safeTools=new Set(['Stealthy Hood','Float Stone','Forest Seal Stone','Air Balloon','Supereffective Glasses','Choice Band','Choice Belt','Muscle Band']);
 const safeStadium=new Set(['','Sky Field','Dimension Valley','Temple of Sinnoh']);
 const spaces=(s,p)=>p.bench.filter((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
 let turn=-1,pending=null,failed=new Set(),finish=null;
 const emit=(s,a,key,why,extra={},next=null)=>{if(failed.has(key))return null;failed.add(key);if(!valid(s,a))return null;pending=next;audit.push({turn:s.turn,why,...extra});return a;};
 const play=(s,p,c,x,why,next=null)=>c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),x?loc(p,x):board),c.fullName+':'+JSON.stringify(x?loc(p,x):board),why,{card:c.fullName,target:x?full(x):undefined},next);
 function attackView(s,p,o,bombs){
  const n=full(p.active),attack=n===MAX?'Max Geist':n===CLEF?'Full Moon Rondo':null;
  if(!attack||!valid(s,new AttackAction(id,attack)))return null;
  const target=o.active,base={ready:true,ruleBox:true,attack,target:-1,current:0,after:{}};
  if(full(target)===WALL)return base;
  if(!/^Regidrago V(?:STAR)?$/.test(pk(target)?.name??'')||!safeStadium.has(st(s))||target.preventDamageNextTurn||p.active.attackDamageReductionNextTurn||p.active.damageReductionOnAttack||toolCards(target).some(c=>!safeTools.has(c.name))||toolCards(p.active).some(c=>!safeTools.has(c.name))||[...rows(p),...rows(o)].some(y=>pk(y)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(y).length>0)))return {...base,ready:false};
  const x={attacker:n,bench:p.bench.filter(pk).length+o.bench.filter(pk).length,fieldEnergy:rows(p).reduce((a,y)=>a+energy(y),0),fairy:rows(p).some(x=>full(x)===CLEF),hood:protectedByHood(target),glasses:toolCards(p.active).some(c=>c.name==='Supereffective Glasses'),noWeakness:!!target.noWeaknessNextTurn,reduction:Math.max(0,Number(target.damageReductionNextTurn)||0)};
  return {...base,current:damage(x),after:Object.fromEntries(bombs.map(b=>[b.key,projectedAfterBomb(x,b)]))};
 }
 function resolve(s,p,o,q){
  if(pending?.kind==='bomb'&&q instanceof ChoosePokemonPrompt){
   const g=pending;pending=null;
   const t=g.to===-1?o.active:o.bench[g.to];
   if(t&&full(t)===g.target&&q.validate([t],s)){audit.push({turn:s.turn,why:'curse-target',target:full(t),reason:g.reason,hp:hp(t)});if(g.reason==='combined-ko')finish={target:full(t)};return new ResolvePromptAction(q.id,[t]);}
  }
  if(pending?.kind==='search'&&q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&(q.cards===p.deck||q.cards===p.discard)){
   const g=pending;pending=null;
   const c=cards(q.cards).find(c=>c.fullName===g.wanted&&q.validate([c],s));
   if(c){audit.push({turn:s.turn,why:'curse-search-result',wanted:g.wanted,item:g.item});return new ResolvePromptAction(q.id,[c]);}
   if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
  }
 }
 // The generic tactic does not get to award the opponent a gratuitous prize.
 for(const t of ai.tactics??[]){
  if(typeof t.useTactic!=='function')continue;
  const fn=t.useTactic.bind(t);
  t.useTactic=function(s,p,...args){const a=fn(s,p,...args);if(p.id===id&&a instanceof UseAbilityAction&&a.name==='Cursed Blast')return undefined;return a;};
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failed=new Set();finish=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  const own=rows(p),opp=rows(o);
  const bombs=p.bench.map((x,key)=>({key,budget:full(x)===DC?50:full(x)===DN?130:0,psychic:energy(x)})).filter(b=>b.budget>0);
  const targets=opp.map(x=>({key:x===o.active?-1:o.bench.indexOf(x),name:pk(x).name,print:full(x),active:x===o.active,hp:hp(x),prizes:prizes(pk(x)),protected:protectedByHood(x)}));
  const av=attackView(s,p,o,bombs);
  if(finish){if(full(o.active)===finish.target&&av?.ready&&av.current>=hp(o.active)){const a=emit(s,new AttackAction(id,av.attack),'finish','curse-combined-attack',{damage:av.current,hp:hp(o.active)});if(a)return a;}finish=null;}
  const g=chooseCursedBlast({ownBoard:own.length,ownPrizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft(),bombs,targets,attack:av});
  if(g){const a=emit(s,new UseAbilityAction(id,'Cursed Blast',loc(p,p.bench[g.from])),'bomb:'+g.from+':'+g.to,'curse-blast',g,{kind:'bomb',...g,target:targets.find(t=>t.key===g.to)?.print});if(a)return a;}
  // Establish the Psychic engine first. Don't replace a critical core search.
  const relevant=opp.some(x=>/^(Budew|Chimecho|Regidrago V|Mimikyu)/.test(pk(x).name));
  const engine=own.some(x=>[V,MAX].includes(full(x)));
  const maxCount=own.filter(x=>full(x)===MAX).length;
  const fundedAttacker=own.some(x=>full(x)===MAX&&energy(x)>=(st(s)==='Dimension Valley'?2:3)||full(x)===CLEF&&energy(x)>=(st(s)==='Dimension Valley'?1:2));
  const searchSafe=!engineFirst||optionalSearchAllowed({maxCount,fieldEnergy:own.reduce((a,x)=>a+energy(x),0),heldEnergy:cards(p.hand).filter(c=>c.name==='Psychic Energy').length,fundedAttacker,openBench:spaces(s,p).length});
  if(relevant&&engine&&o.getPrizeLeft()>1){
   for(const x of own){
    const wanted=full(x)===DU?DC:stage2&&full(x)===DC?DN:null;if(!wanted)continue;
    const c=hand(p,wanted);
    if(c){const a=play(s,p,c,x,'curse-evolve');if(a)return a;}
    if(!c&&searchSafe&&!p.cannotPlayItemCards&&own.some(x=>full(x)===MAX)){
     const item=cards(p.discard).some(c=>c.fullName===wanted)?hand(p,'Night Stretcher'):hand(p,'Evolution Incense');
     if(item){const a=play(s,p,item,null,'curse-search',{kind:'search',wanted,item:item.name});if(a)return a;}
    }
   }
   if(!own.some(x=>[DU,DC,DN].includes(full(x)))&&spaces(s,p).length>=2&&(hand(p,DC)||hand(p,'Evolution Incense'))){
    const c=hand(p,DU);
    if(c){const a=play(s,p,c,spaces(s,p)[0],'curse-bench');if(a)return a;}
    if(searchSafe&&!p.cannotPlayItemCards&&own.some(x=>full(x)===MAX)){
     const item=hand(p,'Fog Crystal');if(item){const a=play(s,p,item,null,'curse-search',{kind:'search',wanted:DU,item:item.name});if(a)return a;}
    }
   }
  }
  return old(s);
 };
 return audit;
}
module.exports={chooseCursedBlast,projectedAfterBomb,optionalSearchAllowed,installCursedBridge};
