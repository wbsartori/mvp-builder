<?php

declare(strict_types=1);

namespace App\Actions\Orcamento;

use App\Support\Catalogo;
use App\Support\JsonStore;
use Builder\Action;
use Builder\ValidationException;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/** Front: Form.make('orcamento').action('Orcamento/Salvar') => POST /api/Orcamento/Salvar */
final class Salvar extends Action
{
    public function rules(): array
    {
        return [
            'cliente_id'          => 'required|integer',
            'email'               => 'email',
            'validade'            => 'required|date',
            'itens'               => 'required|array|min:1',
            'itens.*.produto_id'  => 'required|integer',
            'itens.*.quantidade'  => 'required|numeric|min:0.01',
            'itens.*.preco'       => 'required|numeric|min:0',
            'desconto'            => 'numeric|min:0|max:100',
            'forma_pagamento'     => 'required|in:pix,boleto,cartao',
            'parcelas'            => 'integer|min:1|max:12',
            'observacoes'         => 'string|max:1000',
        ];
    }

    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        // Regras de negócio que dependem do banco/contexto.
        $errors = [];
        $clienteId = (int) $this->input($request, 'cliente_id');
        if (!isset(Catalogo::CLIENTES[$clienteId])) {
            $errors['cliente_id'] = 'Cliente não encontrado.';
        }
        if ($this->input($request, 'validade') < date('Y-m-d')) {
            $errors['validade'] = 'A validade não pode ser anterior a hoje.';
        }
        $itensRecebidos = $this->input($request, 'itens', []);
        foreach ($itensRecebidos as $i => $item) {
            if (!isset(Catalogo::PRODUTOS[(int) $item['produto_id']])) {
                $errors["itens.{$i}.produto_id"] = 'Produto não encontrado.';
            }
        }
        if ($errors) {
            throw new ValidationException($errors);
        }

        // Totais SEMPRE recalculados no servidor; o que o front mostra é só prévia.
        $itens = array_map(static function (array $item): array {
            return [
                'produto_id' => (int) $item['produto_id'],
                'quantidade' => (float) $item['quantidade'],
                'preco'      => round((float) $item['preco'], 2),
                'total'      => round((float) $item['quantidade'] * (float) $item['preco'], 2),
            ];
        }, $itensRecebidos);

        $subtotal = array_sum(array_column($itens, 'total'));
        $desconto = (float) $this->input($request, 'desconto', 0);
        $formaPagamento = $this->input($request, 'forma_pagamento');

        $store = new JsonStore('orcamentos');
        $numero = sprintf('ORC-%s-%04d', date('Y'), count($store->all()) + 1);
        $registro = $store->insert([
            'numero'          => $numero,
            'cliente_id'      => $clienteId,
            'contato'         => (string) $this->input($request, 'contato', ''),
            'email'           => (string) $this->input($request, 'email', ''),
            'emissao'         => date('Y-m-d'),
            'validade'        => $this->input($request, 'validade'),
            'itens'           => $itens,
            'subtotal'        => round($subtotal, 2),
            'desconto'        => $desconto,
            'total'           => round($subtotal * (1 - $desconto / 100), 2),
            'forma_pagamento' => $formaPagamento,
            'parcelas'        => $formaPagamento === 'cartao' ? (int) $this->input($request, 'parcelas', 1) : 1,
            'observacoes'     => (string) $this->input($request, 'observacoes', ''),
        ]);

        return $this->ok(['id' => $registro['id'], 'numero' => $numero], "Orçamento {$numero} salvo.");
    }
}
