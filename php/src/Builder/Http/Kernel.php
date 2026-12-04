<?php

declare(strict_types=1);

namespace Builder\Http;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Symfony\Component\Routing\Exception\MethodNotAllowedException;
use Symfony\Component\Routing\Exception\ResourceNotFoundException;
use Symfony\Component\Routing\Matcher\UrlMatcher;
use Symfony\Component\Routing\RequestContext;
use Symfony\Component\Routing\RouteCollection;

/**
 * Recebe um ServerRequest PSR-7, encontra a rota com o Symfony Routing,
 * chama o controller e devolve um Response PSR-7.
 *
 * Os parâmetros da rota viram atributos do request: $request->getAttribute('action').
 */
final class Kernel
{
    /** @var RouteCollection */
    private $routes;

    /** @var Responder */
    private $responder;

    /** @var callable(string): object  cria o controller a partir do nome da classe */
    private $controllerFactory;

    /** @var bool */
    private $debug;

    public function __construct(RouteCollection $routes, Responder $responder, callable $controllerFactory, bool $debug = false)
    {
        $this->routes = $routes;
        $this->responder = $responder;
        $this->controllerFactory = $controllerFactory;
        $this->debug = $debug;
    }

    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $basePath = self::basePath($request);
        $path = substr($request->getUri()->getPath(), strlen($basePath));
        $path = '/' . ltrim($path === false ? '' : $path, '/');

        $context = new RequestContext(
            $basePath,
            $request->getMethod(),
            $request->getUri()->getHost(),
            $request->getUri()->getScheme() ?: 'http'
        );

        try {
            $params = (new UrlMatcher($this->routes, $context))->match($path);
        } catch (ResourceNotFoundException $e) {
            return $this->responder->error('Rota não encontrada.', 404);
        } catch (MethodNotAllowedException $e) {
            return $this->responder->error('Método não permitido.', 405)
                ->withHeader('Allow', implode(', ', $e->getAllowedMethods()));
        }

        $request = $request->withAttribute('_basePath', $basePath);
        foreach ($params as $name => $value) {
            $request = $request->withAttribute($name, $value);
        }

        try {
            return $this->callController($params['_controller'] ?? null, $request);
        } catch (\Throwable $e) {
            error_log(sprintf('[kernel] %s in %s:%d', $e->getMessage(), $e->getFile(), $e->getLine()));
            return $this->responder->error($this->debug ? $e->getMessage() : 'Erro interno.', 500);
        }
    }

    /**
     * Aceita "Classe" (com __invoke) ou [Classe, 'metodo'].
     *
     * @param mixed $controller
     */
    private function callController($controller, ServerRequestInterface $request): ResponseInterface
    {
        if (is_string($controller)) {
            $controller = [$controller, '__invoke'];
        }
        if (!is_array($controller) || count($controller) !== 2) {
            throw new \LogicException('Rota sem _controller válido.');
        }

        [$class, $method] = $controller;
        $instance = ($this->controllerFactory)($class);
        $response = $instance->{$method}($request);

        if (!$response instanceof ResponseInterface) {
            throw new \LogicException(sprintf('%s::%s deve retornar ResponseInterface.', $class, $method));
        }
        return $response;
    }

    /** Suporta o app em subpasta (ex.: http://localhost/sistema/public/). */
    public static function basePath(ServerRequestInterface $request): string
    {
        $script = (string) ($request->getServerParams()['SCRIPT_NAME'] ?? '');
        $dir = rtrim(str_replace('\\', '/', dirname($script)), '/');
        $path = $request->getUri()->getPath();

        return $dir !== '' && strpos($path, $dir) === 0 ? $dir : '';
    }
}
