import programs from "./programs.js";
import { mount } from "./renderer/index.js";
import { DilSandbox } from "./sandbox.js";

class DilTeachingAid extends HTMLElement {
  connectedCallback() {
    const root = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const fallback = document.createElement("slot");
    const stage = document.createElement("div");
    stage.className = "teaching-aid";
    stage.hidden = true;
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = new URL("./teaching-aid.css", import.meta.url).href;
    root.replaceChildren(css, stage, fallback);

    const lesson = JSON.parse(this.dataset.lesson ?? "null");
    if (!lesson || !Object.hasOwn(programs, lesson.kind)) return;

    let view;
    let active = true;
    const dispose = () => {
      if (!active) return;
      active = false;
      sandbox.dispose();
      view?.destroy();
      stage.hidden = true;
      fallback.hidden = false;
    };
    const sandbox = new DilSandbox({
      frameUrl: new URL("./runner.html", import.meta.url).href,
      container: root,
      onFailure: dispose,
      onSnapshot: ({ tree, error }) => {
        if (error || !tree) {
          dispose();
          return;
        }
        if (view) {
          view.update(tree);
          return;
        }
        view = mount(stage, tree, { onEvent: (id, args) => sandbox.trigger(id, args) });
        if (lesson.kind === "worked_example") {
          stage.querySelector(".dil-caption")?.setAttribute("role", "status");
        } else {
          stage.querySelector('[role="table"]')?.setAttribute("aria-label", lesson.title);
          for (const cell of stage.querySelectorAll(".dil-table-header .dil-table-cell")) {
            cell.setAttribute("role", "columnheader");
          }
          for (const cell of stage.querySelectorAll(".dil-table-row:not(.dil-table-header) > :first-child")) {
            cell.setAttribute("role", "rowheader");
          }
        }
        stage.hidden = false;
        fallback.hidden = true;
      },
    });

    this.dispose = dispose;
    sandbox.connect().then(() => {
      if (active) sandbox.createRunner("lesson", { ...programs[lesson.kind], appData: { lesson } });
    }).catch(dispose);
  }

  disconnectedCallback() {
    this.dispose?.();
  }
}

if (!customElements.get("dil-teaching-aid")) {
  customElements.define("dil-teaching-aid", DilTeachingAid);
}
