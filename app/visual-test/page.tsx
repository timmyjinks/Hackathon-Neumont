import { notFound } from "next/navigation";
import "visuals/style.css";
import { VisualTest } from "./visual-test";

export default function VisualTestPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <VisualTest />;
}
