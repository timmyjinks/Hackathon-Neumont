"use client";

import { createLibrary, defineComponent, reactive, Renderer, useStateField } from "@openuidev/react-lang";
import { z } from "zod/v4";
import { FLOW_ICONS, FlowDiagram, type DiagramGraph, type TeachingVisual } from "visuals/react";
import styles from "./call.module.css";

export type TeachingLesson = { title: string } & (
  | Extract<TeachingVisual, { kind: "worked_example" }>
  | (Extract<TeachingVisual, { kind: "comparison" }> & { concepts: string[] })
  | (Extract<TeachingVisual, { kind: "flow_diagram" }> & Pick<DiagramGraph, "nodes" | "edges">)
);

const WorkedExample = defineComponent({
  name: "WorkedExample",
  description: "A worked example the student can explore one step at a time.",
  props: z.object({
    step: reactive(z.number().optional()),
    setup: z.string(),
    steps: z.array(z.object({
      label: z.string(),
      cells: z.array(z.string()),
      highlight: z.array(z.number()),
      muted: z.array(z.number()).optional(),
      explanation: z.string(),
    })).min(1),
  }),
  component: function WorkedExampleContent({ props }) {
    const { value, setValue } = useStateField("lesson-step", props.step);
    const step = typeof value === "number" ? value : 0;
    const snapshot = props.steps[step];
    if (!snapshot) return null;

    return <>
      <p>{props.setup}</p>
      <div className={styles.openUiExample}>
        <div className={styles.openUiStepHeader}>
          <h4>{snapshot.label}</h4>
          <span role="status">Step {step + 1} of {props.steps.length}</span>
        </div>
        <ul key={step} className={styles.openUiCells} aria-label="Values in this step">
          {snapshot.cells.map((cell, index) => {
            const highlighted = snapshot.highlight.includes(index);
            const muted = !highlighted && snapshot.muted?.includes(index);
            return (
              <li key={index} style={{ animationDelay: `${Math.min(index, 7) * 25}ms` }} data-muted={muted || undefined} aria-label={muted ? `${cell}, set aside` : undefined}>
                {highlighted ? <mark>{cell}</mark> : cell}
              </li>
            );
          })}
        </ul>
        <p key={step} className={styles.openUiStepExplanation}>{snapshot.explanation}</p>
        <div className={styles.openUiStepControls}>
          <button type="button" onClick={() => setValue(step - 1)} disabled={step === 0}>Previous</button>
          <button type="button" onClick={() => setValue(step + 1)} disabled={step === props.steps.length - 1}>Next</button>
        </div>
      </div>
    </>;
  },
});

const Comparison = defineComponent({
  name: "Comparison",
  description: "A side-by-side comparison across shared criteria.",
  props: z.object({
    title: z.string(),
    concepts: z.array(z.string()),
    rows: z.array(z.object({ criterion: z.string(), values: z.array(z.string()) })),
  }),
  component: ({ props }) => (
    <div className={styles.openUiTable}>
      <table aria-label={props.title}>
        <thead>
          <tr>
            <th scope="col">Criterion</th>
            {props.concepts.map((concept, index) => <th scope="col" key={index}>{concept}</th>)}
          </tr>
        </thead>
        <tbody>
          {props.rows.map((row, index) => (
            <tr key={index} style={{ animationDelay: `${Math.min(index, 5) * 45 + 70}ms` }}>
              <th scope="row">{row.criterion}</th>
              {row.values.map((value, column) => <td key={column}>{value}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
});

const Flow = defineComponent({
  name: "FlowDiagram",
  description: "A sequence of stages with labeled request and return arrows.",
  props: z.object({
    title: z.string(),
    nodes: z.array(z.object({ id: z.string(), label: z.string(), description: z.string(), level: z.number() })),
    edges: z.array(z.object({ source: z.string(), target: z.string(), label: z.string() })),
    icons: z.array(z.object({ nodeId: z.string(), icon: z.enum(FLOW_ICONS) })),
  }),
  component: ({ props }) => <FlowDiagram graph={props} icons={props.icons} reveal />,
});

const Lesson = defineComponent({
  name: "Lesson",
  description: "A titled teaching aid.",
  props: z.object({ title: z.string(), content: z.union([WorkedExample.ref, Comparison.ref, Flow.ref]) }),
  component: ({ props, renderNode }) => (
    <div className={styles.openUiLesson}>
      <h3>{props.title}</h3>
      {renderNode(props.content)}
    </div>
  ),
});

const library = createLibrary({ components: [Lesson, WorkedExample, Comparison, Flow], root: "Lesson" });

function lessonSource(lesson: TeachingLesson) {
  const title = JSON.stringify(lesson.title);
  const root = `root = Lesson(${title}, content)`;
  if (lesson.kind === "flow_diagram") {
    return `${root}\ncontent = FlowDiagram(${title}, ${JSON.stringify(lesson.nodes)}, ${JSON.stringify(lesson.edges)}, ${JSON.stringify(lesson.icons ?? [])})`;
  }
  if (lesson.kind === "comparison") {
    return `${root}\ncontent = Comparison(${title}, ${JSON.stringify(lesson.concepts)}, ${JSON.stringify(lesson.rows)})`;
  }
  return `${root}\n$step = 0\ncontent = WorkedExample($step, ${JSON.stringify(lesson.setup)}, ${JSON.stringify(lesson.steps)})`;
}

export function OpenUiLesson({ lesson }: { lesson: TeachingLesson }) {
  return <Renderer library={library} response={lessonSource(lesson)} />;
}
