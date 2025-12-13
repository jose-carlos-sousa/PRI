#!/bin/bash

# Variables
CONTAINER_NAME="meic_solr"
SOLR_PORT=8983
LEXICAL_SCHEMA_FILE="schema.json"
LEXICAL_CORE_NAME="cards-lexical"
LEXICAL_DOCS_FILE="cards_flat.json"
SEMANTIC_SCHEMA_FILE="schema-semantic.json"
SEMANTIC_CORE_NAME="cards-semantic"
SEMANTIC_DOCS_FILE="semantic_collection.json"

# Stop and remove old container if exists
docker stop $CONTAINER_NAME >/dev/null 2>&1
docker rm $CONTAINER_NAME >/dev/null 2>&1

# Start new Solr container
docker run -d --name $CONTAINER_NAME -p $SOLR_PORT:8983 -v ${PWD}:/data solr:9 solr-precreate $LEXICAL_CORE_NAME

echo "Waiting for Solr to start..."
for i in {1..30}; do
  if curl --silent "http://localhost:${SOLR_PORT}/solr/${LEXICAL_CORE_NAME}/admin/ping" | grep -q "OK"; then
    echo "Solr is up!"
    break
  fi
  echo -n "."
  sleep 2
done

# Lexical Core ------------------------------------------------------------------------------------------

docker cp yugioh_synonyms.txt ${CONTAINER_NAME}:/var/solr/data/${LEXICAL_CORE_NAME}/conf/yugioh_synonyms.txt

# Upload schema commands
echo "Uploading custom schema from $LEXICAL_SCHEMA_FILE..."
curl -X POST -H 'Content-Type: application/json' --data-binary @"$LEXICAL_SCHEMA_FILE" \
  "http://localhost:$SOLR_PORT/solr/$LEXICAL_CORE_NAME/schema"

# Index documents
echo "Indexing documents..."
curl -X POST -H 'Content-Type: application/json' --data-binary @"$LEXICAL_DOCS_FILE" \
  "http://localhost:$SOLR_PORT/solr/$LEXICAL_CORE_NAME/update?commit=true&wt=json"

echo "Done! You can now query Solr at http://localhost:${SOLR_PORT}/solr/#/${LEXICAL_CORE_NAME}/query"

# Semantic Core ------------------------------------------------------------------------------------------

docker exec -it meic_solr solr create -c cards-semantic -n data_driven_schema_configs

docker cp yugioh_synonyms.txt ${CONTAINER_NAME}:/var/solr/data/${SEMANTIC_CORE_NAME}/conf/yugioh_synonyms.txt

# Upload schema commands
echo "Uploading custom schema from $SEMANTIC_SCHEMA_FILE..."
curl -X POST -H 'Content-Type: application/json' --data-binary @"$SEMANTIC_SCHEMA_FILE" \
  "http://localhost:$SOLR_PORT/solr/$SEMANTIC_CORE_NAME/schema"

# Index documents
echo "Indexing documents..."
curl -X POST -H 'Content-Type: application/json' --data-binary @"$SEMANTIC_DOCS_FILE" \
  "http://localhost:$SOLR_PORT/solr/$SEMANTIC_CORE_NAME/update?commit=true&wt=json"

echo "Done! You can now query Solr at http://localhost:${SOLR_PORT}/solr/#/${SEMANTIC_CORE_NAME}/query"
