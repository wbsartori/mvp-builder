import { h } from '../core/dom';
import { formatMoney } from '../core/format';
import type { State } from '../core/Store';
import type { Ctx } from '../core/types';
import { Field } from './Field';

/** Valor calculado, somente leitura (não é enviado ao PHP — o servidor recalcula). */
export class Computed extends Field<unknown> {
  readonly type = 'Computed';
  private _compute: (state: State, row?: State) => unknown = () => '';
  private _format: (value: unknown) => string = (v) => String(v ?? '');

  state(fn: (state: State, row?: State) => unknown): this {
    this._compute = fn;
    return this;
  }

  money(): this {
    this._format = formatMoney;
    return this;
  }

  format(fn: (value: unknown) => string): this {
    this._format = fn;
    return this;
  }

  protected control(ctx: Ctx, _path: string, id: string): HTMLElement {
    const store = ctx.form!.store;
    const output = h('output', { id, class: ctx.theme.field.output, 'aria-live': 'polite' });
    if (ctx.compact) output.setAttribute('aria-label', this.getLabel());
    const update = () => {
      const row = ctx.pathPrefix ? store.get(ctx.pathPrefix) : undefined;
      output.textContent = this._format(this._compute(store.all(), row));
    };
    update();
    ctx.scope.add(store.subscribe(update));
    return output;
  }
}
