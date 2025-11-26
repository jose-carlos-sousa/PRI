import sys
from typing import Any
import json
from sentence_transformers import SentenceTransformer
import requests
from query_embedding import solr_knn_query, text_to_embedding
import urllib.parse

def lexical_search(query_text: str, solr_endpoint: str, collection: str) -> dict[str, Any]:
    uri = f"{solr_endpoint}/{collection}/select"

    params = {
        "q": query_text,
        "q.op": "AND",
        "defType": "edismax",
        "indent": "true",
        "start": 0,
        "rows": 2147483647, # max int to get all results
        "qf": "type^10 desc^5 name^3",
        "pf": "desc^10 name^5",
        "ps": "5",
        "fl": "id,score",
        "boost": "if(termfreq(desc,'cannot'),0.1,if(termfreq(desc,'neither'),0.1,if(termfreq(desc,'negate'),0.8,1)))"
    }

    try:
        response = requests.get(uri, params=params)
        response.raise_for_status()
    except requests.RequestException as e:
        print(f"Error querying Solr: {e}")
        sys.exit(1)

    return response.json()


def semantic_search(query_text: str, solr_endpoint: str, collection: str) -> dict[str, Any]:
    embedding: str = text_to_embedding(query_text)
    # print(embedding)

    try:
        results: dict[str, Any] = solr_knn_query(solr_endpoint, collection, embedding)
        return results
    except requests.HTTPError as e:
        print(f"Error {e.response.status_code}: {e.response.text}")
        sys.exit(1)

def hybrid_search(query: str, solr_endpoint: str, collection: str) -> dict[str, Any]:
    lexical_results: list[Any] = {}
    semantic_results: list[Any] = {}
    try:
        lexical_results = lexical_search(query, solr_endpoint, collection).get('response').get('docs')
        semantic_results = semantic_search(query, solr_endpoint, collection).get('response').get('docs')
    except Exception as e:
        print(f"Error during search: {e}")
        sys.exit(1)

    max_lexical = max(doc['score'] for doc in lexical_results)
    max_semantic = max(doc['score'] for doc in semantic_results)

    scale_factor = max_lexical / max_semantic if max_semantic != 0 else 0

    semantic_results: dict[str, Any] = {doc['id']: doc for doc in semantic_results}

    results: list[Any] = []
    for doc in lexical_results:
        doc['score'] *= scale_factor

        intersection = semantic_results.get(doc['id'])
        if intersection is not None:
            doc['score'] += intersection['score'] # Just sum the two scores (note: could be weighted sum)
            semantic_results.pop(doc['id'])

        results.append(doc)
    results += list(semantic_results.values())

    return results
  
def main():
    solr_endpoint = "http://localhost:8983/solr"
    collection = "cards"
    query_text = input("Enter your query: ")

    hybrid_search(query_text, solr_endpoint, collection)

if __name__ == "__main__":
    main()
