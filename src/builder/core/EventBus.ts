type Handler = (payload: unknown) => void;

/** Eventos globais. Toda ação PHP bem-sucedida emite um evento com o próprio nome. */
export class EventBus {
  private handlers = new Map<string, Set<Handler>>();

  on(event: string, fn: Handler): () => void {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(fn);
    return () => {
      this.handlers.get(event)?.delete(fn);
    };
  }

  emit(event: string, payload?: unknown): void {
    for (const fn of [...(this.handlers.get(event) ?? [])]) fn(payload);
  }
}
