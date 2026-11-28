import { generateDiagramData } from "visuals";

const loopbackHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;
const autoFormats = ["flow_diagram", "worked_example", "comparison"] as const;

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development" || !loopbackHost.test(request.headers.get("host") ?? "")) {
    return new Response(null, { status: 404 });
  }

  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return Response.json({ error: "Send a JSON request." }, { status: 415 });
  }
  const body = await request.json().catch(() => null);
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const format = body?.format;
  if (!prompt || prompt.length > 1000 ||
      (format !== "auto" && format !== "flow_diagram" && format !== "worked_example" && format !== "comparison")) {
    return Response.json({ error: "Enter a topic up to 1,000 characters and choose a format." }, { status: 400 });
  }
  if (!process.env.CEREBRAS_API_KEY) {
    return Response.json({ error: "Set CEREBRAS_API_KEY in .env.local and restart the dev server." }, { status: 503 });
  }

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(60_000)]);
    const graph = await generateDiagramData([prompt], { format: format === "auto" ? autoFormats : format, signal });
    return Response.json({ graph });
  } catch (error) {
    console.error("Could not generate the visual test lesson.", error);
    return Response.json({ error: "Could not generate the lesson. Check the server output and try again." }, { status: 502 });
  }
}
