<?php

declare(strict_types=1);

namespace Builder;

final class Response
{
    private function __construct(
        public readonly int $status,
        private readonly array $body,
    ) {
    }

    public static function ok(mixed $data = null, ?string $message = null): self
    {
        return new self(200, array_filter(['ok' => true, 'message' => $message, 'data' => $data], static fn ($v) => $v !== null));
    }

    public static function error(string $message, int $status = 400): self
    {
        return new self($status, ['ok' => false, 'message' => $message]);
    }

    /** @param array<string,string> $errors caminho do campo => mensagem */
    public static function invalid(array $errors, string $message = 'Verifique os campos destacados.'): self
    {
        return new self(422, ['ok' => false, 'message' => $message, 'errors' => $errors]);
    }

    public function send(): void
    {
        http_response_code($this->status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($this->body, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    }
}
