import { h } from '../core/dom';
import type { Ctx } from '../core/types';
import { Field, type Option } from './Field';

type OptionsInput = Option[] | Record<string, string>;

export class Select extends Field<string | number | null> {
  readonly type = 'Select';
  private _options: Option[] = [];
  private _source?: { action: string; payload: unknown };

  /** Opções fixas: [{value, label}] ou { valor: 'Rótulo' }. */
  options(options: OptionsInput): this {
    this._options = Array.isArray(options)
      ? options
      : Object.entries(options).map(([value, label]) => ({ value, label }));
    return this;
  }

  /** Opções carregadas de uma ação PHP, ex.: optionsFrom('Clientes/Listar'). Resultado é cacheado. */
  optionsFrom(action: string, payload: unknown = {}): this {
    this._source = { action, payload };
    return this;
  }

  protected control(ctx: Ctx, path: string, id: string): HTMLElement {
    const store = ctx.form!.store;
    const select = h('select', { ...this.baseAttrs(ctx, id), class: ctx.theme.field.select });
    let options = this._options;

    const fill = (list: Option[], placeholder = this._placeholder ?? 'Selecione…') => {
      options = list;
      select.replaceChildren(
        h('option', { value: '' }, [placeholder]),
        ...list.map((o) => h('option', { value: String(o.value) }, [o.label])),
      );
      const current = store.get(path);
      select.value = current == null ? '' : String(current);
    };

    const find = (raw: string) => options.find((o) => String(o.value) === raw);

    if (this._source) {
      fill([], 'Carregando…');
      select.disabled = true;
      ctx.api
        .cached<Option[]>(this._source.action, this._source.payload)
        .then((res) => {
          if (!res.ok) throw new Error(res.message);
          fill(res.data ?? []);
        })
        .catch(() => fill([], 'Erro ao carregar opções'))
        .finally(() => (select.disabled = this._disabled));
    } else {
      fill(options);
    }

    ctx.scope.add(
      store.subscribe(() => {
        const current = store.get(path);
        const text = current == null ? '' : String(current);
        if (select.value !== text && find(text)) select.value = text;
      }),
    );
    select.addEventListener('change', () => {
      const option = find(select.value);
      this.commit(ctx, path, option ? option.value : null, option);
    });
    return select;
  }
}
