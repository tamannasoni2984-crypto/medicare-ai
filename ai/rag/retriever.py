
from pathlib import Path
from sentence_transformers import SentenceTransformer
import chromadb

# 1. Define paths
AI_DIR = Path(__file__).resolve().parents[1]

DB_DIR = AI_DIR / "knowledge_base" / "chroma_db"

# 2. Load embedding model
print("Loading retrieval model...")

model = SentenceTransformer("all-MiniLM-L6-v2")

# 3. Connect to ChromaDB
client = chromadb.PersistentClient(path=str(DB_DIR))

collection = client.get_or_create_collection(
    name="medical_knowledge"
)


# 4. Search relevant documents
def retrieve_information(question, top_k=3):

    # Convert question into embedding
    question_embedding = model.encode(
        [question]
    ).tolist()

    # Search ChromaDB
    results = collection.query(
        query_embeddings=question_embedding,
        n_results=min(top_k, collection.count())
    )

    documents = results["documents"][0]
    sources = results["metadatas"][0]

    return [
        {
            "content": document,
            "source": metadata["source"]
        }
        for document, metadata in zip(documents, sources)
    ]


# 5. Test retrieval
if __name__ == "__main__":

    question = "How should we wash our hands?"

    results = retrieve_information(question)

    print("\nUser Question:", question)

    print("\nRetrieved Information:")

    for result in results:
        print("\nSource:", result["source"])
        print("Content:", result["content"])
