from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from hybrid_search import hybrid_search

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/hybrid")
def hybrid(query: str, start: int = 0, rows: int = 10):
    solr_endpoint = "http://localhost:8983/solr"
    collection = "cards"
    return hybrid_search(
        query,
        solr_endpoint,
        collection,
        start,
        rows
    )
