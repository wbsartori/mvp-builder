import { Component } from '../core/Component';
import { h, uid } from '../core/dom';
import type { Ctx, Slot } from '../core/types';

export class Tab extends Component {
  readonly type = 'Tab';
  protected override allowedSlots: Slot[] = ['content'];
  private _schema: Component[] = [];

  constructor(readonly title: string) {
    super();
  }

  static make(title: string): Tab {
    return new Tab(title);
  }

  override describe(): string {
    return `Tab("${this.title}")`;
  }

  schema(components: Component[]): this { this._schema = components; return this; }

  protected override children(): Component[] {
    return this._schema;
  }

  protected render(ctx: Ctx): HTMLElement {
    return h('div', { class: ctx.theme.grid, style: '--ui-cols:1' }, this._schema.map((c) => c.mount(ctx)));
  }
}

/** Abas. Todas as abas ficam montadas (estado preservado); só a visibilidade muda. */
export class Tabs extends Component {
  readonly type = 'Tabs';
  protected override allowedSlots: Slot[] = ['content'];
  private _tabs: Tab[] = [];

  static make(): Tabs {
    return new Tabs();
  }

  tabs(tabs: Tab[]): this { this._tabs = tabs; return this; }

  protected override children(): Component[] {
    return this._tabs;
  }

  protected render(ctx: Ctx): HTMLElement {
    const t = ctx.theme.tabs;
    const base = uid('tabs');
    const buttons: HTMLButtonElement[] = [];
    const panels: HTMLElement[] = [];

    const select = (index: number, focus = false) => {
      buttons.forEach((btn, i) => {
        const active = i === index;
        btn.classList.toggle(t.active, active);
        btn.setAttribute('aria-selected', String(active));
        btn.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      if (focus) buttons[index].focus();
    };

    this._tabs.forEach((tab, i) => {
      const button = h(
        'button',
        {
          type: 'button',
          role: 'tab',
          id: `${base}-tab-${i}`,
          'aria-controls': `${base}-panel-${i}`,
          class: t.tab,
          onclick: () => select(i),
          onkeydown: (e: Event) => {
            const key = (e as KeyboardEvent).key;
            if (key !== 'ArrowRight' && key !== 'ArrowLeft') return;
            const next = (i + (key === 'ArrowRight' ? 1 : -1) + this._tabs.length) % this._tabs.length;
            select(next, true);
          },
        },
        [tab.title],
      );
      const panel = h(
        'div',
        { role: 'tabpanel', id: `${base}-panel-${i}`, 'aria-labelledby': button.id, class: t.panel },
        [tab.mount(ctx)],
      );
      // Um campo com erro dentro de uma aba oculta pede para ser exibido.
      panel.addEventListener('ui:reveal', () => select(i));
      buttons.push(button);
      panels.push(panel);
    });

    const root = h('div', { class: t.root }, [h('div', { role: 'tablist', class: t.list }, buttons), ...panels]);
    select(0);
    return root;
  }
}

