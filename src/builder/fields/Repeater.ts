import { cx, h } from '../core/dom';
import type { Scope } from '../core/Scope';
import type { State } from '../core/Store';
import type { Component } from '../core/Component';
import type { Ctx } from '../core/types';
import { Field } from './Field';

/** Lista editável de linhas (ex.: itens do orçamento). Cada linha usa os campos do schema. */
export class Repeater extends Field<State[]> {
  readonly type = 'Repeater';
  private _schema: Field[] = [];
  private _min = 0;
  private _addLabel = 'Adicionar linha';

  schema(fields: Field[]): this {
    this._schema = fields;
    return this;
  }

  minItems(n: number): this {
    this._min = n;
    return this.rule((v) => ((v?.length ?? 0) < n ? `Adicione pelo menos ${n} linha(s).` : null));
  }

  addActionLabel(label: string): this {
    this._addLabel = label;
    return this;
  }

  protected override children(): Component[] {
    return this._schema;
  }

  protected control(ctx: Ctx, path: string, id: string): HTMLElement {
    const store = ctx.form!.store;
    const t = ctx.theme.repeater;
    const b = ctx.theme.button;

    if (!Array.isArray(store.get(path))) {
      store.set(path, Array.from({ length: Math.max(this._min, 1) }, () => ({})));
    }

    const tbody = h('tbody');
    let rowsScope: Scope = ctx.scope.child();

    const rows = (): State[] => store.get<State[]>(path) ?? [];

    const renderRows = () => {
      rowsScope.dispose();
      rowsScope = ctx.scope.child();
      const list = rows();
      tbody.replaceChildren(
        ...list.map((_, index) => {
          const rowCtx: Ctx = { ...ctx, scope: rowsScope, pathPrefix: `${path}.${index}`, compact: true };
          return h('tr', {}, [
            ...this._schema.map((field) => h('td', { class: t.td }, [field.mount(rowCtx)])),
            h('td', { class: t.td }, [
              h(
                'button',
                {
                  type: 'button',
                  class: cx(b.base, b.ghost, t.remove),
                  'aria-label': `Remover linha ${index + 1}`,
                  title: 'Remover',
                  disabled: list.length <= this._min,
                  onclick: () => {
                    store.set(path, rows().filter((__, i) => i !== index));
                    renderRows();
                  },
                },
                ['✕'],
              ),
            ]),
          ]);
        }),
      );
    };
    renderRows();

    return h('div', { class: t.root, id, role: 'group', 'aria-label': this.getLabel() }, [
      h('table', { class: t.table }, [
        h('thead', {}, [
          h('tr', {}, [
            ...this._schema.map((f) => h('th', { class: t.th, scope: 'col' }, [f.getLabel()])),
            h('th', { class: t.th }, [h('span', { class: 'ui-sr-only' }, ['Ações'])]),
          ]),
        ]),
        tbody,
      ]),
      h(
        'button',
        {
          type: 'button',
          class: cx(b.base, b.secondary, t.add),
          onclick: () => {
            store.set(path, [...rows(), {}]);
            renderRows();
            tbody.lastElementChild?.querySelector<HTMLElement>('input, select')?.focus();
          },
        },
        [`+ ${this._addLabel}`],
      ),
    ]);
  }
}
