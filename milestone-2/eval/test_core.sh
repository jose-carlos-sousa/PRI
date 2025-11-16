#!/bin/bash

# Usage: ./create_test_core.sh <testname>

if [ -z "$1" ]; then
  echo "Usage: $0 <testname>"
  exit 1
fi

SCHEMA_FILE="../schema.json"
TEST_NAME=$1
MAIN_CORE="cards"
TEST_CORE="cards-test-$TEST_NAME"
SOLR_PORT=8983
SOLR_CONTAINER="meic_solr"
QUERY_FOLDER="config/queries/q3_simple"
PYTHON_QUERY_SCRIPT="./scripts/query_solr.py"

# Step 0: Check if Solr container is running
if ! docker ps --format '{{.Names}}' | grep -q "^${SOLR_CONTAINER}$"; then
  echo "Error: Solr container '${SOLR_CONTAINER}' not running."
  echo "Please start it first."
  exit 1
fi

# Step 1: Run queries to get matching docs
echo "Running queries from $QUERY_FOLDER on core $MAIN_CORE..."
python3 $PYTHON_QUERY_SCRIPT --queries "$QUERY_FOLDER" --collection "$MAIN_CORE" > results.json

if [ $? -ne 0 ]; then
  echo "Query script failed!"
  exit 1
fi

# Step 2: Extract unique doc IDs from results.json
echo "Extracting unique IDs from query results..."
IDS=$(python3 -c '
import json, sys
results = json.load(sys.stdin)
all_ids = set()
for _, data in results.items():
    docs = data.get("response", {}).get("docs", [])
    for doc in docs:
        all_ids.add(str(doc["id"]))
print(" ".join(all_ids))
' < results.json)

if [ -z "$IDS" ]; then
  echo "No document IDs found in query results."
  exit 1
fi

echo "Found $(echo $IDS | wc -w) unique document IDs."

# Step 3: Delete test core if exists, then recreate
echo "Deleting old core $TEST_CORE if it exists..."
docker exec $SOLR_CONTAINER solr delete -c $TEST_CORE 2>/dev/null || true

echo "Creating fresh test core $TEST_CORE..."
docker exec $SOLR_CONTAINER solr create_core -c $TEST_CORE 2>/dev/null
if [ $? -ne 0 ]; then
  echo "Failed to create core $TEST_CORE"
  exit 1
fi

# Wait for test core to be ready
echo "Waiting for core $TEST_CORE to be ready..."
for i in {1..20}; do
  if curl --silent "http://localhost:${SOLR_PORT}/solr/${TEST_CORE}/admin/ping" | grep -q "OK"; then
    echo "Core $TEST_CORE is ready!"
    break
  fi
  echo -n "."
  sleep 2
done
echo

# Step 4: Upload schema (if exists)
if [ -f "$SCHEMA_FILE" ]; then
  echo "Uploading custom schema from $SCHEMA_FILE..."
  curl -s -X POST -H "Content-Type: application/json" --data-binary @"$SCHEMA_FILE" \
    "http://localhost:${SOLR_PORT}/solr/${TEST_CORE}/schema" > /dev/null
  echo "Schema uploaded successfully."
else
  echo "Warning: Schema file '$SCHEMA_FILE' not found. Using default Solr schema."
fi

# Step 5: Fetch full documents from main core
OR_IDS=$(echo $IDS | sed 's/ / OR /g')

read -r -d '' JSON_BODY <<EOF
{
  "query": "id:($OR_IDS)",
  "limit": 1000,
  "fields": "*"
}
EOF

echo "Fetching full documents for extracted IDs..."
curl -s -X POST -H "Content-Type: application/json" -d "$JSON_BODY" \
  "http://localhost:${SOLR_PORT}/solr/${MAIN_CORE}/query?wt=json" -o subset_docs.json

if [ ! -s subset_docs.json ]; then
  echo "Failed to fetch documents or empty response."
  exit 1
fi

echo "Sample of fetched documents response:"
head -n 20 subset_docs.json

# Step 6: Extract docs for indexing (removing _version_)
if ! command -v jq >/dev/null 2>&1; then
  echo "Error: jq is required but not installed."
  exit 1
fi

jq '[.response.docs[] | del(._version_)]' subset_docs.json > docs_for_indexing.json

if [ ! -s docs_for_indexing.json ]; then
  echo "No documents extracted for indexing!"
  exit 1
fi

echo "Number of documents to index: $(jq length docs_for_indexing.json)"

# Step 7: Index extracted docs into the test core
echo "Indexing documents into $TEST_CORE..."
curl -s -X POST -H "Content-Type: application/json" --data-binary @docs_for_indexing.json \
  "http://localhost:${SOLR_PORT}/solr/${TEST_CORE}/update?commit=true&wt=json" > /dev/null

echo "Done! You can now query the test core at:"
echo "http://localhost:${SOLR_PORT}/solr/${TEST_CORE}/select"
