<?php

declare(strict_types=1);

namespace Builder\Http;

use Psr\Http\Message\ResponseInterface;

/** Envia um Response PSR-7 para o navegador (status, headers e corpo). */
final class SapiEmitter
{
    public function emit(ResponseInterface $response): void
    {
        if (!headers_sent()) {
            http_response_code($response->getStatusCode());
            foreach ($response->getHeaders() as $name => $values) {
                foreach ($values as $i => $value) {
                    header(sprintf('%s: %s', $name, $value), $i === 0);
                }
            }
        }

        $body = $response->getBody();
        if ($body->isSeekable()) {
            $body->rewind();
        }
        while (!$body->eof()) {
            echo $body->read(8192);
        }
    }
}
