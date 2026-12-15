import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

export default function DashboardLayout({
  activePage,
  onNavigate,
  engineStatus,
  onLaunchDemo,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#050811] text-slate-100">
      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        engineStatus={engineStatus}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          activePage={activePage}
          onOpenMenu={() => setSidebarOpen(true)}
          onQuickUpload={() => onNavigate("image")}
          onLaunchDemo={onLaunchDemo}
        />
        <main className="cyber-grid-bg flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
