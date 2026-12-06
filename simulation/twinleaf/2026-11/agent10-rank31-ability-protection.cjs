'use strict';
// Exact rank31 source scope: public board, candidate Psychic basics only.
// Guardian is inactive under Silent Lab/Path to the Peak. Enamorus itself
// never receives Guardian protection; Stealthy Hood is independent.
function protection(rows,stadium=''){
 const guardian=stadium!=='Silent Lab'&&stadium!=='Path to the Peak'&&rows.some(r=>r.name==='Enamorus V LOR');
 const tools=stadium!=='Jamming Tower';
 return rows.map(r=>Boolean((tools&&r.hood)||(guardian&&r.psychic&&r.name!=='Enamorus V LOR')));
}
const name=c=>c?.fullName??c?.name??'';
function nativeProtection(rows,stadium){
 const {toolCards}=require('./agent48-control-mobility.cjs');
 return protection(rows.map(x=>({name:name(x.getPokemonCard?.()),hood:toolCards(x).some(c=>c.name==='Stealthy Hood'),psychic:(x.energies?.cards??[]).some(c=>c.name==='Psychic Energy'||/^Psychic Energy(?: |$)/.test(name(c)))})),stadium);
}
module.exports={protection,nativeProtection};
