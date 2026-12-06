#!/usr/bin/env python3
"""Exact opening deal model: no opponent mulligan, postdraw supporter, or board effects."""
from math import comb
from itertools import product
for name,b,k in [('LabLean',14,11),('Nest-only',14,12),('Azelf',15,11)]:
    den=comb(60,7)-comb(60-b,7)
    z=comb(60-k,7)-comb(60-k-(b-4),7)
    print(name, 'mulligan',comb(60-b,7)/comb(60,7),
          'no_direct_core_after_draw',z/den*(53-k)/53)
# A=1,V=4,other Basics=10,Fog=4,Psychic=12,Valley=1,other=28.
sizes=[1,4,10,4,12,1,28]
den=comb(60,7)-comb(45,7)
stats=dict(budget=0.,unprized=0.,direct_azelf=0.,direct_azelf_corefuel=0.)
for h in product(*(range(min(n,7)+1) for n in sizes)):
    if sum(h)!=7 or sum(h[:3])==0: continue
    w=1
    for n,k in zip(sizes,h): w*=comb(n,k)
    for i,n in enumerate(sizes):
        if n==h[i]: continue
        q=list(h);q[i]+=1
        a,v,b,f,e,d,o=q
        p=w/den*(n-h[i])/53
        if a: stats['direct_azelf']+=p
        if a and v and (e or d): stats['direct_azelf_corefuel']+=p
        if f<int(not a)+int(not v)+int(not(e or d)): continue
        stats['budget']+=p
        pa=6/52 if not a else 0
        pv=comb(6,4)/comb(52,4) if not v else 0
        pav=comb(6,5)/comb(52,5) if not a and not v else 0
        stats['unprized']+=p*(1-pa-pv+pav)
print(stats)
assert abs(stats['unprized']-.25148632984149993)<1e-10
