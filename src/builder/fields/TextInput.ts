import { h } from '../core/dom';
import type { Ctx } from '../core/types';
import { Field } from './Field';

export class TextInput extends Field<string> {
  readonly type = 'TextInput';
  private _inputType = 'text';
  private _maxLength?: number;

  email(): this { this._inputType = 'email'; return this.rule((v) => (v && !/^\S+@\S+\.\S+$/.test(v) ? 'E-mail inválido.' : null)); }
  tel(): this { this._inputType = 'tel'; return this; }
  maxLength(n: number): this { this._maxLength = n; return this; }

  protected control(ctx: Ctx, path: string, id: string): HTMLElement {
    const input = h('input', { ...this.baseAttrs(ctx, id), type: this._inputType, class: ctx.theme.field.input, maxlength: this._maxLength });
    this.bind(ctx, path, input, (raw) => raw, (v) => v ?? '');
    return input;
  }
}

export class Textarea extends Field<string> {
  readonly type = 'Textarea';
  private _rows = 3;

  rows(n: number): this { this._rows = n; return this; }

  protected control(ctx: Ctx, path: string, id: string): HTMLElement {
    const input = h('textarea', { ...this.baseAttrs(ctx, id), rows: this._rows, class: ctx.theme.field.textarea });
    this.bind(ctx, path, input, (raw) => raw, (v) => v ?? '');
    return input;
  }
}

export class DateInput extends Field<string> {
  readonly type = 'DateInput';
  private _min?: string | (() => string);

  /** Data mínima (ISO), ex.: .minDate(() => today()) */
  minDate(min: string | (() => string)): this {
    this._min = min;
    return this.rule((v) => {
      const limit = typeof min === 'function' ? min() : min;
      return v && v < limit ? 'Data anterior ao permitido.' : null;
    });
  }

  protected control(ctx: Ctx, path: string, id: string): HTMLElement {
    const min = typeof this._min === 'function' ? this._min() : this._min;
    const input = h('input', { ...this.baseAttrs(ctx, id), type: 'date', min, class: ctx.theme.field.input });
    this.bind(ctx, path, input, (raw) => raw, (v) => v ?? '');
    return input;
  }
}
