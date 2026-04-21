"use client";

import { useEffect, useRef, useState } from "react";
import Node from "./Node";
import styles from "../style/main-page.module.css";

export default function Topology() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const drawLines = () => {
      const wrap = wrapRef.current;
      const svg = svgRef.current;

      if (!wrap || !svg) return;
      if (collapsed) {
        svg.innerHTML = "";
        return;
      }

      svg.innerHTML = "";

      const ocp = document.getElementById("ocp-node");
      const nodes = ["apm", "nds", "db", "redis"];

      if (!ocp) return;

      const wrapRect = wrap.getBoundingClientRect();
      const ocpRect = ocp.getBoundingClientRect();

      const ocpX = ocpRect.left + ocpRect.width / 2 - wrapRect.left;
      const ocpY = ocpRect.top + ocpRect.height / 2 - wrapRect.top;

      nodes.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;

        const node = el.querySelector("div");
        if (!node) return;

        const rect = node.getBoundingClientRect();
        const x = rect.left + rect.width / 2 - wrapRect.left;
        const y = rect.top + rect.height / 2 - wrapRect.top;

        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const offset = 80;

        path.setAttribute(
          "d",
          `M${x},${y} C${x},${y - offset} ${ocpX},${ocpY - offset} ${ocpX},${ocpY}`
        );
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", "rgba(255,255,255,0.4)");
        path.setAttribute("stroke-width", "2");
        path.setAttribute("stroke-dasharray", "8 6");
        path.style.animation = "dash 3s linear infinite";

        svg.appendChild(path);
      });
    };

    setTimeout(drawLines, 100);
    window.addEventListener("resize", drawLines);
    return () => window.removeEventListener("resize", drawLines);
  }, [collapsed]);

  // ===== HEADER =====
  const TopologyHeader = () => (
    <div className="flex items-center justify-between px-1 py-1 relative z-10">
      <div>
        <p className="font-bold text-white text-sm">Apps</p>
        <p className="text-green-400 text-xs">100%</p>
      </div>

      <button onClick={() => setCollapsed(true)}>
        Collapse
      </button>
    </div>
  );

  // ===== NODES =====
  const TopologyNodes = () => (
    <div className="flex justify-between mt-10">
      <div id="apm"><Node label="APM" /></div>
      <div id="nds"><Node label="NDS" /></div>
      <div id="ocp"><div id="ocp-node"><Node label="OCP" /></div></div>
      <div id="db"><Node label="Database" /></div>
      <div id="redis"><Node label="Redis" /></div>
    </div>
  );

  // ===== COLLAPSED =====
  if (collapsed) {
    return (
      <div
        id="topology-collapsed"
        onClick={() => setCollapsed(false)}
      >
        <Node label="Apps" />
      </div>
    );
  }

  // ===== EXPANDED =====
  return (
    <div
      id="top-section" // 🔥 PENTING
      ref={wrapRef}
      className={`${styles.card} relative`}
    >
      <svg ref={svgRef} className="absolute w-full h-full" />
      <TopologyHeader />
      <TopologyNodes />
    </div>
  );
}