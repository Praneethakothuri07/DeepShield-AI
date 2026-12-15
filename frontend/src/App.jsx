import { useEffect, useState } from "react";
import DashboardLayout from "./layouts/DashboardLayout";
import DashboardPage from "./pages/DashboardPage";
import ImageDetectionPage from "./pages/ImageDetectionPage";
import VideoDetectionPage from "./pages/VideoDetectionPage";
import HistoryPage from "./pages/HistoryPage";
import ReportsPage from "./pages/ReportsPage";
import AboutPage from "./pages/AboutPage";
import SettingsPage from "./pages/SettingsPage";
import DemoModal from "./components/DemoModal";
import { getHealth } from "./services/api";

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [engineStatus, setEngineStatus] = useState(null);
  const [inspectedRecord, setInspectedRecord] = useState(null);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    getHealth()
      .then(setEngineStatus)
      .catch(() => setEngineStatus(null));
  }, []);

  const handleNavigate = (page) => {
    if (page !== "history") {
      setInspectedRecord(null);
    }
    setActivePage(page);
  };

  const handleInspectRecord = (record) => {
    setInspectedRecord(record);
    setActivePage("history");
  };

  const handleDataChanged = () => {
    setRefreshKey((k) => k + 1);
  };

  const handleDemoCompleted = (record) => {
    handleDataChanged();
    setInspectedRecord(record);
    setActivePage("history");
  };

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return (
          <DashboardPage
            onNavigate={handleNavigate}
            onInspectRecord={handleInspectRecord}
            onLaunchDemo={() => setDemoModalOpen(true)}
            refreshKey={refreshKey}
          />
        );
      case "image":
        return <ImageDetectionPage onAnalysisComplete={handleDataChanged} />;
      case "video":
        return <VideoDetectionPage onAnalysisComplete={handleDataChanged} />;
      case "history":
        return (
          <HistoryPage
            selectedRecord={inspectedRecord}
            onSelectRecord={setInspectedRecord}
            onDataChanged={handleDataChanged}
          />
        );
      case "reports":
        return <ReportsPage onInspectRecord={handleInspectRecord} />;
      case "about":
        return <AboutPage />;
      case "settings":
        return <SettingsPage engineStatus={engineStatus} />;
      default:
        return (
          <DashboardPage
            onNavigate={handleNavigate}
            onInspectRecord={handleInspectRecord}
            onLaunchDemo={() => setDemoModalOpen(true)}
            refreshKey={refreshKey}
          />
        );
    }
  };

  return (
    <>
      <DashboardLayout
        activePage={activePage}
        onNavigate={handleNavigate}
        engineStatus={engineStatus}
        onLaunchDemo={() => setDemoModalOpen(true)}
      >
        {renderPage()}
      </DashboardLayout>

      <DemoModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        onDemoCompleted={handleDemoCompleted}
      />
    </>
  );
}
