"""Bounded one-turn retarget-and-KO certificate. No full-game simulation.
All card-role sets are exact known zones, singleton roles, not draws.
Only 70 damage (seven counters) on target / 280 HP and no damage reduction are modeled.
Wobbuffet is a real board role; Bide Barricade suppresses non-Psychic abilities.
"""
from dataclasses import dataclass, replace
from collections import deque
from itertools import product
import json
RAT='Raticate'; GH='Guzma & Hala'; GZ='Guzma'; TAG='Tag Call'; UB='Ultra Ball'; VS='VS Seeker'; CC='Counter Catcher'; GL='Gladion'
TEAM='Teammates'; ROSA='Rosa'; TREE='Grand Tree'; DCE='Double Colorless Energy'; CG='Counter Gain'; FS='Float Stone'; CE='Counter Energy'; BE='Basic Psychic Energy'; BLEND='Blend Energy GrassFirePsychicDarkness'; CAP='Capture Energy'; JET='Jet Energy'; MIST='Mist Energy'
DV='Dimension Valley'; ART='Artazon'; TEMPLE='Temple of Sinnoh'; PATH='Path to the Peak'; LAB='Silent Lab'; JT='Jamming Tower'; DUB="Hop's Dubwool"
STADIUMS={TREE,DV,ART,TEMPLE}; SPECIALS={CE,BLEND,CAP,JET,MIST,DCE}; ENERGIES=SPECIALS|{BE}; TOOLS={CG,FS}
@dataclass(frozen=True)
class State:
    hand:frozenset=frozenset(); deck:frozenset=frozenset(); prizes:frozenset=frozenset(); discard:frozenset=frozenset()
    safe:int=0; stadium:str='none'; eligible:bool=True; evolved:bool=False
    target_active:bool=False; behind:bool=True; active:str='rat'
    wob:bool=False; bird:bool=False; wool:bool=False; wool_eligible:bool=True; wool_evolved:bool=False
    other_bench:bool=True; other_free:bool=False
    energy:tuple=(); gain:bool=False; rat_tool_occupied:bool=False
    floatstone:bool=False; wob_tool_occupied:bool=False; wob_energy_units:int=0
    plume:bool=True; other_ability_lock:bool=False; opponent_item_effect:bool=False
    echo:bool=False; ko_last_opponent_turn:bool=True; supporter_used:bool=False; quick_used:bool=False; stadium_used:bool=False
    tree_used:bool=False; attachment_used:bool=False; retreat_used:bool=False

def wob_live(s):
    return s.wob and s.active=='wob' and s.stadium!=LAB and not s.other_ability_lock

def item_open(s):
    return not s.opponent_item_effect and (not s.plume or wob_live(s) or s.other_ability_lock)

def bird_live(s):
    return s.bird and not s.quick_used and not s.other_ability_lock and not wob_live(s) and s.stadium!=PATH

def board(s):
    return {'rat'}|({'wob'} if s.wob else set())|({'bird'} if s.bird else set())|({'wool'} if s.wool else set())|({'other'} if s.other_bench else set())

