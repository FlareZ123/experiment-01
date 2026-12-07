'use strict';
function drawLinePriority({hasBasic,hasEvolution,handSize,hasRefill,mainLine,poisonLine,benchFree,spreadThreat,protectedBench}){
 if(hasEvolution||hasBasic||!benchFree)return -35;
 if(benchFree===1&&(!mainLine||!poisonLine||spreadThreat&&!protectedBench))return -35;
 return mainLine&&poisonLine?handSize<=4&&!hasRefill?125:80:58;
}
function gearPriority(name,{handSize,held,needsPokemon,needsFuel,poisonMissing,readyRat,canKO,koLastTurn,tmTargets,hasEnergy,hasStadium,canPayGH,needsPivot}){
 if(held.includes(name))return -10;
 if(name==="Lillie's Determination")return handSize<=3?210:handSize<=5?140:70;
 if(name==='Teammates')return koLastTurn&&(needsPokemon||needsFuel||poisonMissing)?250:-20;
 if(name==="Koga's Trap")return readyRat&&canKO&&poisonMissing?260:20;
 if(name==='Piers')return needsPokemon&&needsFuel?205:needsPokemon||needsFuel?145:10;
 if(name==='Arven')return tmTargets>=2||readyRat&&needsPivot?225:tmTargets>0||needsPokemon?120:30;
 if(name==='Guzma & Hala')return canPayGH&&(!hasStadium||needsFuel||tmTargets&&hasEnergy)?195:!hasStadium?120:15;
 if(name==='Guzma')return needsPivot&&readyRat&&canKO?230:40;
 if(name==="Lana's Aid")return needsPokemon&&koLastTurn?95:25;
 return 0;
}
module.exports={drawLinePriority,gearPriority};
