"""File generator — create Markdown files and ZIP packages for PRD output."""
import os
import zipfile
import io
from datetime import datetime
from app.config import get_settings

settings = get_settings()

# PRD module structure (matches ai-prd-skill-main SKILL.md template)
PRD_MODULES = [
    {"filename": "README.md", "title": "文件清单与一致性报告"},
    {"filename": "01_背景与目标.md", "title": "一、背景"},
    {"filename": "02_需求描述.md", "title": "二、需求描述"},
    {"filename": "03_业务流程图.md", "title": "三、业务流程图"},
    {"filename": "04_系统流程图.md", "title": "四、系统流程图"},
    {"filename": "05_模型选型.md", "title": "五、模型选型"},
    {"filename": "06_Prompt工程设计.md", "title": "六、Prompt 工程设计"},
    {"filename": "07_训练数据集.md", "title": "七、训练数据集"},
    {"filename": "08_评测体系.md", "title": "八、评测体系"},
    {"filename": "09_效果保障与稳定性策略.md", "title": "九、效果保障与稳定性策略"},
    {"filename": "10_AI专项风险清单.md", "title": "十、AI 专项风险清单"},
    {"filename": "11_附录.md", "title": "十一、附录"},
]


def create_prd_directory(product_name: str) -> str:
    """Create a directory for PRD files. Returns the directory path."""
    safe_name = product_name.replace(" ", "_").replace("/", "-")
    dir_path = os.path.join(settings.artifact_path, f"PRD_{safe_name}")
    os.makedirs(dir_path, exist_ok=True)
    return dir_path


def save_module(dir_path: str, filename: str, content: str) -> str:
    """Save a PRD module to a markdown file. Returns the file path."""
    filepath = os.path.join(dir_path, filename)
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content)
    return filepath


def read_module(dir_path: str, filename: str) -> str | None:
    """Read a PRD module content. Returns None if not found."""
    filepath = os.path.join(dir_path, filename)
    if not os.path.exists(filepath):
        return None
    with open(filepath, "r", encoding="utf-8") as f:
        return f.read()


def generate_zip(dir_path: str) -> bytes:
    """Package all PRD files into a ZIP file. Returns ZIP bytes."""
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for module in PRD_MODULES:
            filepath = os.path.join(dir_path, module["filename"])
            if os.path.exists(filepath):
                zf.write(filepath, module["filename"])
    buffer.seek(0)
    return buffer.read()


def get_module_list(dir_path: str) -> list[dict]:
    """Get list of modules with their status."""
    modules = []
    for module in PRD_MODULES:
        filepath = os.path.join(dir_path, module["filename"])
        exists = os.path.exists(filepath)
        modules.append({
            "filename": module["filename"],
            "title": module["title"],
            "exists": exists,
            "size_kb": round(os.path.getsize(filepath) / 1024, 1) if exists else 0,
        })
    return modules
