// @ts-ignore CSS side-effect imports are handled by the bundler.
import "./Dashboard.css";
import { useState, useEffect } from "react";

type ChartBar = {
  label: string;
  fullName?: string;
  value: number;
  color: string;
};

type DashboardData = {
  stats: {
    mostSelectedUni: string;
    mostSelectedUniSub: string;
    mostSelectedDegree: string;
    mostSelectedDegreeSub: string;
    highestCutoffDegree: string;
    highestCutoffSub: string;
  };
  highestIntake: ChartBar[];
  highestCutoff: ChartBar[];
};

type DashboardProps = {
  onStreamChange?: (stream: string | null) => void;
  onNavigate?: (page: "home" | "ranking" | "finder" | "hostel" | "dashboard") => void;
};

// Matches the exact stream names stored in SQLite (backend/seed.js)
const STREAM_OPTIONS = [
  { id: "All", title: "All A/L Streams", desc: "View combined stats across every stream", icon: "🎓" },
  { id: "Physical Science", title: "Physical Science", desc: "Engineering, Computer Science, IT & AI", icon: "📐" },
  { id: "Biological Science", title: "Biological Science", desc: "Medicine (MBBS), Dental, Vet & Pharmacy", icon: "🧬" },
  { id: "Commerce", title: "Commerce", desc: "Management, Accounting, Finance & IS", icon: "📊" },
  { id: "Arts", title: "Arts", desc: "Law (LLB), Economics & Design", icon: "⚖️" },
  { id: "Technology", title: "Technology", desc: "BICT, Engineering Tech & Biosystems Tech", icon: "⚙️" },
];

// Fallback default data while loading
const defaultDashboardData: DashboardData = {
  stats: {
    mostSelectedUni: "University of Moratuwa",
    mostSelectedUniSub: "Top student preference",
    mostSelectedDegree: "BSc Engineering (Hons)",
    mostSelectedDegreeSub: "Most viewed & shortlisted",
    highestCutoffDegree: "MBBS — Medicine",
    highestCutoffSub: "Highest Z-score threshold",
  },
  highestIntake: [
    { label: "UoM Eng", value: 850, color: "#2563eb" },
    { label: "UoP Eng", value: 450, color: "#10b981" },
    { label: "USJ BBA", value: 320, color: "#7c3aed" },
    { label: "UoC Law", value: 250, color: "#f97316" },
    { label: "USJ Acc", value: 220, color: "#0ea5e9" },
  ],
  highestCutoff: [
    { label: "UoC MED", value: 2.09, color: "#2563eb" },
    { label: "USJ MED", value: 2.03, color: "#10b981" },
    { label: "UoP MED", value: 2.01, color: "#7c3aed" },
    { label: "UoM ENG", value: 1.93, color: "#f97316" },
    { label: "UoP BDS", value: 1.91, color: "#0ea5e9" },
  ],
};

