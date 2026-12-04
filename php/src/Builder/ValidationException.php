<?php

declare(strict_types=1);

namespace Builder;

/** Lance de dentro de handle() para devolver erros de campo (HTTP 422). */
final class ValidationException extends \RuntimeException
{
    /** @param array<string,string> $errors */
    public function __construct(public readonly array $errors)
    {
        parent::__construct('Dados inválidos.');
    }
}
