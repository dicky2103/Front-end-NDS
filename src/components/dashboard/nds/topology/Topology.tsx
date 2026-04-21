"use client";

import { useEffect, useRef, useState } from "react";
import Node from "./Node";
import styles from "../style/main-page.module.css";

export default function Topology() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef  = useRef<SVGSVGElement>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!document.getElementById("dashMoveStyle")) {
      const style = document.createElement("style");
      style.id = "dashMoveStyle";
      style.textContent = `@keyframes dash { to { stroke-dashoffset: 28; } }`;
      document.head.appendChild(style);
    }
  }, []);

  useEffect(() => {
   const drawLines = () => {
  const wrap = wrapRef.current;
  const svg  = svgRef.current;
  if (!wrap || !svg) return;

  svg.innerHTML = "";
  if (collapsed) return;

  const wrapRect = wrap.getBoundingClientRect();

  const getRect = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      left: r.left - wrapRect.left,
      right: r.right - wrapRect.left,
      top: r.top - wrapRect.top,
      bottom: r.bottom - wrapRect.top,
      width: r.width,
      height: r.height,
      cx: r.left + r.width / 2 - wrapRect.left,
      cy: r.top + r.height / 2 - wrapRect.top,
    };
  };

  const ocp = getRect("ocp-node");
  const apm = getRect("apm-node");
  const nds = getRect("nds-node");
  const db  = getRect("db-node");
  const redis = getRect("redis-node");

  if (!ocp || !apm || !nds || !db || !redis) return;

  const mkPath = (d: string) => {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", "rgba(255,255,255,0.4)");
    p.setAttribute("stroke-width", "2");
    p.setAttribute("stroke-dasharray", "8 6");
    p.style.animation = "dash 3s linear infinite";
    return p;
  };

  const drawCurve = (node: any) => {
    const nx = node.cx;
    const ny = node.cy;

    const isLeft = nx < ocp.cx;

    const ocpX = isLeft ? ocp.left : ocp.right;
    const ocpY = ocp.cy;

    const midX = (nx + ocpX) / 2;

    const d = `
      M ${nx} ${ny}
      C ${midX} ${ny - 20},
        ${midX} ${ocpY - 20},
        ${ocpX} ${ocpY}
    `;

    svg.appendChild(mkPath(d));
  };

  // 🔥 Sama urutan dengan HTML
  drawCurve(apm);
  drawCurve(nds);
  drawCurve(db);
  drawCurve(redis);
};

    setTimeout(drawLines, 50);
    setTimeout(drawLines, 300);
    window.addEventListener("resize", drawLines);
    return () => window.removeEventListener("resize", drawLines);
  }, [collapsed]);

  if (collapsed) {
    return (
      <div
        id="top-section"
        onClick={() => setCollapsed(false)}
        className="flex flex-col items-center cursor-pointer"
      >
        <Node label="Apps" />
      </div>
    );
  }

  return (
    <div
      id="top-section"
      ref={wrapRef}
      className={`${styles.card} relative`}
    >
      <svg
        ref={svgRef}
        className="absolute inset-0 w-full pointer-events-none"
        style={{ height: "100%", zIndex: 0, overflow: "visible" }}
      />

      {/* Header */}
      <div className="flex items-center justify-between px-1 py-1 relative z-10">
        <div>
          <p className="font-bold text-white text-sm">Apps</p>
          <p className="text-green-400 text-xs">100%</p>
        </div>
        <button
          onClick={() => setCollapsed(true)}
          className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-white hover:opacity-80 transition-opacity"
          style={{
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.15)",
            cursor: "pointer",
          }}
        >
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
            <path
              d="M2 2L5.5 5.5M11.5 2L8.5 5M2 11.5L5.5 8M11.5 11.5L8.5 8.5"
              stroke="white" strokeWidth="1.8" strokeLinecap="round"
            />
          </svg>
          Collapse
        </button>
      </div>

      {/* OCP di tengah atas */}
      <div className="flex justify-center mt-3 relative z-10">
        <div id="ocp-node">
          <Node label="OCP" />
        </div>
      </div>

      {/* 4 node di bawah, rata kiri-kanan */}
      <div className="flex justify-between mt-10 pb-2 relative z-10">
        <div id="apm-node"><Node label="APM" /></div>
        <div id="nds-node"><Node label="NDS" /></div>
        <div id="db-node"><Node label="Database" /></div>
        <div id="redis-node"><Node label="Redis" /></div>
      </div>
    </div>
  );
}