"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Node from "./Node";
import styles from "../style/main-page.module.css";

export default function BottomSection() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const secInnerRef = useRef<HTMLDivElement | null>(null);
  const compInnerRef = useRef<HTMLDivElement | null>(null);
  const netInnerRef = useRef<HTMLDivElement | null>(null);

  const [collapsedSecurity, setCollapsedSecurity] = useState(false);
  const [collapsedCompute, setCollapsedCompute] = useState(false);
  const [collapsedNetwork, setCollapsedNetwork] = useState(false);

  const allCollapsed =
    collapsedSecurity && collapsedCompute && collapsedNetwork;

  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!document.getElementById("dashMoveStyle")) {
      const style = document.createElement("style");
      style.id = "dashMoveStyle";
      style.textContent = `@keyframes dash { to { stroke-dashoffset: -28; } }`;
      document.head.appendChild(style);
    }
  }, []);

  const draw = useCallback(() => {
    const wrap = wrapRef.current;
    const svg = svgRef.current;
    const secEl = secInnerRef.current;
    const compEl = compInnerRef.current;
    const netEl = netInnerRef.current;

    if (!wrap || !svg || !secEl || !compEl || !netEl) return;

    svg.innerHTML = "";

    const wrapRect = wrap.getBoundingClientRect();
    const secRect = secEl.getBoundingClientRect();
    const compRect = compEl.getBoundingClientRect();
    const netRect = netEl.getBoundingClientRect();
    const topTarget = document.getElementById("top-section");

    let extraTop = 0;
    if (topTarget) {
      const topRect = topTarget.getBoundingClientRect();
      extraTop = Math.max(
        0,
        wrapRect.top - topRect.top + topRect.height + 40
      );
    }

    svg.style.top = `-${extraTop}px`;
    svg.style.height = `calc(100% + ${extraTop}px)`;
    const dy = extraTop;

    const mkPath = (d: string) => {
      const p = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path"
      );
      p.setAttribute("d", d);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", "rgba(255,255,255,0.4)");
      p.setAttribute("stroke-width", "2");
      p.setAttribute("stroke-dasharray", "8 6");
      p.style.animation = "dash 3s linear infinite";
      return p;
    };

    const sx = secRect.right - wrapRect.left;
    const sy = secRect.top + secRect.height / 2 - wrapRect.top + dy;

    const cLx = compRect.left - wrapRect.left;
    const cRx = compRect.right - wrapRect.left;
    const cMx = compRect.left + compRect.width / 2 - wrapRect.left;
    const cy =
      compRect.top + compRect.height / 2 - wrapRect.top + dy;
    const cTy = compRect.top - wrapRect.top + dy;

    const nx = netRect.left - wrapRect.left;
    const ny =
      netRect.top + netRect.height / 2 - wrapRect.top + dy;

    const cpL = Math.min(
      Math.max(Math.abs(cLx - sx) * 0.45, 10),
      100
    );
    svg.appendChild(
      mkPath(
        `M${sx},${sy} C${sx + cpL},${sy} ${cLx - cpL},${cy} ${cLx},${cy}`
      )
    );

    const cpR = Math.min(
      Math.max(Math.abs(nx - cRx) * 0.45, 10),
      100
    );
    svg.appendChild(
      mkPath(
        `M${cRx},${cy} C${cRx + cpR},${cy} ${nx - cpR},${ny} ${nx},${ny}`
      )
    );

    let teX = cMx;
    let teY = cTy - 30;

    if (topTarget) {
      const topRect = topTarget.getBoundingClientRect();
      teX =
        topRect.left + topRect.width / 2 - wrapRect.left;
      teY = topRect.bottom - wrapRect.top + dy;
    }

    const hdiff = teX - cMx;
    const vdiff = Math.abs(cTy - teY);
    const cpV = Math.max(vdiff * 0.55, 50);
    const cpH = Math.min(Math.abs(hdiff) * 0.4, 80);
    const sH = hdiff >= 0 ? 1 : -1;

    svg.appendChild(
      mkPath(
        `M${cMx},${cTy} C${cMx},${cTy - cpV} ${
          teX - sH * cpH
        },${teY + cpV * 0.25} ${teX},${teY}`
      )
    );
  }, []);

  const startTransitionDraw = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const start = performance.now();
    const duration = 400;

    const loop = (now: number) => {
      draw();
      if (now - start < duration) {
        rafRef.current = requestAnimationFrame(loop);
      } else {
        draw();
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [draw]);

  useEffect(() => {
    startTransitionDraw();
  }, [collapsedSecurity, collapsedCompute, collapsedNetwork]);

  useEffect(() => {
    draw();
    window.addEventListener("resize", draw);
    return () => {
      window.removeEventListener("resize", draw);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [draw]);

  const CollapseBtn = ({ onClick }: { onClick: () => void }) => (
    <button
      onClick={onClick}
      className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-white"
      style={{
        background: "rgba(255,255,255,0.08)",
        border: "1px solid rgba(255,255,255,0.15)",
      }}
    >
      Collapse
    </button>
  );

  const SectionBlock = ({
    title,
    percent,
    collapsed,
    setCollapsed,
    innerRef,
    align = "center",
    children,
  }: any) => (
    <div
      className="flex transition-all duration-300"
      style={{
        flex: collapsed ? "0 0 auto" : "1 1 0%",
        justifyContent:
          align === "left"
            ? "flex-start"
            : align === "right"
            ? "flex-end"
            : "center",
      }}
    >
      {collapsed ? (
        <div
          ref={innerRef}
          className="flex flex-col items-center cursor-pointer py-4"
          onClick={() => setCollapsed(false)}
        >
          <Node label={title} />
        </div>
      ) : (
        <div ref={innerRef} className={`${styles.card} w-full`}>
          <div className="flex justify-between mb-2">
            <div>
              <h2 className="text-white text-sm font-bold">{title}</h2>
              <p className="text-green-400 text-xs">{percent}</p>
            </div>
            <CollapseBtn onClick={() => setCollapsed(true)} />
          </div>

          <div className="flex justify-around mt-6">
            {children}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div ref={wrapRef} className="relative w-full min-h-[320px]">
      <svg ref={svgRef} className="absolute w-full h-full pointer-events-none" />

      <div
        className="flex gap-4 relative z-10"
        style={{ justifyContent: allCollapsed ? "center" : "stretch" }}
      >
        <SectionBlock
          title="Security"
          percent="100%"
          collapsed={collapsedSecurity}
          setCollapsed={setCollapsedSecurity}
          innerRef={(el: any) => (secInnerRef.current = el)}
          align="right"
        >
          <Node label="Firewall" />
          <Node label="SSLO" />
          <Node label="WAF" />
        </SectionBlock>

        <SectionBlock
          title="Compute"
          percent="100%"
          collapsed={collapsedCompute}
          setCollapsed={setCollapsedCompute}
          innerRef={(el: any) => (compInnerRef.current = el)}
        >
          <Node label="Storage" />
          <Node label="Host" />
          <Node label="VM" />
        </SectionBlock>

        <SectionBlock
          title="Network"
          percent="99,52%"
          collapsed={collapsedNetwork}
          setCollapsed={setCollapsedNetwork}
          innerRef={(el: any) => (netInnerRef.current = el)}
          align="left"
        >
          <Node label="FS" />
          <Node label="IVAT" />
          <Node label="CORE" />
          <Node label="DNS" />
        </SectionBlock>
      </div>
    </div>
  );
}