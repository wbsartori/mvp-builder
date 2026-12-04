/**
 * Mapa de classes CSS de cada parte de cada componente.
 * Para usar outro design system (Tailwind, Bootstrap, o seu), sobrescreva
 * as chaves via Builder.configure({ theme }) ou Modal.theme({...}).
 */
export const defaultTheme = {
  overlay: 'ui-overlay',
  modal: {
    root: 'ui-modal',
    header: 'ui-modal__header',
    headings: 'ui-modal__headings',
    title: 'ui-modal__title',
    description: 'ui-modal__description',
    headerActions: 'ui-modal__header-actions',
    close: 'ui-modal__close',
    content: 'ui-modal__content',
    footer: 'ui-modal__footer',
    sizes: { sm: 'ui-modal--sm', md: 'ui-modal--md', lg: 'ui-modal--lg', xl: 'ui-modal--xl', full: 'ui-modal--full' },
  },
  grid: 'ui-grid',
  form: { root: 'ui-form' },
  section: {
    root: 'ui-section',
    header: 'ui-section__header',
    title: 'ui-section__title',
    description: 'ui-section__description',
    body: 'ui-section__body',
  },
  field: {
    root: 'ui-field',
    compact: 'ui-field--compact',
    invalid: 'is-invalid',
    label: 'ui-field__label',
    required: 'ui-field__required',
    control: 'ui-field__control',
    affix: 'ui-field__affix',
    input: 'ui-input',
    select: 'ui-input ui-select',
    textarea: 'ui-input ui-textarea',
    output: 'ui-output',
    hint: 'ui-field__hint',
    error: 'ui-field__error',
  },
  repeater: {
    root: 'ui-repeater',
    table: 'ui-repeater__table',
    th: 'ui-repeater__th',
    td: 'ui-repeater__td',
    remove: 'ui-repeater__remove',
    add: 'ui-repeater__add',
  },
  table: {
    root: 'ui-table-wrap',
    table: 'ui-table',
    th: 'ui-table__th',
    td: 'ui-table__td',
    alignRight: 'is-right',
    empty: 'ui-table__empty',
    loading: 'ui-table__loading',
  },
  tabs: { root: 'ui-tabs', list: 'ui-tabs__list', tab: 'ui-tabs__tab', active: 'is-active', panel: 'ui-tabs__panel' },
  button: {
    base: 'ui-btn',
    primary: 'ui-btn--primary',
    secondary: 'ui-btn--secondary',
    danger: 'ui-btn--danger',
    ghost: 'ui-btn--ghost',
    busy: 'is-busy',
  },
  text: { root: 'ui-text', body: '', muted: 'ui-text--muted', heading: 'ui-text--heading', badge: 'ui-badge' },
  toast: { stack: 'ui-toasts', root: 'ui-toast', success: 'ui-toast--success', error: 'ui-toast--error', info: 'ui-toast--info' },
};

export type Theme = typeof defaultTheme;

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

export function mergeTheme<T extends object>(base: T, override: DeepPartial<T> = {}): T {
  const out: any = Array.isArray(base) ? [...base] : { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    out[key] = value && typeof value === 'object' && typeof out[key] === 'object'
      ? mergeTheme(out[key], value as object)
      : value;
  }
  return out;
}
