# MVP Builder

Builder de telas em **TypeScript** que renderiza componentes em **modais**, com
ações de backend em **PHP puro**. A ideia é parecida com o Filament, mas com
design system próprio, trocável por classes CSS.

```bash
npm install
npm run build        # checa os tipos e gera public/dist/app.js
npm run serve        # php -S localhost:8000 -t public
```

## Layout padrão

Todo modal tem três regiões fixas: **header**, **content** e **footer**. Cada
componente declara onde pode ficar, e o builder valida isso antes de abrir o modal:

| Componente | header | content | footer | Observação |
|---|:-:|:-:|:-:|---|
| `Action` (botão) | ✔ | ✔ | ✔ | |
| `Text` | ✔ | ✔ | ✔ | |
| `Form`, `Section`, `Tabs`, `Table` | | ✔ | | |
| Campos (`TextInput`, `Select`…) | | ✔ | | precisam estar dentro de um `Form` |

Um layout inválido gera `LayoutError` com o caminho do componente:
`Table não pode ficar no "footer" do modal (permitido: content). Caminho: footer › Table`.

Para mudar essa regra num componente seu, estenda a classe e sobrescreva `allowedSlots`.

## Exemplo

```ts
Modal.make('novo-orcamento')
  .title('Novo orçamento')
  .content([
    Form.make('orcamento').action('Orcamento/Salvar').schema([
      Section.make('Cliente').columns(2).schema([
        Select.make('cliente_id').optionsFrom('Clientes/Listar').required(),
        DateInput.make('validade').default(() => today(15)).required(),
      ]),
    ]),
  ])
  .footer([
    Action.make('cancelar').label('Cancelar').close(),
    Action.make('salvar').label('Salvar').color('primary').submit('orcamento'),
  ]);
```

O exemplo completo de orçamento está em [`src/app/orcamento.ts`](src/app/orcamento.ts).

## Ações PHP automáticas

O nome da ação usado no front corresponde direto a uma classe PHP. Não há rota nem
`switch` para editar:

| No front | Classe chamada |
|---|---|
| `Form.make().action('Orcamento/Salvar')` | `App\Actions\Orcamento\Salvar` |
| `Select.make().optionsFrom('Clientes/Listar')` | `App\Actions\Clientes\Listar` |
| `Table.make().dataFrom('Orcamento/Listar')` | `App\Actions\Orcamento\Listar` |
| `Action.make().call('Orcamento/Aprovar')` | `App\Actions\Orcamento\Aprovar` |

Para criar uma ação nova, basta criar o arquivo:

```php
namespace App\Actions\Orcamento;

final class Aprovar extends \Builder\Action
{
    public function rules(): array { return ['id' => 'required|integer']; }

    public function authorize(\Builder\Request $r): bool { return true; /* permissão */ }

    public function handle(\Builder\Request $r): \Builder\Response
    {
        return \Builder\Response::ok(['id' => $r->input('id')], 'Aprovado.');
    }
}
```

O fluxo de uma chamada:

1. O front faz `POST action.php` com `{action, payload}` e o cabeçalho `X-CSRF-Token`.
2. O `Dispatcher` resolve a classe. Só nomes no formato `Pasta/Classe` são aceitos, e a classe precisa estar em `App\Actions` e estender `Builder\Action`.
3. Executa `authorize()` e depois `rules()`. Se a validação falhar, responde `422` com os erros por campo (inclusive `itens.0.preco`), e o front marca o campo certo, mesmo que esteja numa aba fechada.
4. Executa `handle()`. Se der certo, o front mostra um toast e emite um evento com o nome da ação. Tabelas que usam `refreshOn('Orcamento/Salvar')` recarregam sozinhas.

Para devolver erros de regra de negócio de dentro de `handle()`, use
`throw new ValidationException(['campo' => 'msg'])`.

## Customização

- **Por componente:** `.class('minha-classe')` e `.span(2)` ou `.span('full')`.
- **Design system inteiro:** cada parte de cada componente usa uma chave de
  `src/builder/core/Theme.ts`. Para trocar as classes:
  ```ts
  Builder.configure({ theme: { button: { primary: 'btn btn-primary' }, field: { input: 'form-control' } } });
  ```
  Também dá para trocar só em um modal, com `Modal.make(...).theme({...})`. O CSS padrão está em
  `public/assets/builder.css` e usa variáveis (`--ui-primary`, `--ui-radius`…).
- **Componentes novos:** estenda `Component` (ou `Field`) e implemente `render(ctx)`.

## Estrutura

```
src/builder/        pacote (core, components, fields, runtime)
src/app/            telas do sistema (orcamento.ts) + main.ts
php/src/Builder/    Dispatcher, Action, Request, Response, Validator, Csrf
php/app/Actions/    suas ações (uma classe por ação)
public/             index.php, action.php (endpoint único), assets
```
