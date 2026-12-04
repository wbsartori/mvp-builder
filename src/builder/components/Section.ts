import { Component } from '../core/Component';
import { h } from '../core/dom';
import type { Ctx, Slot } from '../core/types';

/** Agrupa componentes com título opcional e grid de N colunas. */
export class Section extends Component {
  readonly type = 'Section';
  protected override allowedSlots: Slot[] = ['content'];
  private _schema: Component[] = [];
  private _columns = 1;
  private _description?: string;

  constructor(private _title?: string) {
    super();
  }

  static make(title?: string): Section {
    return new Section(title);
  }

  override describe(): string {
    return this._title ? `Section("${this._title}")` : 'Section';
  }

  schema(components: Component[]): this { this._schema = components; return this; }
  columns(n: number): this { this._columns = n; return this; }
  description(text: string): this { this._description = text; return this; }

  protected override children(): Component[] {
    return this._schema;
  }

  protected render(ctx: Ctx): HTMLElement {
    const t = ctx.theme.section;
    return h('section', { class: t.root }, [
      (this._title || this._description) &&
        h('header', { class: t.header }, [
          this._title && h('h3', { class: t.title }, [this._title]),
          this._description && h('p', { class: t.description }, [this._description]),
        ]),
      h('div', { class: `${t.body} ${ctx.theme.grid}`, style: `--ui-cols:${this._columns}` }, this._schema.map((c) => c.mount(ctx))),
    ]);
  }
}
