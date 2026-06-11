"""Skill registry — match user intent to skills."""
from __future__ import annotations
from typing import Optional
from app.skills import ALL_SKILLS, SKILL_MAP
from app.skills.base import SkillDefinition


def match_skill(user_message: str) -> Optional[SkillDefinition]:
    """Match user message to a registered skill.

    Strategy:
    1. Exact keyword match (fast, deterministic)
    2. If no match, return None (LLM will handle general chat)
    """
    # Priority-ordered keyword matching
    for skill in ALL_SKILLS:
        if skill.matches(user_message):
            return skill
    return None


def get_skill(name: str) -> Optional[SkillDefinition]:
    """Get a skill by name."""
    return SKILL_MAP.get(name)


def list_skills() -> list[dict]:
    """Get all registered skill infos."""
    return [s.to_info() for s in ALL_SKILLS]
