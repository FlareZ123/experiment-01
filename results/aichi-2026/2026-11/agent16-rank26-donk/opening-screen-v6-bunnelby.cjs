'use strict';
/* Conditional rank26 second-player two-target Bunnelby resource construction. Not a full-game or native frequency. */
function doubleCrisisScreen(options={}) {
  const {seed=0x16a1c026,trials=20000,traceLimit=3,candidate='wall2'}=options;
  const srcCounts={U:4,E:2,M:1,K:1,B:1,S:1,C:1,D:1,Carmine:1,Iono:1,Q:4,P:4,Mail:4,BC:4,VIP:3,Order:3,HB:2,Bike:2,Carrier:2,Ticket:1,Col:1,Nav:1,Rope:1,Dow:1,CC:1,Red:1,TM:2,FSS:1,Float:1,Ruins:4,L:2,DCE:1};
  const candidateCounts={V:4,Clefairy:1,Lele:1,TD:1,Latias:1,Dialga:1,Copycat:1,Gira:1,Marshadow:1,Wob:1,Safe:2,...(candidate==='diancie'?{Diancie:1,N:44}:{N:45})};
  if(!['wall2','diancie'].includes(candidate))throw Error('unknown candidate');
  const basic=new Set(['U','E','B','K','M','S','C','D']);
  const items=new Set(['Q','P','Mail','BC','VIP','Order','HB','Bike','Carrier','Ticket','Col','Nav','Rope','Dow','CC','Red']);
  const trainers=new Set([...items,'Carmine','Iono','TM','FSS','Float','Ruins']);
  const make=c=>Object.entries(c).flatMap(([k,n])=>Array(n).fill(k));
  if(make(srcCounts).length!==60||make(candidateCounts).length!==60)throw Error('deck size');
  let randomState=seed>>>0;
  const rand=()=>{let t=randomState=(randomState+0x6D2B79F5)>>>0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const count=(a,k)=>a.filter(x=>x===k).length;
  const remove=(a,k)=>{const i=a.indexOf(k);if(i<0)throw Error('missing '+k);return a.splice(i,1)[0];};
  const setup=(counts,valid)=>{const deck=shuffle(make(counts)),hand=deck.splice(0,7);return {deck,hand,ok:hand.some(valid)};};
  function pair(){
    let a,b,extraA=0,extraB=0;
    do{a=setup(srcCounts,k=>basic.has(k));b=setup(candidateCounts,k=>k!=='N');}while(!a.ok&&!b.ok);
    while(!a.ok){extraB++;a=setup(srcCounts,k=>basic.has(k));}
    while(!b.ok){extraA++;b=setup(candidateCounts,k=>k!=='N');}
    const active=['M','S','U','D','C','E','B','K'].find(k=>a.hand.includes(k));
    remove(a.hand,active);
    const initialActive=b.hand.find(k=>k!=='N');
    a.prizes=a.deck.splice(0,6);b.prizes=b.deck.splice(0,6);
    a.hand.push(...a.deck.splice(0,Math.min(extraA,a.deck.length)));
    b.hand.push(...b.deck.splice(0,Math.min(extraB,b.deck.length)));
    b.hand.push(...b.deck.splice(0,1)); // candidate's first turn draw, bench all available Basics, then pass
    const target=[initialActive,...b.hand.filter(k=>k!=='N')];target.splice(target.indexOf(initialActive,1),1);
    const singleton=target.length===2;
    a.hand.push(...a.deck.splice(0,1));
    return {a,active,target,singleton,extraA,extraB};
  }
  function pilot(opening,saveTrace=false) {
    const {a,active,target}=opening, h=a.hand,d=[],lost=[],deck=a.deck,prizes=a.prizes;
    let known=false,stadium=null,col=false,manual=true,retreat=true,supporter=true,star=true,swUsed=false,ddUsed=false,crUsed=false,opponentPrizes=6,step=0;
    const board=[{tag:active,counters:0,tool:null,energy:[],active:true}];
    const events=[];
    const log=(action,detail={})=>{step++;if(saveTrace)events.push({step,action,...detail,hand:[...h],board:board.map(p=>({tag:p.tag,active:p.active,counters:p.counters,tool:p.tool,energy:[...p.energy]})),opponentPrizes});};
    const check=()=>{
      const current=[...h,...d,...lost,...deck,...prizes,...(stadium?[stadium]:[]),...board.flatMap(p=>[p.tag,...p.energy,...(p.tool?[p.tool]:[])])];
      for(const [k,n] of Object.entries(srcCounts))if(count(current,k)!==n)throw Error('card conservation '+k+' '+count(current,k)+' != '+n);
      if(current.length!==60||board.length<1||board.length>6||board.filter(p=>p.active).length!==1||opponentPrizes<1||opponentPrizes>6)throw Error('state conservation');
      if(board.some(p=>p.counters<0||p.tag==='E'&&p.counters>=3||p.tag==='U'&&p.counters>=6))throw Error('unresolved KO');
    };
    let oppIndex=0;
    const locked=()=>target[oppIndex]==='Wob'&&!col;
    const needCol=()=>target.some(x=>x==='Wob'||x==='Diancie')&&!col;
    const find=k=>board.find(p=>p.tag===k);
    const act=()=>board.find(p=>p.active);
    const m=()=>find('B');
    const power=()=>!!m()?.energy.includes('DCE')&&m().energy.includes('L');
    const charged=()=>!!m()?.energy.includes('L');
    const tmReady=()=>m()?.tool==='TM';
    const moved=()=>m()?.active===true;
    const eggStart=()=>active==='E'&&act().tag==='E';
    const prePowerPivot=()=>!charged()&&['B','K'].includes(act().tag);
    const pivot=()=>board.find(p=>!p.active&&['U','M','S','D','C'].includes(p.tag)&&p.tool==='Float')||board.find(p=>!p.active&&['U','M','S','D','C'].includes(p.tag)&&!p.tool);
    const mobilityReady=()=>moved()&&charged()||eggStart();
    const held=k=>h.includes(k);
    const totalKnown=k=>count(h,k)+count(d,k)+board.flatMap(p=>[p.tag,...p.energy,...(p.tool?[p.tool]:[])]).filter(x=>x===k).length+(stadium===k?1:0);
    const deckMay=k=>known?deck.includes(k):(srcCounts[k]||0)>totalKnown(k)+count(lost,k);
    const donorCount=()=>board.filter(p=>p.tag!=='E'&&p.tag!=='K'&&p.counters>=2).length;
    const eggsAccessible=()=>count(h,'E')+count(d,'E')+board.filter(p=>p.tag==='E').length;
    const eggSlots=()=>board.length<=4;
    const needP=()=>Math.ceil((opponentPrizes-1)/2)+(eggStart()?1:0);
    const donkReady=()=>!needCol()&&power()&&tmReady()&&stadium==='Ruins'&&eggsAccessible()===2&&(eggStart()?count(h,'P')>=2&&donorCount()>=2&&board.length<=5: moved()&&count(h,'P')>=1&&(opponentPrizes===2||donorCount()>=1)&&eggSlots());
    const draw=n=>{const out=deck.splice(0,Math.min(n,deck.length));h.push(...out);return out;};
    const discard=k=>{remove(h,k);(k==='K'?lost:d).push(k);};
    const play=k=>{remove(h,k);d.push(k);};
    const search=(wanted,n=1)=>{known=true;const out=[];for(const k of wanted){if(out.length>=n)break;if(deck.includes(k)){remove(deck,k);h.push(k);out.push(k);}}shuffle(deck);return out;};
    const bench=(k,from=h)=>{
      if(board.length>=6)throw Error('bench full');
      remove(from,k);
      const p={tag:k,counters:stadium==='Ruins'&&k!=='C'?2:0,tool:null,energy:[],active:false};board.push(p);
      return p;
    };
    const attachTool=(k,p)=>{if(!p||p.tool)throw Error('tool');remove(h,k);p.tool=k;log('attach-tool',{card:k,target:p.tag});};
    const propagate=()=>{if(locked()||!d.includes('E'))throw Error('propagate');remove(d,'E');h.push('E');log('propagate');};
    const farewell=p=>{if(p.active||p.tag!=='U')throw Error('farewell');board.splice(board.indexOf(p),1);d.push('U',...p.energy,...(p.tool?[p.tool]:[]));log('farewell-letter',{draw:draw(1)});};
    const safeHand=(excluding=null)=>{
      const x=h.slice();if(excluding&&x.includes(excluding))remove(x,excluding);
      if(x.some(k=>['B','K','DCE'].includes(k)))return false;
      if(needCol()&&x.includes('Col'))return false;
      if(!tmReady()&&count(x,'TM')+count(d,'TM')>=2)return false;
      const recoverable=held('Dow')||deckMay('Dow');
      if(4-count(x,'P')-count(d,'P')-(known?count(prizes,'P'):0)+(recoverable?1:0)<needP())return false;
      if(!stadium&&count(x,'Ruins')+count(d,'Ruins')>=4)return false;
      if(prePowerPivot()&&(x.includes('Rope')||x.includes('Float')))return false;
      if(!mobilityReady()&&x.includes('Rope')&&x.includes('Float'))return false;
      return true;
    };
    const costScore=k=>{
      if(k==='E')return 200;
      if(k==='L')return !charged()&&!d.includes('L')?190:110;
      if(['CC','Red','Iono'].includes(k))return 180;
      if(k==='Ruins'&&stadium)return 170;
      if(k==='TM'&&tmReady())return 165;
      if(k==='Col'&&!needCol())return 150;
      if(k==='VIP'&&power()&&m()&&eggsAccessible()===2)return 130;
      if(k==='Nav'&&(stadium||held('Ruins')))return 130;
      if(k==='Float'&&mobilityReady())return 130;
      if(k==='Rope'&&mobilityReady())return 130;
      if(k==='BC'&&eggsAccessible()===2&&(power()||d.includes('L')))return 125;
      if(k==='M')return 100;
      if(['Mail','Order','Q','BC','VIP','Bike','Carrier','HB'].includes(k)&&count(h,k)>1)return 80;
      if(k==='P'&&4-count(d,'P')-1-(known?count(prizes,'P'):0)+(held('Dow')||deckMay('Dow')?1:0)>=needP())return 15;
      if(['B','K','DCE','P','TM','Ruins','Col','Rope','Float','Dow','S','C','D','U'].includes(k))return -1000;
      return 10;
    };
    const cost=(excluding,n)=>{const options=h.slice();remove(options,excluding);return options.sort((x,y)=>costScore(y)-costScore(x)).filter(k=>costScore(k)>0).slice(0,n);};
    const canBenchUtility=()=>board.length-(find('K')?1:0)+(m()?0:1)<4;
    function basicScore(k){
      if(k==='B')return !m()&&!held('B')?140:0;
      if(k==='K')return !charged()&&!find('K')&&!held('K')?130:0;
      if(k==='E')return eggsAccessible()<2?85:0;
      if(k==='U'&&!held('U')&&board.length<6)return prePowerPivot()&&!pivot()?137:donorCount()<2&&stadium?82:75;
      if(!canBenchUtility())return 0;
      if(k==='S'&&!find('S')&&!held('S')&&!swUsed&&!locked())return safeHand()?110:68;
      if(k==='D'&&!find('D')&&!held('D')&&!ddUsed&&!locked())return safeHand()?105:65;
      if(k==='C'&&!find('C')&&!held('C')&&!crUsed&&!locked())return held('FSS')&&!held('DCE')&&!m()?.energy.includes('DCE')?139:h.length<=5?100:25;
      
      return 0;
    }
    const basicWanted=()=>[...basic].sort((x,y)=>basicScore(y)-basicScore(x)).filter(k=>basicScore(k)>0);
    const prizeBlocked=()=>known&&(prizes.includes('DCE')||count(prizes,'TM')===2||4-count(d,'P')-count(prizes,'P')+(held('Dow')||deckMay('Dow')?1:0)<needP()||((prizes.includes('B')||prizes.includes('K'))&&!held('HB')&&!deckMay('HB')));
    function trainerScore(k){
      if(k==='Ruins')return !stadium&&!held('Ruins')?150:0;
      if(k==='Col')return needCol()&&!held('Col')?149:0;
      if(k==='TM')return !tmReady()&&!held('TM')?138:0;
      if(k==='DCE')return !power()&&!m()?.energy.includes('DCE')&&!held('DCE')?160:0;
      if(k==='Float')return prePowerPivot()&&!held('Float')&&!board.some(p=>p.tool==='Float')?145:!mobilityReady()&&!act().tool&&!held('Float')&&!held('Rope')?120:0;
      if(k==='Rope')return prePowerPivot()&&!held('Rope')?145:!mobilityReady()&&act().tool!=='Float'&&!held('Float')&&!held('Rope')?120:0;
      if(k==='BC')return !held('BC')&&(eggsAccessible()<2||!charged()&&!d.includes('L'))?115:0;
      if(k==='P')return count(h,'P')<needP()?(power()&&tmReady()?130:74)-count(h,'P')*4:0;
      if(k==='Q')return !held('Q')&&basicWanted().length?100:0;
      if(k==='VIP')return !held('VIP')&&(!m()||!charged()&&!find('K')||donorCount()<2)&&board.length<5?102:0;
      if(k==='HB')return !held('HB')&&(!m()&&!held('B')||!charged()&&!find('K')&&!held('K')||eggsAccessible()<2)?known&&prizes.some(t=>['B','K','E'].includes(t))?148:90:0;
      if(k==='FSS')return star&&!held('FSS')&&((find('C')&&!find('C').tool)||(!held('DCE')&&!m()?.energy.includes('DCE')&&(held('C')||deckMay('C'))))?135:0;
      if(k==='Nav')return !stadium&&!held('Ruins')&&!held('Nav')?125:0;
      if(k==='Order')return 62;
      if(k==='Mail')return 70;
      if(k==='Bike')return h.length<=3?80:30;
      if(k==='Carmine')return supporter&&safeHand()?85:0;
      if(k==='Carrier')return d.includes('U')&&board.length<6?70:0;
      if(k==='Dow')return !held('Dow')&&d.some(t=>trainers.has(t)&&!['Dow','Ticket'].includes(t)&&trainerScore(t)>90)?95:0;
      if(k==='Ticket')return known&&prizeBlocked()?145:0;
      return 0;
    }
    const wantedTrainers=(pool)=>[...new Set(pool)].sort((x,y)=>trainerScore(y)-trainerScore(x)).filter(k=>trainerScore(k)>0);
    function canDrawBench(k){return held(k)&&canBenchUtility()&&!locked()&&!find(k);}
    function donate(){
      for(let i=0;i<2;i++){if(!held('E'))propagate();bench('E');log('bench-egg');}
      const es=board.filter(p=>p.tag==='E');
      if(es.length!==2||es.some(p=>p.counters!==2))throw Error('egg phase');
      play('P');
      if(opponentPrizes>2){
        const donor=board.find(p=>p.tag!=='E'&&p.tag!=='K'&&p.counters>=2);
        if(!donor)throw Error('donor');
        donor.counters-=2;
        for(const e of es){e.counters++;board.splice(board.indexOf(e),1);d.push('E');}
        opponentPrizes-=2;log('damage-pump',{from:donor.tag,allocation:[1,1],knockedOut:2});
      }else{
        es[0].counters--;es[1].counters++;board.splice(board.indexOf(es[1]),1);d.push('E');opponentPrizes--;
        log('damage-pump',{from:'E',allocation:[1],knockedOut:1});
      }
      check();
    }
    function donateEggStart(){
      const a=act();if(a.tag!=='E'||a.counters!==0||opponentPrizes!==6)throw Error('egg starter state');
      if(!held('E'))propagate();const b=bench('E');log('bench-second-egg');
      const x=board.find(p=>p.tag!=='E'&&p.tag!=='K'&&p.counters>=2);play('P');x.counters-=2;a.counters+=2;log('damage-pump',{from:x.tag,allocation:[2],knockedOut:0});check();
      const y=board.find(p=>p.tag!=='E'&&p.tag!=='K'&&p.counters>=2);play('P');y.counters-=2;
      for(const e of [a,b]){e.counters++;board.splice(board.indexOf(e),1);d.push('E',...e.energy,...(e.tool?[e.tool]:[]));}
      m().active=true;opponentPrizes-=2;log('damage-pump',{from:y.tag,allocation:[1,1],knockedOut:2,promoted:'B'});check();
    }
    for(let iter=0;iter<180;iter++){
      check();
      if(opponentPrizes===1){
        if(!power()||!tmReady()||!moved()||needCol())throw Error('terminal certificate');
        log('attack',{name:'Crisis Punch',baseDamage:280,opposingActive:target[oppIndex],firstOfBarrage:true});
        log('attack',{name:'Crisis Punch',baseDamage:280,opposingActive:target[1-oppIndex],secondOfBarrage:true,boardout:true});
        return {success:true,reason:'constructed-double-terminal',events,steps:step};
      }
      if(donkReady()){if(eggStart())donateEggStart();else donate();continue;}
      if(held('Ruins')&&!stadium){remove(h,'Ruins');stadium='Ruins';log('stadium');continue;}
      if(held('Col')&&needCol()){play('Col');col=true;log('cologne');continue;}
      if(prePowerPivot()&&pivot()&&held('Float')&&!pivot().tool){attachTool('Float',pivot());continue;}
      if(prePowerPivot()&&pivot()?.tool==='Float'&&held('Rope')){play('Rope');const old=act(),to=pivot();old.active=false;to.active=true;oppIndex=1-oppIndex;log('escape-rope',{to:to.tag,phase:'pre-power',oppActive:target[oppIndex]});continue;}
      if(!prePowerPivot()&&!eggStart()&&held('Float')&&!moved()&&!act().tool&&!(act().tag==='C'&&star&&held('FSS')&&!held('DCE')&&held('Rope'))){attachTool('Float',act());continue;}
      if(prePowerPivot()&&!pivot()&&stadium&&board.length<5){const k=['U','M','S','D','C'].find(held);if(k){bench(k);log('bench-pivot',{card:k});continue;}}
      if(held('B')&&!m()&&(stadium||held('DCE')&&(held('S')||held('D')||held('Carmine')))&&board.length<6){bench('B');log('bench-bunnelby');continue;}
      if(held('K')&&!find('K')&&!power()&&m()&&board.length<6){bench('K');log('bench-koko');continue;}
      if(m()&&!m().tool&&held('TM')){attachTool('TM',m());continue;}
      if(m()&&manual&&held('DCE')){remove(h,'DCE');m().energy.push('DCE');manual=false;log('attach-DCE');continue;}
      if(m()&&!m().active&&find('K')&&!find('K').active&&!locked()&&d.includes('L')&&!m().energy.includes('L')){
        const second=count(d,'L')>=2;
        remove(d,'L');m().energy.push('L');const k=find('K');board.splice(board.indexOf(k),1);lost.push('K');d.push(...k.energy,...(k.tool?[k.tool]:[]));log('dance-of-ancients',{targets:['B','K'],energyToM:1,energyToKAndDiscard:second?1:0});continue;
      }
      if(power()&&!moved()&&!eggStart()){
        if(act().tool==='Float'&&retreat){act().active=false;m().active=true;retreat=false;log('free-retreat',{to:'B'});continue;}
        if(held('Rope')){play('Rope');act().active=false;m().active=true;oppIndex=1-oppIndex;log('escape-rope',{to:'B',oppActive:target[oppIndex]});continue;}
      }
      if(held('BC')){
        play('BC');known=true;const wanted=[];
        if(!charged()&&!d.includes('L')&&deck.includes('L'))wanted.push('L');
        for(let i=0;i<Math.min(2-eggsAccessible(),count(deck,'E'));i++)wanted.push('E');
        for(const k of ['CC','Red','Iono',...(charged()?['L','L']:[]),...(stadium?['Ruins','Ruins','Ruins']:[]),...(tmReady()?['TM']:[])]){if(wanted.length>=3)break;if(count(deck,k)>count(wanted,k))wanted.push(k);}
        for(const k of wanted){remove(deck,k);d.push(k);}shuffle(deck);log('battle-compressor',{discarded:wanted});continue;
      }
      if(held('FSS')&&find('C')&&!find('C').tool&&star){attachTool('FSS',find('C'));continue;}
      if(star&&find('C')?.tool==='FSS'&&!locked()){
        const wanted=wantedTrainers([...trainers,'DCE']).filter(k=>deckMay(k));
        if(wanted.length&&trainerScore(wanted[0])>=100){star=false;const picked=search(wanted);log('star-alchemy',{picked});continue;}
      }
      if(held('Nav')&&!stadium&&!held('Ruins')){play('Nav');const heads=(rand()<.5?1:0)+(rand()<.5?1:0);const picked=heads?search(['Ruins']):[];log('stadium-nav',{heads,picked});continue;}
      if(supporter&&held('Carmine')&&safeHand('Carmine')&&h.length<=3){play('Carmine');supporter=false;const thrown=h.slice();for(const k of thrown)discard(k);log('carmine-early',{discarded:thrown,draw:draw(5)});continue;}
      if(held('Mail')){play('Mail');const top=deck.splice(0,4);const choices=wantedTrainers(top.filter(k=>trainers.has(k)&&k!=='Mail'));const picked=choices[0]??null;if(picked){remove(top,picked);h.push(picked);}deck.push(...top);shuffle(deck);log('trainers-mail',{picked});continue;}
      if(held('Order')){play('Order');const heads=rand()<.5;const picked=heads?search(wantedTrainers([...items])):[];log('order-pad',{heads,picked});continue;}
      if(held('Ticket')&&prizeBlocked()){play('Ticket');const n=prizes.length;deck.push(...shuffle(prizes.splice(0)));prizes.push(...deck.splice(0,n));known=false;log('redeemable-ticket');continue;}
      if(held('HB')&&(!m()&&!held('B')||!charged()&&!find('K')&&!held('K')||eggsAccessible()<2||known&&basicWanted().some(k=>prizes.includes(k)))){
        remove(h,'HB');const choices=basicWanted();const k=choices.find(x=>prizes.includes(x));
        if(k){remove(prizes,k);prizes.push('HB');h.push(k);shuffle(prizes);}else d.push('HB');
        known=true;log('hisuian-heavy-ball',{picked:k??null});continue;
      }
      if(held('VIP')&&board.length<5){
        const choices=[];
        if(stadium&&!m()&&!held('B')&&deckMay('B'))choices.push('B');
        if(!charged()&&!find('K')&&!held('K')&&deckMay('K'))choices.push('K');
        if(board.length<6&&deckMay('U'))choices.push('U','U');
        if(canBenchUtility()&&!find('S')&&!held('S')&&!swUsed&&deckMay('S'))choices.push('S');
        if(choices.length){
          play('VIP');known=true;const picked=[];
          for(const k of choices){if(picked.length>=2||board.length>=6)break;if(!deck.includes(k))continue;
            if(k!=='B'&&k!=='K'&&k!=='U'&&!canBenchUtility())continue;bench(k,deck);picked.push(k);}
          shuffle(deck);log('battle-vip-pass',{picked});continue;
        }
      }
      if(held('Q')&&basicWanted().some(deckMay)){
        if(!held('E')&&!locked()&&d.includes('E')){propagate();continue;}
        const payment=cost('Q',1);
        if(payment.length){play('Q');discard(payment[0]);const picked=search(basicWanted());log('quick-ball',{cost:payment[0],picked});continue;}
      }
      if(held('Bike')&&h.length<=4){play('Bike');log('bicycle',{draw:draw(4-h.length)});continue;}
      if(find('S')&&!swUsed&&!locked()&&safeHand()){swUsed=true;const thrown=h.slice();for(const k of thrown)discard(k);log('squawk-and-seize',{discarded:thrown,draw:draw(6)});continue;}
      if(canDrawBench('C')&&!crUsed&&h.length<=6){bench('C');crUsed=true;log('dark-asset',{draw:draw(Math.max(0,6-h.length))});continue;}
      if(canDrawBench('D')&&!ddUsed&&safeHand('D')){bench('D');ddUsed=true;const thrown=h.slice();for(const k of thrown)discard(k);log('dedechange',{discarded:thrown,draw:draw(6)});continue;}
      if(canDrawBench('S')&&!swUsed&&safeHand('S')){bench('S');swUsed=true;const thrown=h.slice();for(const k of thrown)discard(k);log('squawk-and-seize',{discarded:thrown,draw:draw(6)});continue;}
      if(supporter&&held('Carmine')&&safeHand('Carmine')&&h.length<=5){play('Carmine');supporter=false;const thrown=h.slice();for(const k of thrown)discard(k);log('carmine',{discarded:thrown,draw:draw(5)});continue;}
      if(held('U')&&board.length<6){const temporary=!canBenchUtility();const u=bench('U');log('bench-unown');if(temporary){farewell(u);}continue;}
      if(board.some(p=>p.tag==='U'&&!p.active&&p.tool!=='Float')&&deck.length){
        const u=board.find(p=>p.tag==='U'&&!p.active&&p.tool!=='Float');
        if(!eggSlots()||u.counters===0||donorCount()>2||!(power()&&tmReady()&&moved()&&stadium&&eggsAccessible()===2&&count(h,'P')>=Math.max(1,needP()-1))){farewell(u);continue;}
      }
      if(held('Carrier')&&d.includes('U')&&board.length<6&&!held('U')){
        play('Carrier');const picked=[];for(let i=0;i<2&&d.includes('U');i++){remove(d,'U');h.push('U');picked.push('U');}log('rescue-carrier',{picked});continue;
      }
      if(stadium&&donorCount()<2&&canBenchUtility()&&(held('D')||held('S'))){const k=held('D')?'D':'S';bench(k);log('bench-donor',{card:k});continue;}
      if(held('B')&&!m()&&board.length<6){bench('B');log('bench-bunnelby-no-ruins');continue;}
      if(held('VIP')&&board.length<5&&!m()&&!held('B')){
        play('VIP');known=true;const picked=[];if(deck.includes('B')){bench('B',deck);picked.push('B');}if(deck.includes('K')&&!find('K')&&board.length<6){bench('K',deck);picked.push('K');}shuffle(deck);log('battle-vip-pass-fallback',{picked});continue;
      }
      if(held('Carmine')&&supporter&&safeHand('Carmine')){play('Carmine');supporter=false;const thrown=h.slice();for(const k of thrown)discard(k);log('carmine-fallback',{discarded:thrown,draw:draw(5)});continue;}
      if(held('Dow')){
        const picks=wantedTrainers(d.filter(k=>k!=='Dow')).filter(k=>trainerScore(k)>=100||(k==='P'&&count(h,'P')===needP()-1&&power()&&tmReady()));
        if(picks.length){
          if(count(h,'E')<2&&!locked()&&d.includes('E')){propagate();continue;}
          const payment=cost('Dow',2);
          if(payment.length===2){play('Dow');for(const k of payment)discard(k);remove(d,picks[0]);h.push(picks[0]);log('dowsing-machine',{payment,picked:picks[0]});continue;}
        }
      }
      if(held('HB')&&basicWanted().length){remove(h,'HB');const k=basicWanted().find(x=>prizes.includes(x));if(k){remove(prizes,k);prizes.push('HB');h.push(k);shuffle(prizes);}else d.push('HB');known=true;log('hisuian-heavy-ball-fallback',{picked:k??null});continue;}
      if(board.some(p=>p.tag==='U'&&!p.active&&(p.tool!=='Float'||mobilityReady()))&&deck.length){farewell(board.find(p=>p.tag==='U'&&!p.active&&(p.tool!=='Float'||mobilityReady())));continue;}
      if(held('C')&&canBenchUtility()&&!locked()&&star&&held('FSS')&&!find('C')&&!held('DCE')&&!m()?.energy.includes('DCE')){bench('C');log('bench-crobat-for-seal');continue;}
      const missing=[!stadium?'ruins':null,needCol()?'cologne':null,!m()?'bunnelby':null,!power()?'power':null,!tmReady()?'tm':null,!moved()?'mobility':null,count(h,'P')<needP()?'pumps':null,eggsAccessible()<2?'eggs':null,opponentPrizes>2&&donorCount()<1?'donors':null,!eggSlots()?'bench':null].filter(Boolean);
      return {success:false,reason:missing.join('+')||'unknown',steps:step,events,donated:6-opponentPrizes};
    }
    return {success:false,reason:'action-cap',steps:step,events};
  }
  const tally={candidate,sourceSecond:true,scenario:'candidate draws and benches all available Basics then passes; exactly two bodies',byStart:{},failedAfterDonation:0,seed,trials,singletons:0,wins:0,byTarget:{},failures:{},successTraces:[],maxSteps:0,sourceBonus:0};
  for(let i=0;i<trials;i++){
    randomState=(seed^Math.imul(i+1,0x9E3779B9))>>>0;
    const before=randomState,opening=pair();
    if(!opening.singleton)continue;
    tally.singletons++;if(opening.extraA)tally.sourceBonus++;
    const t=tally.byTarget[opening.target.join('+')]??={n:0,w:0};t.n++;const st=tally.byStart[opening.active]??={n:0,w:0};st.n++;
    const save=tally.successTraces.length<traceLimit;
    const initial=save?{active:opening.active,hand:[...opening.a.hand],prizes:[...opening.a.prizes],extraA:opening.extraA,extraB:opening.extraB,target:opening.target,randomStateBeforePair:before,trial:i}:null;
    const result=pilot(opening,save);tally.maxSteps=Math.max(tally.maxSteps,result.steps);
    if(result.success){tally.wins++;t.w++;st.w++;if(save)tally.successTraces.push({initial,...result});}
    else {tally.failures[result.reason]=(tally.failures[result.reason]??0)+1;if(result.donated)tally.failedAfterDonation++;}
  }
  return tally;
}
module.exports={doubleCrisisScreen};
if(require.main===module)console.log(JSON.stringify(doubleCrisisScreen({seed:Number(process.argv[2]||0x16a1c026),trials:Number(process.argv[3]||20000)}),null,2));
