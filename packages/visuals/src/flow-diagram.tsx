import { useId } from "react";
import type { DiagramGraph } from "./graph.js";

type FlowGraph = Pick<DiagramGraph, "title" | "nodes" | "edges">;

const cardWidth = 280;
const cardHeight = 72;
const spacing = 134;
const top = 18;
const forwardColor = "#a6b8d1";
const returnColor = "#6ee2c5";

function textLines(text: string, columns: number, limit: number) {
  const lines = [""];
  for (const word of text.split(/\s+/)) {
    const last = lines.length - 1;
    const part = word.length > columns ? word.slice(0, columns - 1) + "…" : word;
    const combined = lines[last] ? lines[last] + " " + part : part;
    if (combined.length <= columns) {
      lines[last] = combined;
    } else if (lines.length < limit) {
      lines.push(part);
    } else {
      lines[last] = lines[last].slice(0, columns - 1) + "…";
      break;
    }
  }
  return lines;
}

export function FlowDiagram({ graph, reveal }: { graph: FlowGraph; reveal?: boolean }) {
  const id = useId();
  const nodes = [...graph.nodes].sort((a, b) => a.level - b.level);
  const positions = new Map(nodes.map((node, index) => [node.id, index]));
  const straightLinks = new Set<number>();
  const links = graph.edges.flatMap(({ source, target, label }) => {
    const start = positions.get(source);
    const end = positions.get(target);
    if (start === undefined || end === undefined || start === end) return [];
    const straight = end === start + 1 && !straightLinks.has(start);
    if (straight) straightLinks.add(start);
    return [{ start, end, label, straight }];
  });
  const outer = 104 + Math.max(0, Math.ceil(links.filter((e) => !e.straight).length / 2) - 1) * 25;
  const width = outer * 2 + cardWidth;
  const height = top * 2 + cardHeight + Math.max(0, nodes.length - 1) * spacing;
  const center = width / 2;
  let sideLinks = 0;

  return (
    <svg
      className={reveal ? "visuals-flow-reveal" : undefined}
      role="img"
      aria-labelledby={`${id}-title ${id}-description`}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: "block", width: "100%", height: "auto", borderRadius: 12, fontFamily: "inherit" }}
    >
      <title id={`${id}-title`}>{graph.title}</title>
      <desc id={`${id}-description`}>
        {nodes.map((node) => `${node.label}. ${node.description}.`).join(" ")}{" "}
        {links.map(({ start, end, label }) => `${nodes[start].label} to ${nodes[end].label}: ${label}.`).join(" ")}
      </desc>
      <defs>
        {[forwardColor, returnColor].map((color, index) => (
          <marker key={color} id={`${id}-arrow-${index}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M1 1 L9 5 L1 9" fill="none" stroke={color} strokeWidth="1.6" />
          </marker>
        ))}
      </defs>
      <rect width={width} height={height} fill="#101b2d" />
      {nodes.map((node, index) => {
        const y = top + index * spacing;
        return (
          <g key={node.id} className="visuals-flow-stage" style={{ animationDelay: `${40 + Math.min(index, 6) * 75}ms` }}>
            <rect x={outer} y={y} width={cardWidth} height={cardHeight} rx="10" fill="#1c2b44" stroke="#7793be" />
            <text x={center} y={y + 28} textAnchor="middle" fill="#f1f6ff" fontSize="17" fontWeight="650">
              {textLines(node.label, 29, 1)[0]}
            </text>
            <text x={center} y={y + 47} textAnchor="middle" fill="#bbcbe2" fontSize="13">
              {textLines(node.description, 38, 2).map((line, index) => <tspan key={index} x={center} dy={index ? 15 : 0}>{line}</tspan>)}
            </text>
          </g>
        );
      })}
      {links.map(({ start, end, label, straight }, index) => {
        const side = straight ? 0 : sideLinks++;
        const right = side % 2 === 0;
        const lane = Math.floor(side / 2);
        const nodeSide = right ? outer + cardWidth : outer;
        const rail = nodeSide + (right ? 1 : -1) * (17 + lane * 25);
        const startY = top + start * spacing + (straight ? cardHeight : cardHeight / 2);
        const endY = top + end * spacing + (straight ? 0 : cardHeight / 2);
        const color = straight ? forwardColor : returnColor;
        const labelX = straight ? center + 12 : rail + (right ? 7 : -7);
        const labelY = (startY + endY) / 2 + (straight ? 4 : lane * 20 - 5);
        const delay = straight ? 65 + Math.min(start, 6) * 75 : 125 + Math.min(Math.max(start, end), 6) * 75;

        return (
          <g key={index} data-flow-edge={label} style={{ animationDelay: `${delay}ms` }}>
            <path
              d={straight ? `M ${center} ${startY} V ${endY}` : `M ${nodeSide} ${startY} H ${rail} V ${endY} H ${nodeSide}`}
              fill="none"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="round"
              pathLength={reveal ? 1 : undefined}
              markerEnd={`url(#${id}-arrow-${straight ? 0 : 1})`}
            />
            <text x={labelX} y={labelY} textAnchor={straight || right ? "start" : "end"} fill={color} fontSize="12">
              {textLines(label, straight ? 26 : 12, 2).map((line, index) => <tspan key={index} x={labelX} dy={index ? 14 : 0}>{line}</tspan>)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
