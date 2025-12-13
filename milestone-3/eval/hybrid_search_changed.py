
import sys
import argparse
import json
from typing import Any
import requests
from pathlib import Path
from query_embedding_changed import text_to_embedding

def lexical_search(query_json: dict, solr_endpoint: str, collection: str) -> dict[str, Any]:
    uri = f"{solr_endpoint}/{collection}/select"
    # Allow custom keys: map 'query'->'q', 'fields'->'fl', remove 'params'
    params = dict(query_json)
    if 'query' in params:
        params['q'] = params.pop('query')
    if 'fields' in params:
        params['fl'] = params.pop('fields')
    params.pop('params', None)
    try:
        response = requests.get(uri, params=params)
        response.raise_for_status()
    except requests.RequestException as e:
        print(f"Error querying Solr: {e}")
        sys.exit(1)
    return response.json()


def semantic_search(query_json: dict, solr_endpoint: str, collection: str) -> dict[str, Any]:
    # If querytext is present, replace/append embedding to the query as in query_embedding_changed.py
    query_json = dict(query_json)  # shallow copy
    if 'querytext' in query_json:
        embedding = text_to_embedding(query_json['querytext'])
        del query_json['querytext']
        if 'query' in query_json:
            query_json['query'] += embedding
        else:
            query_json['query'] = embedding
    url = f"{solr_endpoint}/{collection}/select"
    try:
        response = requests.post(url, json=query_json)
        response.raise_for_status()
    except requests.RequestException as e:
        print(f"Error querying Solr: {e}")
        sys.exit(1)
    return response.json()

def hybrid_search(lexical_docs, semantic_docs):
    if not lexical_docs:
        return semantic_docs
    if not semantic_docs:
        return lexical_docs

    max_lexical = max(doc['score'] for doc in lexical_docs)
    max_semantic = max(doc['score'] for doc in semantic_docs)
    scale_factor = max_semantic / max_lexical if max_lexical != 0 else 0
    semantic_results_dict = {doc['id']: doc for doc in semantic_docs}
    results = []
    for doc in lexical_docs:
        doc['score'] *= scale_factor
        intersection = semantic_results_dict.get(doc['id'])
        if intersection is not None:
            doc['score'] += intersection['score']
            semantic_results_dict.pop(doc['id'])
        results.append(doc)
    results += list(semantic_results_dict.values())
    return results
  

def main():
    parser = argparse.ArgumentParser(description="Run hybrid search with lexical and semantic query files, output JSON like query_embedding_changed.py.")
    parser.add_argument('--lexical_query', type=Path, required=True, help='Path to the JSON file for the lexical query.')
    parser.add_argument('--semantic_query', type=Path, required=True, help='Path to the JSON file for the semantic query.')
    parser.add_argument('--uri', type=str, default='http://localhost:8983/solr', help='Solr endpoint URI.')
    parser.add_argument('--collection', type=str, default='cards', help='Solr collection base name.')
    args = parser.parse_args()

    # Load queries
    try:
        with open(args.lexical_query) as f:
            lexical_query_json = json.load(f)
        with open(args.semantic_query) as f:
            semantic_query_json = json.load(f)
    except Exception as e:
        print(f"Error loading query files: {e}")
        sys.exit(1)

    # Run lexical search
    lexical_results = lexical_search(lexical_query_json, args.uri, f"{args.collection}-lexical")
    lexical_docs = lexical_results.get('response', {}).get('docs', [])

    # Run semantic search
    semantic_results = semantic_search(semantic_query_json, args.uri, f"{args.collection}-semantic")
    semantic_docs = semantic_results.get('response', {}).get('docs', [])

    # Run hybrid merge
    hybrid_docs = hybrid_search(lexical_docs, semantic_docs)

    # Output in wrapped JSON format (like query_embedding_changed.py)
    wrapped_results = {"1": {"response": {"docs": hybrid_docs}}}
    with open("results.json", "w", encoding="utf-8") as f:
        json.dump(wrapped_results, f, indent=2, ensure_ascii=False)
    print(json.dumps(wrapped_results, indent=2, ensure_ascii=False))

if __name__ == "__main__":
    main()
