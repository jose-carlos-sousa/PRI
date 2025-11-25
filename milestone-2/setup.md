## Run container
```
docker run -p 8983:8983 --name meic_solr -v ${PWD}:/data -d solr:9 solr-precreate cards
```

## Create core
```
docker exec -it meic_solr solr create_core -c cards
```


## seed data
```
curl -X POST -H 'Content-type:application/json' --data-binary @cards_flat.json http://localhost:8983/solr/cards/update?commit=true
 ```