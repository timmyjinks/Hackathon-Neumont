"use client";

import { useState, type FormEvent } from "react";
import type { DiagramGraph } from "visuals/react";
import { LessonVisual } from "../calls/[roomId]/lesson-visual";
import styles from "./visual-test.module.css";

const authExample: DiagramGraph = {
  title: "How sign-in moves through the app",
  visual: { kind: "flow_diagram" },
  nodes: [
    { id: "browser", label: "Browser", description: "User submits the sign-in form", level: 0 },
    { id: "next", label: "Next.js app", description: "Receives the request at the auth route", level: 1 },
    { id: "auth", label: "Neon Auth", description: "Verifies the login and manages the session", level: 2 },
    { id: "db", label: "Neon PostgreSQL", description: "Stores users, accounts, and sessions", level: 3 },
  ],
  edges: [
    { source: "browser", target: "next", label: "Email and password" },
    { source: "next", target: "auth", label: "Sign-in request" },
    { source: "auth", target: "db", label: "Save session" },
    { source: "next", target: "browser", label: "Session cookie" },
  ],
};

export function VisualTest() {
  const [prompt, setPrompt] = useState("");
  const [graph, setGraph] = useState(authExample);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !prompt.trim()) return;
    const format = new FormData(event.currentTarget).get("format");
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/visual-test/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, format }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.graph) {
        setError(result?.error ?? "Could not generate the lesson.");
        return;
      }
      setGraph(result.graph);
    } catch {
      setError("Could not reach the lesson server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <h1>Test the visual renderers</h1>
      <form className={styles.form} onSubmit={generate}>
        <label>
          What should the visual explain?
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Show how sign-in works in a Next.js app that uses Neon Auth"
            rows={3}
            maxLength={1000}
            required
          />
        </label>
        <div className={styles.controls}>
          <label>
            Format
            <select name="format">
              <option value="flow_diagram">Flow diagram</option>
              <option value="worked_example">Worked example</option>
              <option value="comparison">Comparison table</option>
            </select>
          </label>
          <button type="submit" disabled={busy || !prompt.trim()}>
            {busy ? "Generating…" : "Generate visual"}
          </button>
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
      {graph === authExample && <p>Showing the built-in auth example. Enter a prompt to generate your own.</p>}
      <div className={styles.results} aria-busy={busy}>
        <section className={styles.panel} aria-labelledby="test-dil-heading">
          <h2 id="test-dil-heading">DIL replica</h2>
          <LessonVisual graph={graph} renderer="dil" />
        </section>
        <section className={styles.panel} aria-labelledby="test-openui-heading">
          <h2 id="test-openui-heading">OpenUI</h2>
          <LessonVisual graph={graph} renderer="openui" />
        </section>
      </div>
    </main>
  );
}
