/**
 * Maps the animation's own clock (scene boundaries as designed) to real video time,
 * stretching a scene when its voiceover line needs more room.
 */
export type Scene = { start: number; end: number };

export class Timeline {
  readonly real: Scene[];
  constructor(
    readonly anim: Scene[],
    durations: number[],
  ) {
    let t = 0;
    this.real = anim.map((_, i) => {
      const s = { start: t, end: t + durations[i]! };
      t = s.end;
      return s;
    });
  }

  get total() {
    return this.real.at(-1)!.end;
  }

  /** Animation time → real time. */
  toReal(a: number): number {
    const i = this.anim.findIndex((s) => a < s.end);
    const k = i === -1 ? this.anim.length - 1 : i;
    const A = this.anim[k]!;
    const R = this.real[k]!;
    return R.start + ((a - A.start) * (R.end - R.start)) / (A.end - A.start);
  }

  /** Real time → animation time. */
  toAnim(r: number): number {
    const found = this.real.findIndex((s) => r < s.end);
    const k = found === -1 ? this.real.length - 1 : found;
    const A = this.anim[k]!;
    const R = this.real[k]!;
    return A.start + ((r - R.start) * (A.end - A.start)) / (R.end - R.start);
  }
}
