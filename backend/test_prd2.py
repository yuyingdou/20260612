"""Test PRD Writer with real-time search phase."""
import asyncio, json
from openai import AsyncOpenAI
from app.config import get_settings
from app.skills.prd_writer import execute_prd_writer

settings = get_settings()
client = AsyncOpenAI(api_key=settings.deepseek_api_key, base_url=settings.deepseek_base_url)

async def test():
    full = ''
    search_sources = 0
    async for event in execute_prd_writer(
        user_message='帮我写一份AI智能笔记产品的PRD，核心功能：语音转文字、AI自动摘要、智能标签分类，目标用户是知识工作者',
        history=[],
        session_id='test-prd-002',
        llm_client=client,
        model=settings.deepseek_model,
    ):
        etype = event['event']
        data = str(event.get('data', ''))
        if etype == 'token':
            full += data
        elif etype == 'tool_result':
            try:
                d = json.loads(data)
                if d.get('action') == 'search_complete':
                    search_sources = d.get('sources_found', 0)
                    print(f'[Search] Found {search_sources} real-time sources')
                elif d.get('action') == 'prd_saved':
                    print(f'[Save] {d.get("file_path")} ({d.get("file_size")} chars)')
            except: pass
        elif etype == 'tool_progress':
            print(f'[Progress] {data[:80].encode("ascii", "replace").decode()}')
        elif etype == 'error':
            print(f'[ERROR] {data.encode("ascii", "replace").decode()}')
            break
        elif etype == 'done':
            break

    print(f'\n=== Results ===')
    print(f'Total chars: {len(full)}')
    print(f'Search sources: {search_sources}')

    has_s_citations = any(f'[S{i}]' in full for i in range(1, 20))
    has_need_supplement = '待补充' in full
    has_no_tbd = 'TBD' not in full

    print(f'Source citations: {has_s_citations}')
    print(f'Need supplement: {has_need_supplement}')
    print(f'No TBD: {has_no_tbd}')

    for ch in ['一、背景', '五、模型选型', '八、评测', '十、AI', '十一、附录']:
        found = ch in full
        print(f'  Chapter {ch[:4]}: {"OK" if found else "MISSING"}')

asyncio.run(test())
