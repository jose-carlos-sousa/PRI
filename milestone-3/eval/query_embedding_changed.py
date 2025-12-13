import requests
from sentence_transformers import SentenceTransformer
import json
import sys
import argparse
from pathlib import Path
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)

def text_to_embedding(text: str) -> str:
    logging.info("Generating embedding for input text.")
    model = SentenceTransformer('all-MiniLM-L6-v2')
    embedding = model.encode(text, convert_to_tensor=False).tolist()
    embedding_str = "[" + ",".join(map(str, embedding)) + "]"
    logging.debug(f"Generated embedding: {embedding_str[:60]}...")  # Log first 60 chars
    return embedding_str


def display_results(results):
    docs = results.get("response", {}).get("docs", [])
    if not docs:
        logging.info("No results found.")
        print("No results found.")
        return

    for doc in docs:
        print(f"* {doc.get('id')} {doc.get('name')} [score: {doc.get('score'):.2f}]")

def fetch_solr_results(query_file, solr_uri, collection):
    """
    Fetch search results from a Solr instance based on the query parameters.

    Arguments:
    - query_file: Path to the JSON file containing Solr query parameters.
    - solr_uri: URI of the Solr instance (e.g., http://localhost:8983/solr).
    - collection: Solr collection name from which results will be fetched.

    Output:
    - Prints the JSON search results to STDOUT.
    """
    logging.info(f"Loading query parameters from {query_file}")
    try:
        query_params = json.load(open(query_file))
        logging.debug(f"Loaded query parameters: {query_params}")
        embedding = text_to_embedding(query_params["querytext"])
        del query_params["querytext"]
        query_params["query"] += embedding
        logging.info("Embedding added to query parameters.")
    except FileNotFoundError:
        logging.error(f"Query file {query_file} not found.")
        print(f"Error: Query file {query_file} not found.")
        sys.exit(1)
    except Exception as e:
        logging.error(f"Error processing query file: {e}")
        print(f"Error processing query file: {e}")
        sys.exit(1)

    uri = f"{solr_uri}/{collection}/select"
    logging.info(f"Sending POST request to Solr at {uri}")

    try:
        response = requests.post(uri, json=query_params)
        response.raise_for_status()
        logging.info("Received response from Solr.")
    except requests.RequestException as e:
        logging.error(f"Error querying Solr: {e}")
        print(f"Error querying Solr: {e}")
        sys.exit(1)

    results = response.json()
    wrapped_results = {"1": results}
    logging.debug(f"Solr response: {json.dumps(wrapped_results, indent=2)[:200]}...")
    print(json.dumps(wrapped_results, indent=2))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Fetch search results from Solr and output them in JSON format."
    )
    parser.add_argument(
        "--query",
        type=Path,
        required=True,
        help="Path to the JSON file containing the Solr query parameters.",
    )
    parser.add_argument(
        "--uri",
        type=str,
        default="http://localhost:8983/solr",
        help="The URI of the Solr instance (default: http://localhost:8983/solr).",
    )
    parser.add_argument(
        "--collection",
        type=str,
        default="cards-semantic",
        help="Name of the Solr collection to query (default: 'episodes').",
    )

    args = parser.parse_args()
    logging.info("Starting Solr query process.")
    fetch_solr_results(args.query, args.uri, args.collection)
    logging.info("Finished Solr query process.")