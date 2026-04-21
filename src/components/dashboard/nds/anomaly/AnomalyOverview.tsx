"use client";
import { useState } from "react";

export default function AnomalySection() {
  const [openSection, setOpenSection] = useState(null);

  const toggle = (section) => {
    setOpenSection(openSection === section ? null : section);
  };

  const detailData = {
    Security: [
      "Security - Perangkat WAF",
      "Perangkat FIREWALL",
      "Perangkat SSLO",
      "Log PANW",
      "Log FORTI",
    ],
    Apps: ["Redis", "Log Transaksi BRImo", "Log APM BRImo", "OCP Service", "Database"],
    Network: ["F5", "DNS Nslookup", "IVAT"],
    Compute: ["Compute VM", "Compute Host", "Compute Datastore"],
  };

  return (
    <div className="space-y-6 mt-6">

      <div className="grid grid-cols-2 gap-6">

        {/* LEFT */}
        <div className="bg-[#020817] border border-white/10 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Anomaly Overview</h2>
            <button className="bg-blue-600 px-3 py-1 rounded-lg text-sm">
              All Data Source ▾
            </button>
          </div>

          {/* DONUT (UNCHANGED) */}
          <div className="flex items-center gap-8">
            <div className="relative w-52 h-52 rounded-full border-[18px] border-orange-500">
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-sm text-gray-400">Total</span>
                <span className="text-3xl font-bold">44</span>
              </div>
            </div>

            <div className="text-sm space-y-2">
              <div className="flex justify-between gap-6">
                <span className="text-red-400">Very High</span>
                <span>1</span>
              </div>
              <div className="flex justify-between gap-6">
                <span className="text-orange-400">High</span>
                <span>31</span>
              </div>
              <div className="flex justify-between gap-6">
                <span className="text-yellow-400">Medium</span>
                <span>12</span>
              </div>
            </div>
          </div>

          {/* TABLE */}
          <div className="mt-6 text-sm">
            <div className="grid grid-cols-4 text-gray-400 mb-2">
              <span>Data Source</span>
              <span>Very High</span>
              <span>High</span>
              <span>Medium</span>
            </div>

            {Object.keys(detailData).map((item) => (
              <div key={item}>
                {/* PARENT ROW */}
                <div
                  onClick={() => toggle(item)}
                  className="grid grid-cols-4 py-2 cursor-pointer hover:bg-white/5 rounded-lg px-2"
                >
                  <span className="flex items-center gap-2">
                    ▶ {item}
                  </span>
                  <span>0</span>
                  <span>0</span>
                  <span>0</span>
                </div>

                {/* CHILD ROWS */}
                {openSection === item && (
                  <div className="ml-4 border-l border-white/10 pl-3">
                    {detailData[item].map((sub, i) => (
                      <div
                        key={i}
                        className="grid grid-cols-4 py-1 text-gray-300"
                      >
                        <span className="text-xs">{sub}</span>
                        <span>0</span>
                        <span>0</span>
                        <span>0</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT (UNCHANGED) */}
        <div className="bg-[#020817] border border-white/10 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Highlighted Anomalies</h2>
            <button className="bg-blue-600 px-3 py-1 rounded-lg text-sm">
              View All
            </button>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
            {[
              { name: "BQ Dataset", id: "IDENT_001", sev: "High", count: 892 },
              { name: "GCS Storage", id: "IDENT_002", sev: "Medium", count: 456 },
              { name: "JSON GCS", id: "IDENT_003", sev: "Low", count: 234 },
            ].map((item, i) => (
              <div key={i} className="grid grid-cols-4 items-center text-sm border-b border-white/5 pb-2">
                <span>{item.name}</span>
                <span>{item.id}</span>
                <span>{item.count}</span>

                <span
                  className={`px-2 py-1 rounded-full text-xs w-fit ${
                    item.sev === "High"
                      ? "bg-red-500/20 text-red-400"
                      : item.sev === "Medium"
                      ? "bg-orange-500/20 text-orange-400"
                      : "bg-yellow-500/20 text-yellow-400"
                  }`}
                >
                  {item.sev}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
<br />