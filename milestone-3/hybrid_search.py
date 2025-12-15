import sys
from typing import Any
import requests
from query_embedding import solr_knn_query, text_to_embedding

def lexical_search(query_text: str, solr_endpoint: str, collection: str, start: int, rows: int) -> dict[str, Any]:
    uri = f"{solr_endpoint}/{collection}/select"

    params = {
        "q": query_text,
        "q.op": "AND",
        "defType": "edismax",
        "indent": "true",
        "start": start,
        "rows": rows,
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
        raise RuntimeError(f"Error querying Solr lexical: {e}") from e

    return response.json()


def semantic_search(query_text: str, solr_endpoint: str, collection: str, start: int, rows: int) -> dict[str, Any]:
    embedding: str = text_to_embedding(query_text)
    url = f"{solr_endpoint}/{collection}/select"
    top_k = max(rows + start, rows, 10)
    data = {
        "q": f"{{!knn f=vector topK={top_k}}}{embedding}",
        "fl": "*,score",
        "rows": top_k,
        "wt": "json"
    }
    headers = {
        "Content-Type": "application/x-www-form-urlencoded"
    }
    
    try:
        response = requests.post(url, data=data, headers=headers)
        response.raise_for_status()
    except requests.HTTPError as e:
        raise RuntimeError(f"Error semantic search {e.response.status_code}: {e.response.text}") from e
    return response.json()

def hybrid_search(query: str, solr_endpoint: str, collection: str, start: int = 0, rows: int = 10) -> dict[str, Any]:
    try:
        lexical_resp = lexical_search(query, solr_endpoint, f"{collection}-lexical", 0, rows + start)
        semantic_resp = semantic_search(query, solr_endpoint, f"{collection}-semantic", 0, rows + start)
        lexical_results = lexical_resp.get('response', {}).get('docs', []) or []
        semantic_results = semantic_resp.get('response', {}).get('docs', []) or []
        lexical_total = int(lexical_resp.get('response', {}).get('numFound', 0))
        semantic_total = int(semantic_resp.get('response', {}).get('numFound', 0))
    except Exception as e:
        raise RuntimeError(f"Error during hybrid search: {e}") from e

    if len(lexical_results) == 0:
        return {"docs": semantic_results[start:start+rows], "total": semantic_total}
    if len(semantic_results) == 0:
        return {"docs": lexical_results[start:start+rows], "total": lexical_total}

    max_lexical = max(doc['score'] for doc in lexical_results)
    max_semantic = max(doc['score'] for doc in semantic_results)

    scale_factor = max_semantic / max_lexical if max_lexical != 0 else 0

    semantic_results_map: dict[str, Any] = {doc['id']: doc for doc in semantic_results}

    # Union of ids for an accurate total
    union_ids = set([doc.get('id') for doc in lexical_results]) | set(semantic_results_map.keys())

    results: list[dict[str, Any]] = []
    for doc in lexical_results:
        doc['score'] *= scale_factor

        intersection = semantic_results_map.get(doc['id'])
        if intersection is not None:
            doc['score'] += intersection['score'] # Just sum the two scores (note: could be weighted sum)
            semantic_results_map.pop(doc['id'])

        results.append(doc)
    results += list(semantic_results_map.values())

    # Prefer authoritative totals; fall back to union_ids size
    # Use a stable total: prefer lexical numFound, else semantic numFound, else fall back to current merged size
    if lexical_total > 0:
        total = lexical_total
    elif semantic_total > 0:
        total = semantic_total
    else:
        total = len(results)

    slice_start = max(start, 0)
    slice_end = min(start + rows, total)
    docs_slice = results[slice_start:slice_end] if slice_start < len(results) else []

    return {"docs": docs_slice, "total": total}
  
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
