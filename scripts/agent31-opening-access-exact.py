from math import comb
from functools import lru_cache

# V, other Basic, Squawk, Fog, Treasure, Nest, VIP, other non-Basic.
PACKAGES = {
    'labLean': (4,10,0,4,3,0,0,39),
    'leanNestOne': (4,10,0,4,3,1,0,38),
    'leanNest2': (4,10,0,4,3,2,0,37),
    'leanNestVip': (4,10,0,4,3,1,1,37),
    'unbuiltNestSquawk': (4,10,1,4,3,1,0,37),
}

def allocations(counts, n):
    if len(counts)==1:
        if 0<=n<=counts[0]:
            yield (n,),comb(counts[0],n)
        return
    for k in range(min(counts[0],n)+1):
        for tail,ways in allocations(counts[1:],n-k):
            yield (k,)+tail,comb(counts[0],k)*ways

def access_probability(seen, unseen, target):
    # Optimistic access: all search costs/space assumed payable.
    v,_,_,fog,treasure,nest,vip,_=seen
    if v>=target:return 1.
    need=target-v
    if fog+treasure+nest+2*vip<need:return 0.
    remaining_v=unseen[0]; n=sum(unseen)
    return sum(comb(remaining_v,p)*comb(n-remaining_v,6-p)
               for p in range(min(remaining_v-need,6)+1)
               if 0<=6-p<=n-remaining_v)/comb(n,6)

@lru_cache(None)
def squawk_probability(unseen,target):
    # By exchangeability, six additional draws can be sampled before
    # conditioning on the still-hidden six prizes.
    n=sum(unseen)
    return sum(w/comb(n,6)*access_probability(draw,tuple(a-b for a,b in zip(unseen,draw)),target)
               for draw,w in allocations(unseen,6))

def calculate(counts):
    assert sum(counts)==60
    valid=comb(60,7)-comb(60-sum(counts[:3]),7)
    out=dict(direct1=0.,direct2=0.,conditionalSquawk1=0.,conditionalSquawk2=0.,squawkWindow=0.,validMass=0.)
    for h,w in allocations(counts,7):
        if not sum(h[:3]):continue
        for i,k in enumerate(counts):
            rem=k-h[i]
            if rem<=0:continue
            seen=list(h);seen[i]+=1;seen=tuple(seen)
            unseen=tuple(a-b for a,b in zip(counts,seen))
            mass=w/valid*rem/53
            out['validMass']+=mass
            for t in (1,2):out[f'direct{t}']+=mass*access_probability(seen,unseen,t)
            # Narrow no-host/no-connector rescue only; not a full Squawk
            # policy or evidence that Squawk is generically inferior.
            if seen[2] and seen[0]+sum(seen[3:7])==0:
                out['squawkWindow']+=mass
                for t in (1,2):out[f'conditionalSquawk{t}']+=mass*squawk_probability(unseen,t)
    return out

if __name__=='__main__':
    for name,counts in PACKAGES.items():
        r=calculate(counts)
        assert abs(r['validMass']-1)<1e-10
        print(name,{k:round(v*100,5) for k,v in r.items()})
