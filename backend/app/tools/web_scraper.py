"""Web scraping tool — DuckDuckGo + Tavily API, with site-specific search."""
from __future__ import annotations
import asyncio
from typing import Optional
from dataclasses import dataclass, field
from app.config import get_settings


@dataclass
class ScrapedItem:
    """A single scraped result with source metadata."""
    id: str  # e.g. "X3", "Z12"
    platform: str  # X=小红书, Z=知乎, H=网页, R=Reddit
    title: str
    url: str
    snippet: str


@dataclass
class ScrapeResult:
    """Collection of scraped items."""
    items: list[ScrapedItem] = field(default_factory=list)
    total_collected: int = 0
    platforms_searched: list[str] = field(default_factory=list)

    def to_dict(self):
        return {
            "items": [
                {
                    "id": item.id,
                    "platform": item.platform,
                    "title": item.title,
                    "url": item.url,
                    "snippet": item.snippet,
                }
                for item in self.items
            ],
            "total_collected": self.total_collected,
            "platforms_searched": self.platforms_searched,
        }


class WebScraper:
    """Search web + specific platforms for user feedback."""

    # Platform mapping: prefix -> domain
    PLATFORMS = {
        "X": {"domain": "xiaohongshu.com", "name": "小红书"},
        "Z": {"domain": "zhihu.com", "name": "知乎"},
        "H": {"domain": None, "name": "通用网页"},
        "R": {"domain": "reddit.com", "name": "Reddit"},
    }

    def __init__(self):
        self.settings = get_settings()
        self._tavily_available = bool(self.settings.tavily_api_key)

    async def search(
        self,
        query: str,
        platforms: Optional[list[str]] = None,
        max_results: int = 30,
    ) -> ScrapeResult:
        """Search across specified platforms.

        Args:
            query: Search keywords (e.g. "语音笔记 App 痛点")
            platforms: List of platform codes, e.g. ["X", "Z"]. None = all.
            max_results: Max results per platform.
        """
        if platforms is None:
            platforms = list(self.PLATFORMS.keys())

        result = ScrapeResult()

        # Try Tavily first (better results), fall back to DDG
        if self._tavily_available:
            items = await self._search_tavily(query, platforms, max_results)
        else:
            items = await self._search_ddg(query, platforms, max_results)

        result.items = items
        result.total_collected = len(items)
        result.platforms_searched = [self.PLATFORMS[p]["name"] for p in platforms]
        return result

    async def _search_tavily(
        self, query: str, platforms: list[str], max_results: int
    ) -> list[ScrapedItem]:
        """Search using Tavily API (supports site: filter)."""
        from tavily import TavilyClient

        client = TavilyClient(api_key=self.settings.tavily_api_key)
        items: list[ScrapedItem] = []
        counter: dict[str, int] = {}

        for platform_code in platforms:
            pinfo = self.PLATFORMS[platform_code]
            domain = pinfo["domain"]

            # Build search query
            if domain:
                search_query = f"{query} site:{domain}"
            else:
                # Generic web: add "用户反馈 吐槽 评价" to find complaint content
                search_query = f"{query} 用户反馈 吐槽 体验"

            try:
                response = client.search(
                    query=search_query,
                    search_depth="basic",
                    max_results=min(max_results, 20),
                )

                for r in response.get("results", []):
                    counter.setdefault(platform_code, 0)
                    counter[platform_code] += 1
                    idx = counter[platform_code]

                    items.append(
                        ScrapedItem(
                            id=f"{platform_code}{idx}",
                            platform=platform_code,
                            title=r.get("title", ""),
                            url=r.get("url", ""),
                            snippet=r.get("content", ""),
                        )
                    )
            except Exception as e:
                print(f"Tavily search failed for {pinfo['name']}: {e}")
                continue

        return items

    async def _search_ddg(
        self, query: str, platforms: list[str], max_results: int
    ) -> list[ScrapedItem]:
        """Search using DuckDuckGo (free, no API key)."""
        from duckduckgo_search import DDGS

        items: list[ScrapedItem] = []
        counter: dict[str, int] = {}

        for platform_code in platforms:
            pinfo = self.PLATFORMS[platform_code]
            domain = pinfo["domain"]

            if domain:
                search_query = f"{query} site:{domain}"
            else:
                search_query = f"{query} 用户反馈 吐槽"

            try:
                with DDGS() as ddgs:
                    results = list(
                        ddgs.text(
                            search_query,
                            max_results=min(max_results, 15),
                        )
                    )

                    for r in results:
                        counter.setdefault(platform_code, 0)
                        counter[platform_code] += 1
                        idx = counter[platform_code]

                        items.append(
                            ScrapedItem(
                                id=f"{platform_code}{idx}",
                                platform=platform_code,
                                title=r.get("title", ""),
                                url=r.get("href", ""),
                                snippet=r.get("body", ""),
                            )
                        )
            except Exception as e:
                print(f"DDG search failed for {pinfo['name']}: {e}")
                # Add a note for this platform
                items.append(
                    ScrapedItem(
                        id=f"{platform_code}0",
                        platform=platform_code,
                        title=f"[搜索受限] {pinfo['name']}",
                        url="",
                        snippet=f"无法完成{pinfo['name']}搜索：{str(e)}。请尝试更具体的搜索词或检查网络连接。",
                    )
                )
                continue

        return items


# Singleton
_scraper: WebScraper | None = None


def get_scraper() -> WebScraper:
    global _scraper
    if _scraper is None:
        _scraper = WebScraper()
    return _scraper
