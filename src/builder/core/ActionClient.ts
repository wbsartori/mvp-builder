export interface ActionResult<T = any> {
  ok: boolean;
  message?: string;
  data?: T;
  /** Erros por caminho do campo: { "itens.0.quantidade": "Obrigatório." } */
  errors?: Record<string, string>;
}

/**
 * Chama as ações PHP. O nome "Orcamento/Salvar" vira, no servidor,
 * a classe App\Actions\Orcamento\Salvar — nenhum arquivo PHP de rota é editado.
 */
export class ActionClient {
  private cache = new Map<string, Promise<ActionResult>>();

  constructor(
    private endpoint: string,
    private csrfToken?: string,
  ) {}

  async call<T = any>(action: string, payload: unknown = {}): Promise<ActionResult<T>> {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(this.csrfToken ? { 'X-CSRF-Token': this.csrfToken } : {}),
      },
      body: JSON.stringify({ action, payload }),
    });

    let body: ActionResult<T> | undefined;
    try {
      body = await response.json();
    } catch {
      /* resposta não-JSON (ex.: fatal error do PHP) */
    }
    if (!body) return { ok: false, message: `Resposta inválida do servidor (HTTP ${response.status}).` };
    return { ...body, ok: response.ok && body.ok !== false };
  }

  /** Igual a call(), mas reaproveita o resultado (útil para opções de select). */
  cached<T = any>(action: string, payload: unknown = {}): Promise<ActionResult<T>> {
    const key = `${action}:${JSON.stringify(payload)}`;
    if (!this.cache.has(key)) {
      const promise = this.call<T>(action, payload).then((result) => {
        if (!result.ok) this.cache.delete(key);
        return result;
      });
      promise.catch(() => this.cache.delete(key));
      this.cache.set(key, promise);
    }
    return this.cache.get(key)! as Promise<ActionResult<T>>;
  }
}
