"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Message, useAppStore } from "@/lib/store";
import { renderContentWithSources } from "./SourceIndex";
import MermaidRenderer, { parseMermaidSegments } from "./MermaidRenderer";
import { cn } from "@/lib/utils";
import { Bot, User, ExternalLink, Maximize2, Minimize2, Send } from "lucide-react";
import { pushContentToFeishu } from "@/lib/api";

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  fullWidth?: boolean;
}

/** Extract HTML content, stripping markdown code fences if present */
function extractHtml(content: string): string {
  let html = content.trim();

  // Strip ```html / ```HTML code fence wrapper if present
  const fenceMatch = html.match(/^```(?:html|HTML)\s*\n([\s\S]*?)\n```\s*$/);
  if (fenceMatch) {
    html = fenceMatch[1];
  }

  return html;
}

/** Strip HTML tags and render as readable plain text (for streaming).
 *  Aggressively removes CSS, JS, and all markup to show only human-readable text. */
function stripHtmlTags(html: string): string {
  return html
    // Remove entire style/script blocks including their content
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    // Remove inline CSS blocks (e.g. "* { margin: 0; ... }")
    .replace(/(?:^|\n)\s*[*.#@][a-zA-Z0-9_\-.*#\s,()[\]:"']+\{[^}]*\}/g, "")
    // Remove CSS rules inside <style> that might have been partially stripped
    .replace(/[a-zA-Z0-9_\-.#]+\s*\{[^}]*\}/g, "")
    // Replace common block elements with newlines
    .replace(/<\/(div|section|article|header|footer|main|nav|h[1-6]|p|li|tr|table|br)[^>]*>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    // Remove remaining HTML tags (including self-closing)
    .replace(/<[^>]+>/g, "")
    // Decode common entities
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    // Remove hex color codes (#fff, #1a2b3c)
    .replace(/#[0-9a-fA-F]{3,8}\b/g, "")
    // Remove CSS property:value pairs that leak through
    .replace(/\b(margin|padding|border|color|background|font|display|flex|grid|width|height|position|top|left|right|bottom|overflow|z-index|opacity|transform|transition|animation|box-shadow|text-align|line-height|max-width|min-width|max-height|min-height)\s*:\s*[^;};]*[;}]?/gi, "")
    // Collapse multiple blank lines
    .replace(/\n{3,}/g, "\n\n")
    // Remove lines that are just whitespace/punctuation
    .replace(/\n\s*[;{}]\s*\n/g, "\n")
    .trim();
}

/** Check if content appears to be an HTML document (from Insight Miner report). Exported for use by ChatArea. */
export function isHtmlDocument(content: string): boolean {
  const html = extractHtml(content);
  const trimmed = html.trim();
  return (
    trimmed.startsWith("<!DOCTYPE html>") ||
    trimmed.startsWith("<html") ||
    // Insight miner reports always contain these markers
    (trimmed.includes("<html") && trimmed.includes("</html>") && trimmed.length > 500)
  );
}

/** Check if streaming content appears to be HTML (incomplete but detectable).
 *  Very aggressive detection — as soon as HTML-like content appears, strip it. */
function looksLikeStreamingHtml(content: string): boolean {
  const trimmed = content.trim();

  // Direct HTML document start
  if (
    trimmed.startsWith("<!DOCTYPE") ||
    trimmed.startsWith("<html") ||
    trimmed.startsWith("```html") ||
    trimmed.startsWith("```HTML")
  ) {
    return true;
  }

  // Contains <style> or <script block — definitive HTML
  if (/<style[\s>]/i.test(trimmed) || /<script[\s>]/i.test(trimmed)) {
    return true;
  }

  // Contains <!DOCTYPE, <html, or </html> anywhere — definitive HTML document
  if (/<!DOCTYPE|<html|<\/html>/i.test(trimmed)) {
    return true;
  }

  // Content starts with < and looks like an HTML tag
  if (trimmed.startsWith("<") && /^<\/?[a-z]+/i.test(trimmed)) {
    return true;
  }

  // Starts with markdown code fence for HTML
  if (trimmed.startsWith("```html") || trimmed.startsWith("```HTML")) {
    return true;
  }

  // Count HTML tags — if there are 3+ distinct tags, it's HTML code
  const tagMatches = trimmed.match(/<\/?[a-z][a-z0-9]*(?:\s[^>]*)?\/?>/gi);
  if (tagMatches && tagMatches.length >= 3) {
    return true;
  }

  return false;
}

/** Render HTML content in a sandboxed iframe, with fullscreen toggle */
function HtmlReportView({ content }: { content: string }) {
  const html = extractHtml(content);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [pushResult, setPushResult] = useState<string | null>(null);

  const handlePushToFeishu = async () => {
    setPushing(true);
    setPushResult(null);
    try {
      const title = "洞察报告 - " + new Date().toLocaleDateString("zh-CN");
      const result = await pushContentToFeishu(title, html, "html");
      if (result.success && result.url) {
        setPushResult(result.url);
      } else {
        setPushResult("error");
      }
    } catch {
      setPushResult("error");
    }
    setPushing(false);
  };

  const iframeEl = (
    <iframe
      srcDoc={html}
      className="w-full border-0"
      style={{ minHeight: isFullscreen ? "100vh" : "700px", height: isFullscreen ? "100vh" : "80vh" }}
      sandbox="allow-scripts allow-same-origin"
      title="洞察报告"
    />
  );

  return (
    <>
      {/* Inline report */}
      {!isFullscreen && (
        <div className="html-report-container rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between bg-slate-100 px-4 py-2 border-b border-slate-200">
            <span className="text-xs font-medium text-slate-600">📄 洞察报告</span>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePushToFeishu}
                disabled={pushing}
                className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 font-medium disabled:opacity-40"
              >
                <Send className="w-3 h-3" />
                {pushing ? "推送中..." : pushResult && pushResult !== "error" ? "已推送" : "推送到飞书"}
              </button>
              {pushResult && pushResult !== "error" && (
                <a
                  href={pushResult}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-indigo-500 hover:text-indigo-600"
                >
                  打开
                </a>
              )}
              {pushResult === "error" && (
                <span className="text-xs text-red-500">推送失败</span>
              )}
              <button
                onClick={() => setIsFullscreen(true)}
                className="flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-600 font-medium"
              >
                <Maximize2 className="w-3 h-3" />
                全屏
              </button>
              <button
                onClick={() => {
                  const blob = new Blob([html], { type: "text/html" });
                  const url = URL.createObjectURL(blob);
                  window.open(url, "_blank");
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                }}
                className="flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-600 font-medium"
              >
                <ExternalLink className="w-3 h-3" />
                新窗口
              </button>
            </div>
          </div>
          {iframeEl}
        </div>
      )}

      {/* Fullscreen overlay */}
      {isFullscreen && (
        <div className="fixed inset-0 z-[9999] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full h-full max-w-[96vw] max-h-[96vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between bg-slate-100 px-5 py-2.5 border-b border-slate-200 shrink-0">
              <span className="text-sm font-semibold text-slate-700">📄 洞察报告 — 全屏预览</span>
              <div className="flex items-center gap-3">
                <button
                  onClick={handlePushToFeishu}
                  disabled={pushing}
                  className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 font-medium disabled:opacity-40"
                >
                  <Send className="w-3 h-3" />
                  {pushing ? "推送中..." : "推送到飞书"}
                </button>
                <button
                  onClick={() => {
                    const blob = new Blob([html], { type: "text/html" });
                    const url = URL.createObjectURL(blob);
                    window.open(url, "_blank");
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                  }}
                  className="flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-600 font-medium"
                >
                  <ExternalLink className="w-3 h-3" />
                  新窗口打开
                </button>
                <button
                  onClick={() => setIsFullscreen(false)}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 font-medium"
                >
                  <Minimize2 className="w-3 h-3" />
                  收起
                </button>
              </div>
            </div>
            {iframeEl}
          </div>
        </div>
      )}
    </>
  );
}

/** Render assistant content: splits markdown from mermaid blocks for visual rendering */
function AssistantContent({
  content,
  isStreaming,
}: {
  content: string;
  isStreaming?: boolean;
}) {
  // During streaming of HTML report content, strip tags and show readable text
  if (isStreaming && looksLikeStreamingHtml(content)) {
    return (
      <div className="markdown-body typing-cursor">
        <pre className="whitespace-pre-wrap font-sans text-slate-700 bg-transparent p-0">
          {stripHtmlTags(content)}
        </pre>
      </div>
    );
  }

  // During streaming of non-HTML content, render as markdown
  if (isStreaming) {
    return (
      <div className="markdown-body typing-cursor">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
      </div>
    );
  }

  // If content is an HTML report, render it directly
  if (isHtmlDocument(content)) {
    return <HtmlReportView content={content} />;
  }

  const segments = parseMermaidSegments(content);

  // If no mermaid blocks, render as plain markdown
  if (segments.length === 1 && segments[0].type === "markdown") {
    return (
      <div className="markdown-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
      </div>
    );
  }

  // Mixed content: render markdown and mermaid alternately
  return (
    <div>
      {segments.map((seg, i) => {
        if (seg.type === "mermaid") {
          return <MermaidRenderer key={i} code={seg.content} />;
        }
        if (seg.content.trim()) {
          return (
            <div key={i} className="markdown-body">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {seg.content}
              </ReactMarkdown>
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}

export default function MessageBubble({ message, isStreaming, fullWidth }: MessageBubbleProps) {
  const setActivePanel = useAppStore((s) => s.setActivePanel);
  const isUser = message.role === "user";
  const isHtml = !isUser && isHtmlDocument(message.content);
  const isStreamingHtml = !isUser && isStreaming && looksLikeStreamingHtml(message.content);

  const handleSourceClick = (source: any) => {
    setActivePanel("source", source);
  };

  return (
    <div
      className={cn(
        "flex gap-3 message-enter",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar — hidden in fullWidth mode */}
      {!fullWidth && (
        <div
          className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5",
            isUser
              ? "bg-indigo-500 text-white"
              : "bg-gradient-to-br from-indigo-400 to-purple-500 text-white"
          )}
        >
          {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
        </div>
      )}

      {/* Content */}
      <div
        className={cn(
          "rounded-2xl text-sm leading-relaxed",
          fullWidth ? "w-full" : (isHtml || isStreamingHtml) ? "max-w-[95%]" : "max-w-[80%]",
          isHtml || fullWidth ? "p-0" : "px-4 py-2.5",
          isUser
            ? "bg-indigo-500 text-white rounded-tr-md"
            : "bg-white border border-slate-200 text-slate-700 rounded-tl-md shadow-sm"
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : message.sources && message.sources.length > 0 ? (
          <div className={cn(isStreaming && "typing-cursor")}>
            {renderContentWithSources(
              message.content,
              message.sources,
              handleSourceClick
            )}
          </div>
        ) : (
          <AssistantContent
            content={message.content}
            isStreaming={isStreaming}
          />
        )}
      </div>
    </div>
  );
}
