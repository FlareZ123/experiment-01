"""Optimistic legal first-turn route existence, conditional on a non-mulligan 7.
No opposing card effects, no extra mulligan draw, no draw/search outside listed
channels. Exact physical prize custody and discard costs; hindsight route choice
is deliberately an optimistic planning envelope, not a live playing policy.
"""
from collections import Counter
from functools import lru_cache
from itertools import combinations
import json, random, sys

# V=Shadow Rider V, B=Binacle, E=Barbaracle, H=Brooklet, S=other Stadium,
# Q=Boost Shake, F=Fog Crystal, N=Nest Ball, U=Ultra Ball, A=Forest Seal,
# X=Heavy Ball, P=Battle VIP Pass, C=Computer Search, K=Secret Box,
# O=other Basic, Y=Psychic Energy, Z=other cards (irrelevant to this route).
KINDS='VBEHSQFNUAXPCKOYZ'
I={c:i for i,c in enumerate(KINDS)}
BASE=dict(V=4,B=2,E=2,H=2,S=3,Q=2,F=3,N=1,U=2,A=1,X=1,P=0,C=0,K=0,O=6,Y=12)

def composition(**change):
    d=BASE|change
    d['Z']=60-sum(d.values())
    assert d['Z']>=0
    return tuple(d.get(k,0) for k in KINDS)

VARIANTS={
    'v1': composition(),
    'four-shake': composition(Q=4),
    'vip-four-shake': composition(Q=4,P=4,N=0,U=0,F=2),
    'vip-seal-four-shake': composition(Q=4,P=4,N=0,U=0,F=3,A=2),
    'secret-vip-seal': composition(Q=4,P=4,N=0,U=0,F=3,A=2,K=1),
    'computer-vip-seal': composition(Q=4,P=4,N=0,U=0,F=3,A=2,C=1),
    'secret-brooklet3': composition(Q=4,P=4,N=0,U=0,F=3,A=2,K=1,H=3),
}

def counts(cards):
    out=[0]*len(KINDS)
    for c in cards: out[c]+=1
    return tuple(out)

def change(x,k,n):
    y=list(x);y[I[k]]+=n
    return tuple(y)

def choices(h,n):
    # Enumerate physical discard combinations with exact multiset custody.
    pool=[k for k in KINDS for _ in range(h[I[k]])]
    for c in set(combinations(pool,n)):
        y=h
        for k in c:y=change(y,k,-1)
        yield y

