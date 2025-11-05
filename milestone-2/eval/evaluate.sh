#!/usr/bin/env bash
set -euo pipefail

# evaluate.sh - runs the end-to-end evaluation pipeline
# NOTE: this script must be executed from the repository root,
# since it assumes relative paths like ./scripts/... and ./trec_eval/...

# Usage: evaluate.sh <queries_dir> <qrels_dir_or_file> <collection>
if [[ $# -lt 3 ]]; then
  echo "Usage: $0 <queries_dir> <qrels_dir_or_file> <collection>" >&2
  exit 1
fi

# convert qrels to TREC format
./scripts/qrels2trec.py --qrels "$2" > qrels_trec.txt

# query Solr and convert results to TREC format
./scripts/query_solr.py \
    --queries "$1" \
    --collection "$3" \
| ./scripts/solr2trec.py > results_trec.txt

# run evaluation pipeline and plot
./trec_eval/trec_eval \
    -q -m all_trec \
    qrels_trec.txt results_trec.txt \
| ./scripts/plot_pr.py

# cleanup
rm -f qrels_trec.txt results_trec.txt