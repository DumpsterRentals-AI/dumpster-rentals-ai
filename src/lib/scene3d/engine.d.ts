/** One packed piece, in feet, measured from the middle of the dumpster floor. */
export type SceneUnit = {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  rot: boolean;
  kind: string;
  name: string;
  col: string;
};

export type SceneState = {
  yd: number;
  len: number;
  w: number;
  h: number;
  /** 1 is level with the rim. Ignored when `items` is given. */
  fill: number;
  /** Which debris mix to draw for a project load. */
  proj: string;
  /** Listed pieces, already packed. When present they are drawn in place of the loose load. */
  items?: SceneUnit[];
  /** Height of the tallest stack of pieces, in feet. */
  ptop?: number;
  fillText?: string;
  fillColor?: string;
};

export type Scene = { update(state: SceneState): void; resize(): void; dispose(): void };

export function createScene(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  tagBox: HTMLElement,
  opts?: { accent?: string },
): Scene;
