# Yu-Gi-Oh! Card Search Engine

A search engine for Yu-Gi-Oh! cards, built for the Information Processing and Retrieval (PRI) course at FEUP. It goes from raw card data to a working search app in three milestones.

## What's inside

| Folder | What it does |
|---|---|
| [`milestone-1`](milestone-1) | Data pipeline: fetches, cleans and merges card and set data, plus exploratory analysis and plots |
| [`milestone-2`](milestone-2) | Lexical search with **Apache Solr**, evaluated against hand-labelled queries (qrels) |
| [`milestone-3`](milestone-3) | **Semantic search** with text embeddings and **hybrid search** that combines lexical and semantic results, with TREC-style precision/recall evaluation and a FastAPI search API |
| [`app`](app) | **Next.js** frontend for searching cards and viewing card details |

## Tech stack

Python · Apache Solr · text embeddings · FastAPI · Next.js / TypeScript

## Quick start

```bash
cd milestone-3
pip install -r requirements.txt
python get_embeddings.py < ../milestone-2/cards_flat.json > semantic_collection.json
bash setup.sh                      # start and configure Solr
uvicorn frontend_api:app --reload  # search API
```

Then run the frontend:

```bash
cd app
npm install
npm run dev
```

See each milestone's README for details.
