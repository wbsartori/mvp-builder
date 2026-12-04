/**
 * Agrupa "desfazedores" (unsubscribe de listeners, timers...) para que, ao
 * fechar um modal ou re-renderizar linhas de um Repeater, nada fique vazando.
 */
export class Scope {
  private cleanups: (() => void)[] = [];
  private children = new Set<Scope>();
  private parent?: Scope;

  add(fn: () => void): void {
    this.cleanups.push(fn);
  }

  child(): Scope {
    const scope = new Scope();
    scope.parent = this;
    this.children.add(scope);
    return scope;
  }

  dispose(): void {
    for (const child of [...this.children]) child.dispose();
    for (const fn of this.cleanups.splice(0)) fn();
    this.parent?.children.delete(this);
  }
}
