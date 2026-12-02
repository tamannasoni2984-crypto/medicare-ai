from pathlib import Path
import re

AI_DIR = Path(__file__).resolve().parents[1]
DB_DIR = AI_DIR / "knowledge_base" / "chroma_db"
DOCS_DIR = AI_DIR / "knowledge_base" / "documents"

_model = None
_collection = None
_chroma_checked = False


def _get_chroma_retriever():
    """Lazy-load SentenceTransformer + ChromaDB only when installed and populated."""
    global _model, _collection, _chroma_checked
    if _chroma_checked:
        return _model, _collection
    _chroma_checked = True
    try:
        from sentence_transformers import SentenceTransformer
        import chromadb

        if not DB_DIR.exists():
            return None, None
        client = chromadb.PersistentClient(path=str(DB_DIR))
        col = client.get_or_create_collection(name="medical_knowledge")
        if col.count() == 0:
            return None, None
        print("Loading retrieval model...")
        _model = SentenceTransformer("all-MiniLM-L6-v2")
        _collection = col
    except Exception:
        _model = None
        _collection = None
    return _model, _collection


def _keyword_fallback_retrieve(question: str, top_k: int = 3):
    """Lightweight keyword search over knowledge base .txt files (Render/low-RAM friendly)."""
    if not DOCS_DIR.exists():
        return []

    stop_words = {
        "the", "is", "are", "was", "were", "what", "when", "where", "why", "how",
        "and", "or", "for", "with", "about", "can", "you", "your", "from", "that",
        "this", "into", "does", "have", "should", "could", "tell", "please",
    }
    tokens = [
        t for t in re.findall(r"[a-z0-9]+", question.lower())
        if len(t) > 2 and t not in stop_words
    ]

    scored_chunks = []
    for txt_file in sorted(DOCS_DIR.glob("*.txt")):
        text = txt_file.read_text(encoding="utf-8", errors="ignore")
        paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
        if not paragraphs:
            paragraphs = [text.strip()]
        for para in paragraphs:
            lower_para = para.lower()
            score = sum(lower_para.count(tok) for tok in tokens)
            if txt_file.stem.replace("_", " ").lower() in question.lower():
                score += 3
            if score > 0:
                scored_chunks.append((score, txt_file.name, para))

    scored_chunks.sort(key=lambda item: item[0], reverse=True)
    return [
        {"content": para, "source": fname}
        for _, fname, para in scored_chunks[:top_k]
    ]


def retrieve_information(question, top_k=3):
    model, collection = _get_chroma_retriever()
    if model is not None and collection is not None:
        count = collection.count()
        if count > 0:
            question_embedding = model.encode([question]).tolist()
            results = collection.query(
                query_embeddings=question_embedding,
                n_results=min(top_k, count),
            )
            documents = results["documents"][0]
            sources = results["metadatas"][0]
            return [
                {
                    "content": document,
                    "source": metadata["source"],
                }
                for document, metadata in zip(documents, sources)
            ]

    return _keyword_fallback_retrieve(question, top_k=top_k)


if __name__ == "__main__":
    question = "How should we wash our hands?"
    results = retrieve_information(question)
    print("\nUser Question:", question)
    print("\nRetrieved Information:")
    for result in results:
        print("\nSource:", result["source"])
        print("Content:", result["content"])
