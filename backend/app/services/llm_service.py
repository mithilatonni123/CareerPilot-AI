import os
from dotenv import load_dotenv

load_dotenv()

def generate_response(prompt: str, provider: str | None = None) -> tuple[str, str]:
    """
    Unified LLM Abstraction Layer supporting Gemini, Claude, and a Local fallback.
    Returns (response_text, provider_used).
    """
    selected = (provider or os.getenv("DEFAULT_LLM_PROVIDER", "gemini")).lower().strip()

    if selected == "gemini":
        api_key = os.getenv("GOOGLE_API_KEY", "").strip()
        if api_key:
            try:
                from langchain_google_genai import ChatGoogleGenerativeAI
                llm = ChatGoogleGenerativeAI(
                    model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
                    google_api_key=api_key,
                    temperature=0.3,
                )
                resp = llm.invoke(prompt)
                content = resp.content if isinstance(resp.content, str) else str(resp.content)
                return content, "gemini"
            except Exception as e:
                return f"[Gemini fallback - {e}]\n\n{local_fallback(prompt)}", "local-fallback"

    if selected == "claude":
        api_key = os.getenv("ANTHROPIC_API_KEY", "").strip()
        if api_key:
            try:
                from anthropic import Anthropic
                client = Anthropic(api_key=api_key)
                model = os.getenv("CLAUDE_MODEL", "claude-3-5-sonnet-20241022")
                msg = client.messages.create(
                    model=model,
                    max_tokens=1024,
                    messages=[{"role": "user", "content": prompt}],
                )
                text_parts = [b.text for b in msg.content if getattr(b, "type", "") == "text"]
                return "\n".join(text_parts), "claude"
            except Exception as e:
                return f"[Claude fallback - {e}]\n\n{local_fallback(prompt)}", "local-fallback"

    return local_fallback(prompt), "local-fallback"


def local_fallback(prompt: str) -> str:
    return (
        "No valid API key was detected (or Local mode was selected), so CareerPilot AI "
        "used the built-in local advisor.\n\n"
        "Recommended next steps:\n"
        "1. Focus on mastering the missing core skills shown in your Job Match report.\n"
        "2. Build 1–2 portfolio projects that combine your existing skills with your target role.\n"
        "3. Add quantifiable impact metrics (%, speedups, users) to each resume bullet.\n"
        "4. Add your GOOGLE_API_KEY or ANTHROPIC_API_KEY in backend/.env to unlock full AI insights."
    )
