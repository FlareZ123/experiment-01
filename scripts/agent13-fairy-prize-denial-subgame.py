from functools import lru_cache
from dataclasses import dataclass
import json

@dataclass(frozen=True)
class A:
    name: str
    hp: int
    kind: str

def solve(line, payloads, gx=True, start='candidate', fairy_zone=False, belt=False):
    # Restricted adversarial subgame; fixed promotion order, already powered,
    # no gust/retreat/heal/lock or alternate Active. Never a game simulation.
    @lru_cache(None)
    def visit(actor,i,damage,rd,prizes,gx,guard,steps):
        if rd>=280: return (1,-prizes),()
        if i==len(line): return (0,-prizes),()
        if steps==0: return (0,-prizes),('horizon',)
        a=line[i]
        if actor=='candidate':
            n=70 if a.kind=='M' else max(0,(10+rd+(30 if belt else 0))*(2 if fairy_zone else 1)-(80 if guard=='iron' else 0)) if guard!='covert' else 0
            val,tail=visit('opponent',i,damage,rd+n,prizes,gx,'none',steps-1)
            return val,(f'{a.name}: {n} to Regidrago ({rd+n})',)+tail
        outcomes=[]
        for p in payloads:
            if p=='Timeless' and not gx: continue
            base={'Shred':80,'Phantom':200,'Timeless':150,'Rolling Iron':200,'Covert Flight':70,'Dominating Echo':140,'Kaiser Tackle':280}[p]
            hurt=base if a.kind=='J' or p=='Shred' else 0
            ko=damage+hurt>=a.hp
            pp=prizes+int(ko and a.kind=='M')
            newi=i+int(ko); newd=0 if ko else damage+hurt
            newrd=rd+(60 if p=='Kaiser Tackle' else 0)
            nextguard={'Rolling Iron':'iron','Covert Flight':'covert'}.get(p,'none')
            val,tail=visit('opponent' if p=='Timeless' else 'candidate',newi,newd,newrd,pp,gx and p!='Timeless',nextguard,steps-1)
            outcomes.append((val,(f'Regidrago {p}: {hurt} to {a.name}'+(f' KO; +{pp-prizes} prize' if ko else ''),)+tail))
        return min(outcomes,key=lambda x:x[0])
    return visit(start,0,0,0,0,gx,'none',16)

if __name__=='__main__':
    m=A('Mimikyu+Charm',120,'M'); m0=A('Mimikyu',70,'M'); j=A('Jynx',100,'J')
    ps=('Shred','Phantom','Timeless','Rolling Iron','Covert Flight','Dominating Echo','Kaiser Tackle')
    profiles={'parent_two':((m,m0),False,False),'parent_three':((m,m0,m0),False,False),'jynx_plain':((m,j),False,False),'jynx_fairy':((m,j),True,False),'jynx_belt':((m,j),False,True),'jynx_full':((m,j),True,True),'jynx_no_charm':((m0,j),True,True)}
    rows=[]
    for name,(line,fairy,belt) in profiles.items():
        for start in ['candidate','opponent']:
            for gx in [False,True]:
                v,p=solve(line,ps,gx,start,fairy,belt)
                rows.append(dict(profile=name,first_actor=start,gx_available=gx,regidrago_KO_forced=bool(v[0]),max_prizes_given_before_result=-v[1],adversarial_trace=p))
    assert all(r['regidrago_KO_forced'] and r['max_prizes_given_before_result']==1 for r in rows if r['profile']=='jynx_full')
    assert not any(r['regidrago_KO_forced'] for r in rows if r['profile']=='parent_two')
    assert not any(r['regidrago_KO_forced'] for r in rows if r['profile']=='jynx_plain' and r['first_actor']=='opponent')
    print(json.dumps(rows,indent=2))
