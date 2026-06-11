"use client";

import { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";

// Initialize mermaid once
let mermaidInitialized = false;
function initMermaid() {
  if (mermaidInitialized) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: "dark",
    themeVariables: {
      primaryColor: "#6366f1",
      primaryTextColor: "#e8eaed",
      primaryBorderColor: "#4b5563",
      lineColor: "#818cf8",
      secondaryColor: "#312e81",
      tertiaryColor: "#1e1b4b",
      background: "#0f1117",
      mainBkg: "#222633",
      nodeBorder: "#6366f1",
      clusterBkg: "#1a1d2e",
      clusterBorder: "#374151",
      titleColor: "#e8eaed",
      edgeLabelBackground: "#222633",
      nodeTextColor: "#e8eaed",
      fontSize: "14px",
    },
    flowchart: {
      htmlLabels: true,
      curve: "basis",
      padding: 20,
      nodeSpacing: 50,
      rankSpacing: 50,
    },
    sequence: {
      diagramMarginX: 50,
      diagramMarginY: 10,
      actorMargin: 50,
      width: 150,
      height: 65,
      boxMargin: 10,
      boxTextMargin: 5,
      noteMargin: 10,
      messageMargin: 35,
      mirrorActors: true,
      useMaxWidth: true,
    },
    state: {
      dividerMargin: 10,
      sizeUnit: 5,
      padding: 8,
      textHeight: 10,
      titleShift: -15,
    },
  });
  mermaidInitialized = true;
}

interface MermaidRendererProps {
  code: string;
  className?: string;
}

export default function MermaidRenderer({ code, className = "" }: MermaidRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    initMermaid();

    const renderDiagram = async () => {
      if (!code.trim()) return;

      try {
        const id = `mermaid-${Math.random().toString(36).substring(2, 9)}`;
        const { svg: renderedSvg } = await mermaid.render(id, code.trim());
        setSvg(renderedSvg);
        setError(null);
      } catch (err: any) {
        console.warn("Mermaid render error:", err.message);
        setError(err.message || "Diagram render failed");
        setSvg(null);
      }
    };

    renderDiagram();
  }, [code]);

  if (error) {
    return (
      <div className="my-4 rounded-xl border border-red-500/30 bg-red-500/5 p-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs font-semibold text-red-400 uppercase tracking-wider">
            Mermaid Diagram
          </span>
          <span className="text-[10px] text-red-500/70">Render Error</span>
        </div>
        <div className="text-xs text-red-400/80 font-mono mb-3">{error}</div>
        <details>
          <summary className="text-[10px] text-slate-500 cursor-pointer hover:text-slate-400">
            View Source
          </summary>
          <pre className="mt-2 text-[11px] text-slate-400 bg-slate-900 rounded-lg p-3 overflow-x-auto">
            <code>{code}</code>
          </pre>
        </details>
      </div>
    );
  }

  if (!svg) {
    return (
      <div className="my-4 rounded-xl border border-slate-700 bg-slate-800/50 p-6 flex items-center justify-center">
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Rendering diagram...
        </div>
      </div>
    );
  }

  return (
    <div className={`my-4 rounded-xl border border-slate-700/50 bg-[#0f1117] overflow-hidden ${className}`}>
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700/50 bg-slate-800/30">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <line x1="7" y1="8" x2="17" y2="8" />
            <line x1="7" y1="12" x2="17" y2="12" />
            <line x1="7" y1="16" x2="12" y2="16" />
          </svg>
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Mermaid Diagram
          </span>
        </div>
        <button
          onClick={() => {
            // Expand/collapse the diagram
            const el = containerRef.current?.querySelector(".mermaid-svg-container") as HTMLElement;
            if (el) {
              el.style.maxHeight = el.style.maxHeight === "none" ? "600px" : "none";
            }
          }}
          className="text-[10px] text-slate-500 hover:text-slate-300 transition-colors"
          title="Toggle expand"
        >
          Expand
        </button>
      </div>

      {/* SVG container */}
      <div
        ref={containerRef}
        className="mermaid-svg-container p-4 flex justify-center overflow-auto"
        style={{ maxHeight: "600px" }}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </div>
  );
}

/**
 * Helper to extract mermaid code blocks from markdown and return
 * segments that can be rendered with alternating markdown/mermaid.
 */
export interface MarkdownSegment {
  type: "markdown" | "mermaid";
  content: string;
}

export function parseMermaidSegments(markdown: string): MarkdownSegment[] {
  const segments: MarkdownSegment[] = [];
  const mermaidRegex = /```mermaid\n([\s\S]*?)```/g;

  let lastIndex = 0;
  let match;

  while ((match = mermaidRegex.exec(markdown)) !== null) {
    // Push markdown before this mermaid block
    if (match.index > lastIndex) {
      segments.push({
        type: "markdown",
        content: markdown.slice(lastIndex, match.index),
      });
    }
    // Push the mermaid block
    segments.push({
      type: "mermaid",
      content: match[1].trim(),
    });
    lastIndex = match.index + match[0].length;
  }

  // Push remaining markdown
  if (lastIndex < markdown.length) {
    segments.push({
      type: "markdown",
      content: markdown.slice(lastIndex),
    });
  }

  return segments;
}
