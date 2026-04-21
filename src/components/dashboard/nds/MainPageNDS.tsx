import Sidebar from "./layout/Sidebar";
import Header from "./layout/Header";
import Topology from "./topology/Topology";
import BottomSection from "./topology/BottomSection";
import "./style/nds-global.css";
import styles from "./style/main-page.module.css";
import AnomalyOverview from "./anomaly/AnomalyOverview";
import LatestAnomaly from "./anomaly/LatestAnomaly";
import Timeseries from "./anomaly/Timeseries";


export default function MainPageNDS() {
  return (
  <div className="nds-app flex">
      <Sidebar />

      <div className="flex-1 p-6">
        <Header />

        <div className={styles.card + " mb-6"}>
          <h2 className="text-lg font-semibold">NDS End to End</h2>

          <div className="flex gap-3 mt-2">
            <span className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-sm">
              No Abuse Anomaly
            </span>
            <span className="bg-gray-700 px-3 py-1 rounded-full text-sm">
              Total NDS Health 100%
            </span>
          </div>
        </div>

        <Topology />
        <br />
        <BottomSection/> 
        <AnomalyOverview/>
        <br />
        <LatestAnomaly/>
        <Timeseries/>
      </div>
    </div>
  );
}