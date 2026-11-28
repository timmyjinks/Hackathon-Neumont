"use client";

import { createElement } from "react";
import dynamic from "next/dynamic";
import { FlowDiagram, type ConceptDiagramProps } from "visuals/react";
import type { TeachingLesson } from "./openui-lesson";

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
  renderer = "openui",
  height = "clamp(18rem, 52vh, 30rem)",
  ...viewportProps
}: ConceptDiagramProps & {
  renderer?: "dil" | "openui";
}) {
  const fallback = <ConceptDiagram graph={graph} height={height} {...viewportProps} />;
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
  if (renderer === "openui") return <OpenUiLesson key={data} lesson={lesson} />;

  return (
    <>
      <script type="module" src="/dil-replica/teaching-aid.js" async />
      {createElement("dil-teaching-aid", { key: data, "data-lesson": data },
        visual.kind === "flow_diagram"
          ? <div slot="flow-diagram"><FlowDiagram graph={graph} icons={visual.icons} /></div>
          : fallback
      )}
    </>
  );
}
