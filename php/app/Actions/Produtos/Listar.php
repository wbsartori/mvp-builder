<?php

declare(strict_types=1);

namespace App\Actions\Produtos;

use App\Support\Catalogo;
use Builder\Action;
use Builder\Request;
use Builder\Response;

final class Listar extends Action
{
    public function handle(Request $request): Response
    {
        $options = [];
        foreach (Catalogo::PRODUTOS as $id => $produto) {
            // "meta" chega no hook afterStateUpdated do front (preenche o preço).
            $options[] = ['value' => $id, 'label' => $produto['nome'], 'meta' => ['preco' => $produto['preco']]];
        }
        return Response::ok($options);
    }
}
