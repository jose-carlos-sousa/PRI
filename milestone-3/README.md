# Milestone 3

2 new search systems:

- semantic search system
- hybrid search system (combining semantic and lexical search)

## Setup

Install dependencies:

```bash
pip install -r requirements.txt
```

Create embeddings for documents:

```bash
python get_embeddings.py < ../milestone-2/cards_flat.json > semantic_collection.json
```

Setup Solr:

```bash
bash setup.sh
```

## Search

```bash
python hybrid_search.py
```
