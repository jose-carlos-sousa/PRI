import sys
from typing import Any
import requests
from query_embedding import solr_knn_query, text_to_embedding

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
        "fl": "*,score",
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
    url = f"{solr_endpoint}/{collection}/select"
    data = {
        "q": f"{{!knn f=vector topK=10}}{embedding}",
        "fl": "*,score",
        "wt": "json"
    }
    headers = {
        "Content-Type": "application/x-www-form-urlencoded"
    }
    
    try:
        response = requests.post(url, data=data, headers=headers)
        response.raise_for_status()
    except requests.HTTPError as e:
        print(f"Error {e.response.status_code}: {e.response.text}")
        sys.exit(1)
    return response.json()

def hybrid_search(query: str, solr_endpoint: str, collection: str) -> list[dict[str, Any]]:
    lexical_results: list[dict[str, Any]] = {}
    semantic_results: list[dict[str, Any]] = {}
    try:
        lexical_results = lexical_search(query, solr_endpoint, f"{collection}-lexical").get('response').get('docs')
        semantic_results = semantic_search(query, solr_endpoint, f"{collection}-semantic").get('response').get('docs')
    except Exception as e:
        print(f"Error during search: {e}")
        sys.exit(1)

    if (len(lexical_results) == 0):
        return semantic_results
    if (len(semantic_results) == 0):
        return lexical_results

    max_lexical = max(doc['score'] for doc in lexical_results)
    max_semantic = max(doc['score'] for doc in semantic_results)

    scale_factor = max_semantic / max_lexical if max_lexical != 0 else 0

    semantic_results: dict[str, Any] = {doc['id']: doc for doc in semantic_results}

    results: list[dict[str, Any]] = []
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

    try:
        results = hybrid_search(query_text, solr_endpoint, collection)
        with open("hybrid_search.txt", "w", encoding="utf-8") as f:
            f.write("# Hybrid Search Results\n\n")
            for doc in results[:25]:
                card_id = doc.get('id', '')
                name = doc.get('name', '').replace('\n', ' ').strip()
                desc = doc.get('desc', '').replace('\n', ' ').strip()
                score = doc.get('score', 0)
                result_str = (
                    f"* ID: {card_id}\n"
                    f"  Name: {name}\n"
                    f"  Description: {desc}\n"
                    f"  Score: {score:.2f}\n\n"
                )
                print(result_str)
                f.write(result_str)
        print("Results written to hybrid_search.txt (first 25 shown)")
    except requests.HTTPError as e:
        print(f"Error {e.response.status_code}: {e.response.text}")

if __name__ == "__main__":
    main()
