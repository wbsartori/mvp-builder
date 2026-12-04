<?php

declare(strict_types=1);

namespace Builder;

use Builder\Http\Responder;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * Toda ação de backend estende esta classe.
 *
 * O nome usado no front ("Orcamento/Salvar") é convertido no nome da classe
 * (App\Actions\Orcamento\Salvar). Basta criar o arquivo.
 *
 * Recebe um ServerRequestInterface (PSR-7) com o JSON já em getParsedBody()
 * e devolve um ResponseInterface (PSR-7).
 */
abstract class Action
{
    /** @var Responder */
    protected $responder;

    public function __construct(Responder $responder)
    {
        $this->responder = $responder;
    }

    /** Regras no formato "campo" => "required|numeric|min:0". Aceita curinga: "itens.*.preco". */
    public function rules(): array
    {
        return [];
    }

    /** Retorne false para bloquear (HTTP 403). Ex.: checar permissão do usuário logado. */
    public function authorize(ServerRequestInterface $request): bool
    {
        return true;
    }

    abstract public function handle(ServerRequestInterface $request): ResponseInterface;

    /**
     * Lê um valor do corpo JSON por caminho com ponto: input($request, 'itens.0.preco').
     *
     * @param mixed $default
     * @return mixed
     */
    protected function input(ServerRequestInterface $request, string $path, $default = null)
    {
        $body = $request->getParsedBody();
        return Arr::get(is_array($body) ? $body : [], $path, $default);
    }

    /** @param mixed $data */
    protected function ok($data = null, ?string $message = null): ResponseInterface
    {
        return $this->responder->ok($data, $message);
    }

    protected function error(string $message, int $status = 400): ResponseInterface
    {
        return $this->responder->error($message, $status);
    }
}
