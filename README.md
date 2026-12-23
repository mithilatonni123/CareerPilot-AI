

## CareerPilot AI — AI-Powered Career Intelligence Platform

An AI-powered career intelligence platform that transforms resumes into actionable career insights through NLP-based skill extraction, hybrid job matching, personalized learning roadmaps, and Retrieval-Augmented Generation (RAG).

CareerPilot AI combines full-stack web development with NLP, classical machine learning techniques, LLM integration, and graph-based workflow orchestration to help candidates understand their skills, explore suitable career paths, and identify learning opportunities.

---

## Overview

CareerPilot AI helps job seekers answer four important questions:

- What technical skills do I currently have?
- Which predefined career roles best match my profile?
- What skills should I improve for my target role?
- What should I learn next to move toward my career goals?

The platform analyzes uploaded resumes, ranks predefined job profiles using a hybrid matching algorithm, generates personalized four-week learning roadmaps, and provides knowledge-grounded career assistance through RAG.

## Key Features

### 1. Resume Analysis
- Upload PDF, DOCX, and TXT resumes.
- Extract text using PyMuPDF and python-docx.
- Identify technical skills using a predefined skill catalog and regular expressions.
- Calculate a heuristic resume-quality score.
- Generate actionable resume improvement suggestions.

### 2. Hybrid Job Matching
- Compare candidate skills against six predefined job profiles.
- Calculate explicit skill coverage.
- Calculate TF-IDF text similarity using cosine similarity.
- Combine both signals using a weighted hybrid scoring algorithm.
- Display ranked job profiles with matched and missing skills.

**Matching Formula:**

`Final Score = (0.65 × Skill Coverage) + (0.35 × TF-IDF Similarity)`

### 3. AI-Powered Career Roadmap
- Orchestrate resume analysis and job matching using LangGraph.
- Identify skill gaps for the selected target role.
- Generate personalized four-week learning roadmaps.
- Recommend a practical portfolio project.

### 4. RAG-Powered Career Assistant
- Load local career knowledge documents.
- Split documents into paragraph-level chunks.
- Generate TF-IDF representations.
- Retrieve up to three relevant passages using cosine similarity.
- Provide retrieved context to the selected LLM.
- Display retrieved source passages and similarity scores.

### 5. Multiple LLM Providers
- Google Gemini integration.
- Anthropic Claude integration.
- Unified LLM service layer.
- Static fallback response when hosted LLM services are unavailable.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite, CSS3 |
| Backend | Python, FastAPI, Uvicorn |
| API Validation | Pydantic |
| NLP | Regular Expressions, Scikit-learn |
| Resume Parsing | PyMuPDF, python-docx |
| Matching Algorithm | TF-IDF, Cosine Similarity, Hybrid Scoring |
| AI Workflow | LangGraph |
| LLM Providers | Google Gemini, Anthropic Claude |
| RAG | Custom TF-IDF Retrieval Pipeline |
| Configuration | python-dotenv |
| Communication | REST API, JSON, Multipart Form Data |

---

## System Architecture

```text
                  React + TypeScript + Vite
                              |
                         REST API
                              |
                         FastAPI
                              |
             +----------------+----------------+
             |                                 |
       Resume Analysis                    RAG Assistant
             |                                 |
       Resume Parser                   Career Guide Loader
             |                                 |
       Skill Extraction                  Paragraph Chunking
             |                                 |
       Resume Scoring                    TF-IDF Vectorization
             |                                 |
       Hybrid Job Matching               Cosine Similarity
             |                                 |
       LangGraph Workflow                Top-3 Retrieval
             |                                 |
       AI Career Advisor <------------ Retrieved Context
             |                                 |
             +----------------+----------------+
                              |
                       LLM Service Layer
                              |
                  +-----------+-----------+
                  |           |           |
                Gemini      Claude    Static Fallback
                  |           |           |
                  +-----------+-----------+
                              |
                       JSON Responses
                              |
                      React Dashboard
```

## Project Structure

```text
CareerPilot-AI/
│
├── backend/
│   ├── app/
│   │   ├── agents/
│   │   │   └── workflow.py
│   │   │
│   │   ├── services/
│   │   │   ├── llm_service.py
│   │   │   ├── matching.py
│   │   │   ├── rag_engine.py
│   │   │   └── resume_parser.py
│   │   │
│   │   └── main.py
│   │
│   ├── .env.example
│   └── requirements.txt
│
├── datasets/
│   ├── career_guides/
│   │   ├── ai_engineer_guide.txt
│   │   ├── data_analyst_guide.txt
│   │   └── fullstack_guide.txt
│   │
│   └── sample_resume.txt
│
├── frontend/
│   ├── src/
│   │   ├── main.tsx
│   │   └── style.css
│   │
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── tsconfig.json
│
├── .gitignore
└── README.md
```

---

## Installation and Setup

### Prerequisites

- Python 3.10+
- Node.js and npm
- Google Gemini API key and/or Anthropic API key

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/CareerPilot-AI.git

cd CareerPilot-AI
```

### 2. Backend Setup

Open a terminal:

```bash
cd backend

python -m venv .venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS/Linux:**

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create the environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS/Linux:**

```bash
cp .env.example .env
```

Configure your `backend/.env`:

```env
GOOGLE_API_KEY=your_google_api_key
GEMINI_MODEL=gemini-2.5-flash

ANTHROPIC_API_KEY=your_anthropic_api_key
CLAUDE_MODEL=your_supported_claude_model

DEFAULT_LLM_PROVIDER=gemini
```

Only configure the providers you intend to use.

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open a second terminal:

```bash
cd frontend

npm install
```

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