def route(h,d,p,active,need_energy=False):
    # Active chosen from original seven, no additional voluntary Basics needed.
    h=change(h,active,-1)
    v,b=active=='V',active=='B'
    if not d[I['E']]:return False
    if not h[I['Q']] and not (h[I['A']] or h[I['C']] or h[I['K']]):return False
    @lru_cache(None)
    def dfs(h,d,p,v,b,stad,used_seal,energy):
        def have(k):return h[I[k]]>0
        def in_deck(k):return d[I[k]]>0
        # Needed held Basics and Energy may be committed without opportunity
        # cost to the specified target. Hold spare copies for discard costs.
        if not v and have('V'):return dfs(change(h,'V',-1),d,p,True,b,stad,used_seal,energy)
        if not b and have('B'):return dfs(change(h,'B',-1),d,p,v,True,stad,used_seal,energy)
        if need_energy and not energy and v and have('Y'):
            return dfs(change(h,'Y',-1),d,p,v,b,stad,used_seal,True)
        if not stad and have('H'):
            return dfs(change(h,'H',-1),d,p,v,b,'H',used_seal,energy)
        if stad=='H' and not b and in_deck('B'):
            return dfs(h,change(d,'B',-1),p,v,True,stad,used_seal,energy)
        if v and b and stad and have('Q') and (energy or not need_energy):return True
        if not have('Q') and not (have('A') and not used_seal or have('C') or have('K')):return False
        if not stad and have('S') and dfs(change(h,'S',-1),d,p,v,b,'S',used_seal,energy):return True
        missing=[k for k,yes in [('V',v),('B',b)] if not yes]
        if have('F'):
            targets=(['V'] if not v else [])+(['Y'] if need_energy and not energy else [])
            for k in targets:
                if in_deck(k) and dfs(change(change(h,'F',-1),k,1),change(d,k,-1),p,v,b,stad,used_seal,energy):return True
        if have('N'):
            for k in missing:
                if in_deck(k) and dfs(change(change(h,'N',-1),k,1),change(d,k,-1),p,v,b,stad,used_seal,energy):return True
        if have('P'):
            targets=[k for k in missing if in_deck(k)]
            if targets:
                dd=d
                for k in targets:dd=change(dd,k,-1)
                if dfs(change(h,'P',-1),dd,p,v or 'V' in targets,b or 'B' in targets,stad,used_seal,energy):return True
        if have('X'):
            for k in missing:
                if p[I[k]] and dfs(change(change(h,'X',-1),k,1),d,change(p,k,-1),v,b,stad,used_seal,energy):return True
        if v and have('A') and not used_seal:
            targets=missing+(['H','S'] if not stad else [])+(['Q'] if not have('Q') else [])+(['Y'] if need_energy and not energy else [])
            if any(p[I[k]] for k in missing):targets+=['X']
            for k in targets:
                if in_deck(k) and dfs(change(change(h,'A',-1),k,1),change(d,k,-1),p,v,b,stad,True,energy):return True
        if have('U'):
            for k in missing:
                if not in_deck(k):continue
                for hh in choices(change(h,'U',-1),2):
                    if dfs(change(hh,k,1),change(d,k,-1),p,v,b,stad,used_seal,energy):return True
        if have('C'):
            targets=missing+(['H','S'] if not stad else [])+(['Q'] if not have('Q') else [])+(['Y'] if need_energy and not energy else [])+(['A'] if not used_seal and not have('A') else [])
            for k in targets:
                if not in_deck(k):continue
                for hh in choices(change(h,'C',-1),2):
                    if dfs(change(hh,k,1),change(d,k,-1),p,v,b,stad,used_seal,energy):return True
        if have('K'):
            # Search one Item, one Tool, one Stadium. The fetched Supporter
            # cannot be played going first; irrelevant to this target.
            for hh in choices(change(h,'K',-1),3):
                itemopts=[None]+[k for k in ['Q','F','N','P','X','U'] if in_deck(k)]
                stadopts=[None]+[k for k in ['H','S'] if in_deck(k) and not stad]
                for item in itemopts:
                    for st in stadopts:
                        hh2,dd=hh,d
                        for k in [item,st,'A' if in_deck('A') and not used_seal else None]:
                            if k:hh2=change(hh2,k,1);dd=change(dd,k,-1)
                        if dfs(hh2,dd,p,v,b,stad,used_seal,energy):return True
        return False
    return dfs(h,d,p,v,b,'',False,False)

def run(n=10000,seed=451205):
    result={}
    for name,co in VARIANTS.items():
        rng=random.Random(seed)
        pop=[i for i,c in enumerate(co) for _ in range(c)]
        ok=energized=0;mulls=0
        for _ in range(n):
            while True:
                deal=rng.sample(pop,14)
                start=counts(deal[:7])
                active=next((k for k in ['V','B','O'] if start[I[k]]),None)
                if active:break
                mulls+=1
            h=counts(deal[:7]+deal[13:14]);p=counts(deal[7:13]);d=tuple(co[i]-h[i]-p[i] for i in range(len(co)))
            yes=route(h,d,p,active)
            ok+=yes
            energized+=yes and route(h,d,p,active,True)
        result[name]={'deck':dict(zip(KINDS,co)),'trials':n,'route':ok,'energized':energized,'mulligans':mulls,'seed':seed}
        print(name,result[name],flush=True)
    return result
if __name__=='__main__':
    n=int(sys.argv[1]) if len(sys.argv)>1 else 10000
    out=run(n)
    if len(sys.argv)>2:
        with open(sys.argv[2],'w') as f:json.dump(out,f,indent=2)
