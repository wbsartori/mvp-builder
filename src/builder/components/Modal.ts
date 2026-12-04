import type { Component } from '../core/Component';
import { cx, h, uid } from '../core/dom';
import type { FormController } from '../core/FormController';
import { Scope } from '../core/Scope';
import { mergeTheme, type DeepPartial, type Theme } from '../core/Theme';
import type { Ctx, ModalHandle, Slot } from '../core/types';
import type { Runtime } from '../runtime';

type Size = keyof Theme['modal']['sizes'];

/**
 * Layout padrão: header (título + ações), content e footer.
 * Cada componente declara em quais regiões pode ficar; o Modal valida tudo antes de abrir.
 */
export class Modal {
  private _title = '';
  private _description?: string;
  private _size: Size = 'lg';
  private _theme?: DeepPartial<Theme>;
  private _classes: string[] = [];
  private slots: Record<Slot, Component[]> = { header: [], content: [], footer: [] };

  constructor(readonly id: string) {}

  static make(id: string): Modal {
    return new Modal(id);
  }

  title(title: string): this { this._title = title; return this; }
  description(text: string): this { this._description = text; return this; }
  size(size: Size): this { this._size = size; return this; }
  class(...names: string[]): this { this._classes.push(...names); return this; }
  /** Sobrescreve classes do tema só neste modal. */
  theme(theme: DeepPartial<Theme>): this { this._theme = theme; return this; }

  header(components: Component[]): this { this.slots.header = components; return this; }
  content(components: Component[]): this { this.slots.content = components; return this; }
  footer(components: Component[]): this { this.slots.footer = components; return this; }

  /** Lança LayoutError se algum componente estiver em lugar não permitido. */
  validate(): void {
    for (const slot of Object.keys(this.slots) as Slot[]) {
      for (const component of this.slots[slot]) component.validate(slot);
    }
  }

  /** Uso interno: chamado por Builder.open(). */
  mount(runtime: Runtime): ModalHandle {
    const theme = this._theme ? mergeTheme(runtime.theme, this._theme) : runtime.theme;
    const t = theme.modal;
    const scope = new Scope();
    const forms = new Map<string, FormController>();
    const previousFocus = document.activeElement as HTMLElement | null;
    const titleId = uid('modal-title');

    const overlay = h('div', { class: theme.overlay });

    const handle: ModalHandle = {
      id: this.id,
      close: () => {
        scope.dispose();
        overlay.remove();
        runtime.closed(handle);
        previousFocus?.focus();
      },
      registerForm: (form) => {
        forms.set(form.name, form);
      },
      form: (name) => {
        const form = name ? forms.get(name) : forms.values().next().value;
        if (!form) throw new Error(`Form "${name ?? '(primeiro)'}" não encontrado no modal "${this.id}".`);
        return form;
      },
      open: (modal) => runtime.open(modal),
      toast: (message, type) => runtime.toast(message, type),
    };

    const ctxFor = (slot: Slot): Ctx => ({ theme, api: runtime.api, bus: runtime.bus, modal: handle, scope, slot });
    // content primeiro: os Forms precisam existir antes das ações do header/footer.
    const content = this.slots.content.map((c) => c.mount(ctxFor('content')));
    const header = this.slots.header.map((c) => c.mount(ctxFor('header')));
    const footer = this.slots.footer.map((c) => c.mount(ctxFor('footer')));

    const dialog = h(
      'div',
      { class: cx(t.root, t.sizes[this._size], ...this._classes), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: -1 },
      [
        h('header', { class: t.header }, [
          h('div', { class: t.headings }, [
            h('h2', { class: t.title, id: titleId }, [this._title]),
            this._description && h('p', { class: t.description }, [this._description]),
          ]),
          header.length > 0 && h('div', { class: t.headerActions }, header),
          h('button', { type: 'button', class: t.close, 'aria-label': 'Fechar', onclick: () => handle.close() }, ['×']),
        ]),
        h('div', { class: t.content }, content),
        footer.length > 0 && h('footer', { class: t.footer }, footer),
      ],
    );

    overlay.append(dialog);
    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && runtime.isTop(handle)) {
        e.stopPropagation();
        handle.close();
      }
      if (e.key === 'Tab') trapFocus(dialog, e);
    });
    document.body.append(overlay);
    (dialog.querySelector<HTMLElement>('input, select, textarea') ?? dialog).focus();
    return handle;
  }
}

function trapFocus(container: HTMLElement, e: KeyboardEvent): void {
  const items = [...container.querySelectorAll<HTMLElement>('button, input, select, textarea, [tabindex="0"]')].filter(
    (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
  );
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}
