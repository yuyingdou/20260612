"use client";

import { useEffect, useState } from "react";
import {
  FileText,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Download,
  Trash2,
  RefreshCw,
  Clock,
  TrendingUp,
  Folder,
  Eye,
  X,
  Send,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAppStore } from "@/lib/store";
import {
  fetchDocuments,
  fetchDocumentContent,
  deleteDocument,
  pushDocumentToFeishu,
  type DocumentItem,
  type CategoryInfo,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<string, string> = {
  prd: "📄",
  insight: "📊",
  general: "📁",
};

export default function FilePanel() {
  const {
    documents,
    documentCategories,
    selectedDocContent,
    setDocuments,
    setDocumentCategories,
    setSelectedDocContent,
  } = useAppStore();

  const [loading, setLoading] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const [docContentLoading, setDocContentLoading] = useState(false);

  useEffect(() => {
    loadDocuments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const data = await fetchDocuments();
      setDocuments(data.documents);
      setDocumentCategories(data.categories);
    } catch {
      // Backend unavailable
    }
    setLoading(false);
  };

  const handleCategoryClick = (key: string) => {
    setExpandedCategory(expandedCategory === key ? null : key);
    setSelectedDoc(null);
    setSelectedDocContent(null);
  };

  const handleDocClick = async (doc: DocumentItem) => {
    setSelectedDoc(doc);
    setDocContentLoading(true);
    try {
      const data = await fetchDocumentContent(doc.id);
      setSelectedDocContent(data.content);
    } catch {
      setSelectedDocContent("无法加载文档内容");
    }
    setDocContentLoading(false);
  };

  const handleDelete = async (e: React.MouseEvent, doc: DocumentItem) => {
    e.stopPropagation();
    try {
      await deleteDocument(doc.id);
      if (selectedDoc?.id === doc.id) {
        setSelectedDoc(null);
        setSelectedDocContent(null);
      }
      loadDocuments();
    } catch {}
  };

  const handleDownload = (doc: DocumentItem) => {
    // Fetch and download
    fetchDocumentContent(doc.id).then((data) => {
      if (data.content) {
        const blob = new Blob([data.content], {
          type: data.ext === ".html" ? "text/html" : "text/markdown",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = doc.filename;
        a.click();
        URL.revokeObjectURL(url);
      }
    });
  };

  const categories = Object.values(documentCategories);

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 shrink-0">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <FolderOpen className="w-4 h-4 text-indigo-500" />
          文件管理
        </h3>
        <button
          onClick={loadDocuments}
          disabled={loading}
          className="text-slate-400 hover:text-slate-600 transition-colors"
          title="刷新"
        >
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: File tree */}
        <div className="w-[55%] overflow-y-auto border-r border-slate-100">
          {loading ? (
            <div className="p-4 text-xs text-slate-400 text-center">
              加载中...
            </div>
          ) : categories.length === 0 ? (
            <div className="p-6 text-center">
              <FolderOpen className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="text-xs text-slate-400">暂无文档</p>
              <p className="text-xs text-slate-400 mt-1">
                使用洞察矿工或 PRD 写作者生成文档后会自动出现在这里
              </p>
            </div>
          ) : (
            <div className="py-2">
              {categories.map((cat: CategoryInfo) => {
                const catDocs = documents.filter((d) => d.category === cat.key);
                const isExpanded = expandedCategory === cat.key;
                return (
                  <div key={cat.key}>
                    {/* Category header */}
                    <button
                      onClick={() => handleCategoryClick(cat.key)}
                      className={cn(
                        "w-full flex items-center gap-2 px-3 py-2 text-left text-sm transition-colors",
                        isExpanded
                          ? "bg-indigo-50 text-indigo-700"
                          : "hover:bg-slate-50 text-slate-700"
                      )}
                    >
                      <span className="text-base">
                        {CATEGORY_ICONS[cat.key] || "📁"}
                      </span>
                      <span className="flex-1 font-medium text-xs">
                        {cat.name}
                      </span>
                      <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded-full">
                        {cat.count}
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>

                    {/* Document list */}
                    {isExpanded && (
                      <div className="bg-slate-50/50">
                        {catDocs.length === 0 ? (
                          <p className="px-6 py-3 text-xs text-slate-400">
                            此分类下暂无文档
                          </p>
                        ) : (
                          catDocs.map((doc: DocumentItem) => (
                            <button
                              key={doc.id}
                              onClick={() => handleDocClick(doc)}
                              className={cn(
                                "w-full flex items-center gap-2 pl-8 pr-2 py-2 text-left text-xs transition-colors group",
                                selectedDoc?.id === doc.id
                                  ? "bg-indigo-100/60 text-indigo-700"
                                  : "hover:bg-slate-100 text-slate-600"
                              )}
                            >
                              <FileText className="w-3 h-3 shrink-0" />
                              <span className="flex-1 truncate">
                                {doc.filename}
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-0.5">
                                <Clock className="w-2.5 h-2.5" />
                                {new Date(doc.updated_at).toLocaleDateString(
                                  "zh-CN",
                                  { month: "short", day: "numeric" }
                                )}
                              </span>
                              <Trash2
                                className="w-3 h-3 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 shrink-0 ml-0.5"
                                onClick={(e) => handleDelete(e, doc)}
                              />
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Document preview */}
        <div className="flex-1 overflow-y-auto">
          {!selectedDoc ? (
            <div className="h-full flex items-center justify-center p-4">
              <div className="text-center text-slate-400">
                <Eye className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-xs">选择左侧文件查看内容</p>
              </div>
            </div>
          ) : docContentLoading ? (
            <div className="p-4 text-xs text-slate-400 text-center">
              加载中...
            </div>
          ) : selectedDocContent !== null ? (
            <div className="p-3">
              {/* Doc header */}
              <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-100">
                <span className="text-xs font-medium text-slate-600 truncate flex-1 mr-2">
                  {selectedDoc.filename}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      try {
                        const result = await pushDocumentToFeishu(selectedDoc.id);
                        if (result.url) window.open(result.url, "_blank");
                      } catch {
                        alert("推送飞书失败");
                      }
                    }}
                    className="text-xs text-green-600 hover:text-green-700 flex items-center gap-1 shrink-0"
                  >
                    <Send className="w-3 h-3" />
                    推送到飞书
                  </button>
                  <button
                    onClick={() => handleDownload(selectedDoc)}
                    className="text-xs text-indigo-500 hover:text-indigo-600 flex items-center gap-1 shrink-0"
                  >
                    <Download className="w-3 h-3" />
                    下载
                  </button>
                </div>
              </div>
              {/* Content */}
              <div className="markdown-body text-xs">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {selectedDocContent || ""}
                </ReactMarkdown>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
