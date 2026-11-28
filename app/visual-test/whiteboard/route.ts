import { authExample } from "../auth-example";

const tldrawVersion = "5.6.2";
const reactVersion = "19.3.0";
const cdn = "https://esm.sh";
const imports = {
  react: `${cdn}/react@${reactVersion}`,
  "react/jsx-runtime": `${cdn}/react@${reactVersion}/jsx-runtime?external=react`,
  "react-dom": `${cdn}/react-dom@${reactVersion}?external=react`,
  "react-dom/client": `${cdn}/react-dom@${reactVersion}/client?external=react`,
  tldraw: `${cdn}/tldraw@${tldrawVersion}?bundle&external=react,react-dom`,
};

export function GET() {
  if (process.env.NODE_ENV !== "development") return new Response(null, { status: 404 });

  const seed = JSON.stringify(authExample).replaceAll("<", "\\u003c");
  return new Response(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>tldraw diagram preview</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tldraw@${tldrawVersion}/tldraw.css">
  <style>
    body { margin: 0; height: 100dvh; display: grid; grid-template-rows: auto 1fr; font: 14px system-ui, sans-serif; }
    header { padding: 10px 16px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; border-bottom: 1px solid #ddd; }
    header a { color: inherit; }
    #board { position: relative; min-height: 0; }
    #board > p { margin: 16px; }
  </style>
  <script type="importmap">${JSON.stringify({ imports })}</script>
  <script id="example" type="application/json">${seed}</script>
  <script type="module" src="/visual-test/tldraw-board.js"></script>
</head>
<body>
  <header><a href="/visual-test">Back to visual test</a><span>Drag a box or double-click a label to edit.</span></header>
  <main id="board"><p role="status">Loading tldraw…</p></main>
</body>
</html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
