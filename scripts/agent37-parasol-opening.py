"""Exact no-mulligan-bonus opening opportunity; not an actual play/win estimate."""
from math import comb
from itertools import product, combinations

N=60
# W=Mimikyu, V=Shadow Rider V, B=other basics, P=Parasol, A=Arven, F=Fog, R=rest.
def estimate(w,v,b,p,a,f):
    caps=(w,v,b,p,a,f,N-w-v-b-p-a-f)
    W,V,B,P,A,F,R=range(7)
    denom=comb(N,7)-comb(N-w-v-b,7)
    def remaining_groups_possible(rem,groups):
        assert len(set(groups))==len(groups)
        prob=0.0
        for k in range(len(groups)+1):
            for sub in combinations(groups,k):
                n=sum(rem[g] for g in sub)
                term=comb(52-n,6-n)/comb(52,6) if n<=6 else 0.0
                prob+=(-1)**k*term
        return prob
    ans=dict(wall_start=0.,wall_core_direct=0.,wall_shield_first=0.,wall_shield_second=0.,wall_core_shield_first=0.,wall_core_shield_second=0.,wall_shield_via_arven_only=0.,no_basic_mulligan=1-denom/comb(N,7))
    for h in product(*(range(min(c,7)+1) for c in caps[:-1])):
        h=h+(7-sum(h),)
        if h[R]<0 or h[R]>caps[R] or not h[W]:continue
        weight=1/denom
        for cap,n in zip(caps,h):weight*=comb(cap,n)
        ans['wall_start']+=weight
        for drawn in range(7):
            if caps[drawn]==h[drawn]:continue
            d=list(h);d[drawn]+=1
            rem=tuple(c-n for c,n in zip(caps,d))
            mass=weight*(caps[drawn]-h[drawn])/53
            first=bool(d[P]);second=first or bool(d[A])
            if d[V]:core_direct=[]
            elif d[F]:core_direct=[V]
            else:core_direct=None
            if core_direct is not None:ans['wall_core_direct']+=mass*remaining_groups_possible(rem,core_direct)
            if first:
                ans['wall_shield_first']+=mass
                if core_direct is not None:ans['wall_core_shield_first']+=mass*remaining_groups_possible(rem,core_direct)
            if second:
                shield_groups=[] if first else [P]
                shield_prob=remaining_groups_possible(rem,shield_groups)
                ans['wall_shield_second']+=mass*shield_prob
                if not first:ans['wall_shield_via_arven_only']+=mass*shield_prob
                core=core_direct if core_direct is not None else ([V,F] if d[A] else None)
                if core is not None:ans['wall_core_shield_second']+=mass*remaining_groups_possible(rem,shield_groups+core)
    return ans
if __name__=='__main__':
    for label,counts in [('Core',(2,4,7,2,2,4)),('Dense',(3,4,7,2,2,4)),('Dense+Wall',(4,4,7,2,2,4)),('Dense+Parasol',(3,4,7,3,2,4)),('Dense+Arven',(3,4,7,2,3,4)),('Dense+All',(4,4,7,3,3,4))]:
        print(label, {k:round(100*v,4) for k,v in estimate(*counts).items()})
