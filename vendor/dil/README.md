# DIL replica for call visuals

The files in `upstream/` come from [Disdjj/intelligent-ui-demo](https://github.com/Disdjj/intelligent-ui-demo/tree/33297b8629c82fa5b7cc15dcd157ce90821463f3/replica) and are distributed under its MIT license. The app uses the upstream compiler, iframe and worker sandbox, and DOM renderer. `pnpm dil:build` creates the public assets and compiles the `.dil` templates. The standard dev and build commands run this step automatically.

Open `/visual-test` in development to compare DIL and OpenUI side by side. Qwen produces validated diagram JSON, which the app supplies to the compiled templates through `DIL.useAppData`. Worked examples have local Previous and Next controls. Comparisons render as tables. Flow diagrams use a host component to draw stages and directed arrows.
