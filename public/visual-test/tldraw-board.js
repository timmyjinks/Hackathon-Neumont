const cardWidth = 320;
const cardHeight = 122;
const rowSpacing = 190;

function addDiagram(editor, graph, { createShapeId, toRichText }) {
  const ordered = [...graph.nodes].sort((left, right) => left.level - right.level);
  const nodes = new Map(ordered.map((node, index) => [
    node.id, { id: createShapeId(), y: index * rowSpacing, index, node },
  ]));

  editor.markHistoryStoppingPoint();
  editor.run(() => {
    editor.createShape({
      type: "text",
      x: 0,
      y: -68,
      props: { font: "sans", size: "l", richText: toRichText(graph.title) },
    });
    editor.createShapes([...nodes.values()].map(({ id, y, node }) => ({
      id,
      type: "geo",
      x: 0,
      y,
      props: {
        geo: "rectangle",
        w: cardWidth,
        h: cardHeight,
        color: "blue",
        fill: "semi",
        dash: "solid",
        font: "sans",
        align: "middle",
        verticalAlign: "middle",
        richText: toRichText(`${node.label}\n${node.description}`),
      },
    })));

    const usedForwardPaths = new Set();
    let sidePaths = 0;
    for (const { source, target, label } of graph.edges) {
      const from = nodes.get(source);
      const to = nodes.get(target);
      if (!from || !to || from === to) continue;

      const straight = to.index === from.index + 1 && !usedForwardPaths.has(from.index);
      if (straight) usedForwardPaths.add(from.index);
      const right = straight || sidePaths++ % 2 === 0;
      const sideAnchor = { x: right ? 1 : 0, y: 0.5 };
      const startAnchor = straight ? { x: 0.5, y: 1 } : sideAnchor;
      const endAnchor = straight ? { x: 0.5, y: 0 } : sideAnchor;
      const top = from.y + cardHeight * startAnchor.y;
      const bottom = to.y + cardHeight * endAnchor.y;
      const arrow = createShapeId();

      editor.createShape({
        id: arrow,
        type: "arrow",
        x: cardWidth * startAnchor.x,
        y: top,
        props: {
          start: { x: 0, y: 0 },
          end: { x: 0, y: bottom - top },
          bend: straight ? 0 : Math.sign(top - bottom) * (right ? 110 : -110),
          color: straight ? "black" : "green",
          dash: "solid",
          arrowheadEnd: "arrow",
          font: "sans",
          richText: toRichText(label),
        },
      });
      editor.createBindings([
        { fromId: arrow, toId: from.id, type: "arrow", props: {
          terminal: "start", normalizedAnchor: startAnchor, isPrecise: true, isExact: false,
        } },
        { fromId: arrow, toId: to.id, type: "arrow", props: {
          terminal: "end", normalizedAnchor: endAnchor, isPrecise: true, isExact: false,
        } },
      ]);
    }
  });
  editor.zoomToFit();
}

const board = document.getElementById("board");
try {
  const source = location.hash.slice(1);
  const graph = JSON.parse(source ? decodeURIComponent(source) : document.getElementById("example").textContent);
  const [{ createElement }, { createRoot }, sdk] = await Promise.all([
    import("react"), import("react-dom/client"), import("tldraw"),
  ]);
  createRoot(board).render(createElement(sdk.Tldraw, { onMount: (editor) => addDiagram(editor, graph, sdk) }));
} catch (error) {
  console.error("Could not open the tldraw preview.", error);
  board.firstElementChild.textContent = "Could not load the whiteboard. Reload the page to try again.";
}
