# Solr Queries to meet Search Tasks

## Task1: Monster Cards That Send Cards to the Graveyard as an Ignition Effect

```solr
q=send graveyard
q.op=AND
defType=edismax
indent=true
qf=desc
pf=desc~10
ps=10
bq={!complexphrase inOrder=true}desc:"send graveyard ;"~10^50
fq=is_monster:true
fq=desc:;
```

[Task 1 Link](http://localhost:8983/solr/#/cards/query?q=send%20graveyard&q.op=AND&defType=edismax&indent=true&qf=desc&pf=desc~10&ps=10&bq=%7B!complexphrase%20inOrder%3Dtrue%7Ddesc:%22send%20graveyard%20;%22~10%5E50&fq=is_monster:true&fq=desc:;&useParams=)

## Task2: Cards That Search from the Deck

```solr
q=add from deck
q.op=AND
defType=edismax
indent=true
qf=desc
pf=desc
ps=3
boost=if(termfreq(desc,"cannot"),0.1,if(termfreq(desc,"neither"),0.1,1))
```

[Task 2 Link](http://localhost:8983/solr/#/cards/query?q=add%20from%20deck&q.op=AND&defType=edismax&indent=true&qf=desc&pf=desc&ps=3&boost=if(termfreq(desc,%22cannot%22),0.1,if(termfreq(desc,%22neither%22),0.1,1))&useParams=)

## Task3: Cards Capable of Special Summoning Themselves

```solr
q=special summon this card
q.op=AND
defType=edismax
indent=true
qf=desc
pf=desc
ps=2
```

[Task 3 Link](http://localhost:8983/solr/#/cards/query?q=special%20summon%20this%20card&q.op=AND&defType=edismax&indent=true&qf=desc&pf=desc&ps=2&useParams=)

## Task4: Cards with Effects Usable Only During the Opponent’s Turn

```solr
q=opponent's turn
q.op=AND
defType=edismax
indent=true
qf=desc
pf=desc
ps=0
```

[Task 4 Link](http://localhost:8983/solr/#/cards/query?q=opponent's%20turn&q.op=AND&defType=edismax&indent=true&qf=desc&pf=desc&ps=0&useParams=)

## Task5: Cards with Non-Deterministic ATK/DEF Values

```solr
q=this card original ATK DEF becomes x
q.op=OR
defType=edismax
indent=true
qf=desc
mm=3
pf=desc~3
ps=3
bq=desc:("this card" "this card's")^100 OR ("original ATK" "original DEF" "original ATK/DEF")^50 OR desc:("ATK becomes" "DEF becomes" "ATK/DEF become")^70 OR desc:"ATK x *"~10^80 OR desc:"ATK/DEF x *"~10^80 OR desc:"DEF x *"~10^80
```

[Task 5 Link](http://localhost:8983/solr/#/cards/query?q=this%20card%20original%20ATK%20DEF%20becomes%20x&q.op=OR&defType=edismax&indent=true&qf=desc&mm=3&pf=desc~3&ps=3&bq=desc:(%22this%20card%22%20%22this%20card's%22)%5E100%20OR%20(%22original%20ATK%22%20%22original%20DEF%22%20%22original%20ATK%2FDEF%22)%5E50%20OR%20desc:(%22ATK%20becomes%22%20%22DEF%20becomes%22%20%22ATK%2FDEF%20become%22)%5E70%20OR%20desc:%22ATK%20x%20*%22~10%5E80%20OR%20desc:%22ATK%2FDEF%20x%20*%22~10%5E80%20OR%20desc:%22DEF%20x%20*%22~10%5E80&useParams=)

## Task6: Cards with Duel-Winning Effects (Non-Monster Cards)

```solr
q=win
q.op=AND
defType=edismax
indent=true
qf=desc
fq=is_monster:false
```

[Task 6 Link](http://localhost:8983/solr/#/cards/query?q=win&q.op=AND&defType=edismax&indent=true&qf=desc&fq=is_monster:false&useParams=)