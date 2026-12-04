# MVP Builder

Builder de telas em **TypeScript** que renderiza componentes em **modais**, com
ações de backend em **PHP 7.4+**. As rotas usam o **Symfony Routing** e o
Request/Response segue o padrão **PSR-7**. A ideia é parecida com o Filament,
mas com design system próprio, trocável por classes CSS.

Requisitos: PHP 7.4 ou mais novo, Composer e Node.js.

```bash
composer install
npm install
npm run build        # checa os tipos e gera public/dist/app.js
npm run serve        # php -S localhost:8000 -t public public/index.php
```

No Apache, aponte o site (ou a subpasta) para `public/`. O `.htaccess` já envia
tudo para `index.php`, e a subpasta é detectada sozinha (ex.: `/sistema/public/api/...`).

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

## Rotas (Symfony Routing)

As rotas ficam em [`config/routes.php`](config/routes.php):

| Rota | Método | Controller |
|---|---|---|
| `/` | GET | `App\Controllers\HomeController::index` |
| `/api/{action}` | POST | `Builder\Http\ActionController` (todas as ações do builder) |

Para páginas, downloads ou webhooks do seu sistema, adicione rotas nesse arquivo.
O controller recebe um `ServerRequestInterface` e deve devolver um `ResponseInterface`.
Os parâmetros da rota chegam como atributos: `$request->getAttribute('id')`.

## Ações PHP automáticas

O nome da ação usado no front corresponde direto a uma classe PHP. Uma única rota
atende todas, então não há nada para editar a cada ação nova:

| No front | Requisição | Classe chamada |
|---|---|---|
| `Form.make().action('Orcamento/Salvar')` | `POST /api/Orcamento/Salvar` | `App\Actions\Orcamento\Salvar` |
| `Select.make().optionsFrom('Clientes/Listar')` | `POST /api/Clientes/Listar` | `App\Actions\Clientes\Listar` |
| `Table.make().dataFrom('Orcamento/Listar')` | `POST /api/Orcamento/Listar` | `App\Actions\Orcamento\Listar` |
| `Action.make().call('Orcamento/Aprovar')` | `POST /api/Orcamento/Aprovar` | `App\Actions\Orcamento\Aprovar` |

Para criar uma ação nova, basta criar o arquivo. Ela recebe e devolve PSR-7:

```php
<?php

namespace App\Actions\Orcamento;

use Builder\Action;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class Aprovar extends Action
{
    public function rules(): array
    {
        return ['id' => 'required|integer'];
    }

    public function authorize(ServerRequestInterface $request): bool
    {
        return true; // checar permissão do usuário aqui
    }

    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $id = (int) $this->input($request, 'id'); // lê de $request->getParsedBody()

        return $this->ok(['id' => $id], 'Aprovado.'); // ResponseInterface JSON
    }
}
```

Dentro da ação estão disponíveis `$this->input()`, `$this->ok()` e `$this->error()`.
Para mais controle, use `$this->responder` ou monte o `ResponseInterface` diretamente.

O fluxo de uma chamada:

1. O front faz `POST /api/Orcamento/Salvar` com os dados em JSON e o cabeçalho `X-CSRF-Token`.
2. `public/index.php` cria o `ServerRequest` PSR-7 (nyholm/psr7-server), o `Kernel` encontra a rota com o Symfony Routing e chama o `ActionController`.
3. O `ActionController` resolve a classe. Só nomes no formato `Pasta/Classe` são aceitos (a rota já exige isso), e a classe precisa estar em `App\Actions` e estender `Builder\Action`. O JSON decodificado vai para `getParsedBody()`.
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
src/builder/          pacote TypeScript (core, components, fields, runtime)
src/app/              telas do sistema (orcamento.ts) + main.ts
config/routes.php     rotas Symfony
php/bootstrap.php     autoload, sessão, fábrica PSR-17 e Kernel
php/src/Builder/      Action, Validator, Csrf e Http/ (Kernel, ActionController, Responder, SapiEmitter)
php/app/Actions/      suas ações (uma classe por ação)
php/app/Controllers/  controllers de rotas próprias
php/templates/        templates PHP das páginas
public/               index.php (front controller), .htaccess, assets
```
