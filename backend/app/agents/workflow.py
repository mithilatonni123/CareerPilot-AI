from typing import TypedDict, List, Dict, Any
from langgraph.graph import StateGraph, END
from app.services.resume_parser import extract_skills, estimate_resume_quality
from app.services.matching import match_jobs
from app.services.llm_service import generate_response

class CareerState(TypedDict):
    resume_text: str
    target_role: str
    provider: str
    skills: List[str]
    quality: Dict[str, Any]
    job_matches: List[Dict[str, Any]]
    roadmap: str
    provider_used: str

def resume_node(state: CareerState) -> dict:
    skills = extract_skills(state["resume_text"])
    quality = estimate_resume_quality(state["resume_text"], skills)
    return {"skills": skills, "quality": quality}

def match_node(state: CareerState) -> dict:
    matches = match_jobs(state["resume_text"], state["skills"])
    return {"job_matches": matches}

def advisor_node(state: CareerState) -> dict:
    top_match = state["job_matches"][0] if state["job_matches"] else {}
    target = state.get("target_role") or top_match.get("title", "Software Engineer")
    missing = top_match.get("missing_skills", [])

    prompt = f"""You are CareerPilot AI, an expert career mentor.
Analyze the candidate profile and generate a concise 4-week learning roadmap.

Target Role: {target}
Current Skills: {', '.join(state['skills']) or 'None detected'}
Missing Skills for Top Match: {', '.join(missing) or 'None'}
Resume Quality Score: {state['quality'].get('quality_score', 0)}/100

Provide:
1. Brief resume strength & gap summary.
2. Week-by-week roadmap (Week 1 to Week 4).
3. One concrete portfolio project idea combining their current and missing skills.
"""
    roadmap, used = generate_response(prompt, provider=state.get("provider"))
    return {"roadmap": roadmap, "provider_used": used}

def build_workflow():
    graph = StateGraph(CareerState)
    graph.add_node("resume", resume_node)
    graph.add_node("match", match_node)
    graph.add_node("advisor", advisor_node)

    graph.set_entry_point("resume")
    graph.add_edge("resume", "match")
    graph.add_edge("match", "advisor")
    graph.add_edge("advisor", END)
    return graph.compile()

career_workflow = build_workflow()
