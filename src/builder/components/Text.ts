import { Component } from '../core/Component';
import { cx, h } from '../core/dom';
import type { State } from '../core/Store';
import type { Ctx } from '../core/types';

type Variant = 'body' | 'muted' | 'heading' | 'badge';

/** Texto simples (sempre escapado). Pode ser dinâmico se estiver dentro de um Form. */
export class Text extends Component {
  readonly type = 'Text';
  private _variant: Variant = 'body';

  constructor(private content: string | ((state: State) => string)) {
    super();
  }

  static make(content: string | ((state: State) => string)): Text {
    return new Text(content);
  }

  variant(variant: Variant): this { this._variant = variant; return this; }
  muted(): this { return this.variant('muted'); }

  protected render(ctx: Ctx): HTMLElement {
    const t = ctx.theme.text;
    const el = h(this._variant === 'heading' ? 'h4' : this._variant === 'badge' ? 'span' : 'p', {
      class: cx(t.root, t[this._variant]),
    });
    const content = this.content;
    if (typeof content === 'string') {
      el.textContent = content;
    } else {
      const form = ctx.form;
      const update = () => (el.textContent = content(form?.store.all() ?? {}));
      update();
      if (form) ctx.scope.add(form.store.subscribe(update));
    }
    return el;
  }
}
