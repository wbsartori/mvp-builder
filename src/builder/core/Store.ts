export type State = Record<string, any>;
type Listener = (path: string) => void;

/** Estado do formulário com acesso por caminho: "itens.0.quantidade". */
export class Store {
  private data: State;
  private listeners = new Set<Listener>();

  constructor(initial: State = {}) {
    this.data = structuredClone(initial);
  }

  all(): State {
    return this.data;
  }

  get<T = any>(path?: string): T {
    if (!path) return this.data as T;
    return path.split('.').reduce<any>((obj, key) => (obj == null ? undefined : obj[key]), this.data);
  }

  set(path: string, value: unknown): void {
    const keys = path.split('.');
    let obj: any = this.data;
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (obj[key] == null || typeof obj[key] !== 'object') {
        obj[key] = /^\d+$/.test(keys[i + 1]) ? [] : {};
      }
      obj = obj[key];
    }
    obj[keys[keys.length - 1]] = value;
    this.emit(path);
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(path: string): void {
    for (const fn of [...this.listeners]) fn(path);
  }
}
