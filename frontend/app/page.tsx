"use client";

import dynamic from "next/dynamic";

const Sidebar = dynamic(() => import("@/components/layout/Sidebar"), { ssr: false });
const ChatArea = dynamic(() => import("@/components/chat/ChatArea"), { ssr: false });
const WorkPanel = dynamic(() => import("@/components/layout/WorkPanel"), { ssr: false });

export default function Home() {
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Left Sidebar */}
      <Sidebar />

      {/* Main Chat Area */}
      <ChatArea />

      {/* Right Work Panel */}
      <WorkPanel />
    </div>
  );
}
