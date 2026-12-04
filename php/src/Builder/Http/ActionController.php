<?php

declare(strict_types=1);

namespace Builder\Http;

use Builder\Action;
use Builder\Csrf;
use Builder\ValidationException;
use Builder\Validator;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * Controller da rota POST /api/{action}.
 *
 * "Orcamento/Salvar" => App\Actions\Orcamento\Salvar. Nenhuma rota nova é
 * necessária por ação: basta criar a classe.
 *
 * Segurança: o nome passa por regex (na rota e aqui) e a classe precisa estar
 * no namespace configurado E estender Builder\Action.
 */
final class ActionController
{
    public const NAME_PATTERN = '[A-Z][A-Za-z0-9]*(?:/[A-Z][A-Za-z0-9]*)*';

    /** @var Responder */
    private $responder;

    /** @var string */
    private $namespace;

    /** @var bool */
    private $debug;

    public function __construct(Responder $responder, string $namespace = 'App\\Actions\\', bool $debug = false)
    {
        $this->responder = $responder;
        $this->namespace = $namespace;
        $this->debug = $debug;
    }

    public function __invoke(ServerRequestInterface $request): ResponseInterface
    {
        if (!Csrf::check($request->getHeaderLine('X-CSRF-Token'))) {
            return $this->responder->error('Sessão expirada. Recarregue a página.', 419);
        }

        $name = (string) $request->getAttribute('action', '');
        if (!preg_match('#^' . self::NAME_PATTERN . '$#', $name)) {
            return $this->responder->error('Ação inválida.', 400);
        }

        $class = $this->namespace . str_replace('/', '\\', $name);
        if (!class_exists($class) || !is_subclass_of($class, Action::class)) {
            return $this->responder->error('Ação não encontrada: ' . $name, 404);
        }

        try {
            $payload = $this->decodeJson($request);
        } catch (\JsonException $e) {
            return $this->responder->error('JSON inválido.', 400);
        }

        // O payload decodificado fica disponível como parsedBody (padrão PSR-7).
        $request = $request->withParsedBody($payload);

        /** @var Action $action */
        $action = new $class($this->responder);

        try {
            if (!$action->authorize($request)) {
                return $this->responder->error('Você não tem permissão para esta ação.', 403);
            }
            $errors = Validator::validate($payload, $action->rules());
            if ($errors) {
                return $this->responder->invalid($errors);
            }
            return $action->handle($request);
        } catch (ValidationException $e) {
            return $this->responder->invalid($e->getErrors());
        } catch (\Throwable $e) {
            error_log(sprintf('[action %s] %s in %s:%d', $name, $e->getMessage(), $e->getFile(), $e->getLine()));
            return $this->responder->error($this->debug ? $e->getMessage() : 'Erro interno ao executar a ação.', 500);
        }
    }

    /** @throws \JsonException */
    private function decodeJson(ServerRequestInterface $request): array
    {
        $raw = (string) $request->getBody();
        if (trim($raw) === '') {
            return [];
        }
        $data = json_decode($raw, true, 64, JSON_THROW_ON_ERROR);
        return is_array($data) ? $data : [];
    }
}
