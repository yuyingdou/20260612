"use client";

import { useEffect, useState } from "react";
import {
  MessageSquare,
  Plus,
  Upload,
  ChevronLeft,
  FolderOpen,
  Trash2,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { fetchSessions, createSession, deleteSession, fetchSession, fetchSkills } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function Sidebar() {
  const {
    sessions,
    currentSessionId,
    skills,
    sidebarOpen,
    setSessions,
    setCurrentSession,
    setMessages,
    createLocalSession,
    toggleSidebar,
    setSkills,
    setActivePanel,
  } = useAppStore();

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Try to fetch from backend, fall back to local
    fetchSessions()
      .then(setSessions)
      .catch(() => {
        // Backend not available, use local
      });

    fetchSkills()
      .then(setSkills)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNewSession = async () => {
    setLoading(true);
    try {
      const session = await createSession("新对话");
      setSessions([session, ...sessions]);
      setCurrentSession(session.id);
      setMessages([]);
    } catch {
      // Create local session if backend unavailable
      createLocalSession();
    }
    setLoading(false);
  };

  const handleSelectSession = async (sessionId: string) => {
    setCurrentSession(sessionId);
    try {
      const data = await fetchSession(sessionId);
      setMessages(data.messages || []);
    } catch {
      setMessages([]);
    }
  };

  const handleDeleteSession = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    try {
      await deleteSession(sessionId);
    } catch {}
    setSessions(sessions.filter((s) => s.id !== sessionId));
    if (currentSessionId === sessionId) {
      setCurrentSession("");
      setMessages([]);
    }
  };

  if (!sidebarOpen) {
    return (
      <div className="w-12 bg-[var(--sidebar)] flex flex-col items-center py-3 gap-3">
        <button
          onClick={toggleSidebar}
          className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          title="展开侧栏"
        >
          <ChevronLeft className="w-4 h-4 rotate-180" />
        </button>
        <button
          onClick={handleNewSession}
          className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          title="新对话"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="w-[260px] bg-[var(--sidebar)] text-[var(--sidebar-foreground)] flex flex-col h-full shrink-0">
      {/* Header */}
      <div className="p-3 flex items-center justify-between border-b border-white/10">
        <h1 className="text-sm font-semibold tracking-wide">AI PM Workbench</h1>
        <button
          onClick={toggleSidebar}
          className="text-slate-400 hover:text-white p-1 rounded transition-colors"
          title="折叠侧栏"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* New Session Button */}
      <div className="p-3">
        <button
          onClick={handleNewSession}
          disabled={loading}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>新对话</span>
        </button>
      </div>

      {/* Session List */}
      <div className="flex-1 overflow-y-auto px-2">
        <p className="px-2 py-1 text-xs text-slate-500 uppercase tracking-wider">
          会话历史
        </p>
        {sessions.length === 0 ? (
          <p className="px-2 py-4 text-xs text-slate-500 text-center">
            暂无会话，点击上方按钮开始
          </p>
        ) : (
          sessions.map((session) => (
            <button
              key={session.id}
              onClick={() => handleSelectSession(session.id)}
              className={cn(
                "w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-left transition-colors group",
                currentSessionId === session.id
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              )}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate flex-1">{session.title}</span>
              <Trash2
                className="w-3 h-3 opacity-0 group-hover:opacity-100 hover:text-red-400 shrink-0"
                onClick={(e) => handleDeleteSession(e, session.id)}
              />
            </button>
          ))
        )}
      </div>

      {/* Skills Section */}
      <div className="p-2 border-t border-white/10">
        <p className="px-2 py-1 text-xs text-slate-500 uppercase tracking-wider">
          可用技能
        </p>
        <div className="space-y-0.5">
          {(skills.length > 0 ? skills : [
            { name: "insight-miner", display_name: "洞察矿工", icon: "pickaxe" },
            { name: "prd-writer", display_name: "PRD写作者", icon: "file-text" },
          ]).map((skill: any) => (
            <div
              key={skill.name}
              className="flex items-center gap-2 px-2 py-1.5 rounded text-xs text-slate-400 hover:bg-white/5 cursor-pointer"
              title={skill.description}
            >
              <span className="w-4 h-4 flex items-center justify-center">
                {skill.icon === "pickaxe" ? "⛏️" : "📄"}
              </span>
              <span>{skill.display_name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* File Management */}
      <div className="p-2 border-t border-white/10">
        <p className="px-2 py-1 text-xs text-slate-500 uppercase tracking-wider">
          文件管理
        </p>
        <button
          onClick={() => setActivePanel("files")}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs text-slate-400 hover:bg-white/5 hover:text-slate-200 cursor-pointer transition-colors"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>浏览文档</span>
        </button>
      </div>

      {/* File Upload */}
      <div className="p-3 border-t border-white/10">
        <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-600 text-xs text-slate-500 hover:border-slate-400 hover:text-slate-300 cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5" />
          <span>上传文件</span>
          <input type="file" className="hidden" onChange={() => {}} />
        </label>
      </div>
    </div>
  );
}
