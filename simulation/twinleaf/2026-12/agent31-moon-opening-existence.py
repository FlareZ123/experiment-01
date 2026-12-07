"""Permissive deterministic connector thought experiment, not a game simulator.
Conditional on a legal opening, selects the starter existentially after sampling
the first draw and six prizes. Does not model opponent locks, actual AI policy,
bench space, stochastic draw supporters, or every legal search/discard route.
"""
import random,time,functools
K='MVCLTB FQEXSAZPGO'.replace(' ','');I={k:i for i,k in enumerate(K)}
BASIC='MVCLTB'; FO='MVCLTE'; TR='MVCLT'; ITEM='XFQP'; TOOL='SZ'
def count(seq):
 c=[0]*len(K)
 for k in seq:c[I[k]]+=1
 return c

def route(h,d,start,limit):
 def has(h,k):return h[I[k]]>0
 def core(h):return start in 'VC' or has(h,'V') or has(h,'C')
 def moon(h):return start=='M' or has(h,'M')
 def piv(h,sup):return start in 'ML' or any(has(h,k) for k in 'LSP') or (not sup and has(h,'G'))
 def enough(h,d,fuel):return fuel>=2 or (has(h,'X') and d[I['E']]>=2-fuel)
 def goal(h,d,fuel,sup):return moon(h) and core(h) and has(h,'E') and piv(h,sup) and enough(h,d,fuel)
 @functools.lru_cache(None)
 def dfs(h,d,fuel,sup,seal,lele,depth):
  if goal(h,d,fuel,sup):return True
  if depth<=0:return False
  wanted=set()
  if not moon(h):wanted.add('M')
  if not core(h):wanted.update('VC')
  if not has(h,'E'):wanted.add('E')
  if not piv(h,sup):wanted.update('LSP');wanted.update('G' if not sup else '')
  if not enough(h,d,fuel):wanted.add('X')
  if not sup and not has(h,'A'):wanted.add('A')
  if not sup and not lele and not has(h,'T'):wanted.add('T')
  if not seal and (start=='V' or has(h,'V')) and not has(h,'Z'):wanted.add('Z')
  if not seal and has(h,'Z') and start!='V' and not has(h,'V'):wanted.add('V')
  wanted.update('FQ')
  def next_(spend,acquire,f=0,s=False,z=False,l=False):
   hh=list(h);dd=list(d)
   for k in spend:
    j=I[k];hh[j]-=1
    if hh[j]<0:return False
   for k in acquire:
    j=I[k];dd[j]-=1
    if dd[j]<0:return False
    hh[j]+=1
   return dfs(tuple(hh),tuple(dd),min(2,fuel+f),sup or s,seal or z,lele or l,depth-1)
  if has(h,'F'):
   for t in FO:
    if t in wanted and has(d,t) and next_('F',t):return True
  if has(h,'Q'):
   pitch=[k for k in K if has(h,k) and (k=='O' or h[I[k]]>1 or k=='B' or (k=='E' and (h[I[k]]>1 or has(h,'F'))))]
   for t in TR:
    if t in wanted and has(d,t):
     for k in pitch:
      if next_('Q'+k,t,f=int(k=='E')):return True
  if not lele and has(h,'T') and not sup:
   for t in 'AG':
    if t in wanted and has(d,t) and next_('T',t,l=True):return True
  if not sup and has(h,'A'):
   items=['']+[k for k in ITEM if k in wanted and has(d,k)]
   tools=['']+[k for k in TOOL if k in wanted and has(d,k)]
   for item in items:
    for tool in tools:
     if item+tool and next_('A',item+tool,s=True):return True
  if not seal and has(h,'Z') and (start=='V' or has(h,'V')):
   for t in K:
    if t in wanted and has(d,t) and next_('Z',t,z=True):return True
  return False
 return dfs(tuple(h),tuple(d),0,False,False,False,limit)

def experiment(x,n=30000,seed=31071207):
 counts={'M':1,'V':4,'C':2,'L':1,'T':1,'B':5,'F':4,'Q':3,'E':12,'X':x,'S':2,'A':1,'Z':1,'P':1,'G':1};counts['O']=60-sum(counts.values());deck=list(''.join(k*v for k,v in counts.items()))
 rng=random.Random(seed);seen=mull=0;stage=[0]*4;t=time.time()
 while seen<n:
  rng.shuffle(deck);opening=deck[:7];starts=set(opening)&set(BASIC)
  if not starts:mull+=1;continue
  seen+=1;h0=count(deck[:8]);d=count(deck[14:])
  # First draw at position 7; prize set positions 8..13, exchangeable after opening hand.
  for idx,lim in enumerate([0,2,4,7]):
   ok=False
   for s in sorted(starts,key=lambda s:'MLVCTB'.index(s)):
    h=h0[:];h[I[s]]-=1
    if route(h,d,s,lim):ok=True;break
   if ok:
    for j in range(idx,4):stage[j]+=1
    break
 print(dict(compressors=x,trials=n,mulligans=mull,access_by_depth=stage,elapsed=round(time.time()-t,2)),flush=True)
if __name__=='__main__':
 for x in [1,2]:experiment(x)
