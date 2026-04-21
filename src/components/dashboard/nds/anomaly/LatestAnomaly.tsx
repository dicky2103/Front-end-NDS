"use client";

export default function LatestAnomaly() {
  return (
    <div className="bg-[#020817] border border-white/10 rounded-2xl p-6">

      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Latest Anomaly</h2>

        <div className="flex gap-3">
          <button className="bg-blue-600 px-3 py-1 rounded-lg text-sm">
            All Data Source ▾
          </button>
          <button className="bg-blue-600 px-3 py-1 rounded-lg text-sm">
            Very High, High ▾
          </button>
        </div>
      </div>

      {/* ================= TABLE ================= */}
      <div className="text-sm">
        <div className="grid grid-cols-7 text-gray-400 mb-3">
          <span>TIMESTAMP</span>
          <span>DATASOURCE</span>
          <span>IDENTIFIER</span>
          <span>SITE</span>
          <span>ANOMALY</span>
          <span>SEVERITY</span>
          <span>VALUE</span>
        </div>

        <div className="grid grid-cols-7 items-center border-t border-white/5 pt-3">
          <span>2026-04-17 10:44:04</span>
          <span>Security - WAF</span>
          <span>WAF NS Internet</span>
          <span>DC</span>
          <span>Memory Usage</span>
          <span className="text-red-400">⚠ Very High</span>
          <span>98,6701</span>
        </div>
      </div>

    </div>
  );
}