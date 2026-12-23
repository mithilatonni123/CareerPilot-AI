import io
import re
import fitz  # PyMuPDF
from docx import Document

SKILLS_CATALOG = [
    "python", "java", "c++", "javascript", "typescript", "php", "sql",
    "html", "css", "react", "vite", "tailwind css", "node.js", "express.js",
    "fastapi", "django", "flask", "postgresql", "mysql", "mongodb", "redis",
    "prisma", "sqlalchemy", "machine learning", "deep learning", "nlp", "rag",
    "llm", "langchain", "langgraph", "pytorch", "tensorflow", "scikit-learn",
    "opencv", "pandas", "numpy", "pyspark", "apache spark", "power bi",
    "tableau", "excel", "statistics", "data analysis", "chromadb", "faiss",
    "milvus", "bm25", "docker", "git", "github actions", "aws", "azure",
    "linux", "rest api", "jwt", "pytest"
]

def extract_text_from_bytes(filename: str, content: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        doc = fitz.open(stream=content, filetype="pdf")
        return "\n".join(page.get_text() for page in doc)
    elif lower.endswith(".docx"):
        doc = Document(io.BytesIO(content))
        return "\n".join(p.text for p in doc.paragraphs)
    else:
        return content.decode("utf-8", errors="ignore")

def clean_text(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^a-z0-9+#.\s/\-]", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()

def extract_skills(text: str) -> list[str]:
    lower = text.lower()
    found = []
    for skill in SKILLS_CATALOG:
        pattern = r"(?<!\w)" + re.escape(skill) + r"(?!\w)"
        if re.search(pattern, lower):
            found.append(skill)
    return sorted(set(found))

def estimate_resume_quality(text: str, skills: list[str]) -> dict:
    words = len(text.split())
    has_email = bool(re.search(r"[\w\.-]+@[\w\.-]+\.\w+", text))
    has_phone = bool(re.search(r"\+?\d[\d\s\-]{7,14}\d", text))
    has_sections = sum(
        1 for sec in ["education", "experience", "project", "skill", "summary"]
        if sec in text.lower()
    )
    score = 0
    score += min(30, len(skills) * 4)
    score += 20 if words >= 120 else int((words / 120) * 20)
    score += 15 if has_email else 0
    score += 10 if has_phone else 0
    score += min(25, has_sections * 5)

    tips = []
    if not has_email:
        tips.append("Add a professional email address.")
    if not has_phone:
        tips.append("Add a contact phone number.")
    if words < 120:
        tips.append("Expand project descriptions with tools used and measurable results.")
    if has_sections < 3:
        tips.append("Include clear sections: Education, Skills, Projects, and Experience.")
    if len(skills) < 5:
        tips.append("List more relevant technical tools and frameworks explicitly.")

    return {
        "quality_score": min(100, score),
        "word_count": words,
        "has_email": has_email,
        "has_phone": has_phone,
        "sections_detected": has_sections,
        "tips": tips,
    }
