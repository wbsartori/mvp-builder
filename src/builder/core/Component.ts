import { LayoutError } from './errors';
import type { State } from './Store';
import type { Ctx, Slot } from './types';

/**
 * Base de tudo que o builder renderiza.
 *
 * Cada subclasse declara ONDE pode ficar no layout (allowedSlots) e se exige
 * estar dentro de um Form. A validação roda antes de abrir o modal, então
 * um layout inválido falha cedo, com uma mensagem clara.
 */
export abstract class Component {
  abstract readonly type: string;
  protected allowedSlots: Slot[] = ['header', 'content', 'footer'];
  protected requiresForm = false;
  protected providesForm = false;

  protected _classes: string[] = [];
  protected _span: number | 'full' = 1;
  protected _visibleWhen?: (state: State, row?: State) => boolean;

  /** Adiciona classes CSS ao elemento raiz do componente. */
  class(...names: string[]): this {
    this._classes.push(...names.flatMap((n) => n.split(/\s+/)).filter(Boolean));
    return this;
  }

  /** Quantas colunas do grid o componente ocupa. */
  span(columns: number | 'full'): this {
    this._span = columns;
    return this;
  }

  /** Mostra o componente apenas quando a condição for verdadeira (reativo). */
  visibleWhen(fn: (state: State, row?: State) => boolean): this {
    this._visibleWhen = fn;
    return this;
  }

  describe(): string {
    return this.type;
  }

  /** Componentes filhos (para validação de layout). */
  protected children(): Component[] {
    return [];
  }

  validate(slot: Slot, inForm = false, trail: string[] = []): void {
    const path = [...trail, this.describe()];
    const where = `Caminho: ${slot} › ${path.join(' › ')}`;

    if (!this.allowedSlots.includes(slot)) {
      throw new LayoutError(
        `${this.describe()} não pode ficar no "${slot}" do modal (permitido: ${this.allowedSlots.join(', ')}). ${where}`,
      );
    }
    if (this.requiresForm && !inForm) {
      throw new LayoutError(`${this.describe()} precisa estar dentro de um Form. ${where}`);
    }
    if (this.providesForm && inForm) {
      throw new LayoutError(`Form dentro de Form não é permitido. ${where}`);
    }
    if (this._visibleWhen && !inForm && !this.providesForm) {
      throw new LayoutError(`visibleWhen() depende do estado de um Form. ${where}`);
    }
    for (const child of this.children()) child.validate(slot, inForm || this.providesForm, path);
  }

  mount(ctx: Ctx): HTMLElement {
    const el = this.render(ctx);
    if (this._classes.length) el.classList.add(...this._classes);
    if (this._span === 'full') el.style.gridColumn = '1 / -1';
    else if (this._span > 1) el.style.gridColumn = `span ${this._span}`;

    const condition = this._visibleWhen;
    const form = ctx.form;
    if (condition && form) {
      const update = () => {
        const visible = condition(form.store.all(), ctx.pathPrefix ? form.store.get(ctx.pathPrefix) : undefined);
        el.hidden = !visible;
        el.toggleAttribute('data-cond-hidden', !visible);
      };
      update();
      ctx.scope.add(form.store.subscribe(update));
    }
    return el;
  }

  protected abstract render(ctx: Ctx): HTMLElement;
}
