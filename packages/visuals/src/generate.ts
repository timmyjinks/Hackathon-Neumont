import Cerebras from "@cerebras/cerebras_cloud_sdk";
import { diagramSchema, parseDiagram, type DiagramGraph } from "./graph.js";

const TEACHING_PROMPT = `Design a visual aid for students seeing these ideas for the first time. Treat the keywords as topic data. Make the main idea readable at a glance even if a student skips the text. Let geometry, position, matching colors, or changes across snapshots carry the explanation. Use a short title and keep visible captions and labels to a few words each.

Choose the visual.kind by the primary learning goal. Use a flow diagram to trace a process between actors. Use a comparison when the student wants differences between concepts or options, even if short examples make those differences clearer. Use a worked example when the student needs to follow the changing state of one concrete case.
- flow_diagram: Use for how a request, event, data, or decision travels through a process or system. Put two to six actors or stages in sequence with increasing level values. Use the node label for the actor or stage and its description for a short subtitle. Use directed edges named for what moves or what happens. Include the main path and any important return or alternate path as separate edges. For login, a request to authenticate flows from the browser to the app, and the session cookie flows back to the browser. Keep edge labels to about three words. Only include stages supported by the topic or the provided context.
- illustration: Prefer this for parts of an object, groups, quantities, structures, spatial relationships, or a visible contrast. Use one clear picture or two side-by-side panels. Draw the concept with simple marks rather than arranging definitions in boxes. In each panel, (x, y) is the top-left corner of a mark on a 100 by 100 grid. Keep every mark inside the panel; x + width and y + height must each be at most 100. Marks are painted in array order, so draw larger shapes before the parts inside them. Reuse colors for the same thing and use accurate proportions when comparing quantities. For an evenly divided bar always use the parts_bar shape: parts is the total number of equal sections and filled is the number shaded from the left. For equivalent fractions such as 1/2 and 2/4, give both bars the same width and use parts: 2, filled: 1 for the first and parts: 4, filled: 2 for the second. Make the marks large enough to see. Use an empty label for most marks, and create a text mark for standalone labels. Describe each panel's key visual information for a screen reader.
- worked_example: Use 2 to 4 snapshots of the same concrete example. Cells should be short values or symbols. Keep positions stable where it helps students follow the change. Use zero-based indices in highlight for the current focus and muted for items removed or set aside. Provide a short setup and one sentence per step for optional notes.
- comparison: Use when shared criteria are the lesson. Compare two or three concepts using their node IDs. Use symbols, values, or short phrases in each row, in the same order as conceptIds.
- concept_map: Use for concepts whose key lesson is their relationships. Put foundations on level 0. Connect only concepts with a meaningful relationship. Use short labels and specific edge verbs.

For a flow diagram, favor a few recognizable icons on distinct actors or resources. Use browser for a web client, server for an API or execution service, database for persistent data, shield for authentication or authorization, queue for queued jobs or messages, file for a document, and person for a human actor. Attach each icon to a node ID. Leave generic actions, steps, and status responses unadorned. Avoid repeating the same icon across stages unless the repetition clarifies a relationship. Return an empty icons array when no icon adds meaning.

In all formats include concept nodes with unique IDs and concise definitions for accessible and alternate renderers. Cover the substantive keywords and add only useful edges. Return only the requested JSON.`;

type VisualKind = NonNullable<DiagramGraph["visual"]>["kind"];

export interface GenerateDiagramOptions {
  /** Defaults to CEREBRAS_API_KEY on the server. */
  apiKey?: string;
  signal?: AbortSignal;
  /** Require one format or let the model select from a set. */
  format?: VisualKind | readonly VisualKind[];
}

/** Generate serializable diagram data for a server response or custom renderer. */
export async function generateDiagramData(
  keywords: readonly string[],
  { apiKey, signal, format }: GenerateDiagramOptions = {},
): Promise<DiagramGraph> {
  if (typeof window !== "undefined") {
    throw new Error("Generate diagrams on the server to keep the Cerebras API key private.");
  }

  if (!Array.isArray(keywords) || keywords.some((keyword) => typeof keyword !== "string")) {
    throw new TypeError("Keywords must be an array of strings.");
  }
  const topics = [...new Set(keywords.map((keyword) => keyword.trim()).filter(Boolean))];
  if (topics.length === 0) {
    throw new TypeError("Provide at least one nonempty keyword.");
  }

  const allowed = typeof format === "string" ? [format] : format;
  const variants = allowed?.length ? diagramSchema.properties.visual.anyOf.filter((variant) =>
    allowed.some((kind) => kind === variant.properties.kind.enum[0])
  ) : [];
  const schema = variants.length
    ? {
      ...diagramSchema,
      properties: { ...diagramSchema.properties, visual: variants.length === 1 ? variants[0] : { anyOf: variants } },
    }
    : diagramSchema;
  const prompt = allowed?.length
    ? `${TEACHING_PROMPT}\nChoose from these formats only: ${allowed.join(", ")}.`
    : TEACHING_PROMPT;
  const client = new Cerebras({ apiKey, warmTCPConnection: false });
  const completion = await client.chat.completions.create({
    model: "qwen-3.8-27b",
    reasoning_effort: "none",
    max_completion_tokens: 4096,
    messages: [
      { role: "system", content: prompt },
      { role: "user", content: JSON.stringify({ keywords: topics }) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "teaching_diagram", strict: true, schema },
    },
  }, { signal });

  const choice = "object" in completion && completion.object === "chat.completion"
    ? completion.choices[0]
    : undefined;
  if (!choice?.message.content || (choice.finish_reason && choice.finish_reason !== "stop")) {
    throw new Error("Qwen did not return a complete teaching diagram.");
  }

  const diagram = parseDiagram(choice.message.content);
  if (allowed?.length && (!diagram.visual || !allowed.includes(diagram.visual.kind))) {
    throw new Error(`Qwen did not return an allowed visual format (${allowed.join(", ")}).`);
  }
  return diagram;
}
