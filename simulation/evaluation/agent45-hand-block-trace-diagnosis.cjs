'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const root=process.argv[2]||'artifacts/input';
function files(p){return fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(p,e.name)):[path.join(p,e.name)]);}
const clean=x=>typeof x==='string'?x.replace(/\s*\(#?\d+\)$/,'').replace(/\s+#\d+$/,''):x;
function board(b){if(!b)return null;return Object.fromEntries(Object.entries(b).filter(([k])=>['name','fullName','pokemon','card','printing','damage','hp','energies','energy','tools','cards','stage'].includes(k)));}
function player(p,hand){if(!p)return null;return {active:board(p.active),bench:p.bench.map(board).filter(x=>x&&Object.keys(x).length),stadium:p.stadium?.map(clean),prizes:p.prizes?.filter(x=>x.length).length,...(hand?{hand:p.hand?.map(clean)}:{})};}
const out=[];
for(const f of files(root).filter(x=>x.endsWith('.trace.json.gz')&&!x.includes('.abort.'))){
 const name=path.basename(f),match=name.match(/^(.*)-rank(\d+)-seed(\d+)-seat(\d+)\.trace\.json\.gz$/);if(!match)continue;
 const [,arm,rankS,seedS,seatS]=match,rank=Number(rankS),seat=Number(seatS);
 if(rank!==32&&arm!=='barbSecret')continue;
 const t=JSON.parse(zlib.gunzipSync(fs.readFileSync(f))),steps=t.steps??[],game=JSON.parse(fs.readFileSync(f.replace('.trace.json.gz','.game.json')));
 const snaps=[],box=[];
 for(let i=0;i<steps.length;i++){
  const step=steps[i],pre=i?steps[i-1].humanSummary:t.initialHumanSummary,post=step.humanSummary;
  const me=pre?.players?.[seat],you=post?.players?.[seat];
  if(!pre||!post||!me||!you)continue;
  const handBefore=me.hand??[],handAfter=you.hand??[];
  const gone=handBefore.filter(x=>!handAfter.includes(x)),added=handAfter.filter(x=>!handBefore.includes(x));
  const pending=pre.unresolvedPrompts?.filter(q=>q.playerId===me.playerId)??[];
  if(arm==='barbSecret'&&(gone.some(x=>x.includes('Secret Box'))||pending.some(q=>/discard|item.*tool|secret|stadium/i.test(q.message??'')&&step.turnBefore<=4)||added.some(x=>x.includes('Boost Shake'))&&step.turnBefore<=4)){
   box.push({ord:step.actionOrdinal,turn:step.turnBefore,type:step.actionType,gone:gone.map(clean),added:added.map(clean),pending:pending.map(q=>({type:q.type,msg:q.message,cards:q.cards.length})),afterHand:handAfter.map(clean)});
  }
  if(rank===32&&(step.turnAfter!==step.turnBefore||step.actionType==='AttackAction'||step.actionType==='PassTurnAction'||step.actionType==='ATTACK_ACTION'||step.actionType==='PASS_TURN_ACTION')){
   snaps.push({ord:step.actionOrdinal,turn:step.turnBefore,type:step.actionType,actor:step.playerSlot,preOwn:player(pre.players[seat],true),preEnemy:player(pre.players[1-seat],false),postOwn:player(post.players[seat],false),postEnemy:player(post.players[1-seat],false)});
  }
 }
 out.push({arm,rank,seat,winner:game.winner,turns:game.turns,attackTrace:game.attackTrace,box,snaps,activeShape:t.initialHumanSummary?.players?.[seat]?.active});
}
for(const x of out){if(x.rank===32&&['labLean','barbSecret'].includes(x.arm)){console.log('TRACE32 '+JSON.stringify(x));}else if(x.box.length){console.log('BOX '+JSON.stringify({arm:x.arm,rank:x.rank,seat:x.seat,box:x.box}));}}
fs.writeFileSync('trace-diagnosis.json',JSON.stringify(out,null,2));
