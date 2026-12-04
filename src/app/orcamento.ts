import {
  Action, Column, Computed, DateInput, Form, Modal, NumberInput, Repeater, Section,
  Select, Tab, Table, Tabs, Text, Textarea, TextInput, today, type State,
} from '../builder';

const totalLinha = (row?: State) => (Number(row?.quantidade) || 0) * (Number(row?.preco) || 0);
const subtotal = (s: State) => ((s.itens ?? []) as State[]).reduce((acc, row) => acc + totalLinha(row), 0);
const total = (s: State) => subtotal(s) * (1 - Math.min(Number(s.desconto) || 0, 100) / 100);

/** Modal de cadastro de orçamento. Salvar => PHP App\Actions\Orcamento\Salvar */
export function novoOrcamento(): Modal {
  return Modal.make('novo-orcamento')
    .title('Novo orçamento')
    .description('Preencha cliente, itens e condições de pagamento.')
    .size('xl')
    .header([Text.make('Rascunho').variant('badge')])
    .content([
      Form.make('orcamento')
        .action('Orcamento/Salvar')
        .schema([
          Tabs.make().tabs([
            Tab.make('Cliente').schema([
              Section.make('Dados do cliente').columns(2).schema([
                Select.make('cliente_id').label('Cliente').optionsFrom('Clientes/Listar').required().span('full'),
                TextInput.make('contato').label('A/C (contato)').placeholder('Nome de quem recebe'),
                TextInput.make('email').label('E-mail para envio').email(),
                DateInput.make('validade').label('Válido até').default(() => today(15)).minDate(() => today()).required(),
              ]),
            ]),

            Tab.make('Itens').schema([
              Repeater.make('itens')
                .label('Itens do orçamento')
                .minItems(1)
                .addActionLabel('Adicionar item')
                .schema([
                  Select.make('produto_id')
                    .label('Produto')
                    .optionsFrom('Produtos/Listar')
                    .required()
                    // Preenche o preço ao escolher o produto (vem no "meta" da opção).
                    .afterStateUpdated((_, { set, option }) => set('preco', option?.meta?.preco ?? null)),
                  NumberInput.make('quantidade').label('Qtd.').default(1).min(0.01).required(),
                  NumberInput.make('preco').label('Preço unit.').prefix('R$').min(0).step(0.01).required(),
                  Computed.make('total').label('Total').state((_, row) => totalLinha(row)).money(),
                ]),
              Section.make('Totais').columns(3).schema([
                Computed.make('subtotal').label('Subtotal').state(subtotal).money(),
                NumberInput.make('desconto').label('Desconto').suffix('%').default(0).min(0).max(100),
                Computed.make('total').label('Total do orçamento').state(total).money().class('is-emphasis'),
              ]),
            ]),

            Tab.make('Pagamento').schema([
              Section.make('Condições').columns(2).schema([
                Select.make('forma_pagamento')
                  .label('Forma de pagamento')
                  .options({ pix: 'PIX', boleto: 'Boleto', cartao: 'Cartão de crédito' })
                  .default('pix')
                  .required(),
                NumberInput.make('parcelas')
                  .label('Parcelas')
                  .integer()
                  .default(1)
                  .min(1)
                  .max(12)
                  .visibleWhen((s) => s.forma_pagamento === 'cartao'),
                Textarea.make('observacoes').label('Observações').rows(3).span('full'),
              ]),
            ]),
          ]),
        ]),
    ])
    .footer([
      Text.make('* campos obrigatórios').muted().class('ui-push-right'),
      Action.make('cancelar').label('Cancelar').close(),
      Action.make('salvar').label('Salvar orçamento').color('primary').submit('orcamento'),
    ]);
}

/** Lista de orçamentos. Atualiza sozinha quando Orcamento/Salvar é executado. */
export function listaOrcamentos(): Modal {
  return Modal.make('lista-orcamentos')
    .title('Orçamentos')
    .size('lg')
    .header([Action.make('novo').label('+ Novo orçamento').color('primary').open(novoOrcamento)])
    .content([
      Table.make('Orçamentos salvos')
        .dataFrom('Orcamento/Listar')
        .refreshOn('Orcamento/Salvar')
        .emptyState('Nenhum orçamento salvo ainda.')
        .columns([
          Column.make('numero').label('Nº'),
          Column.make('cliente').label('Cliente'),
          Column.make('emissao').label('Emissão').date(),
          Column.make('validade').label('Validade').date(),
          Column.make('itens').label('Itens').alignRight(),
          Column.make('total').label('Total').money(),
        ]),
    ])
    .footer([Action.make('fechar').label('Fechar').close()]);
}

/** Exemplo proposital de layout inválido: Table não pode ficar no footer. */
export function layoutInvalido(): Modal {
  return Modal.make('invalido')
    .title('Layout inválido')
    .footer([Table.make().columns([Column.make('x')])]);
}
