<?php

declare(strict_types=1);

namespace App\Actions\Orcamento;

use App\Support\Catalogo;
use App\Support\JsonStore;
use Builder\Action;
use Builder\Request;
use Builder\Response;

/** Front: Table::make()->dataFrom('Orcamento/Listar') */
final class Listar extends Action
{
    public function handle(Request $request): Response
    {
        $rows = array_map(static fn (array $o) => [
            'numero'   => $o['numero'],
            'cliente'  => Catalogo::CLIENTES[$o['cliente_id']] ?? '—',
            'emissao'  => $o['emissao'],
            'validade' => $o['validade'],
            'itens'    => count($o['itens']),
            'total'    => $o['total'],
        ], array_reverse((new JsonStore('orcamentos'))->all()));

        return Response::ok($rows);
    }
}
