import numpy as np
# T accelerator; V Shadow Rider V; C Clefairy; L Latias; B other Basic;
# E Psychic; F Fog Crystal; N Nest Ball; A Arven; R Float Stone; O other.
T,V,C,L,B,E,F,N,A,R,O=range(11)
COUNTS={'mew':[1,4,2,1,6,12,4,0,1,2,27], 'cresselia':[1,4,2,1,6,12,4,0,1,2,27], 'voltorb':[1,4,2,1,6,12,4,2,1,2,25]}
def evaluate(mode,seed=370037,n=300000):
 c=np.array(COUNTS[mode]); assert sum(c)==60
 rng=np.random.default_rng(seed); deck=np.repeat(np.arange(11),c)
 results=np.zeros(4,dtype=np.int64); valid=0
 for _ in range((n+9999)//10000):
  x=deck[np.argsort(rng.random((10000,60)),axis=1)]
  h7=np.stack([(x[:,:7]==i).sum(axis=1) for i in range(11)],axis=1)
  ok=h7[:,:5].sum(axis=1)>0; h7=h7[ok]; x=x[ok]; valid+=len(x)
  p=np.stack([(x[:,7:13]==i).sum(axis=1) for i in range(11)],axis=1)
  h=h7+np.eye(11,dtype=int)[x[:,13]]; rem=c-h-p
  def route(addF=0,addN=0,addR=0,allow_pivot=True):
   dt=(h[:,T]==0).astype(int);dv=(h[:,V]==0).astype(int)
   e=(h[:,E]==0).astype(int)*(mode!='voltorb')
   need2=np.maximum(0,(2 if mode=='voltorb' else 1)-h[:,V]-h[:,C]-dv)
   ok=((dt==0)|(rem[:,T]>0))&((dv==0)|(rem[:,V]>0))&((e==0)|(rem[:,E]>0))&(rem[:,V]+rem[:,C]-dv>=need2)
   pivot=(h7[:,T]>0)|((h[:,L]>0)|(h[:,R]+addR>0)) if allow_pivot else h7[:,T]>0
   fog=h[:,F]+addF; nest=h[:,N]+addN
   if mode=='voltorb': ok &= (nest>=dt)&(fog+nest-dt>=dv+need2)
   else: ok &= fog>=dt+dv+e+need2
   return ok&pivot
  direct=route(allow_pivot=False)
  access=route()
  ar=h[:,A]>0; float_available=(rem[:,R]>0).astype(int)
  arven=access|(ar&(rem[:,F]>0)&route(addF=1,addR=float_available))|(ar&(rem[:,N]>0)&route(addN=1,addR=float_available))|(ar&(rem[:,R]>0)&route(addR=1))
  results += [np.count_nonzero(h7[:,T]),np.count_nonzero(direct),np.count_nonzero(access),np.count_nonzero(arven)]
 return valid, results,results/valid
if __name__=='__main__':
 for mode in COUNTS:
  print(mode,evaluate(mode))
