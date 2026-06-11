"use client";

import { useState, useRef, useEffect, useCallback, KeyboardEvent } from "react";
import { Send, Square } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { sendMessage, createSession } from "@/lib/api";
import SkillBar from "./SkillBar";

export default function ChatInput() {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const {
    currentSessionId,
    isStreaming,
    setStreaming,
    appendStreamContent,
    setStreamingSkill,
    addMessage,
    stopStreaming,
    createLocalSession,
  } = useAppStore();

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 200) + "px";
    }
  }, [input]);

  const handleSend = useCallback(async () => {
    const trimmed = input.trim();

    // If already streaming, stop instead of send (even if input is empty)
    if (isStreaming) {
      abortRef.current?.abort();
      stopStreaming();
      return;
    }

    if (!trimmed) return;

    // Ensure we have a session (try backend first, fall back to local)
    let sessionId = currentSessionId;
    if (!sessionId) {
      try {
        const session = await createSession("新对话");
        sessionId = session.id as string;
        const state = useAppStore.getState();
        state.setSessions([session, ...state.sessions]);
        state.setCurrentSession(sessionId as string);
      } catch {
        sessionId = createLocalSession();
      }
    }

    // Add user message
    const userMsg = {
      id: `msg_${Date.now()}`,
      session_id: sessionId,
      role: "user" as const,
      content: trimmed,
      sources: [],
      created_at: new Date().toISOString(),
    };
    addMessage(userMsg);
    setInput("");
    setStreaming(true);

    // Create an AbortController for this request
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await sendMessage(
        sessionId,
        trimmed,
        {
          onToken: (text) => {
            appendStreamContent(text);
          },
          onToolStart: (msg) => {
            appendStreamContent(msg + "\n");
          },
          onToolProgress: (msg) => {
            appendStreamContent(msg + "\n");
          },
          onToolResult: (_data) => {
            // Tool results handled internally
          },
          onSkillStart: (skillName) => {
            setStreamingSkill(skillName);
            appendStreamContent(`🔧 正在运行 **${skillName}**...\n\n`);
          },
          onSkillDone: (_skillName) => {
            setStreamingSkill(null);
          },
          onError: (error) => {
            appendStreamContent(`\n\n❌ 错误: ${error}`);
          },
          onDone: () => {
            setStreaming(false);
            abortRef.current = null;
          },
        },
        controller.signal
      );
    } catch (error) {
      if (controller.signal.aborted) return; // Already handled by stopStreaming
      appendStreamContent(`\n\n❌ 连接失败: ${String(error)}`);
      setStreaming(false);
      abortRef.current = null;
    }
  }, [input, isStreaming, currentSessionId, setStreaming, appendStreamContent, setStreamingSkill, addMessage, stopStreaming, createLocalSession]);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-slate-200 bg-white">
      <SkillBar />
      <div className="flex items-end gap-2 p-3">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isStreaming
              ? "AI 正在回复中... (点击停止按钮可中断)"
              : "输入您的问题，或点击上方技能快速触发... (Enter 发送, Shift+Enter 换行)"
          }
          rows={1}
          className="flex-1 resize-none rounded-xl border border-slate-200 px-4 py-2.5 text-sm
                     focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent
                     placeholder:text-slate-400 bg-slate-50"
        />
        {/* Send / Stop button */}
        {isStreaming ? (
          <button
            onClick={handleSend}
            title="停止生成"
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-xl
                       bg-red-500 text-white hover:bg-red-600 transition-colors animate-pulse"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            title="发送 (Enter)"
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-xl
                       bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-40
                       disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