def moves(s):
    def remove_hand(card,**kw):return replace(s,hand=s.hand-{card},**kw)
    def take(card,**kw):return replace(s,deck=s.deck-{card},hand=s.hand|{card},**kw)
    if s.eligible and not s.evolved:
        if RAT in s.hand:yield 'Evolve Rattata from hand',remove_hand(RAT,evolved=True)
        if s.stadium==TREE and not s.tree_used and RAT in s.deck:
            yield 'Grand Tree evolves Rattata',replace(s,deck=s.deck-{RAT},evolved=True,tree_used=True)
    if s.wool and s.wool_eligible and not s.wool_evolved:
        if DUB in s.hand:
            gust=not s.other_ability_lock and not wob_live(s)
            yield 'Evolve Wooloo from hand'+('; Defiant Horn gust' if gust else '; ability suppressed'),remove_hand(DUB,wool_evolved=True,target_active=s.target_active or gust)
        if s.stadium==TREE and not s.tree_used and DUB in s.deck:
            yield 'Grand Tree evolves Wooloo (NO Defiant Horn)',replace(s,deck=s.deck-{DUB},wool_evolved=True,tree_used=True)
    if not s.stadium_used and not s.echo:
        for c in sorted(s.hand&STADIUMS-{s.stadium}):yield 'Play '+c,remove_hand(c,stadium=c,stadium_used=True)
    if not s.attachment_used:
        for e in sorted(s.hand&ENERGIES):
            if s.echo and e in SPECIALS:continue
            jet=e==JET and s.stadium!=TEMPLE and s.active!='rat'
            yield 'Attach '+e+' to Raticate'+('; Jet switch' if jet else ''),remove_hand(e,energy=tuple(sorted(s.energy+(e,))),attachment_used=True,active='rat' if jet else s.active)
    if CG in s.hand and not s.rat_tool_occupied:
        yield 'Attach Counter Gain to Raticate',remove_hand(CG,gain=True,rat_tool_occupied=True)
    if FS in s.hand and s.wob and not s.wob_tool_occupied:
        yield 'Attach Float Stone to Wobbuffet',remove_hand(FS,floatstone=True,wob_tool_occupied=True)
    if not s.retreat_used:
        free=s.active=='bird' or s.active=='rat' and s.evolved or s.active=='other' and s.other_free or s.active=='wob' and s.floatstone and s.stadium!=JT
        paid=s.active=='wob' and s.wob_energy_units>=2
        if free or paid:
            for b in sorted(board(s)-{s.active}):
                yield 'Retreat '+s.active+' into '+b,replace(s,active=b,retreat_used=True,wob_energy_units=0 if paid and not free else s.wob_energy_units)
    if bird_live(s):
        for c in sorted(s.deck):yield 'Quick Search '+c,take(c,quick_used=True)
    if item_open(s):
        if CC in s.hand and s.behind and not s.target_active:
            yield 'Counter Catcher targets damaged Pokémon',remove_hand(CC,target_active=True)
        if TAG in s.hand and GH in s.deck:
            yield 'Tag Call for Guzma & Hala',replace(s,hand=(s.hand-{TAG})|{GH},deck=s.deck-{GH})
        if VS in s.hand:
            for c in sorted(s.discard&{GH,GZ,GL,TEAM,ROSA}):
                yield 'VS Seeker retrieves '+c,replace(s,hand=(s.hand-{VS})|{c},discard=s.discard-{c})
        if UB in s.hand and s.safe>=2:
            for p in sorted(s.deck&{RAT,DUB}):
                yield 'Ultra Ball for '+p,replace(s,hand=(s.hand-{UB})|{p},deck=s.deck-{p},safe=s.safe-2)
    if not s.supporter_used and GZ in s.hand and not s.target_active:
        for b in sorted(board(s)-{s.active}):
            yield 'Guzma gusts target; switches own Active to '+b,remove_hand(GZ,target_active=True,active=b,supporter_used=True)
        if not board(s)-{s.active}:yield 'Guzma gusts target; no own Bench',remove_hand(GZ,target_active=True,supporter_used=True)
    if not s.supporter_used and GL in s.hand:
        for c in sorted(s.prizes):yield 'Gladion retrieves '+c,replace(s,hand=(s.hand-{GL})|{c},prizes=s.prizes-{c},supporter_used=True)
    if not s.supporter_used and TEAM in s.hand and s.ko_last_opponent_turn:
        from itertools import combinations
        for n in (1,2):
            for cs in combinations(sorted(s.deck),n):
                got=set(cs)
                yield 'Teammates searches '+', '.join(cs),replace(s,hand=(s.hand-{TEAM})|got,deck=s.deck-got,supporter_used=True)
    if not s.supporter_used and ROSA in s.hand and s.ko_last_opponent_turn:
        for p,t,e in product([None]+sorted(s.deck&{RAT,DUB}),[None]+sorted(s.deck&({GH,GZ,TAG,UB,VS,CC,GL,TEAM,ROSA}|STADIUMS|TOOLS)),[None]+sorted(s.deck&{BE})):
            got={x for x in (p,t,e) if x}
            if got:yield 'Rosa searches '+', '.join(sorted(got)),replace(s,hand=(s.hand-{ROSA})|got,deck=s.deck-got,supporter_used=True)
    if not s.supporter_used and GH in s.hand:
        for st in sorted(s.deck&STADIUMS):yield 'Guzma & Hala for '+st,replace(s,hand=(s.hand-{GH})|{st},deck=s.deck-{st},supporter_used=True)
        if s.safe>=2:
            for st,t,e in product([None]+sorted(s.deck&STADIUMS),[None]+sorted(s.deck&TOOLS),[None]+sorted(s.deck&SPECIALS)):
                got={x for x in (st,t,e) if x}
                if got:yield 'Guzma & Hala pays two; searches '+', '.join(sorted(got)),replace(s,hand=(s.hand-{GH})|got,deck=s.deck-got,safe=s.safe-2,supporter_used=True)

