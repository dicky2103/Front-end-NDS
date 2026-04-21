export default function Sidebar() {
  return (
    <div className="w-20 h-screen bg-[#020617] flex flex-col items-center py-4 gap-6 border-r border-gray-800">
      <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
        ⚙️
      </div>

      <div className="space-y-6 mt-6">
        <div className="w-10 h-10 bg-gray-700 rounded-lg"></div>
        <div className="w-10 h-10 bg-blue-500 rounded-lg shadow-lg"></div>
        <div className="w-10 h-10 bg-gray-700 rounded-lg"></div>
      </div>
    </div>
  );
}