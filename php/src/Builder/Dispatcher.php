<?php

declare(strict_types=1);

namespace Builder;

/**
 * Endpoint único. Recebe {"action": "Orcamento/Salvar", "payload": {...}},
 * resolve a classe App\Actions\Orcamento\Salvar, valida e executa.
 *
 * Segurança: o nome é restrito por regex e a classe precisa estar no
 * namespace configurado E estender Builder\Action — nada fora disso é executável.
 */
final class Dispatcher
{
    private const NAME_PATTERN = '#^[A-Z][A-Za-z0-9]*(/[A-Z][A-Za-z0-9]*)*$#';

    public function __construct(
        private readonly string $namespace = 'App\\Actions\\',
        private readonly bool $debug = false,
    ) {
    }

    public function handle(): void
    {
        $this->dispatch()->send();
    }

    private function dispatch(): Response
    {
        if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
            return Response::error('Método não permitido.', 405);
        }
        if (!Csrf::check($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
            return Response::error('Sessão expirada. Recarregue a página.', 419);
        }

        try {
            $body = json_decode((string) file_get_contents('php://input'), true, 64, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            return Response::error('JSON inválido.', 400);
        }

        $name = is_array($body) ? ($body['action'] ?? null) : null;
        $payload = is_array($body) && is_array($body['payload'] ?? null) ? $body['payload'] : [];
        if (!is_string($name) || !preg_match(self::NAME_PATTERN, $name)) {
            return Response::error('Ação inválida.', 400);
        }

        $class = $this->namespace . str_replace('/', '\\', $name);
        if (!class_exists($class) || !is_subclass_of($class, Action::class)) {
            return Response::error("Ação não encontrada: {$name}", 404);
        }

        /** @var Action $action */
        $action = new $class();
        $request = new Request($name, $payload);

        try {
            if (!$action->authorize($request)) {
                return Response::error('Você não tem permissão para esta ação.', 403);
            }
            $errors = Validator::validate($payload, $action->rules());
            if ($errors) {
                return Response::invalid($errors);
            }
            return $action->handle($request);
        } catch (ValidationException $e) {
            return Response::invalid($e->errors);
        } catch (\Throwable $e) {
            error_log(sprintf('[builder] %s: %s in %s:%d', $name, $e->getMessage(), $e->getFile(), $e->getLine()));
            return Response::error($this->debug ? $e->getMessage() : 'Erro interno ao executar a ação.', 500);
        }
    }
}
