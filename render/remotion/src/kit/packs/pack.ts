import type { ObjectFx, SceneFx } from "../vfxTools";

/**
 * Effects come in packs, one file each, so that many people can add some at the same time:
 * PackNN.tsx = the effects, PackNN.demos.json = one demo scene per effect, PackNN.md = what they show and when to use them.
 */
export type Pack = { scene: Record<string, React.FC<SceneFx>>; object: Record<string, readonly [React.FC<ObjectFx>, number]> };
