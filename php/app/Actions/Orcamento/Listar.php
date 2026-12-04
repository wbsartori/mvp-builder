<?php

declare(strict_types=1);

namespace App\Actions\Orcamento;

use App\Support\Catalogo;
use App\Support\JsonStore;
use Builder\Action;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/** Front: Table.make().dataFrom('Orcamento/Listar') */
final class Listar extends Action
{
    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $rows = array_map(static function (array $o): array {
            return [
                'numero'   => $o['numero'],
                'cliente'  => Catalogo::CLIENTES[$o['cliente_id']] ?? '—',
                'emissao'  => $o['emissao'],
                'validade' => $o['validade'],
                'itens'    => count($o['itens']),
                'total'    => $o['total'],
            ];
        }, array_reverse((new JsonStore('orcamentos'))->all()));

        return $this->ok($rows);
    }
}
