"""Attack-only anti-Shred certificate; not a full game or rank policy."""
from functools import lru_cache
from dataclasses import dataclass
import json
@dataclass(frozen=True)
class A:
    name:str; hp:int; kind:str
PAYLOADS=('Shred','Phantom','Timeless','Rolling Iron','Covert Flight','Dominating Echo','Kaiser Tackle','Trifrost','Dragon Impact','Ryuno Glide','Retribution Strike','Wide Blast','Overclock','Jet Headbutt')

def solve(line,start,boost,gx,initial_damage=0,target_hp=280):
    @lru_cache(None)
    def visit(actor,i,damage,rd,prizes,gx,guard,steps):
        if rd>=target_hp:return (1,-prizes),()
        if i==len(line):return (0,-prizes),()
        if not steps:return (0,-prizes),('horizon',)
        a=line[i]
        if actor=='candidate':
            if a.kind=='M':hit=70
            else:
                base={'R':30+3*rd,'J':10+rd,'D':3*rd}[a.kind]
                hit=0 if guard=='covert' and a.kind=='J' else max(0,base-(80 if guard=='iron' else 0))
            val,path=visit('opponent',i,damage,rd+hit,prizes,gx,'none',steps-1)
            return val,(f'{a.name} -> {hit} ({rd+hit} total)',)+path
        options=[]
        for p in PAYLOADS:
            if p=='Timeless' and not gx:continue
            raw={'Shred':80,'Phantom':200,'Timeless':150,'Rolling Iron':200,'Covert Flight':70,'Dominating Echo':140,'Kaiser Tackle':280,'Trifrost':110,'Dragon Impact':300,'Ryuno Glide':330,'Retribution Strike':20+rd,'Wide Blast':0,'Overclock':0,'Jet Headbutt':70}[p]
            hit=0 if raw==0 else raw+boost
            if a.kind=='M' and p!='Shred':hit=0
            ko=damage+hit>=a.hp
            pp=prizes+int(ko and a.kind!='J')
            newrd=rd+(60 if p=='Kaiser Tackle' else 0)
            newguard={'Rolling Iron':'iron','Covert Flight':'covert'}.get(p,'none')
            v,path=visit('opponent' if p=='Timeless' else 'candidate',i+int(ko),0 if ko else damage+hit,newrd,pp,gx and p!='Timeless',newguard,steps-1)
            options.append((v,(f'{p}: {hit} to {a.name}'+(f' KO; +{pp-prizes} prize' if ko else ''),)+path))
        return min(options,key=lambda x:x[0])
    return visit(start,0,initial_damage,0,0,gx,'none',16)

if __name__=='__main__':
    m=A('Mimikyu+Charm',120,'M'); m0=A('Mimikyu',70,'M'); r=A('Raticate',70,'R'); j=A('Jynx',100,'J');d=A('Hisuian Decidueye',160,'D')
    profiles={'parent_two':(m,m0),'parent_three':(m,m0,m0),'raticate':(m,r),'raticate_no_charm':(m0,r),'jynx_plain':(m,j),'decidueye':(m,d)}
    rows=[]
    for key,line in profiles.items():
        for start in ('candidate','opponent'):
            for boost in (0,20):
                for gx in (False,True):
                    for initial in (0,10,20):
                        v,p=solve(line,start,boost,gx,initial)
                        rows.append(dict(profile=key,first_actor=start,muscle_band=bool(boost),gx_available=gx,initial_active_damage=initial,forced_ko=bool(v[0]),prizes_yielded=-v[1],trace=p))
    clean=[x for x in rows if x['profile']=='raticate' and x['initial_active_damage']==0]
    assert len(clean)==8 and all(x['forced_ko'] and x['prizes_yielded']==1 for x in clean)
    assert all(x['forced_ko'] for x in rows if x['profile']=='raticate' and x['initial_active_damage']==10)
    assert all(not x['forced_ko'] for x in rows if x['profile']=='raticate' and x['initial_active_damage']==20 and x['muscle_band'] and x['first_actor']=='opponent')
    assert all(not x['forced_ko'] for x in rows if x['profile']=='raticate_no_charm' and x['first_actor']=='opponent')
    print(json.dumps(rows,indent=2))
