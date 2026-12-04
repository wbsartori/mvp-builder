import { h } from '../core/dom';
import type { Ctx } from '../core/types';
import { Field } from './Field';

export class NumberInput extends Field<number | null> {
  readonly type = 'NumberInput';
  private _min?: number;
  private _max?: number;
  private _step: number | 'any' = 'any';
  private _prefix?: string;
  private _suffix?: string;

  min(n: number): this {
    this._min = n;
    return this.rule((v) => (v != null && v < n ? `Mínimo: ${n}.` : null));
  }
  max(n: number): this {
    this._max = n;
    return this.rule((v) => (v != null && v > n ? `Máximo: ${n}.` : null));
  }
  step(n: number): this { this._step = n; return this; }
  integer(): this { this._step = 1; return this.rule((v) => (v != null && !Number.isInteger(v) ? 'Use um número inteiro.' : null)); }
  prefix(text: string): this { this._prefix = text; return this; }
  suffix(text: string): this { this._suffix = text; return this; }

  protected control(ctx: Ctx, path: string, id: string): HTMLElement {
    const t = ctx.theme.field;
    const input = h('input', {
      ...this.baseAttrs(ctx, id),
      type: 'number',
      inputmode: 'decimal',
      min: this._min,
      max: this._max,
      step: this._step,
      class: t.input,
    });
    this.bind(
      ctx,
      path,
      input,
      (raw) => (raw.trim() === '' ? null : Number(raw.replace(',', '.'))),
      (v) => (v == null || Number.isNaN(v) ? '' : String(v)),
    );
    if (!this._prefix && !this._suffix) return input;
    return h('div', { class: t.control }, [
      this._prefix && h('span', { class: t.affix }, [this._prefix]),
      input,
      this._suffix && h('span', { class: t.affix }, [this._suffix]),
    ]);
  }
}
