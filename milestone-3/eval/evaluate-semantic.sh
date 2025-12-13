#!/usr/bin/env bash
set -euo pipefail

# evaluate.sh - runs the end-to-end evaluation pipeline
# NOTE: this script must be executed from the repository root,
# since it assumes relative paths like ./scripts/... and ./trec_eval/...

# Usage: evaluate.sh <queries_dir> <qrels_dir_or_file>
if [[ $# -lt 2 ]]; then
  echo "Usage: $0 <queries_dir> <qrels_dir_or_file>" >&2
  exit 1
fi

echo "[INFO] Converting qrels to TREC format..."
./scripts/qrels2trec.py --qrels "$2" > qrels_trec.txt

echo "[INFO] Querying Solr and converting results to TREC format..."
./query_embedding_changed.py --query "$1" > results.json
cat results.json | ./scripts/solr2trec.py > results_trec.txt
echo "[INFO] Running evaluation pipeline and plotting results..."
./trec_eval/trec_eval -q -m all_trec qrels_trec.txt results_trec.txt | ./scripts/plot_pr.py

echo "[INFO] Cleaning up temporary files..."
rm -f qrels_trec.txt results_trec.txt results.json

echo "[INFO] Evaluation completed."
