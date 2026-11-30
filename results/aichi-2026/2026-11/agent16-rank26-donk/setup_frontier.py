from fractions import Fraction as F
from math import comb
from collections import Counter
import json

def C(n,k):
    return comb(n,k) if 0<=k<=n else 0

def bonus_probs(basics, opponent_basics):
    p=F(C(60-basics,7),C(60,7)); q=F(C(60-opponent_basics,7),C(60,7))
    result=[(1-q)/(1-p*q)]
    result.extend((1-p)*(1-q)*q**k/(1-p*q) for k in range(1,47))
    result.append((1-p)*q**47/(1-p*q))
    assert sum(result)==1
    return result

def decision(initial, final, target, priority=(0,1), ordinary_cap=None):
    # Ordinary Basics, Lele, Radiant; initial Active is chosen before bonus.
    # Defer optional benching until after bonus. Priority means sacrifice first.
    o,l,r=initial; O,L,R=final
    avail=[L,R]; forced=[0,0]
    if o: ordinary_active=1
    else:
        ordinary_active=0
        for i in priority:
            if (l,r)[i]: forced[i]=1; break
    assert ordinary_active+sum(forced)==1
    ordinary_used=min(O, target-sum(forced))
    needed=min(target,O+L+R)-ordinary_used-sum(forced)
    used=forced.copy()
    for i in priority:
        u=min(needed,avail[i]-used[i]);used[i]+=u;needed-=u
    assert needed==0
    bodies=ordinary_used+sum(used)
    assert bodies==min(target,O+L+R)
    assert sum(used)==max(sum(forced),bodies-O)
    if ordinary_cap is not None:
        bodies+=min(O-ordinary_used, max(0,ordinary_cap-bodies))
    return bodies,used

def exact(basics=14,opponent_basics=12,targets=(2,3,6),priority=(0,1)):
    ordinary=basics-2;other=60-basics
    valid=C(60,7)-C(other,7)
    accum={t:Counter() for t in targets}
    total=F(0)
    for k,pk in enumerate(bonus_probs(basics,opponent_basics)):
        counts={t:Counter() for t in targets}
        den=valid*C(53,k)
        for l in range(2):
          for r in range(2):
            for o in range(ordinary+1):
              hother=7-o-l-r
              initial_weight=C(ordinary,o)*C(other,hother)
              if not initial_weight or o+l+r==0: continue
              for lb in range(2-l):
                for rb in range(2-r):
                  for ob in range(ordinary-o+1):
                    w=initial_weight*C(ordinary-o,ob)*C(other-hother,k-ob-lb-rb)
                    if not w:continue
                    initial=(o,l,r);final=(o+ob,l+lb,r+rb)
                    for t in targets:
                      n,used=decision(initial,final,t if isinstance(t,int) else t[0],priority,None if isinstance(t,int) else t[1])
                      c=counts[t]; c['mass']+=w
                      c['singleton']+=w*(n==1)
                      c['three_or_more']+=w*(n>=3)
                      c['any_trigger_deployed']+=w*bool(sum(used))
                      c['lele_deployed']+=w*used[0]
                      c['radiant_deployed']+=w*used[1]
                      c['both_deployed']+=w*(sum(used)==2)
                      c['any_trigger_available']+=w*bool(final[1]+final[2])
                      c['forced_initial_trigger']+=w*(o==0)
                      c['two_bodies_and_no_trigger_deployed']+=w*(n>=2 and sum(used)==0)
                      c['additional_trigger_beyond_forced_active']+=w*(sum(used)>(o==0))
                      c['total_bodies']+=w*n
        for t in targets:
            assert counts[t]['mass']==den,(k,t,counts[t]['mass'],den)
            for key,v in counts[t].items():accum[t][key]+=pk*F(v,den)
        total+=pk
    assert total==1
    assert len({a['singleton'] for a in accum.values()})==1
    return accum

def test():
    r=exact()
    assert abs(float(r[2]['singleton'])-.3750679602)<1e-10
    assert r[2]['singleton']==r[3]['singleton']==r[6]['singleton']
    assert r[2]['any_trigger_deployed']<r[3]['any_trigger_deployed']<r[6]['any_trigger_deployed']
    s=exact(priority=(1,0))
    for t in (2,3,6):
        assert r[t]['lele_deployed']==s[t]['radiant_deployed']
        assert r[t]['radiant_deployed']==s[t]['lele_deployed']
        assert r[t]['any_trigger_deployed']==s[t]['any_trigger_deployed']
    assert decision((0,1,1),(1,1,1),2)==(2,[1,0])
    assert decision((1,0,0),(1,1,1),2)==(2,[1,0])
    assert decision((1,0,0),(2,1,1),2)==(2,[0,0])
    assert decision((0,0,1),(2,0,1),2)==(2,[0,1])
    h=exact(targets=(2,(2,3),(2,6),3,6))
    assert h[2]['any_trigger_deployed']==h[(2,3)]['any_trigger_deployed']==h[(2,6)]['any_trigger_deployed']
    assert h[(2,3)]['three_or_more']>0
    assert h[(2,3)]['three_or_more']==h[(2,6)]['three_or_more']
    assert decision((1,0,0),(4,1,1),2,ordinary_cap=3)==(3,[0,0])
    assert decision((0,0,1),(3,0,1),2,ordinary_cap=6)==(4,[0,1])

# Counts matched to the source pool by Agent47:
# results/methodology/2026-11/agent47-first-turn-supporter-access-after-draw-20261129.md
RANK_BASICS={1:14,2:14,3:11,4:13,5:11,6:4,7:12,8:10,9:11,10:15,11:11,12:15,13:11,14:14,15:14,16:11,17:13,18:16,19:16,20:14,21:14,22:12,24:4,26:12,27:15,29:4,30:16,31:15,32:13}

if __name__=='__main__':
    test()
    rows=[]
    for b in (14,16):
      targets=(2,(2,3),(2,6),3,6)
      results={o:exact(b,o,targets=targets) for o in sorted(set(RANK_BASICS.values())|{6,18,24})}
      for t in targets:
        for rank,opp in RANK_BASICS.items():
          a=results[opp][t]
          rows.append(dict(basics=b,rank=rank,opponent_basics=opp,target=t,**{k:float(v) for k,v in a.items()}))
        keys=results[12][t].keys()
        mean={k:float(sum(results[o][t][k] for o in RANK_BASICS.values())/len(RANK_BASICS)) for k in keys}
        rows.append(dict(basics=b,rank='29 authenticated mean',target=t,**mean))
    print(json.dumps(rows,indent=2))
