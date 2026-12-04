export interface ActionResult<T = any> {
  ok: boolean;
  message?: string;
  data?: T;
  /** Erros por caminho do campo: { "itens.0.quantidade": "Obrigatório." } */
  errors?: Record<string, string>;
}

/**
 * Chama as ações PHP: call('Orcamento/Salvar', dados) => POST {endpoint}/Orcamento/Salvar
 * com o JSON no corpo. No servidor, a rota Symfony "builder_action" resolve a
 * classe App\Actions\Orcamento\Salvar — nenhuma rota é editada por ação.
 */
export class ActionClient {
  private cache = new Map<string, Promise<ActionResult>>();

  private endpoint: string;

  constructor(
    endpoint: string,
    private csrfToken?: string,
  ) {
    this.endpoint = endpoint.replace(/\/+$/, '');
  }

  async call<T = any>(action: string, payload: unknown = {}): Promise<ActionResult<T>> {
    if (!/^[A-Z][A-Za-z0-9]*(\/[A-Z][A-Za-z0-9]*)*$/.test(action)) {
      throw new Error(`Nome de ação inválido: "${action}" (use Pasta/Classe).`);
    }
    const response = await fetch(`${this.endpoint}/${action}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(this.csrfToken ? { 'X-CSRF-Token': this.csrfToken } : {}),
      },
      body: JSON.stringify(payload),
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
