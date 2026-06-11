"use client";

import { Sparkles, Pickaxe, FileText } from "lucide-react";
import { useAppStore, SkillInfo } from "@/lib/store";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<string, React.ReactNode> = {
  pickaxe: <Pickaxe className="w-3.5 h-3.5" />,
  "file-text": <FileText className="w-3.5 h-3.5" />,
  sparkles: <Sparkles className="w-3.5 h-3.5" />,
};

const SKILL_HINTS: Record<string, string> = {
  "insight-miner": "挖掘用户痛点",
  "prd-writer": "写正式PRD",
};

const DEFAULT_SKILLS: SkillInfo[] = [
  {
    name: "insight-miner",
    display_name: "洞察矿工",
    description: "在社交媒体上挖掘用户痛点",
    triggers: ["挖掘", "痛点"],
    icon: "pickaxe",
  },
  {
    name: "prd-writer",
    display_name: "PRD写作者",
    description: "撰写正式AI产品需求文档",
    triggers: ["PRD", "需求文档"],
    icon: "file-text",
  },
];

export default function SkillBar() {
  const skills = useAppStore((s) => s.skills);
  const currentSessionId = useAppStore((s) => s.currentSessionId);

  const displaySkills = skills.length > 0 ? skills : DEFAULT_SKILLS;

  if (!currentSessionId) return null;

  const handleSkillClick = (skill: SkillInfo) => {
    // Pre-fill the input with the first trigger phrase
    const input = document.querySelector("textarea") as HTMLTextAreaElement;
    if (input) {
      input.value = skill.triggers[0] || skill.display_name;
      input.focus();
    }
  };

  return (
    <div className="flex items-center gap-1.5 px-2 py-1 flex-wrap">
      <span className="text-[10px] text-slate-400 mr-1 uppercase tracking-wider shrink-0">
        快捷技能
      </span>
      {displaySkills.map((skill: SkillInfo) => (
        <button
          key={skill.name}
          onClick={() => handleSkillClick(skill)}
          className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium",
            "bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600",
            "border border-slate-200 hover:border-indigo-200",
            "transition-colors"
          )}
          title={skill.description}
        >
          {ICON_MAP[skill.icon] || <Sparkles className="w-3 h-3" />}
          <span>{skill.display_name}</span>
          <span className="text-slate-400 text-[9px]">
            {SKILL_HINTS[skill.name] || ""}
          </span>
        </button>
      ))}
    </div>
  );
}
