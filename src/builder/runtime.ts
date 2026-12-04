import type { Modal } from './components/Modal';
import { ActionClient } from './core/ActionClient';
import { h } from './core/dom';
import { LayoutError } from './core/errors';
import { EventBus } from './core/EventBus';
import { defaultTheme, mergeTheme, type DeepPartial, type Theme } from './core/Theme';
import type { ModalHandle, ToastType } from './core/types';

export interface BuilderConfig {
  /** Prefixo das rotas de ação, ex.: '/api' => POST /api/Orcamento/Salvar. */
  endpoint?: string;
  csrfToken?: string;
  theme?: DeepPartial<Theme>;
}

export class Runtime {
  theme: Theme = defaultTheme;
  api = new ActionClient('api');
  readonly bus = new EventBus();
  private stack: ModalHandle[] = [];
  private toasts?: HTMLElement;

  configure(config: BuilderConfig): void {
    this.theme = mergeTheme(defaultTheme, config.theme);
    this.api = new ActionClient(config.endpoint ?? 'api', config.csrfToken);
  }

  open(modal: Modal): ModalHandle | null {
    try {
      modal.validate();
    } catch (error) {
      if (!(error instanceof LayoutError)) throw error;
      console.error(error);
      this.toast(error.message, 'error');
      return null;
    }
    const handle = modal.mount(this);
    this.stack.push(handle);
    document.body.classList.add('ui-scroll-lock');
    return handle;
  }

  closed(handle: ModalHandle): void {
    this.stack = this.stack.filter((m) => m !== handle);
    if (!this.stack.length) document.body.classList.remove('ui-scroll-lock');
  }

  isTop(handle: ModalHandle): boolean {
    return this.stack[this.stack.length - 1] === handle;
  }

  toast(message: string, type: ToastType = 'info'): void {
    const t = this.theme.toast;
    if (!this.toasts?.isConnected) {
      this.toasts = h('div', { class: t.stack, role: 'status', 'aria-live': 'polite' });
      document.body.append(this.toasts);
    }
    const toast = h('div', { class: `${t.root} ${t[type]}` }, [message]);
    this.toasts.append(toast);
    setTimeout(() => toast.remove(), type === 'error' ? 7000 : 4000);
  }
}

const runtime = new Runtime();

/** Ponto de entrada público. */
export const Builder = {
  configure: (config: BuilderConfig) => runtime.configure(config),
  open: (modal: Modal) => runtime.open(modal),
  on: (event: string, fn: (payload: unknown) => void) => runtime.bus.on(event, fn),
  toast: (message: string, type?: ToastType) => runtime.toast(message, type),
};
