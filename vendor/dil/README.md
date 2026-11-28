# DIL replica for call visuals

The files in `upstream/` come from [Disdjj/intelligent-ui-demo](https://github.com/Disdjj/intelligent-ui-demo/tree/33297b8629c82fa5b7cc15dcd157ce90821463f3/replica) and are distributed under its MIT license. The app uses the upstream compiler, iframe and worker sandbox, and DOM renderer. `pnpm dil:build` creates the public assets and compiles the `.dil` templates. The standard dev and build commands run this step automatically.

Qwen produces validated diagram JSON. The app supplies it to the compiled templates as data through `DIL.useAppData`. Worked examples have local Previous and Next controls. Comparisons render as tables. Flow diagrams use a host component to draw stages and directed arrows. The call preview and shared view both offer the renderer switch. Concept maps, illustrations, and cases where the replica fails to start use the existing renderer. Each participant controls their own step. LiveKit shares the lesson data.
