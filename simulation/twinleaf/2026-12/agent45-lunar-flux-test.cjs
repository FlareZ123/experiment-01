'use strict';const a=require('node:assert/strict');const {need,allowRanger}=require('./agent45-lunar-flux.cjs');
a.equal(need('Lunatone','Dimension Valley'),2);a.equal(need('Mimikyu','Wondrous Labyrinth Prism Star'),3);
a.equal(allowRanger({raw:360,hp:280,preventBasic:true,reduction:0,funded:true}),true);
a.equal(allowRanger({raw:270,hp:280,preventBasic:true,reduction:0,funded:true}),false);
a.equal(allowRanger({raw:300,hp:280,preventBasic:false,reduction:80,funded:true}),true);
console.log('Flux pure tests passed');
