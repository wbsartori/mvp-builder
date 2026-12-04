/** Lançado quando um componente é colocado em um lugar não permitido do layout. */
export class LayoutError extends Error {
  override name = 'LayoutError';
}
