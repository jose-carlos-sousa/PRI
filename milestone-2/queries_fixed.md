# Solr Queries to meet Search Tasks

## Task1: Monster Cards That Send Cards to the Graveyard as an Ignition Effect

```solr
q=monster card send graveyard ignition
```

## Task2: Cards That Search from the Deck

```solr
q=search from deck
```

## Task3: Cards Capable of Special Summoning Themselves

```solr
q=special summon this card
```

## Task4: Cards with Effects Usable Only During the Opponent’s Turn

```solr
q=opponent's turn
```

## Task5: Cards with Non-Deterministic ATK/DEF Values

```solr
q=(ATK OR DEF OR ATK/DEF) x
```

## Task6: Cards with Duel-Winning Effects (Non-Monster Cards)

```solr
q=win spell OR trap
```

# Upgraded Query Parameters

```solr
q.op=AND
defType=edismax
indent=true
qf=type^10 desc^5 name^3
pf=desc^10 name^5
ps=5
boost=if(termfreq(desc,"cannot"),0.1,if(termfreq(desc,"neither"),0.1,if(termfreq(desc,"negate"),0.8,1)))
```
