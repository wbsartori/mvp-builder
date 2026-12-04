<?php

declare(strict_types=1);

namespace Builder;

final class Request
{
    public function __construct(
        public readonly string $action,
        private readonly array $payload,
    ) {
    }

    public function all(): array
    {
        return $this->payload;
    }

    /** Lê por caminho com ponto: input('itens.0.preco'). */
    public function input(string $path, mixed $default = null): mixed
    {
        return Arr::get($this->payload, $path, $default);
    }
}
