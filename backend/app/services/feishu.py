"""Feishu (Lark) API integration — push documents to Feishu Docs."""
from __future__ import annotations
import json
import re
import httpx
from app.config import get_settings

FEISHU_BASE = "https://open.feishu.cn/open-apis"


async def _get_tenant_token() -> str:
    """Get tenant_access_token using app credentials."""
    settings = get_settings()
    if not settings.feishu_app_id or not settings.feishu_app_secret:
        raise ValueError("Feishu App ID or App Secret not configured")

    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.post(
            f"{FEISHU_BASE}/auth/v3/tenant_access_token/internal",
            json={
                "app_id": settings.feishu_app_id,
                "app_secret": settings.feishu_app_secret,
            },
        )
        data = resp.json()
        if data.get("code") != 0:
            raise Exception(f"Feishu auth failed: {data.get('msg', 'unknown')}")
        return data["tenant_access_token"]


def _strip_html(text: str) -> list[str]:
    """Extract readable text paragraphs from HTML content."""
    text = re.sub(r"<style[^>]*>[\s\S]*?</style>", "", text, flags=re.IGNORECASE)
    text = re.sub(r"<script[^>]*>[\s\S]*?</script>", "", text, flags=re.IGNORECASE)
    text = re.sub(r"<br\s*/?>", "\n", text)
    text = re.sub(r"</?(div|p|h[1-6]|li|tr|section|article|header|footer)[^>]*>", "\n", text, flags=re.IGNORECASE)
    text = re.sub(r"<[^>]+>", "", text)
    text = text.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")
    text = text.replace("&quot;", '"').replace("&#x27;", "'")
    return [p.strip() for p in text.split("\n") if p.strip()]


def _split_markdown(content: str) -> list[str]:
    """Split markdown into paragraphs suitable for Feishu blocks."""
    raw_paras = content.split("\n\n")
    paragraphs = []
    for rp in raw_paras:
        rp = rp.strip()
        if not rp:
            continue
        sub = [s.strip() for s in rp.split("\n") if s.strip()]
        paragraphs.extend(sub)
    return paragraphs


def _para_to_block(para: str, content_type: str) -> dict:
    """Convert a paragraph to a Feishu block dict.

    Uses block_type 2 (text) for bullets/quotes since those complex types
    require nested parent structures. Headings use proper heading types.
    """
    block_type = 2  # text
    text_content = para

    if content_type == "markdown":
        if para.startswith("# "):
            block_type = 3; text_content = para[2:]
        elif para.startswith("## "):
            block_type = 4; text_content = para[3:]
        elif para.startswith("### "):
            block_type = 5; text_content = para[4:]
        elif para.startswith("- ") or para.startswith("* "):
            text_content = "• " + para[2:]  # bullet as text
        elif para.startswith("> "):
            text_content = "│ " + para[2:]   # quote as text
        elif para.startswith("1. ") or para.startswith("2. "):
            text_content = para  # numbered list as text

    if len(text_content) > 4000:
        text_content = text_content[:4000]

    # Heading types use heading1/heading2/heading3 field, text uses text field
    heading_map = {3: "heading1", 4: "heading2", 5: "heading3"}
    field = heading_map.get(block_type, "text")

    return {
        "block_type": block_type,
        field: {
            "elements": [{"text_run": {"content": text_content}}],
            "style": {},
        },
    }


async def create_feishu_doc(title: str, content: str, content_type: str = "markdown") -> dict:
    """Create a Feishu Doc and push content to it.

    Returns: dict with { doc_id, url }
    """
    token = await _get_tenant_token()
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=30) as client:
        # Step 1: Create empty doc
        resp = await client.post(
            f"{FEISHU_BASE}/docx/v1/documents",
            headers=headers,
            json={"title": title},
        )
        data = resp.json()
        if data.get("code") != 0:
            raise Exception(f"Failed to create Feishu doc: {data.get('msg')}")

        doc = data.get("data", {}).get("document", {})
        document_id = doc.get("document_id", "")
        if not document_id:
            raise Exception(f"Missing document_id in response: {json.dumps(data)}")
        doc_url = doc.get("url") or f"https://bytedance.feishu.cn/docx/{document_id}"

        # Step 2: Get page block_id
        resp2 = await client.get(
            f"{FEISHU_BASE}/docx/v1/documents/{document_id}/blocks",
            headers=headers,
        )
        blocks_data = resp2.json()
        if blocks_data.get("code") != 0:
            raise Exception(f"Failed to get blocks: {blocks_data.get('msg')}")

        page_block_id = None
        for item in blocks_data.get("data", {}).get("items", []):
            if item.get("block_type") == 1:  # page
                page_block_id = item["block_id"]
                break
        if not page_block_id:
            raise Exception("Page block not found")

        # Step 3: Prepare content paragraphs
        if content_type == "html":
            paragraphs = _strip_html(content)
        else:
            paragraphs = _split_markdown(content)

        # Step 4: Build children blocks
        children = []
        for para in paragraphs[:80]:
            children.append(_para_to_block(para, content_type))

        # Step 5: Add children blocks in batches of 20
        BATCH = 20
        for i in range(0, len(children), BATCH):
            batch = children[i:i + BATCH]
            add_resp = await client.post(
                f"{FEISHU_BASE}/docx/v1/documents/{document_id}/blocks/{page_block_id}/children",
                headers=headers,
                json={"children": batch},
            )
            add_data = add_resp.json()
            if add_data.get("code") != 0:
                raise Exception(f"Feishu block add failed: {add_data.get('msg')} - {json.dumps(add_data)[:200]}")

        return {"doc_id": document_id, "url": doc_url, "title": title}


async def push_to_feishu(title: str, content: str, content_type: str = "markdown") -> dict:
    """Push a document to Feishu. Main entry point."""
    settings = get_settings()
    if not settings.feishu_app_id or not settings.feishu_app_secret:
        return {"error": "飞书未配置", "detail": "请在 .env 中设置 FEISHU_APP_ID 和 FEISHU_APP_SECRET"}

    try:
        result = await create_feishu_doc(title, content, content_type)
        return {"success": True, **result}
    except Exception as e:
        return {"error": "推送失败", "detail": str(e)}