def ready(s):
    units=sum(2 if s.stadium!=TEMPLE and (e==DCE or e==CE and s.behind) else 1 for e in s.energy)
    cost=2-int(s.gain and s.behind and s.stadium!=JT)
    return s.active=='rat' and s.target_active and s.evolved and units>=cost

def solve(s):
    q=deque([(s,())]);seen={s}
    while q:
        s,path=q.popleft()
        if ready(s):return path+('Second Bite 240; 310 total',)
        for a,t in moves(s):
            if t not in seen:seen.add(t);q.append((t,path+(a,)))
    return None

def fixture(name,hand=(),deck=(),discard=(),prizes=(),expect=True,**kw):
    s=State(hand=frozenset(hand),deck=frozenset(deck),discard=frozenset(discard),prizes=frozenset(prizes),**kw)
    assert sum(map(len,[s.hand,s.deck,s.discard,s.prizes]))==len(s.hand|s.deck|s.discard|s.prizes),name
    assert s.active in board(s),name
    path=solve(s)
    assert bool(path)==expect,(name,path,expect)
    return {'name':name,'reachable':bool(path),'actions':path}

if __name__=='__main__':
    f=fixture
    rows=[
      f('v6: already active target, G&H Tree/CE', [GH],[TREE,RAT,CE],safe=2,target_active=True),
      f('v6: target benched, G&H competes with Guzma', [GH,GZ],[TREE,RAT,CE],safe=2,bird=True,expect=False),
      f('v6: pre-evolved, pre-powered; Guzma with free retreat bird', [GZ],[],bird=True,evolved=True,energy=(CE,)),
      f('v6: Quick Search alone can supply CE without G&H', [GH,GZ],[CE],safe=2,evolved=True,bird=True),
      f('v6: active bird Guzma; energy in hand', [GZ,CE],[],bird=True,active='bird',evolved=True),
      f('v6: lone CC under Vileplume', [CC,GH],[TREE,RAT,CE],safe=2,expect=False),
      f('Wob: promote after KO; CC and G&H', [CC,GH],[TREE,RAT,CE,FS],safe=2,wob=True,active='wob'),
      f('Wob: CC and VS Seeker recover discarded G&H', [CC,VS],[TREE,RAT,CE,FS],[GH],safe=2,wob=True,active='wob'),
      f('Wob: CC and Tag Call', [CC,TAG],[GH,TREE,RAT,CE,FS],safe=2,wob=True,active='wob'),
      f('Wob: Jet/Gain route if Float Stone prized', [CC,GH],[TREE,RAT,JET,CG],prizes=[FS],safe=2,wob=True,active='wob'),
      f('Wob: Float Stone plus CE route if gain already attached', [CC,GH],[TREE,RAT,CE,FS],safe=2,wob=True,active='wob',rat_tool_occupied=True,gain=True),
      f('Wob: Float Stone blocked by occupied Tool; Jet/Gain still possible', [CC,GH],[TREE,RAT,CE,FS,JET,CG],safe=2,wob=True,active='wob',wob_tool_occupied=True),
      f('Wob: no free pivot or Jet', [CC,GH],[TREE,RAT,CE],safe=2,wob=True,active='wob',expect=False),
      f('Wob: Counter Catcher unavailable when tied', [CC,GH],[TREE,RAT,CE,FS],safe=2,wob=True,active='wob',behind=False,expect=False),
      f('Wob: opposing Budew-like lingering Item effect', [CC,GH],[TREE,RAT,CE,FS],safe=2,wob=True,active='wob',opponent_item_effect=True,expect=False),
      f('Wob: Silent Lab blocks Item toggle until Stadium replaced', [CC,GH],[TREE,RAT,CE,FS],safe=2,wob=True,active='wob',stadium=LAB),
      f('Wob: Silent Lab plus Tag Call only is deadlocked', [CC,TAG],[GH,TREE,RAT,CE,FS],safe=2,wob=True,active='wob',stadium=LAB,expect=False),
      f('Wob: Silent Lab with independent stadium in hand', [CC,TAG,TREE],[GH,RAT,CE,FS],safe=2,wob=True,active='wob',stadium=LAB),
      f('Wob: Jamming Tower clears by Tree', [CC,GH],[TREE,RAT,CE,FS],safe=2,wob=True,active='wob',stadium=JT),
      f('Wob: Temple disables special energy, replaced by Tree', [CC,GH],[TREE,RAT,JET,CG],safe=2,wob=True,active='wob',stadium=TEMPLE),
      f('Wob: Temple and no replacement, only Jet/Gain', [CC,GH,RAT],[JET,CG],safe=2,wob=True,active='wob',stadium=TEMPLE,expect=False),
      f('Wob: Path does not suppress non-Rule Box Bide Barricade', [CC,GH],[TREE,RAT,CE,FS],safe=2,wob=True,active='wob',stadium=PATH),
      f('Wob: other ability lock suppresses toggle but also plume; CC still works', [CC,GH],[TREE,RAT,CE,FS],safe=2,wob=True,active='wob',other_ability_lock=True),
      f('Wob: active Raticate retreats into Wob, cannot retreat again', [CC,GH],[CE,FS],safe=2,wob=True,evolved=True,expect=False),
      f('Wob: active Raticate retreats into Wob, Jet/Gain switches back', [CC,GH],[JET,CG],safe=2,wob=True,evolved=True),
      f('Wob: already used retreat, Jet/Gain still works', [CC,GH],[TREE,RAT,JET,CG],safe=2,wob=True,active='wob',retreat_used=True),
      f('Wob: already used attachment and unpowered Raticate', [CC,GH],[TREE,RAT,CE,FS],safe=2,wob=True,active='wob',attachment_used=True,expect=False),
      f('Wob: no safe discard, existing CE + float and Tree can still finish', [CC,GH,CE,FS],[TREE,RAT],safe=0,wob=True,active='wob'),
      f('Wob: Catcher prized, Gladion competes with G&H', [GL,GH],[TREE,RAT,CE,FS],prizes=[CC],safe=2,wob=True,active='wob',expect=False),
      f('Wob: Catcher prized but other pieces in hand', [GL,FS,CE,RAT],[],prizes=[CC],wob=True,active='wob'),
      f('Wob: opponent echo disallows Stadium and Jet, no pre-power', [CC,GH],[TREE,RAT,JET,CG],safe=2,wob=True,active='wob',echo=True,expect=False),
      f('Wob: Echo, basic in hand + Gain and Float works', [CC,BE,CG,FS,RAT],[],wob=True,active='wob',echo=True),
      f('Wob: Quick Search unavailable while Bide Barricade active', [GH],[TREE,RAT,CE,FS,CC],safe=2,wob=True,bird=True,active='wob',expect=False),
      f('Wooloo: Quick Search Dubwool while G&H gets Tree/CE', [GH],[TREE,RAT,CE,DUB],safe=2,wool=True,bird=True),
      f('Wooloo: no Pidgeot, stage1 gust in hand', [GH,DUB],[TREE,RAT,CE],safe=2,wool=True),
      f('Wooloo: newly benched cannot evolve', [GH,DUB],[TREE,RAT,CE],safe=2,wool=True,wool_eligible=False,expect=False),
      f('Wooloo: Grand Tree does not trigger Defiant Horn', [GH],[TREE,DUB,CE],safe=2,wool=True,evolved=True,expect=False),
      f('Wooloo: tied but existing energy + G&H special', [GH,DUB],[TREE,RAT,CE],safe=2,wool=True,behind=False,energy=(BE,)),
      f('Wooloo: Path disables Quick Search but not Defiant Horn; G&H clears it', [GH],[TREE,RAT,CE,DUB],safe=2,wool=True,bird=True,stadium=PATH),
      f('Wooloo: opponent ability suppression blocks Defiant Horn', [GH,DUB],[TREE,RAT,CE],safe=2,wool=True,other_ability_lock=True,expect=False),
      f('Wooloo: cannot use both Grand Tree evolution and hand gust from same stage1', [GH],[TREE,RAT,CE,DUB],safe=2,wool=True,expect=False),
      f('Wooloo: Pidgeot one search cannot retrieve both G&H and Dubwool', [],[GH,TREE,RAT,CE,DUB],safe=2,wool=True,bird=True,expect=False),
      f('Wooloo: one turn evolution restriction applies to Rat too', [GH,DUB],[TREE,RAT,CE],safe=2,wool=True,eligible=False,expect=False),
      f('Wooloo: Ninetales-equivalent hand trigger, not Item, under lingering lock', [GH,DUB],[TREE,RAT,CE],safe=2,wool=True,opponent_item_effect=True),
      f('Teammates after KO: Tree already in play, Float Stone attached', [TEAM],[CC,RAT,CE],wob=True,active='wob',stadium=TREE,floatstone=True,wob_tool_occupied=True),
      f('Teammates after KO: three missing resources, no prior Tree or evolution', [TEAM],[CC,CE,RAT,FS,TREE],wob=True,active='wob',floatstone=True,wob_tool_occupied=True,expect=False),
      f('Teammates after KO: evolved Rat, no prepower or pivot', [TEAM],[CC,CE,FS],wob=True,active='wob',evolved=True,expect=False),
      f('Teammates after KO: Raticate prepowered, fetch CC and Float Stone', [TEAM],[CC,FS],wob=True,active='wob',evolved=True,energy=(CE,)),
      f('Teammates after KO: gain attached, get Catcher and Jet', [TEAM],[CC,JET],wob=True,active='wob',evolved=True,gain=True,rat_tool_occupied=True),
      f('Teammates no prior KO fails', [TEAM],[CC,CE],wob=True,active='wob',evolved=True,floatstone=True,wob_tool_occupied=True,ko_last_opponent_turn=False,expect=False),
      f('Rosa triple search: prior Counter Gain on Rat and Float on Wob', [ROSA],[RAT,CC,BE],wob=True,active='wob',floatstone=True,wob_tool_occupied=True,gain=True,rat_tool_occupied=True),
      f('Rosa cannot fetch special energy', [ROSA],[RAT,CC,CE],wob=True,active='wob',floatstone=True,wob_tool_occupied=True,gain=True,rat_tool_occupied=True,expect=False),
      f('Rosa one Trainer cannot fetch both Catcher and Float', [ROSA],[RAT,CC,FS,BE],wob=True,active='wob',gain=True,rat_tool_occupied=True,expect=False),
      f('DCE plus Guzma, tied prizes: active Wob switches into Raticate', [GZ,DCE,RAT],[],wob=True,active='wob',behind=False),
      f('DCE works while ahead and target is active', [GH],[TREE,RAT,DCE],safe=2,behind=False,target_active=True),
      f('DCE under Temple provides only one', [RAT,DCE],[],behind=False,stadium=TEMPLE,target_active=True,expect=False),
      f('v7: Teammates after KO gets CC and DCE under active Grand Tree', [TEAM],[CC,RAT,DCE],wob=True,active='wob',stadium=TREE,floatstone=True,wob_tool_occupied=True),
      f('v7: Wob, one Raticate and DCE in hand, Teammates can cover CC and Float Stone', [TEAM,RAT,DCE],[CC,FS],wob=True,active='wob'),
    ]
    print(json.dumps(rows,indent=2));print(f'{len(rows)} fixtures; {sum(r["reachable"] for r in rows)} reachable',file=__import__('sys').stderr)
