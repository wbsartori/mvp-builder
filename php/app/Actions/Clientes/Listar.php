<?php

declare(strict_types=1);

namespace App\Actions\Clientes;

use App\Support\Catalogo;
use Builder\Action;
use Builder\Request;
use Builder\Response;

/** Front: Select::make('cliente_id')->optionsFrom('Clientes/Listar') */
final class Listar extends Action
{
    public function handle(Request $request): Response
    {
        $options = [];
        foreach (Catalogo::CLIENTES as $id => $nome) {
            $options[] = ['value' => $id, 'label' => $nome];
        }
        return Response::ok($options);
    }
}
