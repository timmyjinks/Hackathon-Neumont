"use client";

import { createElement, useState } from "react";
import dynamic from "next/dynamic";
import { FlowDiagram, type DiagramGraph } from "visuals/react";
import type { TeachingLesson } from "./openui-lesson";
import styles from "./call.module.css";

type Renderer = "dil" | "openui";

const ConceptDiagram = dynamic(() => import("visuals/react").then((module) => module.ConceptDiagram), {
  ssr: false,
  loading: () => <p role="status">Loading visual…</p>,
});
const OpenUiLesson = dynamic(() => import("./openui-lesson").then((module) => module.OpenUiLesson), {
  ssr: false,
  loading: () => <p role="status">Loading OpenUI…</p>,
});

export function LessonVisual({
  graph,
  renderer,
  height = "clamp(18rem, 52vh, 30rem)",
}: {
  graph: DiagramGraph;
  renderer?: Renderer;
  height?: string;
}) {
  const [selected, setSelected] = useState<Renderer>("dil");
  const active = renderer ?? selected;
  const fallback = <ConceptDiagram graph={graph} height={height} />;
  const visual = graph.visual;
  if (visual?.kind !== "worked_example" && visual?.kind !== "comparison" && visual?.kind !== "flow_diagram") {
    return fallback;
  }

  const lesson: TeachingLesson = visual.kind === "comparison"
    ? { ...visual, title: graph.title, concepts: visual.conceptIds.map((id) =>
      graph.nodes.find((node) => node.id === id)?.label ?? id
    ) }
    : visual.kind === "flow_diagram"
      ? { ...visual, title: graph.title, nodes: graph.nodes, edges: graph.edges }
      : { ...visual, title: graph.title };
  const data = JSON.stringify(lesson);

  return (
    <>
      {!renderer && <div className={styles.rendererOptions} role="group" aria-label="Visual renderer">
        <button type="button" aria-pressed={active === "dil"} onClick={() => setSelected("dil")}>DIL replica</button>
        <button type="button" aria-pressed={active === "openui"} onClick={() => setSelected("openui")}>OpenUI</button>
      </div>}
      {active === "dil" ? (
        <>
          <script type="module" src="/dil-replica/teaching-aid.js" async />
          {createElement("dil-teaching-aid", { key: data, "data-lesson": data },
            visual.kind === "flow_diagram"
              ? <div slot="flow-diagram"><FlowDiagram graph={graph} /></div>
              : fallback
          )}
        </>
      ) : <OpenUiLesson key={data} lesson={lesson} />}
    </>
  );
}
