from pathlib import Path
from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
import chromadb

# 1. define project paths
AI_DIR = Path(__file__).resolve().parents[1]

DOCUMENTS_DIR = AI_DIR / "knowledge_base" / "documents"
DB_DIR = AI_DIR / "knowledge_base" / "chroma_db"

DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
DB_DIR.mkdir(parents=True, exist_ok=True)

# 2. Load embedding model
print("Loading AI embedding model...")

model = SentenceTransformer('all-MiniLM-L6-v2')

print("Embedding model loaded")

# 3. connect chromaDB
client = chromadb.PersistentClient(path=str(DB_DIR))

collection = client.get_or_create_collection(
    name="medical_knowledge"
)

# 4. Read PDF and TXT documents
def read_document(file_path):

    if file_path.suffix.lower() == ".txt":
        return file_path.read_text(encoding="utf-8")

    elif file_path.suffix.lower() == ".pdf":
        reader = PdfReader(str(file_path))

        return "\n".join(
            page.extract_text() or ""
            for page in reader.pages
        )

    return ""


# 5. Divide text into chunks
def create_chunks(text, chunk_size=500, overlap=50):

    words = text.split()
    chunks = []

    step = chunk_size - overlap

    for i in range(0, len(words), step):

        chunk = " ".join(words[i:i + chunk_size])

        if chunk.strip():
            chunks.append(chunk)

    return chunks


# 6. Process and store documents
def ingest_documents():

    files = [
        file for file in DOCUMENTS_DIR.iterdir()
        if file.suffix.lower() in [".pdf", ".txt"]
    ]

    if not files:
        print("No documents found!")
        return

    for file_path in files:

        print(f"Processing: {file_path.name}")

        text = read_document(file_path)

        if not text.strip():
            print("No readable text found.")
            continue

        chunks = create_chunks(text)

        embeddings = model.encode(chunks).tolist()

        ids = [
            f"{file_path.stem}_{i}"
            for i in range(len(chunks))
        ]

        metadata = [
            {
                "source": file_path.name,
                "chunk": i
            }
            for i in range(len(chunks))
        ]

        collection.upsert(
            ids=ids,
            documents=chunks,
            embeddings=embeddings,
            metadatas=metadata
        )

        print(f"Stored {len(chunks)} chunks!")

    print("Document ingestion completed!")


# 7. Run program
if __name__ == "__main__":
    ingest_documents()
