# render/remotion — the video kit

Every video is rendered by this Remotion project from data (`props.json`), never from per-video code.

- **Index of every element, transition and scene:** `KIT.md`
- **Props contract:** `src/types.ts` (written by `render/pipeline/remotion_props.py`)
- **Build a video:** `python render/pipeline/build.py videos/<id> --out build/<id>` (from the repo root)
- **Preview in Remotion Studio:** `npm i` then `npx remotion studio` (uses `src/demo-props.json`)
- **Naming:** `docs/NAMING_CONVENTIONS.md` — components `PascalCase.tsx`, helpers `camelCase.ts`, barrels `index.ts`

Remotion is free for teams of up to 3 people; renders pass `--license-key=free-license`.
