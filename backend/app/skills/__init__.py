"""Skill registry — Phase 1 skills."""
from app.skills.base import SkillDefinition
from app.skills.insight_miner import insight_miner_skill
from app.skills.prd_writer import prd_writer_skill

# All registered skills
ALL_SKILLS: list[SkillDefinition] = [
    insight_miner_skill,
    prd_writer_skill,
]

# Map skill name -> SkillDefinition for quick lookup
SKILL_MAP: dict[str, SkillDefinition] = {s.name: s for s in ALL_SKILLS}
