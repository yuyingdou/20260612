"""Test PRD Writer against DeepSeek LLM."""
import asyncio, json, sys
from openai import AsyncOpenAI
from app.config import get_settings
from app.skills.prd_writer import execute_prd_writer

settings = get_settings()
client = AsyncOpenAI(api_key=settings.deepseek_api_key, base_url=settings.deepseek_base_url)

async def test():
    full = ''
    async for event in execute_prd_writer(
        user_message='帮我写一份AI智能笔记产品的PRD，核心功能：语音转文字、AI自动摘要、智能标签分类。目标用户是知识工作者。版本V1.0.0。',
        history=[],
        session_id='test-prd-001',
        llm_client=client,
        model=settings.deepseek_model,
    ):
        if event['event'] == 'token':
            full += event['data']
        elif event['event'] in ('tool_start', 'tool_progress', 'tool_result'):
            data = str(event['data'])[:120]
            print(f'[{event["event"]}] {data}')
        elif event['event'] == 'done':
            break
        elif event['event'] == 'error':
            print(f'ERROR: {event["data"]}')
            break

    print(f'\n=== PRD 生成完成 ===')
    print(f'总长度: {len(full)} chars')

    # Check chapters
    chapters = [
        ('一、背景', '背景'),
        ('二、需求描述', '需求描述'),
        ('三、业务流程图', '业务流程图'),
        ('四、系统流程图', '系统流程图'),
        ('五、模型选型', '模型选型'),
        ('六、Prompt 工程设计', 'Prompt工程设计'),
        ('七、训练数据集', '训练数据集'),
        ('八、评测体系', '评测体系'),
        ('九、效果保障', '效果保障'),
        ('十、AI 专项风险', 'AI专项风险'),
        ('十一、附录', '附录'),
    ]
    print('\n--- 章节检查 ---')
    for key, label in chapters:
        found = key in full
        print(f'  {"✅" if found else "❌"} {label}')

    # Check Mermaid diagrams
    mermaid_count = full.count('```mermaid')
    print(f'\n--- Mermaid 图表 ---')
    print(f'  Mermaid 代码块数: {mermaid_count}')
    for mtype in ['flowchart TD', 'sequenceDiagram', 'stateDiagram-v2']:
        found = mtype in full
        print(f'  {"✅" if found else "❌"} {mtype}')

    # Check critical rules
    print(f'\n--- 规则检查 ---')
    print(f'  {"❌" if "TBD" in full else "✅"} 禁止 TBD')
    print(f'  {"✅" if "V1.0.0" in full else "❌"} 版本号正确')
    print(f'  {"✅" if "PRD" in full[:200] else "❌"} 文档标题')

    # Save output for inspection
    with open('test_prd_output.md', 'w', encoding='utf-8') as f:
        f.write(full)
    print(f'\n输出已保存到 test_prd_output.md')

    # Show first 600 chars
    print(f'\n=== 开头 ===')
    print(full[:600])

    sys.exit(0)

asyncio.run(test())
