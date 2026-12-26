import io
import re
from typing import Any

import httpx
from pypdf import PdfReader

from .config import get_gemini_key, get_gemini_model

KEYWORDS = {
    "eligibility": ["eligib", "student", "undergraduate", "year", "open to", "participant", "age", "solo"],
    "deadlines": ["deadline", "submit by", "due", "date", "hour", "december", "january", "february", "schedule", "timeline"],
    "team_size": ["team size", "members", "up to", "solo", "group", "between", "max", "min"],
    "submission": ["submit", "github", "repository", "video", "demo", "link", "public", "readme", "deck", "pitch"],
}


def extract_pdf_pages(raw_bytes: bytes) -> list[dict[str, Any]]:
    reader = PdfReader(io.BytesIO(raw_bytes))
    pages: list[dict[str, Any]] = []
    for idx, page in enumerate(reader.pages, start=1):
        txt = (page.extract_text() or "").strip()
        if txt:
            pages.append({"page": idx, "text": txt})
    return pages


def _extract_matching_lines(pages: list[dict[str, Any]], terms: list[str], limit: int = 4) -> list[dict[str, Any]]:
    hits: list[dict[str, Any]] = []
    seen: set[str] = set()
    for p in pages:
        for line in re.split(r"[\n\r]+|(?<=\.)\s+", p["text"]):
            clean = re.sub(r"\s+", " ", line).strip()
            if len(clean) < 12 or len(clean) > 260:
                continue
            low = clean.lower()
            if any(t in low for t in terms) and low not in seen:
                seen.add(low)
                hits.append({"page": p["page"], "excerpt": clean})
                if len(hits) >= limit:
                    return hits
    return hits


def build_extracted_summary(pages: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "pageCount": len(pages),
        "eligibility": _extract_matching_lines(pages, KEYWORDS["eligibility"], 4),
        "deadlines": _extract_matching_lines(pages, KEYWORDS["deadlines"], 4),
        "teamSize": _extract_matching_lines(pages, KEYWORDS["team_size"], 3),
        "submission": _extract_matching_lines(pages, KEYWORDS["submission"], 4),
    }


def retrieve_relevant_chunks(pages: list[dict[str, Any]], question: str, top_k: int = 4) -> list[dict[str, Any]]:
    tokens = [t for t in re.findall(r"[a-z0-9]+", question.lower()) if len(t) > 2]
    if not tokens:
        return [{"page": p["page"], "excerpt": p["text"][:420]} for p in pages[:top_k]]

    scored: list[tuple[int, dict[str, Any]]] = []
    for p in pages:
        text = p["text"]
        # Split page into manageable chunks
        for i in range(0, len(text), 550):
            chunk = re.sub(r"\s+", " ", text[i : i + 650]).strip()
            if len(chunk) < 20:
                continue
            low = chunk.lower()
            score = sum(low.count(tok) for tok in tokens)
            if score > 0:
                scored.append((score, {"page": p["page"], "excerpt": chunk, "score": score}))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [item for _, item in scored[:top_k]]


async def answer_pdf_question(filename: str, pages: list[dict[str, Any]], question: str) -> dict[str, Any]:
    chunks = retrieve_relevant_chunks(pages, question, top_k=4)
    if not chunks:
        return {
            "answer": f"No matching evidence found in '{filename}' for that question. The document may omit this detail — please verify with the official organiser listing instead of assuming.",
            "citations": [],
            "grounded": True,
            "provider": "extractive-check",
        }

    citations = [{"page": c["page"], "excerpt": c["excerpt"][:240]} for c in chunks]
    gemini_key = get_gemini_key()

    if gemini_key:
        context = "\n\n".join(f"[Page {c['page']}] {c['excerpt']}" for c in chunks)
        prompt = (
            "Answer the user's question strictly using ONLY the provided PDF excerpts. "
            "Cite page numbers like [Page X]. If the excerpts do not clearly state the answer, explicitly say so without guessing.\n\n"
            f"Document: {filename}\nExcerpts:\n{context}\n\nQuestion: {question}"
        )
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{get_gemini_model()}:generateContent?key={gemini_key}"
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(url, json={"contents": [{"parts": [{"text": prompt}]}]})
        if resp.status_code < 400:
            data = resp.json()
            cands = data.get("candidates") or []
            if cands:
                parts = cands[0].get("content", {}).get("parts", [])
                text = "\n".join(p.get("text", "") for p in parts if "text" in p).strip()
                if text:
                    return {
                        "answer": text,
                        "citations": citations,
                        "grounded": True,
                        "provider": f"gemini:{get_gemini_model()}",
                    }

    # Honest extractive fallback when Gemini key isn't configured
    bullet_lines = "\n".join(f"• [Page {c['page']}] {c['excerpt']}" for c in chunks)
    return {
        "answer": (
            f"Direct evidence extracted from '{filename}' (connect GEMINI_API_KEY in API Keys for synthesized answers):\n\n{bullet_lines}"
        ),
        "citations": citations,
        "grounded": True,
        "provider": "extractive-pdf",
    }
