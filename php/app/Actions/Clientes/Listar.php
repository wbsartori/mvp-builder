<?php

declare(strict_types=1);

namespace App\Actions\Clientes;

use App\Support\Catalogo;
use Builder\Action;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/** Front: Select.make('cliente_id').optionsFrom('Clientes/Listar') */
final class Listar extends Action
{
    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $options = [];
        foreach (Catalogo::CLIENTES as $id => $nome) {
            $options[] = ['value' => $id, 'label' => $nome];
        }
        return $this->ok($options);
    }
}
