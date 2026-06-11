"""AI-代理-PRD-写作者 skill — 严格按照 ai-prd-skill-main/SKILL.md 生成正式 AI PRD。

核心流程:
  Phase 0: 实时搜索采集 — 搜索竞品/模型价格/市场数据，获取真实数据源
  Step 1: 模式判断（Coach引导 / Express高效）+ 必填信息确认
  Step 2: 按11章模板逐章生成完整 PRD（含 Mermaid 图表），数据带来源引用
  Step 3: 三层自检（结构完整性/内容质量/跨文件一致性）
  Step 4: 保存为 .md 文件并提供下载

所有竞品信息、模型价格、市场数据均来自实时搜索，带 [来源] 标记。
"""
from __future__ import annotations
import json
import os
from datetime import datetime
from app.skills.base import SkillDefinition
from app.tools.web_scraper import get_scraper
from app.prompts.prd_writer import (
    PRD_WRITER_SYSTEM_PROMPT,
    PRD_TEMPLATE_SKELETON,
    PRD_GENERATION_PROMPT,
)


def _extract_topic(message: str) -> str:
    """Extract product/domain topic from user message."""
    # Remove common trigger words to get the core topic
    for noise in ["帮我写", "生成", "写一份", "写一个", "输出", "创建", "起草"]:
        message = message.replace(noise, "")
    # Remove PRD/doc related words
    for noise in ["PRD", "prd", "产品需求文档", "需求文档", "的PRD", "产品的"]:
        message = message.replace(noise, "")
    topic = message.strip().rstrip("。，.!！?？").strip()
    return topic[:80] if len(topic) > 80 else topic


def _build_history_text(history: list[dict]) -> str:
    """Build rich context from conversation history."""
    parts = []
    for msg in history[-30:]:
        role = msg.get("role", "")
        content = msg.get("content", "")
        if not content:
            continue
        if role == "user":
            parts.append(f"[用户输入] {content[:800]}")
        elif role == "assistant":
            if any(kw in content for kw in ["PRD", "洞察", "痛点", "需求", "产品", "竞品", "用户"]):
                parts.append(f"[助手输出] {content[:1500]}")
    return "\n---\n".join(parts) if parts else "无历史上下文"


def _save_prd_file(session_id: str, content: str) -> str | None:
    """Save the generated PRD content as a .md file. Returns file path or None.

    Saves to both session directory and the category directory for file management.
    """
    try:
        from app.config import get_settings
        settings = get_settings()

        product_name = "PRD"
        for line in content.split("\n")[:5]:
            if "PRD" in line and "#" in line:
                product_name = line.strip("# ").replace("/", "_")[:60]
                break
        filename = f"{product_name}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.md"

        # Save to session directory (for backward compatibility)
        session_dir = os.path.join(settings.artifact_path, session_id, "prd")
        os.makedirs(session_dir, exist_ok=True)
        session_path = os.path.join(session_dir, filename)
        with open(session_path, "w", encoding="utf-8") as f:
            f.write(content)

        # Also save to category directory (for file management panel)
        cat_dir = os.path.join(settings.artifact_path, "prd")
        os.makedirs(cat_dir, exist_ok=True)
        cat_path = os.path.join(cat_dir, filename)
        with open(cat_path, "w", encoding="utf-8") as f:
            f.write(content)

        return session_path
    except Exception:
        return None


async def _search_real_time_data(topic: str) -> str:
    """Phase 0: Search for real-time competitor + model + market data.

    Returns a formatted string with search results and source citations
    using the standard platform prefix system ([H1], [H2], ...).
    """
    scraper = get_scraper()
    sources_text = ""
    source_id = 0

    # Search queries covering: competitors, pricing, market, pain points
    queries = [
        (f"{topic} 竞品 对比 评测 2025", f"{topic} competitor comparison review 2025"),
        (f"{topic} AI产品 功能 价格", f"{topic} AI product features pricing"),
        (f"大模型 API 价格对比 GPT DeepSeek Qwen 2025", "LLM API pricing 2025 GPT DeepSeek Qwen"),
        (f"{topic} 市场 用户 痛点 需求", f"{topic} market user pain points demand"),
    ]

    for cn_query, en_query in queries:
        try:
            result = await scraper.search(query=cn_query, platforms=["H"], max_results=4)
            for item in result.items:
                source_id += 1
                sources_text += (
                    f"  [H{source_id}] **{item.title}**\n"
                    f"    URL: {item.url}\n"
                    f"    摘要: {item.snippet[:300]}\n\n"
                )
        except Exception:
            try:
                result = await scraper.search(query=en_query, platforms=["H"], max_results=3)
                for item in result.items:
                    source_id += 1
                    sources_text += (
                        f"  [H{source_id}] **{item.title}**\n"
                        f"    URL: {item.url}\n"
                        f"    摘要: {item.snippet[:300]}\n\n"
                    )
            except Exception:
                continue

    if not sources_text:
        return ""

    return f"""
## 实时搜索数据（{datetime.now().strftime('%Y-%m-%d %H:%M')} 采集）

以下数据通过实时网络搜索获取，每条数据带有标准来源索引（H=通用网页）。
生成 PRD 时必须引用这些真实数据，并标注来源索引 [H1]、[H2] 等。
如某项数据在搜索结果中未找到，标注 `[待补充: 搜索未找到X数据]`。

{sources_text}**索引使用规则（违反即不合格）：**
- 竞品分析表每个竞品信息必须标注来源索引 [H1] [H2] 等
- 模型价格必须引用搜索到的真实价格，标注来源索引
- 每个数据声称必须可回溯到具体 [Hx] 索引
- 没有数据支撑的数字/比例，标注 `[待补充: 需X数据]`，绝不捏造
- 禁止"据行业数据""市场调研显示"等无索引模糊表述
---"""


