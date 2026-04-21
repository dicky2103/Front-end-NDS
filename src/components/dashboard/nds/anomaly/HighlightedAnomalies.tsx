export default function HighlightedAnomalies() {
  return (
    <div className="bg-[#020817] border border-white/10 rounded-2xl p-6">

      <div className="flex justify-between mb-4">
        <h2 className="font-semibold">Highlighted Anomalies</h2>
        <button className="bg-blue-600 px-3 py-1 rounded-lg text-sm">
          View All
        </button>
      </div>

      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">

        {[
          { name: "BQ Dataset", sev: "High" },
          { name: "GCS Storage", sev: "Medium" },
          { name: "JSON GCS", sev: "Low" },
        ].map((item, i) => (
          <div key={i} className="flex justify-between text-sm border-b border-white/5 pb-2">
            <span>{item.name}</span>
            <span className="text-gray-400">IDENT_00{i}</span>

            <span
              className={`px-2 py-1 rounded-full text-xs ${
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
  );
}