import os
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.services.resume_parser import extract_text_from_bytes
from app.services.rag_engine import LightweightRAGEngine
from app.services.llm_service import generate_response
from app.agents.workflow import career_workflow

app = FastAPI(title="CareerPilot AI API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GUIDES_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "datasets", "career_guides"))
rag_engine = LightweightRAGEngine(GUIDES_DIR)

class ChatRequest(BaseModel):
    question: str
    provider: str = "gemini"

@app.get("/health")
def health():
    return {
        "status": "ok",
        "gemini_configured": bool(os.getenv("GOOGLE_API_KEY", "").strip()),
        "claude_configured": bool(os.getenv("ANTHROPIC_API_KEY", "").strip()),
        "rag_chunks_loaded": len(rag_engine.chunks),
    }

@app.post("/api/analyze-resume")
async def analyze_resume(
    file: UploadFile = File(...),
    target_role: str = Form(default=""),
    provider: str = Form(default="gemini"),
):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    text = extract_text_from_bytes(file.filename or "resume.txt", content)
    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from file.")

    state = career_workflow.invoke({
        "resume_text": text,
        "target_role": target_role,
        "provider": provider,
        "skills": [],
        "quality": {},
        "job_matches": [],
        "roadmap": "",
        "provider_used": "",
    })

    return {
        "filename": file.filename,
        "skills": state["skills"],
        "quality": state["quality"],
        "job_matches": state["job_matches"],
        "roadmap": state["roadmap"],
        "provider_used": state["provider_used"],
    }

@app.post("/api/rag-chat")
def rag_chat(req: ChatRequest):
    retrieved = rag_engine.retrieve(req.question, top_k=3)
    context = "\n\n".join([f"[{c['source']}] {c['text']}" for c in retrieved]) or "No relevant career guide found."

    prompt = f"""You are CareerPilot AI Career Assistant.
Use the retrieved career context below to answer the user's question accurately.

Retrieved Context:
{context}

User Question: {req.question}

Answer clearly and concisely."""
    answer, used = generate_response(prompt, provider=req.provider)
    return {
        "answer": answer,
        "provider_used": used,
        "sources": retrieved,
    }
