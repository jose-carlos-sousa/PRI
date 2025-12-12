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

## Frontend API

After installing all the python dependencies, run the API:

```bash
uvicorn frontend_api:app --reload
```

This will start the API at `http://127.0.0.1:8000`. A search can be done with a HTTP GET request to `http://127.0.0.1:8000/hybrid` passing the query as parameter, like so:

```text
http://127.0.0.1:8000/hybrid?query=example_query
```
