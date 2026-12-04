import { Component } from '../core/Component';
import { cx, h, humanize } from '../core/dom';
import { formatDate, formatMoney } from '../core/format';
import type { State } from '../core/Store';
import type { Ctx, Slot } from '../core/types';

export class Column {
  private _label?: string;
  private _format: (value: any, row: State) => string = (v) => String(v ?? '');
  private _align: 'left' | 'right' = 'left';

  constructor(readonly key: string) {}

  static make(key: string): Column {
    return new Column(key);
  }

  label(label: string): this { this._label = label; return this; }
  money(): this { this._format = formatMoney; this._align = 'right'; return this; }
  date(): this { this._format = formatDate; return this; }
  format(fn: (value: any, row: State) => string): this { this._format = fn; return this; }
  alignRight(): this { this._align = 'right'; return this; }

  getLabel(): string { return this._label ?? humanize(this.key); }
  isRight(): boolean { return this._align === 'right'; }
  cell(row: State): string { return this._format(row[this.key], row); }
}

/** Tabela somente leitura. Dados fixos (rows) ou de uma ação PHP (dataFrom). */
export class Table extends Component {
  readonly type = 'Table';
  protected override allowedSlots: Slot[] = ['content'];
  private _columns: Column[] = [];
  private _rows?: State[];
  private _source?: { action: string; payload: unknown };
  private _refreshOn: string[] = [];
  private _empty = 'Nenhum registro encontrado.';
  private _caption?: string;

  static make(caption?: string): Table {
    const table = new Table();
    table._caption = caption;
    return table;
  }

  columns(columns: Column[]): this { this._columns = columns; return this; }
  rows(rows: State[]): this { this._rows = rows; return this; }
  dataFrom(action: string, payload: unknown = {}): this { this._source = { action, payload }; return this; }
  /** Recarrega quando uma ação for executada com sucesso, ex.: refreshOn('Orcamento/Salvar'). */
  refreshOn(...events: string[]): this { this._refreshOn.push(...events); return this; }
  emptyState(message: string): this { this._empty = message; return this; }

  protected render(ctx: Ctx): HTMLElement {
    const t = ctx.theme.table;
    const tbody = h('tbody');
    const colspan = this._columns.length;

    const message = (text: string, cls: string) =>
      tbody.replaceChildren(h('tr', {}, [h('td', { class: cx(t.td, cls), colspan }, [text])]));

    const paint = (rows: State[]) => {
      if (!rows.length) return message(this._empty, t.empty);
      tbody.replaceChildren(
        ...rows.map((row) =>
          h('tr', {}, this._columns.map((c) => h('td', { class: cx(t.td, c.isRight() && t.alignRight) }, [c.cell(row)]))),
        ),
      );
    };

    const load = async () => {
      if (!this._source) return paint(this._rows ?? []);
      message('Carregando…', t.loading);
      try {
        const res = await ctx.api.call<State[]>(this._source.action, this._source.payload);
        if (!res.ok) throw new Error(res.message);
        paint(res.data ?? []);
      } catch {
        message('Não foi possível carregar os dados.', t.empty);
      }
    };

    for (const event of this._refreshOn) ctx.scope.add(ctx.bus.on(event, () => void load()));
    void load();

    return h('div', { class: t.root }, [
      h('table', { class: t.table }, [
        this._caption && h('caption', { class: 'ui-sr-only' }, [this._caption]),
        h('thead', {}, [
          h('tr', {}, this._columns.map((c) => h('th', { class: cx(t.th, c.isRight() && t.alignRight), scope: 'col' }, [c.getLabel()]))),
        ]),
        tbody,
      ]),
    ]);
  }
}
