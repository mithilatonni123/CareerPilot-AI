from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

DEMO_JOBS = [
    {
        "id": "data_analyst",
        "title": "Data Analyst",
        "company": "FinSight Analytics",
        "required_skills": ["python", "sql", "excel", "power bi", "statistics"],
        "description": "Analyze business datasets using SQL, Python, Excel, Power BI dashboards, and statistics to generate executive insights and reporting."
    },
    {
        "id": "ai_engineer",
        "title": "Junior AI / ML Engineer",
        "company": "NeuralWorks AI",
        "required_skills": ["python", "machine learning", "nlp", "rag", "llm", "fastapi"],
        "description": "Build LLM and RAG pipelines using Python, FastAPI, vector databases (FAISS/ChromaDB/Milvus), LangChain, LangGraph, and NLP models."
    },
    {
        "id": "fullstack_dev",
        "title": "Full-Stack Web Developer",
        "company": "CloudCraft Labs",
        "required_skills": ["javascript", "typescript", "react", "node.js", "express.js", "postgresql"],
        "description": "Develop modern web applications with React, TypeScript, Node.js, Express, REST APIs, JWT authentication, and PostgreSQL."
    },
    {
        "id": "backend_dev",
        "title": "Python Backend Developer",
        "company": "CoreStack Systems",
        "required_skills": ["python", "fastapi", "postgresql", "sql", "docker", "rest api"],
        "description": "Design scalable REST APIs using FastAPI, SQLAlchemy or Prisma, PostgreSQL, Docker, and automated pytest suites."
    },
    {
        "id": "data_engineer",
        "title": "Data Engineer",
        "company": "DataFlow Corp",
        "required_skills": ["python", "sql", "pyspark", "postgresql", "docker", "aws"],
        "description": "Build ETL pipelines with Apache Spark/PySpark, Python, SQL, PostgreSQL, and cloud data warehouses."
    },
    {
        "id": "frontend_dev",
        "title": "Frontend Developer",
        "company": "PixelStudio",
        "required_skills": ["html", "css", "javascript", "typescript", "react", "tailwind css"],
        "description": "Create responsive, accessible user interfaces with React, TypeScript, Vite, and Tailwind CSS."
    },
]

def match_jobs(resume_text: str, candidate_skills: list[str]) -> list[dict]:
    cand_set = set(s.lower() for s in candidate_skills)
    results = []

    job_texts = [j["description"] + " " + " ".join(j["required_skills"]) for j in DEMO_JOBS]
    vectorizer = TfidfVectorizer(stop_words="english")
    tfidf_matrix = vectorizer.fit_transform([resume_text] + job_texts)
    sims = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:])[0]

    for idx, job in enumerate(DEMO_JOBS):
        req = job["required_skills"]
        matched = [s for s in req if s in cand_set]
        missing = [s for s in req if s not in cand_set]
        skill_cov = (len(matched) / len(req)) * 100 if req else 0.0
        tfidf_score = float(sims[idx]) * 100.0

        # Hybrid score: 65% explicit skill coverage + 35% TF-IDF text similarity
        final_score = round(0.65 * skill_cov + 0.35 * tfidf_score, 1)

        results.append({
            "id": job["id"],
            "title": job["title"],
            "company": job["company"],
            "match_score": final_score,
            "skill_coverage": round(skill_cov, 1),
            "tfidf_similarity": round(tfidf_score, 1),
            "matched_skills": matched,
            "missing_skills": missing,
        })

    results.sort(key=lambda x: x["match_score"], reverse=True)
    return results
