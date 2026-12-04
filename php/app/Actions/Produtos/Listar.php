<?php

declare(strict_types=1);

namespace App\Actions\Produtos;

use App\Support\Catalogo;
use Builder\Action;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class Listar extends Action
{
    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $options = [];
        foreach (Catalogo::PRODUTOS as $id => $produto) {
            // "meta" chega no hook afterStateUpdated do front (preenche o preço).
            $options[] = ['value' => $id, 'label' => $produto['nome'], 'meta' => ['preco' => $produto['preco']]];
        }
        return $this->ok($options);
    }
}
