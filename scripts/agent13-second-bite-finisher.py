"""Direct Mirage v6: conditional one-turn finishing resource planner, not a game.

Every card in the hand/deck/prize role sets represents an actually available copy.
Deck and Prize contents are known (K1); discard count is explicitly safe cards,
not automatically disposable combo cards. Only listed normal actions and one
eligible Rattata already in play, promoted on KO, are modeled.
"""
from collections import deque
from dataclasses import dataclass, replace
from itertools import product
import json

RAT='Raticate'; GH='Guzma & Hala'; TAG='Tag Call'; UB='Ultra Ball'; GL='Gladion'
TREE='Grand Tree'; CG='Counter Gain'; CE='Counter Energy'; BE='Basic Psychic Energy'
BLEND='Blend Energy GrassFirePsychicDarkness'; CAP='Capture Energy'; JET='Jet Energy'; MIST='Mist Energy'
DV='Dimension Valley'; ART='Artazon'; TEMPLE='Temple of Sinnoh'; PATH='Path to the Peak'
STADIUMS={TREE,DV,ART,TEMPLE}; SPECIALS={CE,BLEND,CAP,JET,MIST}; ENERGIES=SPECIALS|{BE}
@dataclass(frozen=True)
class State:
    hand:frozenset=frozenset(); deck:frozenset=frozenset(); prizes:frozenset=frozenset()
    safe:int=0; stadium:str='none'; eligible:bool=True; evolved:bool=False
    energy:tuple=(); gain:bool=False; tool_occupied:bool=False
    behind:bool=True; item_lock:bool=True; pidgeot:bool=False; other_ability_lock:bool=False
    echo:bool=False; supporter_used:bool=False; quick_used:bool=False; stadium_used:bool=False
    tree_used:bool=False; attachment_used:bool=False

def moves(s):
    def move_hand(card, **kw): return replace(s,hand=s.hand-{card},**kw)
    def take(card,**kw): return replace(s,deck=s.deck-{card},hand=s.hand|{card},**kw)
    if s.eligible and not s.evolved:
        if RAT in s.hand: yield 'Evolve eligible Rattata from hand',move_hand(RAT,evolved=True)
        if s.stadium==TREE and not s.tree_used and RAT in s.deck:
            yield 'Grand Tree evolves Rattata from deck',replace(s,deck=s.deck-{RAT},evolved=True,tree_used=True)
    if not s.stadium_used and not s.echo:
        for c in sorted(s.hand&STADIUMS-{s.stadium}):
            yield 'Play '+c,move_hand(c,stadium=c,stadium_used=True)
    if not s.attachment_used:
        for e in sorted(s.hand&ENERGIES):
            if s.echo and e in SPECIALS:continue
            yield 'Attach '+e,move_hand(e,energy=tuple(sorted(s.energy+(e,))),attachment_used=True)
    if CG in s.hand and not s.gain and not s.tool_occupied:
        yield 'Attach Counter Gain (Tool, not Item)',move_hand(CG,gain=True,tool_occupied=True)
    if s.pidgeot and not s.quick_used and not s.other_ability_lock and s.stadium!=PATH:
        for c in sorted(s.deck): yield 'Quick Search '+c,take(c,quick_used=True)
    if not s.item_lock:
        if TAG in s.hand and GH in s.deck:
            yield 'Tag Call for Guzma & Hala',replace(s,hand=(s.hand-{TAG})|{GH},deck=s.deck-{GH})
        if UB in s.hand and RAT in s.deck and not s.evolved and s.safe>=2:
            yield 'Ultra Ball for Raticate, pay two safe discards',replace(s,hand=(s.hand-{UB})|{RAT},deck=s.deck-{RAT},safe=s.safe-2)
    if not s.supporter_used and GL in s.hand:
        for c in sorted(s.prizes):
            yield 'Gladion retrieves '+c,replace(s,hand=(s.hand-{GL})|{c},prizes=s.prizes-{c},supporter_used=True)
    if not s.supporter_used and GH in s.hand:
        for st in sorted(s.deck&STADIUMS):
            yield 'Guzma & Hala for '+st,replace(s,hand=(s.hand-{GH})|{st},deck=s.deck-{st},supporter_used=True)
        if s.safe>=2:
            for st,t,e in product([None]+sorted(s.deck&STADIUMS),[None]+sorted(s.deck&{CG}),[None]+sorted(s.deck&SPECIALS)):
                got={x for x in (st,t,e) if x}
                if not got:continue
                yield 'Guzma & Hala pay two; search '+', '.join(sorted(got)),replace(s,hand=(s.hand-{GH})|got,deck=s.deck-got,safe=s.safe-2,supporter_used=True)