async def execute_prd_writer(
    user_message: str,
    history: list[dict],
    session_id: str,
    llm_client,
    model: str,
):
    """Execute PRD Writer with real-time search + SKILL.md template.

    Phase 0: Search for real competitor/model/market data.
    Then generates PRD using the full SKILL.md 11-chapter template,
    enriched with real search results.
    """

    topic = _extract_topic(user_message)
    history_text = _build_history_text(history)

    is_continuation = any(
        "PRD" in m.get("content", "") and m.get("role") == "assistant"
        for m in history[-5:]
    )

    yield {
        "event": "tool_start",
        "data": f"正在初始化 AI-代理-PRD-写作者...\n产品主题: {topic}",
    }

    # ── Phase 0: Real-time search for data ──
    if not is_continuation:
        yield {
            "event": "tool_progress",
            "data": "🔍 正在实时搜索竞品信息、模型价格、市场数据...",
        }

        search_results = await _search_real_time_data(topic)

        if search_results:
            source_count = search_results.count("[来源 S")
            yield {
                "event": "tool_result",
                "data": json.dumps({
                    "action": "search_complete",
                    "sources_found": source_count,
                    "message": f"已采集 {source_count} 条实时数据源，将作为 PRD 的事实依据。",
                }, ensure_ascii=False),
            }
        else:
            yield {
                "event": "tool_progress",
                "data": "⚠️ 实时搜索未返回有效结果，将基于 LLM 知识库生成（部分数据可能非最新）。",
            }
            search_results = ""
    else:
        search_results = ""

    # ── Build prompts ──
    # Inject search results into the history context
    enriched_context = history_text
    if search_results:
        enriched_context = search_results + "\n" + history_text

    user_prompt = PRD_TEMPLATE_SKELETON + "\n\n" + PRD_GENERATION_PROMPT.format(
        user_context=user_message,
        history_context=enriched_context,
    )

    messages = [
        {"role": "system", "content": PRD_WRITER_SYSTEM_PROMPT},
    ]

    recent_history = history[-20:]
    messages.extend([
        {"role": m["role"], "content": m["content"][:2000]}
        for m in recent_history
    ])

    messages.append({"role": "user", "content": user_prompt})

    yield {
        "event": "tool_progress",
        "data": "正在连接 LLM 生成 PRD（基于实时搜索数据 + 11章模板）...",
    }

    # ── Stream LLM response ──
    full_response = ""
    try:
        stream = await llm_client.chat.completions.create(
            model=model,
            messages=messages,
            stream=True,
            temperature=0.3,
            max_tokens=16384,
        )

        async for chunk in stream:
            delta = chunk.choices[0].delta
            if delta.content:
                full_response += delta.content
                yield {
                    "event": "token",
                    "data": delta.content,
                }
            if chunk.choices[0].finish_reason == "length":
                yield {
                    "event": "tool_progress",
                    "data": "\n\n⚠️ 响应已截断，回复「继续」让 AI 接着生成...\n",
                }

    except Exception as e:
        yield {
            "event": "error",
            "data": f"LLM 调用失败: {str(e)}",
        }
        yield {"event": "done"}
        return

    # ── Save to file ──
    if full_response and len(full_response) > 500:
        saved_path = _save_prd_file(session_id, full_response)
        if saved_path:
            yield {
                "event": "tool_result",
                "data": json.dumps({
                    "action": "prd_saved",
                    "file_path": saved_path,
                    "file_size": len(full_response),
                    "message": (
                        "PRD 文档已保存。数据来源说明：\n"
                        "- [S1] [S2] 等标记为实时搜索数据源\n"
                        "- 未标记的数据来自 LLM 知识库（可能非最新）\n"
                        "- 标注 [待补充] 的字段需要人工核实"
                    ),
                }, ensure_ascii=False),
            }

    yield {"event": "done"}


# ── Skill Definition ─────────────────────────────────────
prd_writer_skill = SkillDefinition(
    name="prd-writer",
    display_name="AI-代理-PRD-写作者",
    description=(
        "撰写正式AI产品需求文档(PRD)，严格遵循AI PRD标准模板（11章结构），"
        "生成前自动搜索竞品/模型价格/市场数据，所有数据带来源引用，"
        "支持Coach引导/Express高效两种模式，自动生成Mermaid流程图"
    ),
    triggers=[
        "PRD", "需求文档", "产品文档", "产品需求",
        "帮我写PRD", "生成PRD", "write a PRD",
        "正式需求", "开发文档", "产品规格", "需求规格",
        "写文档", "输出文档",
    ],
    icon="file-text",
    execute=execute_prd_writer,
)
