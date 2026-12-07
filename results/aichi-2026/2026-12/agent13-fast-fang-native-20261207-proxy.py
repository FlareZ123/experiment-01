"""Simplified lock-free immediate Fang proxy. Not a game simulator or a bound."""
from collections import Counter
from random import Random
import json,sys
BASE=Counter({'rat':4,'otherbasic':6,'raticate':4,'otherevo':3,'salvatore':4,'laser':4,'fuel':8,'poffin':4,'ultra':2,'mail':2,'ace':1,'switch':2,'float':1,'capsule':1,'lillie':2,'guzma':1,'koga':1,'vs':1,'lana':1,'teammates':1,'valley':1,'artazon':1,'blower':1,'persistent':4})
assert sum(BASE.values())==60
def need(h,active):
    g=[]
    if not active and not (h['rat'] or h['poffin'] or h['artazon']):g.append('basic')
    if not active and not (h['switch'] or h['float']):g.append('pivot')
    for x in ('salvatore','laser','fuel'):
        if not h[x]:g.append(x)
    return g
def pay(h,n,active):
    keep=Counter({x:1 for x in ('salvatore','laser','fuel') if h[x]})
    if not active:
        for names in [('rat','poffin','artazon'),('switch','float')]:
            v=next((x for x in names if h[x]),None)
            if v:keep[v]=1
    order=['otherevo','raticate','otherbasic','persistent','lillie','ultra','mail','guzma','koga','vs','lana','teammates','valley','blower','capsule','artazon','float','poffin','switch','rat','laser','salvatore','fuel']
    spare=[x for x in order for _ in range(max(0,h[x]-keep[x]))]
    if len(spare)<n:return False
    for x in spare[:n]:h[x]-=1
    return True
def take(deck,h,options,rng):
    for x in options:
        if x in deck:deck.remove(x);h[x]+=1;return x
def trial(base,ace,rng):
    deck0=list(base.elements())
    while True:
        deck=deck0[:];rng.shuffle(deck);h=Counter(deck[:7]);deck=deck[7:]
        if h['rat'] or h['otherbasic']:break
    active=bool(h['rat']);h['rat' if active else 'otherbasic']-=1
    deck=deck[6:];h[deck.pop(0)]+=1
    raw=active and not need(h,active) and 'raticate' in deck
    for _ in range(3):
        missing=need(h,active)
        if not missing or not h['mail']:break
        h['mail']-=1;top=deck[:4];deck=deck[4:]
        wanted=[]
        for k in missing:
            if k=='basic':wanted.extend(['poffin','artazon'])
            elif k=='pivot':wanted.extend(['switch','float'])
            elif k!='fuel':wanted.append(k)
        if not h['ace'] and ace!='none':wanted.append('ace')
        c=next((x for x in wanted if x in top),None)
        if c:top.remove(c);h[c]+=1
        deck.extend(top);rng.shuffle(deck)
    missing=need(h,active)
    if missing and h['ace'] and ace!='none':
        h['ace']-=1
        if ace=='computer' and len(missing)==1 and pay(h,2,active):
            k=missing[0];take(deck,h,{'basic':['rat','poffin','artazon'],'pivot':['switch','float']}.get(k,[k]),rng);rng.shuffle(deck)
        elif ace=='secret' and 'fuel' not in missing and pay(h,3,active):
            if 'salvatore' in missing:take(deck,h,['salvatore'],rng)
            if 'laser' in missing:take(deck,h,['laser'],rng)
            elif 'basic' in missing:take(deck,h,['poffin'],rng)
            elif 'pivot' in missing:take(deck,h,['switch'],rng)
            if 'pivot' in missing:take(deck,h,['float'],rng)
            if 'basic' in missing:take(deck,h,['artazon'],rng)
            rng.shuffle(deck)
    if need(h,active):return raw,False
    if not active:
        if not h['rat']:
            if 'rat' not in deck:return raw,False
            deck.remove('rat');rng.shuffle(deck)
    return raw,'raticate' in deck
def run(n=100000):
    results=[]
    for ace in ['none','computer','secret']:
        for laser,fuel in [(3,7),(4,7),(4,8)]:
            deck=BASE.copy();deck['laser']=laser;deck['fuel']=fuel;deck['lillie']+=12-laser-fuel
            rng=Random(20261207);raw=success=0
            for _ in range(n):
                r,s=trial(deck,ace,rng);raw+=r;success+=s
            results.append({'ace':ace,'laser':laser,'fuel':fuel,'n':n,'raw':raw,'goldfish':success})
    return results
if __name__=='__main__':print(json.dumps(run(int(sys.argv[1]) if len(sys.argv)>1 else 100000),indent=2))
