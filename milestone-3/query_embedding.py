import requests
from sentence_transformers import SentenceTransformer
import logging

_model = None

# Set up logging
logging.basicConfig(
    filename='query_results.log',
    level=logging.INFO,
    format='%(asctime)s %(levelname)s %(message)s'
)

def get_model():
    global _model
    if _model is None:
        _model = SentenceTransformer('all-MiniLM-L6-v2', device='cpu')
    return _model


def text_to_embedding(text: str) -> str:
    model = get_model()
    embedding = model.encode(text, convert_to_tensor=False).tolist()
    embedding_str = "[" + ",".join(map(str, embedding)) + "]"
    return embedding_str

def solr_knn_query(endpoint: str, collection: str, embedding: str) -> dict:
    url = f"{endpoint}/{collection}/select"
    data = {
        "q": f"{{!knn f=vector topK=25}}{embedding}",
        "fl": "id,name,desc,score",
        "rows": 25,
        "wt": "json"
    }
    headers = {
        "Content-Type": "application/x-www-form-urlencoded"
    }
    response = requests.post(url, data=data, headers=headers)
    response.raise_for_status()
    return response.json()

def display_results(results):
    docs = results.get("response", {}).get("docs", [])
    if not docs:
        print("No results found.")
        logging.info("No results found.")
        return

    with open("results.txt", "w", encoding="utf-8") as f:
        for doc in docs:
            name = doc.get('name', '').replace('\n', ' ').strip()
            desc = doc.get('desc', '').replace('\n', ' ').strip()
            result_str = (
                f"* ID: {doc.get('id')}\n"
                f"  Name: {name}\n"
                f"  Description: {desc}\n"
                f"  Score: {doc.get('score'):.2f}\n"
            )
            print(result_str)
            logging.info(result_str)
            f.write(result_str + "\n")

def main():
    solr_endpoint = "http://localhost:8983/solr"
    collection = "cards-semantic"
    query_text = input("Enter your query: ")
    embedding = text_to_embedding(query_text)
    try:
        results = solr_knn_query(solr_endpoint, collection, embedding)
        display_results(results)
    except requests.HTTPError as e:
        print(f"Error {e.response.status_code}: {e.response.text}")
        logging.error(f"Error {e.response.status_code}: {e.response.text}")

if __name__ == "__main__":
    main()
