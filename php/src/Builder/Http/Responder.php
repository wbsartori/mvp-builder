<?php

declare(strict_types=1);

namespace Builder\Http;

use Psr\Http\Message\ResponseFactoryInterface;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\StreamFactoryInterface;

/**
 * Cria respostas PSR-7 no formato que o front do builder entende:
 * { ok: bool, message?: string, data?: any, errors?: { "campo": "mensagem" } }
 */
final class Responder
{
    /** @var ResponseFactoryInterface */
    private $responses;

    /** @var StreamFactoryInterface */
    private $streams;

    public function __construct(ResponseFactoryInterface $responses, StreamFactoryInterface $streams)
    {
        $this->responses = $responses;
        $this->streams = $streams;
    }

    /** @param mixed $data */
    public function ok($data = null, ?string $message = null): ResponseInterface
    {
        $body = ['ok' => true];
        if ($message !== null) {
            $body['message'] = $message;
        }
        if ($data !== null) {
            $body['data'] = $data;
        }
        return $this->json($body);
    }

    public function error(string $message, int $status = 400): ResponseInterface
    {
        return $this->json(['ok' => false, 'message' => $message], $status);
    }

    /** @param array<string,string> $errors caminho do campo => mensagem */
    public function invalid(array $errors, string $message = 'Verifique os campos destacados.'): ResponseInterface
    {
        return $this->json(['ok' => false, 'message' => $message, 'errors' => $errors], 422);
    }

    public function json(array $body, int $status = 200): ResponseInterface
    {
        $json = json_encode($body, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);

        return $this->responses->createResponse($status)
            ->withHeader('Content-Type', 'application/json; charset=utf-8')
            ->withBody($this->streams->createStream($json));
    }

    public function html(string $html, int $status = 200): ResponseInterface
    {
        return $this->responses->createResponse($status)
            ->withHeader('Content-Type', 'text/html; charset=utf-8')
            ->withBody($this->streams->createStream($html));
    }
}
