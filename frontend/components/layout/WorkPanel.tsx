"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  X,
  FileText,
  Download,
  ChevronRight,
  FolderOpen,
  ExternalLink,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import FilePanel from "./FilePanel";

const PLATFORM_LABELS: Record<string, string> = {
  X: "小红书",
  Z: "知乎",
  H: "网页",
  R: "Reddit",
};

export default function WorkPanel() {
  const { activePanelView, panelData, setActivePanel } = useAppStore();

  if (!activePanelView) {
    return (
      <div className="w-[360px] bg-white border-l border-slate-200 flex flex-col h-full shrink-0">
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center text-slate-400">
            <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="text-sm font-medium mb-1">工作面板</p>
            <p className="text-xs leading-relaxed">
              对话中的结构化产出将在此展示
              <br />
              如洞察报告、PRD 文件树、来源详情等
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-[360px] bg-white border-l border-slate-200 flex flex-col h-full shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          {activePanelView === "source" && (
            <>
              <ExternalLink className="w-4 h-4 text-indigo-500" />
              来源详情
            </>
          )}
          {activePanelView === "insight" && (
            <>
              <FileText className="w-4 h-4 text-indigo-500" />
              洞察报告
            </>
          )}
          {activePanelView === "prd-tree" && (
            <>
              <FileText className="w-4 h-4 text-indigo-500" />
              PRD 文件树
            </>
          )}
          {activePanelView === "files" && (
            <>
              <FolderOpen className="w-4 h-4 text-indigo-500" />
              文件管理
            </>
          )}
        </h3>
        <button
          onClick={() => setActivePanel(null)}
          className="text-slate-400 hover:text-slate-600 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activePanelView === "source" && panelData && (
          <SourceDetail source={panelData} />
        )}
        {activePanelView === "insight" && panelData && (
          <InsightDetail data={panelData} />
        )}
        {activePanelView === "prd-tree" && panelData && (
          <PrdTreeDetail data={panelData} />
        )}
        {activePanelView === "files" && (
          <div className="-m-4 h-[calc(100%+2rem)]">
            <FilePanel />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Source Detail ────────────────────────────────────────
function SourceDetail({ source }: { source: Record<string, string> }) {
  return (
    <div className="space-y-4 animate-fade-in">
      <div>
        <span
          className={cn(
            "inline-block px-2 py-0.5 rounded text-xs font-semibold",
            source.platform === "X"
              ? "bg-red-100 text-red-700"
              : source.platform === "Z"
              ? "bg-blue-100 text-blue-700"
              : "bg-yellow-100 text-yellow-700"
          )}
        >
          {PLATFORM_LABELS[source.platform] || "来源"} · {source.id}
        </span>
      </div>

      <div>
        <h4 className="text-xs text-slate-500 mb-1 font-medium">标题</h4>
        <p className="text-sm text-slate-800 font-medium">{source.title}</p>
      </div>

      <div>
        <h4 className="text-xs text-slate-500 mb-1 font-medium">原文片段</h4>
        <div className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-3 border border-slate-100">
          {source.snippet}
        </div>
      </div>

      {source.url && (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-sm text-indigo-500 hover:text-indigo-600 font-medium"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          跳转原文
        </a>
      )}

      {source.collected_at && (
        <div>
          <h4 className="text-xs text-slate-500 mb-1 font-medium">采集时间</h4>
          <p className="text-xs text-slate-600">
            {new Date(source.collected_at).toLocaleString("zh-CN")}
          </p>
        </div>
      )}
    </div>
  );
}

// ── Insight Detail ───────────────────────────────────────
function InsightDetail({ data }: { data: string | Record<string, unknown> }) {
  return (
    <div className="animate-fade-in">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {typeof data === "string" ? data : JSON.stringify(data, null, 2)}
      </ReactMarkdown>
    </div>
  );
}

// ── PRD Tree Detail ──────────────────────────────────────
const PRD_MODULES = [
  { filename: "README.md", title: "文件清单与一致性报告" },
  { filename: "01_背景与目标.md", title: "一、背景" },
  { filename: "02_需求描述.md", title: "二、需求描述" },
  { filename: "03_业务流程图.md", title: "三、业务流程图" },
  { filename: "04_系统流程图.md", title: "四、系统流程图" },
  { filename: "05_模型选型.md", title: "五、模型选型" },
  { filename: "06_Prompt工程设计.md", title: "六、Prompt 工程设计" },
  { filename: "07_训练数据集.md", title: "七、训练数据集" },
  { filename: "08_评测体系.md", title: "八、评测体系" },
  { filename: "09_效果保障与稳定性策略.md", title: "九、效果保障与稳定性策略" },
  { filename: "10_AI专项风险清单.md", title: "十、AI 专项风险清单" },
  { filename: "11_附录.md", title: "十一、附录" },
];

function PrdTreeDetail({ data }: { data: Record<string, unknown> }) {
  const productName = String(data?.product_name || "产品名称");
  const modules = (Array.isArray(data?.modules) ? data.modules : PRD_MODULES) as typeof PRD_MODULES;

  return (
    <div className="animate-fade-in space-y-1">
      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 mb-3 px-1">
        <FolderOpen className="w-4 h-4 text-indigo-500" />
        PRD_{productName}/
      </div>

      {modules.map((mod: { filename: string; title?: string; exists?: boolean; size_kb?: number }, _i: number) => (
        <button
          key={mod.filename}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-sm
                     hover:bg-slate-50 text-slate-700 transition-colors group"
        >
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500" />
          <FileText className="w-3.5 h-3.5 text-slate-400" />
          <span className="flex-1 text-xs">{mod.title || mod.filename}</span>
          {mod.exists !== undefined && (
            <span
              className={cn(
                "text-[10px] px-1.5 py-0.5 rounded-full font-medium",
                mod.exists
                  ? "bg-green-100 text-green-700"
                  : "bg-slate-100 text-slate-400"
              )}
            >
              {mod.exists ? "已生成" : "待生成"}
            </span>
          )}
        </button>
      ))}

      <div className="pt-3 mt-3 border-t border-slate-200">
        <button
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5
                     bg-indigo-500 text-white text-sm rounded-lg hover:bg-indigo-600
                     transition-colors font-medium"
        >
          <Download className="w-4 h-4" />
          下载 ZIP 包
        </button>
      </div>
    </div>
  );
}
