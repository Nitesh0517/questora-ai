from typing import Any

import httpx

from .config import get_tavily_key

TAVILY_SEARCH_URL = "https://api.tavily.com/search"


class TavilyNotConfiguredError(RuntimeError):
    pass


async def tavily_search(
    query: str,
    max_results: int = 6,
    search_depth: str = "basic",
    include_domains: list[str] | None = None,
) -> dict[str, Any]:
    """Call real Tavily Search API and return grounded results + citations."""
    api_key = get_tavily_key()
    if not api_key:
        raise TavilyNotConfiguredError(
            "TAVILY_API_KEY is not configured. Add it in Integrations (/settings) or backend/.env."
        )

    payload: dict[str, Any] = {
        "api_key": api_key,
        "query": query,
        "search_depth": search_depth,
        "include_answer": True,
        "include_raw_content": False,
        "max_results": max(1, min(10, max_results)),
    }
    if include_domains:
        payload["include_domains"] = include_domains

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(TAVILY_SEARCH_URL, json=payload)

    if resp.status_code == 401:
        raise RuntimeError("Tavily API rejected the key (HTTP 401). Please double-check TAVILY_API_KEY.")
    if resp.status_code >= 400:
        raise RuntimeError(f"Tavily API error (HTTP {resp.status_code}): {resp.text[:240]}")

    data = resp.json()
    results = [
        {
            "title": item.get("title", "Untitled source"),
            "url": item.get("url", ""),
            "content": item.get("content", ""),
            "score": round(float(item.get("score", 0.0)), 3),
        }
        for item in data.get("results", [])
    ]
    return {
        "query": query,
        "answer": data.get("answer", ""),
        "results": results,
        "response_time": data.get("response_time"),
        "source": "tavily-live",
    }
