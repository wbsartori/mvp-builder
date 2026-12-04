import { Component } from '../core/Component';
import { h } from '../core/dom';
import { FormController, type FormOptions } from '../core/FormController';
import type { State } from '../core/Store';
import type { Ctx, ModalHandle, Slot } from '../core/types';

/**
 * Formulário. action('Orcamento/Salvar') => POST automático para a classe
 * PHP App\Actions\Orcamento\Salvar ao enviar.
 */
export class Form extends Component {
  readonly type = 'Form';
  protected override allowedSlots: Slot[] = ['content'];
  protected override providesForm = true;

  private _schema: Component[] = [];
  private _action?: string;
  private _columns = 1;
  private _options: FormOptions = {};

  constructor(readonly name: string) {
    super();
  }

  static make(name = 'form'): Form {
    return new Form(name);
  }

  override describe(): string {
    return `Form("${this.name}")`;
  }

  schema(components: Component[]): this { this._schema = components; return this; }
  action(name: string): this { this._action = name; return this; }
  columns(n: number): this { this._columns = n; return this; }
  /** Valores iniciais (modo edição). */
  fill(data: State): this { this._options.initial = data; return this; }
  successMessage(message: string): this { this._options.successMessage = message; return this; }
  keepOpen(): this { this._options.closeOnSuccess = false; return this; }
  onSuccess(fn: (data: any, modal: ModalHandle) => void): this { this._options.onSuccess = fn; return this; }

  protected override children(): Component[] {
    return this._schema;
  }

  protected render(ctx: Ctx): HTMLElement {
    const controller = new FormController(this.name, this._action, ctx, this._options);
    ctx.modal.registerForm(controller);
    const inner: Ctx = { ...ctx, form: controller };
    return h(
      'form',
      {
        class: `${ctx.theme.form.root} ${ctx.theme.grid}`,
        style: `--ui-cols:${this._columns}`,
        novalidate: true,
        onsubmit: (e: Event) => {
          e.preventDefault();
          void controller.submit();
        },
      },
      this._schema.map((c) => c.mount(inner)),
    );
  }
}