def ready(s):
    units=sum(2 if e==CE and s.behind and s.stadium!=TEMPLE else 1 for e in s.energy)
    cost=2-int(s.gain and s.behind)
    return s.evolved and units>=cost

def solve(s):
    if not s.evolved and not s.eligible:return None
    q=deque([(s,())]);seen={s}
    while q:
        state,path=q.popleft()
        if ready(state):return path+('Second Bite: 30+3*70=240; existing 70 => 310',)
        for action,t in moves(state):
            if t not in seen:seen.add(t);q.append((t,path+(action,)))
    return None

def fixture(name, hand=(), deck=(), prizes=(), expect=True, **kw):
    s=State(hand=frozenset(hand),deck=frozenset(deck),prizes=frozenset(prizes),**kw)
    assert not (s.hand&s.deck or s.hand&s.prizes or s.deck&s.prizes),name
    path=solve(s)
    assert (path is not None)==expect,(name,path,expect)
    return {'name':name,'reachable':bool(path),'actions':path}

if __name__=='__main__':
    F=fixture
    rows=[
      F('G&H alone under own Item lock', [GH],[TREE,RAT,CE,CG],safe=2),
      F('Counter Energy unavailable: Counter Gain plus special', [GH],[TREE,RAT,CG,BLEND],safe=2),
      F('one safe discard cannot fund optional G&H', [GH],[TREE,RAT,CE,CG],safe=1,expect=False),
      F('one safe discard but Counter Energy in hand', [GH,CE],[TREE,RAT,CG],safe=1),
      F('no prize deficit: both counter cards ineffective', [GH],[TREE,RAT,CE,CG],safe=2,behind=False,expect=False),
      F('no deficit, one pre-attached unit', [GH],[TREE,RAT,CE,CG],safe=2,behind=False,energy=(BE,)),
      F('Temple blocks double Counter Energy, no replacement', [RAT,CE],[],stadium=TEMPLE,expect=False),
      F('Temple replaced by Tree', [GH],[TREE,RAT,CE,CG],safe=2,stadium=TEMPLE),
      F('Counter Gain works with basic under Temple', [RAT,CG,BE],[],stadium=TEMPLE),
      F('Path blocks lone Quick Search', [CE],[RAT],pidgeot=True,stadium=PATH,expect=False),
      F('Stadium clears Path then Quick Search', [CE,DV],[RAT],pidgeot=True,stadium=PATH),
      F('Tag Call locked', [TAG],[GH,TREE,RAT,CE,CG],safe=2,expect=False),
      F('Tag Call available', [TAG],[GH,TREE,RAT,CE,CG],safe=2,item_lock=False),
      F('Rattata benched this turn', [GH],[TREE,RAT,CE,CG],safe=2,eligible=False,expect=False),
      F('Gladion recovers prized Stage1', [GL,CE],[],[RAT]),
      F('Gladion versus G&H contention', [GL,GH],[CE,CG,TREE],[RAT],safe=2,expect=False),
      F('Gladion and Quick Search independently cover resources', [GL],[CE],[RAT],pidgeot=True),
      F('Tool occupied, Counter Gain cannot replace', [RAT,CG,BE],[],tool_occupied=True,expect=False),
      F('Tool occupied but Counter Energy works', [RAT,CE],[],tool_occupied=True),
      F('already evolved with two units even not behind', [],[],behind=False,evolved=True,energy=(BE,BLEND)),
      F('Dominating Echo blocks special and stadium', [GH],[TREE,RAT,CE,CG],safe=2,echo=True,expect=False),
      F('Dominating Echo manual Stage1 and basic plus Gain', [RAT,CG,BE],[],echo=True),
      F('Ultra Ball pays two safe discards', [UB,CE],[RAT],safe=2,item_lock=False),
      F('Ultra Ball blocked by Vileplume', [UB,CE],[RAT],safe=2,expect=False),
      F('G&H already spent, no other tutor', [GH],[TREE,RAT,CE,CG],safe=2,supporter_used=True,expect=False),
      F('Grand Tree already played and ready', [CE],[RAT],stadium=TREE),
      F('Grand Tree usage already spent', [CE],[RAT],stadium=TREE,tree_used=True,expect=False),
      F('Other Ability lock blocks Quick Search', [CE],[RAT],pidgeot=True,other_ability_lock=True,expect=False),
    ]
    print(json.dumps(rows,indent=2))
