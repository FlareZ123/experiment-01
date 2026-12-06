'use strict';
// Aichi candidate resource-denial package. Public cards only. The projected
// energy deficit is a tempo heuristic, never a guaranteed denial of attacks.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {apexFunding}=require('./agent48-regidrago-native-pilot.cjs');
const CLEF="Lillie's Clefairy ex",DRAGO=/^Regidrago V(?:STAR)?$/,THORNS='Iron Thorns ex';
const cards=x=>Array.isArray(x)?x:(x?.cards??[]);
const pc=x=>x?.getPokemonCard?.();
const rows=p=>[p.active,...p.bench].filter(x=>pc(x));
const get=(p,n)=>cards(p.hand).find(c=>c.name===n);
const basicEnergy=/^(?:Basic )?(?:Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/;
const special=c=>!basicEnergy.test(c.name);
const hp=x=>Math.max(0,Math.max(pc(x)?.hp??0,x.hp??0,(pc(x)?.hp??0)+(x.hpBonus??0))-(x.damage??0));
function dragoDeficit(energies,temple){return apexFunding(energies.map(n=>n.replace(/^Basic /,'')),temple).missing;}
function thornsUnits(energies,temple){return energies.reduce((n,x)=>n+(!temple&&['Double Colorless Energy','Double Turbo Energy'].includes(x)?2:1),0);}
function chooseDenial({targets,own,stadium='',mega=false}){
  const ds=targets.filter(t=>DRAGO.test(t.name));
  const ts=targets.filter(t=>t.name===THORNS);
  const ownEngine=own.vmax>0&&own.psychicHand>0;
  const temple=stadium==='Temple of Sinnoh';
  const garb=targets.filter(t=>t.garbotoxin&&t.tools.length>0);
  const actions=[];
  for(const t of targets){
    for(const n of t.energies.filter(x=>!basicEnergy.test(x))){
      let score=0,reason='';
      if(DRAGO.test(t.name)&&n==='Double Dragon Energy'){
        // For Faba keep current stadium. Megaton also removes Temple.
        const before=dragoDeficit(t.energies,temple);
        const after=dragoDeficit(t.energies.filter((x,i)=>i!==t.energies.indexOf(n)),mega?false:temple);
        const alternative=ds.some(u=>u!==t&&dragoDeficit(u.energies,temple)===0);
        if(!temple&&after>before){score=before===0&&after>=2?110:before<=1?75:40;score+=t.active?15:0;score-=alternative&&!mega?35:0;reason='dragon-funding';}
        else if(temple&&!mega){score=35;reason='permanent-dde-removal';}
      }
      if(t.name===THORNS&&['Double Colorless Energy','Double Turbo Energy','Lightning Energy'].includes(n)&&!temple){
        const before=thornsUnits(t.energies,false),after=thornsUnits(t.energies.filter((x,i)=>i!==t.energies.indexOf(n)),false);
        if(before>=3&&after<3){score=95+(t.active?10:0)-(ts.some(u=>u!==t&&thornsUnits(u.energies,false)>=3)&&!mega?30:0);reason='thorns-funding';}
      }
      if(n==='Legacy Energy'&&t.active&&own.activeRondoKO){score=Math.max(score,100);reason='legacy-prize';}
      if(score)actions.push({kind:'energy',index:t.index,card:n,score,reason});
    }
    for(const n of t.tools){
      let score=0,reason='';
      if(t.garbotoxin&&ownEngine&&(garb.length===1&&t.tools.length===1||mega)){score=125;reason='restore-engine';}
      if(n==='Stealthy Hood'&&DRAGO.test(t.name)&&t.active&&own.rondoReady&&own.fairyLive&&!t.noWeakness&&!t.preventBasic&&own.rawRondo<t.hp&&2*own.rawRondo-(t.reduction??0)>=t.hp){score=150;reason='restore-dragon-weakness';}
      if(n==='Float Stone'&&t.active&&own.wall&&t.energies.length===0){score=Math.max(score,55);reason='pin-retreat';}
      if(score)actions.push({kind:'tool',index:t.index,card:n,score,reason});
    }
  }
  // Stadium removal never burns our own Temple if another funded dragon
  // would regain its attack; other stadiums are only removed for a visible
  // engine restoration. Faba retains the option to select the stadium.
  if(stadium==='Path to the Peak'&&ownEngine)actions.push({kind:'stadium',score:125,reason:'restore-engine'});
  if(stadium==='Silent Lab'&&own.rondoReady&&!own.fairyLive&&own.rawRondo<targets[0]?.hp&&2*own.rawRondo>=targets[0]?.hp&&DRAGO.test(targets[0]?.name??'')&&!targets[0]?.tools.includes('Stealthy Hood')&&!targets[0]?.noWeakness&&!targets[0]?.preventBasic)actions.push({kind:'stadium',score:110,reason:'restore-fairy-zone'});
  actions.sort((a,b)=>b.score-a.score);
  if(!mega)return actions[0]?.score>=85?actions[0]:null;
  // Do not sacrifice a good stadium solely for weak incidental targets.
  if(temple&&ds.some(t=>dragoDeficit(t.energies,true)===0)&&!actions.some(a=>a.reason==='restore-engine'||a.reason==='restore-dragon-weakness'))return null;
  if(stadium==='Dimension Valley'&&own.rondoReady&&own.activePsychic===1&&!actions.some(a=>a.reason==='restore-engine'))return null;
  const distinct=new Set(actions.filter(a=>a.score>=70).map(a=>a.index+':'+a.kind));
  const count=targets.reduce((n,t)=>n+t.energies.filter(x=>!basicEnergy.test(x)).length+t.tools.length,0);
  const strong=actions[0]?.score??0;
  if(strong>=100||strong>=75&&count>=2||distinct.size>=2)return {kind:'mega',score:strong,count,reason:actions[0]?.reason,targets:actions};
  // Temple can suppress DDE today; remove multiple physical copies anyway
  // so the opponent cannot simply replace the Stadium and regain funding.
  const dde=ds.reduce((n,t)=>n+t.energies.filter(x=>x==='Double Dragon Energy').length,0);
  if(temple&&dde>=2)return {kind:'mega',score:95,count,reason:'permanent-multiple-dde',targets:actions};
  return null;
}
function installResourceDenial(ai,seat,{v2=false}={}){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {AttackAction}=engine('game/store/actions/game-actions');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {SelectPrompt}=engine('game/store/prompts/select-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  let turn=-1,tried=new Set(),pending=null;
  const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
  const st=s=>StateUtils.getStadiumCard(s)?.name??'';
  function view(s,p,o){
    const stadium=st(s),active=pc(p.active),activePsychic=cards(p.active.energies).filter(c=>/Psychic Energy$/.test(c.name)).length;
    const rondoReady=active?.name===CLEF&&activePsychic>=(stadium==='Dimension Valley'?1:stadium==='Wondrous Labyrinth Prism Star'?3:2);
    const fairyLive=!['Silent Lab','Path to the Peak'].includes(stadium)&&!p.active.noAbilities&&!['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pc(o.active)?.name)&&!rows(o).some(x=>pc(x)?.powers?.some(q=>q.name==='Garbotoxin'&&cards(x.tools).length));
    const rawRondo=20+20*(p.bench.filter(pc).length+o.bench.filter(pc).length);
    const targets=[o.active,...o.bench].map((x,index)=>({x,index})).filter(({x})=>pc(x)).map(({x,index})=>({index,active:index===0,name:pc(x).name,hp:hp(x),energies:cards(x.energies).map(c=>c.name),tools:cards(x.tools).map(c=>c.name),garbotoxin:pc(x).powers?.some(q=>q.name==='Garbotoxin')??false,noWeakness:x.noWeaknessNextTurn,preventBasic:!!x.preventDamageNextTurn,reduction:x.damageReductionNextTurn??0}));
    const target=targets[0];
    const activeRondoKO=rondoReady&&!target?.preventBasic&&rawRondo*(fairyLive&&DRAGO.test(target?.name??'')&&!target.noWeakness&&!target.tools.includes('Stealthy Hood')?2:1)-(target?.reduction??0)>=(target?.hp??Infinity);
    return {targets,stadium,own:{vmax:rows(p).filter(x=>pc(x).name==='Shadow Rider Calyrex VMAX').length,psychicHand:cards(p.hand).filter(c=>/Psychic Energy$/.test(c.name)).length,rondoReady,fairyLive,rawRondo,activePsychic,activeRondoKO,wall:active?.fullName==='Mimikyu PAL'}};
  }
  function emit(s,p,n,plan){
    if(tried.has(n))return;
    const c=get(p,n);if(!c)return;
    const a=new PlayCardAction(id,p.hand.cards.indexOf(c),board);
    tried.add(n);if(!valid(s,a))return;
    audit.push({turn:s.turn,why:'denial-play',card:n,plan});
    return a;
  }
  function choice(s,p,o,q){
    if(!pending)return;
    if(pending.kind==='seeker'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const c=cards(q.cards).find(c=>c.name==='Faba'&&q.validate([c],s));
      if(c){pending=null;return new ResolvePromptAction(q.id,[c]);}
    }
    if(pending.kind!=='faba')return;
    const plan=pending.plan;
    if(q instanceof SelectPrompt&&q.message===GameMessage.DISCARD_STADIUM_OR_TOOL_OR_SPECIAL_ENERGY){
      const name=plan.kind==='energy'?GameMessage.CHOICE_SPECIAL_ENERGY:plan.kind==='tool'?GameMessage.CHOICE_TOOL:GameMessage.CHOICE_STADIUM;
      const i=q.values.indexOf(name);
      if(i>=0){audit.push({turn:s.turn,why:'faba-menu',kind:plan.kind});return new ResolvePromptAction(q.id,i);}
    }
    const zone=[o.active,...o.bench][plan.index];
    if(q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_POKEMON_TO_DISCARD_CARDS&&zone&&q.validate([zone],s)){
      audit.push({turn:s.turn,why:'faba-target',index:plan.index,name:pc(zone)?.name,card:plan.card});return new ResolvePromptAction(q.id,[zone]);
    }
    if(q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&q.cards===zone){
      const c=cards(plan.kind==='energy'?zone.energies:zone.tools).find(c=>c.name===plan.card&&q.validate([c],s));
      if(c){audit.push({turn:s.turn,why:'faba-exact-card',card:c.fullName});pending=null;return new ResolvePromptAction(q.id,[c]);}
    }
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id);if(!p)return old(s);
    const o=s.players.find(x=>x.id!==id);if(!o)return old(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choice(s,p,o,q)||old(s);
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
    if(turn!==s.turn){turn=s.turn;tried=new Set();}pending=null;
    const v=view(s,p,o),mega=chooseDenial({...v,mega:true});
    // A visible immediate knockout is not traded for speculative denial.
    const alreadyKO=v.own.activeRondoKO&&valid(s,new AttackAction(id,'Full Moon Rondo'));
    if((!alreadyKO||mega?.reason==='legacy-prize')&&mega&&!p.cannotPlayItemCards){const a=emit(s,p,'Megaton Blower',mega);if(a)return a;}
    const plan=chooseDenial(v);
    const maxKO=v2&&pc(p.active)?.name==='Shadow Rider Calyrex VMAX'&&v.own.fairyLive&&!v.targets[0]?.preventBasic&&!v.targets[0]?.noWeakness&&v.targets[0]?.tools.length===0&&10+30*rows(p).reduce((n,x)=>n+cards(x.energies).filter(c=>/Psychic Energy$/.test(c.name)).length,0)>=(v.targets[0]?.hp??Infinity)+(v.targets[0]?.reduction??0)&&valid(s,new AttackAction(id,'Max Geist'));
    if((!alreadyKO&&!maxKO||plan?.reason==='legacy-prize')&&plan&&s.turn>1&&(v2?p.supporterTurn<s.turn:!p.supporterTurn)&&!p.cannotPlaySupporterCards){
      const a=emit(s,p,'Faba',plan);if(a){pending={kind:'faba',plan};return a;}
      if(!get(p,'Faba')&&!p.cannotPlayItemCards&&cards(p.discard).some(c=>c.name==='Faba')){
        const a=emit(s,p,'VS Seeker',plan);if(a){pending={kind:'seeker'};return a;}
      }
    }
    return old(s);
  };
  return audit;
}
module.exports={installResourceDenial,chooseDenial,dragoDeficit,thornsUnits};
