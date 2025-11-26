#!/bin/bash

# Usage check
if [ -z "$1" ]; then
  echo "Usage: $0 <schema_file>"
  exit 1
fi

# Variables
SCHEMA_FILE="$1"
CONTAINER_NAME="meic_solr"
CORE_NAME="cards"
SOLR_PORT=8983
DOCS_FILE="semantic_collection.json"

# Stop and remove old container if exists
docker stop $CONTAINER_NAME >/dev/null 2>&1
docker rm $CONTAINER_NAME >/dev/null 2>&1

# Start new Solr container
docker run -d --name $CONTAINER_NAME -p $SOLR_PORT:8983 -v ${PWD}:/data solr:9 solr-precreate $CORE_NAME

echo "Waiting for Solr to start..."
for i in {1..30}; do
  if curl --silent "http://localhost:${SOLR_PORT}/solr/${CORE_NAME}/admin/ping" | grep -q "OK"; then
    echo "Solr is up!"
    break
  fi
  echo -n "."
  sleep 2
done

docker cp yugioh_synonyms.txt ${CONTAINER_NAME}:/var/solr/data/${CORE_NAME}/conf/yugioh_synonyms.txt

# Upload schema commands
echo "Uploading custom schema from $SCHEMA_FILE..."
curl -X POST -H 'Content-Type: application/json' --data-binary @"$SCHEMA_FILE" \
  "http://localhost:$SOLR_PORT/solr/$CORE_NAME/schema"

# Index documents
echo "Indexing documents..."
curl -X POST -H 'Content-Type: application/json' --data-binary @"$DOCS_FILE" \
  "http://localhost:$SOLR_PORT/solr/$CORE_NAME/update?commit=true&wt=json"

echo "Done! You can now query Solr at http://localhost:${SOLR_PORT}/solr/#/${CORE_NAME}/query"
