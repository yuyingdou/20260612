"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Source } from "@/lib/store";
import { cn } from "@/lib/utils";

const PLATFORM_LABELS: Record<string, string> = {
  X: "小红书",
  Z: "知乎",
  H: "网页",
  R: "Reddit",
};

interface SourceIndexProps {
  sourceId: string;
  sources: Source[];
  onViewDetail?: (source: Source) => void;
}

export default function SourceIndex({ sourceId, sources, onViewDetail }: SourceIndexProps) {
  const [showPopover, setShowPopover] = useState(false);

  const source = sources.find((s) => s.id === sourceId);
  if (!source) {
    return (
      <span className="source-tag h bg-slate-200 text-slate-500">
        [{sourceId}]
      </span>
    );
  }

  const platformClass =
    source.platform === "X"
      ? "x"
      : source.platform === "Z"
      ? "z"
      : source.platform === "R"
      ? "r"
      : "h";

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setShowPopover(true)}
      onMouseLeave={() => setShowPopover(false)}
    >
      <span
        className={cn("source-tag", platformClass)}
        onClick={() => onViewDetail?.(source)}
      >
        [{source.id}]
      </span>

      {/* Popover */}
      {showPopover && (
        <div className="absolute bottom-full left-0 mb-2 z-50 w-72 bg-white rounded-lg shadow-xl border border-slate-200 p-3 text-xs animate-fade-in">
          <div className="flex items-center gap-1.5 mb-1.5">
            <span
              className={cn(
                "px-1.5 py-0.5 rounded text-xs font-semibold",
                source.platform === "X"
                  ? "bg-red-100 text-red-700"
                  : source.platform === "Z"
                  ? "bg-blue-100 text-blue-700"
                  : "bg-yellow-100 text-yellow-700"
              )}
            >
              {PLATFORM_LABELS[source.platform] || "来源"}
            </span>
            <span className="text-slate-500 text-xs">{source.id}</span>
          </div>
          <p className="font-medium text-slate-800 mb-1 leading-snug">
            {source.title}
          </p>
          <p className="text-slate-500 leading-relaxed line-clamp-3">
            {source.snippet}
          </p>
          {source.url && (
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex items-center gap-1 text-indigo-500 hover:text-indigo-600 font-medium"
              onClick={(e) => e.stopPropagation()}
            >
              <ExternalLink className="w-3 h-3" />
              查看原文
            </a>
          )}
        </div>
      )}
    </span>
  );
}

/** Parse message content and replace [X3] markers with SourceIndex components */
export function renderContentWithSources(
  content: string,
  sources: Source[],
  onViewDetail?: (source: Source) => void
): React.ReactNode {
  // Match [X1], [Z12], [H3], [R5] patterns
  const parts = content.split(/(\[[XZHR]\d+\])/g);

  return parts.map((part, i) => {
    const match = part.match(/^\[([XZHR]\d+)\]$/);
    if (match) {
      return (
        <SourceIndex
          key={`${match[1]}-${i}`}
          sourceId={match[1]}
          sources={sources}
          onViewDetail={onViewDetail}
        />
      );
    }
    return <span key={i}>{part}</span>;
  });
}
