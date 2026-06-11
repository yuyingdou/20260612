"use client";

import { useEffect, useRef } from "react";
import { useAppStore } from "@/lib/store";
import MessageBubble, { isHtmlDocument } from "./MessageBubble";
import ChatInput from "./ChatInput";
import { MessageSquare, Sparkles } from "lucide-react";

export default function ChatArea() {
  const {
    messages,
    currentSessionId,
    isStreaming,
    streamingContent,
  } = useAppStore();

  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  if (!currentSessionId) {
    return (
      <div className="flex-1 flex flex-col bg-[var(--background)]">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md px-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center mx-auto mb-5 shadow-lg">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 mb-2">
              AI 产品经理工作台
            </h2>
            <p className="text-slate-500 text-sm leading-relaxed mb-6">
              我是您的 AI 产品经理助手，可以帮助您：
            </p>
            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                <div className="text-lg mb-1">⛏️</div>
                <div className="text-sm font-semibold text-slate-700">洞察矿工</div>
                <div className="text-xs text-slate-500">挖掘社交媒体上的用户痛点</div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                <div className="text-lg mb-1">📄</div>
                <div className="text-sm font-semibold text-slate-700">PRD 写作者</div>
                <div className="text-xs text-slate-500">生成正式 AI 产品需求文档</div>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-6">
              点击左侧 <span className="font-mono bg-slate-100 px-1 rounded">+</span> 新建对话，开始使用
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[var(--background)] min-w-0">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 && !isStreaming && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-slate-400">
              <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p className="text-sm">发送一条消息开始...</p>
              <div className="mt-3 text-xs space-y-1">
                <p>试试：</p>
                <p className="bg-slate-100 rounded-lg px-3 py-1.5">
                  &ldquo;帮我在小红书上挖掘用户对语音笔记App的痛点&rdquo;
                </p>
                <p className="bg-slate-100 rounded-lg px-3 py-1.5">
                  &ldquo;帮我写一个AI产品需求文档&rdquo;
                </p>
              </div>
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isHtmlMsg =
            msg.role === "assistant" && isHtmlDocument(msg.content);
          return (
            <div key={msg.id} className={isHtmlMsg ? "-mx-4" : ""}>
              <MessageBubble message={msg} fullWidth={isHtmlMsg} />
            </div>
          );
        })}

        {/* Streaming message */}
        {isStreaming && streamingContent && (
          <MessageBubble
            message={{
              id: "streaming",
              session_id: currentSessionId,
              role: "assistant",
              content: streamingContent,
              sources: [],
              created_at: new Date().toISOString(),
            }}
            isStreaming
          />
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <ChatInput />
    </div>
  );
}
