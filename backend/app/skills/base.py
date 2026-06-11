"""Base skill definition — each skill is a callable Tool object."""
from __future__ import annotations
from dataclasses import dataclass, field
from typing import Any, Callable, Optional


@dataclass
class SkillDefinition:
    """Declarative skill registration."""

    name: str  # Unique identifier, e.g. "insight-miner"
    display_name: str  # Chinese display name, e.g. "产品-洞察-矿工"
    description: str  # What problem it solves
    triggers: list[str]  # Keywords that trigger this skill
    icon: str = "sparkles"  # Lucide icon name

    # The async execute function
    execute: Optional[Callable] = None

    # Input schema (Pydantic model or dict)
    input_schema: Optional[dict] = None

    def matches(self, user_message: str) -> bool:
        """Check if user message triggers this skill (keyword match)."""
        msg_lower = user_message.lower()
        for trigger in self.triggers:
            if trigger.lower() in msg_lower:
                return True
        return False

    def to_info(self) -> dict:
        return {
            "name": self.name,
            "display_name": self.display_name,
            "description": self.description,
            "triggers": self.triggers,
            "icon": self.icon,
        }
