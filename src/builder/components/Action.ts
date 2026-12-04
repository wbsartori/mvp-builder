import { Component } from '../core/Component';
import { cx, h } from '../core/dom';
import type { Ctx, ModalHandle, Slot } from '../core/types';
import type { Modal } from './Modal';

type Color = 'primary' | 'secondary' | 'danger' | 'ghost';

interface CallOptions {
  payload?: (modal: ModalHandle) => unknown;
  successMessage?: string;
  closeOnSuccess?: boolean;
}

/** Botão. Pode enviar um Form, chamar uma ação PHP, abrir outro modal ou fechar o atual. */
export class Action extends Component {
  readonly type = 'Action';
  protected override allowedSlots: Slot[] = ['header', 'content', 'footer'];

  private _label?: string;
  private _color: Color = 'secondary';
  private _confirm?: string;
  private _run: (ctx: Ctx) => unknown = () => undefined;
  /** undefined = não é submit; null = primeiro Form do modal. */
  private _submitForm?: string | null;

  constructor(readonly name: string) {
    super();
  }

  static make(name: string): Action {
    return new Action(name);
  }

  override describe(): string {
    return `Action("${this.name}")`;
  }

  label(label: string): this { this._label = label; return this; }
  color(color: Color): this { this._color = color; return this; }
  /** Pede confirmação antes de executar. */
  confirm(message: string): this { this._confirm = message; return this; }

  /** Envia o Form indicado (ou o primeiro do modal) para a ação PHP do Form. */
  submit(form?: string): this {
    this._submitForm = form ?? null;
    this._run = (ctx) => ctx.modal.form(form).submit();
    return this;
  }

  /** Chama uma ação PHP diretamente, ex.: call('Orcamento/Aprovar', { payload: () => ({ id }) }). */
  call(action: string, options: CallOptions = {}): this {
    this._run = async (ctx) => {
      const res = await ctx.api.call(action, options.payload?.(ctx.modal) ?? {});
      ctx.modal.toast(res.message ?? (res.ok ? options.successMessage ?? 'Concluído.' : 'Falhou.'), res.ok ? 'success' : 'error');
      if (!res.ok) return;
      ctx.bus.emit(action, res.data);
      if (options.closeOnSuccess) ctx.modal.close();
    };
    return this;
  }

  /** Abre outro modal empilhado. */
  open(factory: () => Modal): this {
    this._run = (ctx) => ctx.modal.open(factory());
    return this;
  }

  close(): this {
    this._run = (ctx) => ctx.modal.close();
    return this;
  }

  /** Lógica livre no cliente. */
  handle(fn: (modal: ModalHandle) => unknown): this {
    this._run = (ctx) => fn(ctx.modal);
    return this;
  }

  protected render(ctx: Ctx): HTMLElement {
    const t = ctx.theme.button;
    const label = this._label ?? this.name;
    const button = h('button', { type: 'button', class: cx(t.base, t[this._color]), 'data-action': this.name }, [label]);

    const setBusy = (busy: boolean) => {
      button.disabled = busy;
      button.classList.toggle(t.busy, busy);
      button.setAttribute('aria-busy', String(busy));
    };

    button.addEventListener('click', async () => {
      if (this._confirm && !window.confirm(this._confirm)) return;
      setBusy(true);
      try {
        await this._run(ctx);
      } catch (error) {
        console.error(error);
        ctx.modal.toast('Falha de comunicação com o servidor.', 'error');
      } finally {
        if (button.isConnected) setBusy(false);
      }
    });

    // Botão de submit acompanha o estado "enviando" do Form.
    if (this._submitForm !== undefined) {
      queueMicrotask(() => ctx.scope.add(ctx.modal.form(this._submitForm ?? undefined).onBusy(setBusy)));
    }
    return button;
  }
}
