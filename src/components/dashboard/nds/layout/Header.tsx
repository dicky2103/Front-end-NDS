"use client";

export default function Header() {
  return (
    <div className="relative mb-6 rounded-2xl overflow-hidden">
      
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0f172a] via-[#0b1f3a] to-[#020617]" />

      {/* Content */}
      <div className="relative flex justify-between items-center px-6 py-5">

        {/* LEFT */}
        <div>
          <h1 className="text-3xl font-semibold text-white">Overview</h1>

          <div className="flex gap-3 mt-4">
            <button className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition">
              Last 1 minutes
              <span className="text-xs">▾</span>
            </button>

            <button className="bg-blue-700 hover:bg-blue-800 px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition">
              🔄 Auto Refresh
              <span className="text-xs">▾</span>
            </button>
          </div>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-4">

          {/* Dashboard Selector */}
          <div className="flex items-center gap-3 bg-slate-800/80 px-4 py-2 rounded-xl border border-white/10 backdrop-blur">
            
            <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center text-xs font-bold">
              NDS
            </div>

            <div className="text-sm">
              <div className="text-gray-400 text-xs">
                Select Dashboard
              </div>
              <div className="font-semibold text-white flex items-center gap-1">
                NDS End to End
                <span className="text-xs">▾</span>
              </div>
            </div>
          </div>

          {/* Notification */}
          <div className="relative cursor-pointer">
            <span className="text-xl">🔔</span>
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </div>

          {/* Avatar */}
          <div className="w-9 h-9 rounded-full bg-slate-700 flex items-center justify-center text-sm font-semibold">
            A
          </div>

        </div>
      </div>
    </div>
  );
}