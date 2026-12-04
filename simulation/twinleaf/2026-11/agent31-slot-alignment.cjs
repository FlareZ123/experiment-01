'use strict';
// Pair fixed-card lists with minimum pre-shuffle slot changes. Uniform shuffle
// marginals are unchanged; common cards keep their reference positions.
// This is experimental input coupling, never a gameplay observation.
function alignSlots(reference,challenger){
 if(!Array.isArray(reference)||!Array.isArray(challenger)||reference.length!==challenger.length)throw Error('equal-length arrays required');
 const count=new Map();for(const id of challenger){if(typeof id!=='string'||!id)throw Error('invalid card id');count.set(id,(count.get(id)||0)+1);}
 const out=reference.map(id=>{if(typeof id!=='string'||!id)throw Error('invalid reference card id');const n=count.get(id)||0;if(!n)return null;count.set(id,n-1);return id;});
 const extra=[];for(const id of challenger){const n=count.get(id)||0;if(n){extra.push(id);count.set(id,n-1);}}
 let k=0;for(let i=0;i<out.length;i++)if(out[i]===null)out[i]=extra[k++];
 if(k!==extra.length||out.some(x=>typeof x!=='string'))throw Error('multiset mismatch');
 return out;
}
module.exports={alignSlots};
