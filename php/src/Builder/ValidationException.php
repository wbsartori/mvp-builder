<?php

declare(strict_types=1);

namespace Builder;

/** Lance de dentro de handle() para devolver erros de campo (HTTP 422). */
final class ValidationException extends \RuntimeException
{
    /** @var array<string,string> */
    private $errors;

    /** @param array<string,string> $errors */
    public function __construct(array $errors)
    {
        parent::__construct('Dados inválidos.');
        $this->errors = $errors;
    }

    /** @return array<string,string> */
    public function getErrors(): array
    {
        return $this->errors;
    }
}