function Dashboard({ onStreamChange, onNavigate }: DashboardProps) {
  const [selectedStream, setSelectedStream] = useState<string>("All");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [dashboardData, setDashboardData] = useState<DashboardData>(defaultDashboardData);
  const [loading, setLoading] = useState<boolean>(false);

  // Fetch stream-specific stats & charts from SQLite backend whenever selectedStream changes
  useEffect(() => {
    setLoading(true);
    fetch(`http://localhost:5000/api/courses/dashboard?stream=${encodeURIComponent(selectedStream)}`)
      .then((res) => res.json())
      .then((resData) => {
        if (resData.success && resData.data) {
          setDashboardData(resData.data);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error loading dashboard data:", err);
        setLoading(false);
      });
  }, [selectedStream]);

  const handleSelectStream = (streamId: string) => {
    setSelectedStream(streamId);
    setIsModalOpen(false);
    onStreamChange?.(streamId === "All" ? null : streamId);
  };

  // Highest values used to scale each chart's bars proportionally
  const maxIntake = Math.max(...dashboardData.highestIntake.map((d) => d.value), 1);
  const maxCutoff = Math.max(...dashboardData.highestCutoff.map((d) => d.value), 1);

  return (
    <>
      {/* Main dashboard container */}
      <section className="dashboard-page">
        {/* Top gradient banner with title, subtitle, and stream selector button */}
        <div>
          <div className="dashboard-box">
            <div>
              <h2 className="dashboard-h2">
                Sri Lanka University Admissions Dashboard
              </h2>
              <p className="dashboard-p">
                Explore UGC degree intakes, Z-score cutoffs, top universities, and admission guides in one place.
              </p>
              <div className="dashboard-meta">
                <span>🎓 UGC Sri Lanka Overview</span>
                <span>•</span>
                <span>
                  📚 Active Stream:{" "}
                  <strong>{selectedStream === "All" ? "All A/L Streams" : selectedStream}</strong>
                </span>
                {loading && (
                  <>
                    <span>•</span>
                    <span>⏳ Updating...</span>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              className="stream-btm"
              onClick={() => setIsModalOpen(true)}
            >
              {selectedStream === "All" ? "Select your stream" : `Stream: ${selectedStream}`}
            </button>
          </div>
        </div>

        {/* Summary Stat Cards */}
        <div className="stats-grid">
          {/* Most Selected University */}
          <div className="stat-card stat-blue">
            <span className="stat-label">Most Selected University</span>
            <strong className="stat-value">{dashboardData.stats.mostSelectedUni}</strong>
            <span className="stat-sub">{dashboardData.stats.mostSelectedUniSub}</span>
          </div>

          {/* Most Selected Degree */}
          <div className="stat-card stat-purple">
            <span className="stat-label">Most Selected Degree</span>
            <strong className="stat-value">{dashboardData.stats.mostSelectedDegree}</strong>
            <span className="stat-sub">{dashboardData.stats.mostSelectedDegreeSub}</span>
          </div>

          {/* Highest Cutoff Degree */}
          <div className="stat-card stat-green">
            <span className="stat-label">Highest Cutoff Degree</span>
            <strong className="stat-value">{dashboardData.stats.highestCutoffDegree}</strong>
            <span className="stat-sub">{dashboardData.stats.highestCutoffSub}</span>
          </div>
        </div>

        {/* Two-column grid for charts */}
        <div className="charts-grid">
          {/* Left chart card: Highest Intake */}
          <div className="chart-card">
            <h3 className="chart-title">
              Highest Student Intake ({selectedStream === "All" ? "All Streams" : selectedStream})
            </h3>

            <div className="bar-chart">
              {dashboardData.highestIntake.map((item) => {
                const heightPercent = (item.value / maxIntake) * 100;
                return (
                  <div
                    key={item.label}
                    className="bar-item"
                    title={item.fullName ? `${item.fullName}: ${item.value} students` : item.label}
                  >
                    <span className="bar-value">{item.value}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          height: `${heightPercent}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                    <span className="bar-label">{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right chart card: Highest Z-Score Cutoff */}
          <div className="chart-card">
            <h3 className="chart-title">
              Highest Z-Score Cutoffs ({selectedStream === "All" ? "All Streams" : selectedStream})
            </h3>

            <div className="bar-chart">
              {dashboardData.highestCutoff.map((item) => {
                const heightPercent = (item.value / maxCutoff) * 100;
                return (
                  <div
                    key={item.label}
                    className="bar-item"
                    title={item.fullName ? `${item.fullName}: ${item.value.toFixed(2)} Z-score` : item.label}
                  >
                    <span className="bar-value">{item.value.toFixed(2)}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          height: `${heightPercent}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                    <span className="bar-label">{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Action Cards (3 Columns) */}
        <div className="action-grid">
          {/* Download University Handbook */}
          <div className="action-card">
            <div>
              <h3>Download University Handbook.</h3>
              <p>Download the academic and university handbook</p>
            </div>
            <a
              href="https://www.ugc.ac.lk/downloads/admissions/Handbook_2025_26/student_handbook_english.pdf"
              target="_blank"
              rel="noopener noreferrer"
              download="UGC_Student_Handbook_English.pdf"
              className="action-btn"
            >
              Download PDF
            </a>
          </div>

          {/* Find Your Degree */}
          <div className="action-card">
            <div>
              <h3>Find Your Degree.</h3>
              <p>Explore your degree program and find what fits you better</p>
            </div>
            <button
              type="button"
              className="action-btn"
              onClick={() => onNavigate?.("finder")}
            >
              Explore Programs
            </button>
          </div>

          {/* Official UGC Sri Lanka Website */}
          <div className="action-card">
            <div>
              <h3>UGC Official Portal.</h3>
              <p>Visit the University Grants Commission Sri Lanka website</p>
            </div>
            <a
              href="https://www.ugc.ac.lk"
              target="_blank"
              rel="noopener noreferrer"
              className="action-btn"
            >
              Visit UGC Site
            </a>
          </div>
        </div>
      </section>

      {/* Stream Selector Popup Modal */}
      {isModalOpen && (
        <div className="stream-modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="stream-modal" onClick={(e) => e.stopPropagation()}>
            <div className="stream-modal-header">
              <div>
                <h3>Select Your A/L Stream</h3>
                <p>Filter dashboard statistics, intake charts, and Z-score cutoffs by stream</p>
              </div>
              <button
                type="button"
                className="stream-modal-close"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="stream-options-grid">
              {STREAM_OPTIONS.map((opt) => {
                const isActive = selectedStream === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`stream-option-card ${isActive ? "active" : ""}`}
                    onClick={() => handleSelectStream(opt.id)}
                  >
                    <span className="stream-option-icon">{opt.icon}</span>
                    <div className="stream-option-text">
                      <strong>{opt.title}</strong>
                      <span>{opt.desc}</span>
                    </div>
                    {isActive && <span className="stream-check">✓</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Dashboard;