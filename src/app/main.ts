import { Builder } from '../builder';
import { layoutInvalido, listaOrcamentos, novoOrcamento } from './orcamento';

Builder.configure({
  endpoint: document.querySelector<HTMLMetaElement>('meta[name="api-base"]')?.content ?? 'api',
  csrfToken: document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content,
  // Exemplo de troca de design system por classes:
  // theme: { button: { primary: 'btn btn-primary' }, field: { input: 'form-control' } },
});

const screens: Record<string, () => import('../builder').Modal> = {
  'novo-orcamento': novoOrcamento,
  'lista-orcamentos': listaOrcamentos,
  'layout-invalido': layoutInvalido,
};

document.addEventListener('click', (event) => {
  const trigger = (event.target as HTMLElement).closest<HTMLElement>('[data-open]');
  const factory = trigger && screens[trigger.dataset.open!];
  if (factory) Builder.open(factory());
});
