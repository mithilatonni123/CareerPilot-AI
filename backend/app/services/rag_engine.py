import os
import glob
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

class LightweightRAGEngine:
    """
    Zero-heavy-dependency RAG engine using TF-IDF cosine retrieval over
    local career knowledge guides. You can swap this with ChromaDB +
    SentenceTransformers later once your base app is running.
    """
    def __init__(self, docs_dir: str):
        self.docs_dir = docs_dir
        self.chunks: list[dict] = []
        self.vectorizer = TfidfVectorizer(stop_words="english")
        self.matrix = None
        self._load_docs()

    def _load_docs(self):
        self.chunks = []
        pattern = os.path.join(self.docs_dir, "*.txt")
        for path in glob.glob(pattern):
            source = os.path.basename(path)
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read().strip()
            paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
            for i, p in enumerate(paragraphs):
                self.chunks.append({"source": source, "chunk_id": i, "text": p})

        if self.chunks:
            self.matrix = self.vectorizer.fit_transform([c["text"] for c in self.chunks])

    def retrieve(self, query: str, top_k: int = 3) -> list[dict]:
        if not self.chunks or self.matrix is None:
            return []
        q_vec = self.vectorizer.transform([query])
        sims = cosine_similarity(q_vec, self.matrix)[0]
        ranked = sorted(enumerate(sims), key=lambda x: x[1], reverse=True)[:top_k]
        results = []
        for idx, score in ranked:
            if score > 0:
                item = dict(self.chunks[idx])
                item["score"] = round(float(score), 3)
                results.append(item)
        return results
