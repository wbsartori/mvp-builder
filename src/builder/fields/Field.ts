import { Component } from '../core/Component';
import { cx, h, humanize, uid } from '../core/dom';
import type { State } from '../core/Store';
import type { Ctx, Slot } from '../core/types';

export interface Option {
  value: string | number;
  label: string;
  /** Dados extras vindos do PHP (ex.: preço de um produto). */
  meta?: Record<string, any>;
}

/** API recebida pelos hooks. get/set são relativos à linha atual (em Repeater) ou à raiz. */
export interface FieldHookApi {
  state: State;
  row?: State;
  get(path: string): any;
  set(path: string, value: unknown): void;
  option?: Option;
}

type Input = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/** Base de todos os campos: label, obrigatoriedade, default, hint, erro e binding ao estado. */
export abstract class Field<V = any> extends Component {
  protected override allowedSlots: Slot[] = ['content'];
  protected override requiresForm = true;

  protected _label?: string;
  protected _required = false;
  protected _default?: V | (() => V);
  protected _hint?: string;
  protected _placeholder?: string;
  protected _disabled = false;
  protected _afterUpdate?: (value: V, api: FieldHookApi) => void;
  protected _rules: ((value: V, state: State) => string | null)[] = [];

  constructor(readonly name: string) {
    super();
  }

  static make<T>(this: new (name: string) => T, name: string): T {
    return new this(name);
  }

  label(label: string): this { this._label = label; return this; }
  required(required = true): this { this._required = required; return this; }
  default(value: V | (() => V)): this { this._default = value; return this; }
  hint(hint: string): this { this._hint = hint; return this; }
  placeholder(text: string): this { this._placeholder = text; return this; }
  disabled(disabled = true): this { this._disabled = disabled; return this; }

  /** Regra de validação extra no cliente. Retorne a mensagem de erro ou null. */
  rule(fn: (value: V, state: State) => string | null): this {
    this._rules.push(fn);
    return this;
  }

  /** Executado sempre que o usuário altera o valor do campo. */
  afterStateUpdated(fn: (value: V, api: FieldHookApi) => void): this {
    this._afterUpdate = fn;
    return this;
  }

  getLabel(): string {
    return this._label ?? humanize(this.name);
  }

  override describe(): string {
    return `${this.type}("${this.name}")`;
  }

  protected path(ctx: Ctx): string {
    return ctx.pathPrefix ? `${ctx.pathPrefix}.${this.name}` : this.name;
  }

  /** Cria o elemento de entrada. */
  protected abstract control(ctx: Ctx, path: string, id: string): HTMLElement;

  protected isEmpty(value: unknown): boolean {
    return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
  }

  protected render(ctx: Ctx): HTMLElement {
    const form = ctx.form!;
    const t = ctx.theme.field;
    const path = this.path(ctx);
    const id = uid('field');

    if (form.store.get(path) === undefined && this._default !== undefined) {
      const value = typeof this._default === 'function' ? (this._default as () => V)() : this._default;
      form.store.set(path, value);
    }

    const control = this.control(ctx, path, id);
    const error = h('p', { class: t.error, id: `${id}-error`, hidden: true, role: 'alert' });
    const wrapper = h('div', { class: cx(t.root, ctx.compact && t.compact), 'data-field': path }, [
      !ctx.compact &&
        h('label', { class: t.label, for: id }, [
          this.getLabel(),
          this._required && h('span', { class: t.required, 'aria-hidden': 'true' }, [' *']),
        ]),
      control,
      !ctx.compact && this._hint && h('p', { class: t.hint }, [this._hint]),
      error,
    ]);

    const focusable = () => wrapper.querySelector<HTMLElement>('input, select, textarea, button');
    ctx.scope.add(
      form.registerField({
        path,
        element: wrapper,
        setError: (message) => {
          error.textContent = message ?? '';
          error.hidden = !message;
          wrapper.classList.toggle(t.invalid, !!message);
          const input = focusable();
          if (input) {
            input.toggleAttribute('aria-invalid', !!message);
            if (message) input.setAttribute('aria-describedby', error.id);
            else input.removeAttribute('aria-describedby');
          }
        },
        validate: () => {
          const value = form.store.get(path);
          if (this._required && this.isEmpty(value)) return 'Campo obrigatório.';
          for (const rule of this._rules) {
            const message = rule(value, form.store.all());
            if (message) return message;
          }
          return null;
        },
        focus: () => focusable()?.focus(),
      }),
    );
    return wrapper;
  }

  /** Grava o valor no estado e dispara afterStateUpdated. */
  protected commit(ctx: Ctx, path: string, value: V, option?: Option): void {
    const store = ctx.form!.store;
    store.set(path, value);
    if (!this._afterUpdate) return;
    const rel = (p: string) => (ctx.pathPrefix ? `${ctx.pathPrefix}.${p}` : p);
    this._afterUpdate(value, {
      state: store.all(),
      row: ctx.pathPrefix ? store.get(ctx.pathPrefix) : undefined,
      get: (p) => store.get(rel(p)),
      set: (p, v) => store.set(rel(p), v),
      option,
    });
  }

  /** Liga um input nativo ao estado nos dois sentidos. */
  protected bind(ctx: Ctx, path: string, input: Input, parse: (raw: string) => V, format: (v: V) => string): void {
    const store = ctx.form!.store;
    const sync = () => {
      if (document.activeElement === input) return;
      const text = format(store.get(path));
      if (input.value !== text) input.value = text;
    };
    sync();
    ctx.scope.add(store.subscribe(sync));
    const event = input instanceof HTMLSelectElement ? 'change' : 'input';
    input.addEventListener(event, () => this.commit(ctx, path, parse(input.value)));
    input.addEventListener('blur', sync);
  }

  protected baseAttrs(ctx: Ctx, id: string): Record<string, string | boolean | undefined> {
    return {
      id,
      name: this.path(ctx),
      placeholder: this._placeholder,
      disabled: this._disabled,
      required: this._required,
      'aria-label': ctx.compact ? this.getLabel() : undefined,
    };
  }
}
