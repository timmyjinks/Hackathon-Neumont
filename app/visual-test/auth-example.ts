import type { DiagramGraph } from "visuals/react";

export const authExample: DiagramGraph = {
  title: "How sign-in moves through the app",
  visual: {
    kind: "flow_diagram",
    icons: [
      { nodeId: "browser", icon: "browser" },
      { nodeId: "auth", icon: "shield" },
      { nodeId: "db", icon: "database" },
    ],
  },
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
