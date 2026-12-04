import type { ActionClient } from './ActionClient';
import type { EventBus } from './EventBus';
import type { Scope } from './Scope';
import type { Theme } from './Theme';
import type { FormController } from './FormController';
import type { Modal } from '../components/Modal';

/** As três regiões fixas do layout padrão. */
export type Slot = 'header' | 'content' | 'footer';

export type ToastType = 'success' | 'error' | 'info';

/** API do modal aberto, disponível para ações e hooks. */
export interface ModalHandle {
  readonly id: string;
  close(): void;
  form(name?: string): FormController;
  registerForm(form: FormController): void;
  open(modal: Modal): ModalHandle | null;
  toast(message: string, type?: ToastType): void;
}

/** Contexto que cada componente recebe ao renderizar. */
export interface Ctx {
  theme: Theme;
  api: ActionClient;
  bus: EventBus;
  modal: ModalHandle;
  scope: Scope;
  slot: Slot;
  form?: FormController;
  /** Prefixo do caminho do estado (linhas de Repeater): "itens.2" */
  pathPrefix?: string;
  /** Renderização compacta (sem label), usada nas linhas do Repeater. */
  compact?: boolean;
}

export interface FieldRegistration {
  path: string;
  element: HTMLElement;
  setError(message: string | null): void;
  validate(): string | null;
  focus(): void;
}
