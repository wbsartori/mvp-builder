import { Store, type State } from './Store';
import type { ActionResult } from './ActionClient';
import type { Ctx, FieldRegistration, ModalHandle } from './types';

export interface FormOptions {
  initial?: State;
  successMessage?: string;
  closeOnSuccess?: boolean;
  onSuccess?: (data: any, modal: ModalHandle) => void;
}

/** Estado, validação e envio de um Form para a ação PHP correspondente. */
export class FormController {
  readonly store: Store;
  private fields = new Map<string, FieldRegistration>();
  private busyListeners = new Set<(busy: boolean) => void>();
  private busy = false;

  constructor(
    readonly name: string,
    private action: string | undefined,
    private ctx: Ctx,
    private options: FormOptions = {},
  ) {
    this.store = new Store(options.initial ?? {});
  }

  registerField(field: FieldRegistration): () => void {
    this.fields.set(field.path, field);
    return () => {
      if (this.fields.get(field.path) === field) this.fields.delete(field.path);
    };
  }

  onBusy(fn: (busy: boolean) => void): () => void {
    this.busyListeners.add(fn);
    fn(this.busy);
    return () => {
      this.busyListeners.delete(fn);
    };
  }

  clearErrors(): void {
    for (const field of this.fields.values()) field.setError(null);
  }

  /** Aplica erros vindos do PHP. Retorna os que não têm campo correspondente. */
  setErrors(errors: Record<string, string>): string[] {
    const orphans: string[] = [];
    for (const [path, message] of Object.entries(errors)) {
      const field = this.fields.get(path);
      if (field) field.setError(message);
      else orphans.push(message);
    }
    return orphans;
  }

  validate(): boolean {
    this.clearErrors();
    let valid = true;
    for (const field of this.fields.values()) {
      if (field.element.closest('[data-cond-hidden]')) continue;
      const error = field.validate();
      if (error) {
        field.setError(error);
        valid = false;
      }
    }
    return valid;
  }

  async submit(): Promise<ActionResult | null> {
    if (this.busy) return null;
    if (!this.action) throw new Error(`O Form "${this.name}" não tem action() definida.`);
    const { modal, api, bus } = this.ctx;

    if (!this.validate()) {
      this.focusFirstError();
      modal.toast('Verifique os campos destacados.', 'error');
      return null;
    }

    this.setBusy(true);
    try {
      const result = await api.call(this.action, this.store.all());
      if (!result.ok) {
        const orphans = result.errors ? this.setErrors(result.errors) : [];
        this.focusFirstError();
        modal.toast([result.message ?? 'Não foi possível salvar.', ...orphans].join(' '), 'error');
        return result;
      }
      modal.toast(result.message ?? this.options.successMessage ?? 'Salvo com sucesso.', 'success');
      bus.emit(this.action, result.data);
      this.options.onSuccess?.(result.data, modal);
      if (this.options.closeOnSuccess !== false) modal.close();
      return result;
    } catch (error) {
      console.error(error);
      modal.toast('Falha de comunicação com o servidor.', 'error');
      return null;
    } finally {
      this.setBusy(false);
    }
  }

  private focusFirstError(): void {
    for (const field of this.fields.values()) {
      if (field.element.classList.contains(this.ctx.theme.field.invalid)) {
        // Avisa containers (ex.: Tabs) para exibirem o campo antes de focar.
        field.element.dispatchEvent(new CustomEvent('ui:reveal', { bubbles: true }));
        field.focus();
        return;
      }
    }
  }

  private setBusy(busy: boolean): void {
    this.busy = busy;
    for (const fn of this.busyListeners) fn(busy);
  }
}
