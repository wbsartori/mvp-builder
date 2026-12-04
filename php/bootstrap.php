<?php

declare(strict_types=1);

use Builder\Http\ActionController;
use Builder\Http\Kernel;
use Builder\Http\Responder;
use Nyholm\Psr7\Factory\Psr17Factory;

require dirname(__DIR__) . '/vendor/autoload.php';

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax']);
}

$debug = getenv('APP_DEBUG') === '1';
$psr17 = new Psr17Factory();
$responder = new Responder($psr17, $psr17);

/*
 * Fábrica de controllers. Para controllers com outras dependências,
 * adicione um caso aqui (ou troque por um container PSR-11).
 */
$controllerFactory = static function (string $class) use ($responder, $debug) {
    if ($class === ActionController::class) {
        return new ActionController($responder, 'App\\Actions\\', $debug);
    }
    return new $class($responder);
};

return new Kernel(require dirname(__DIR__) . '/config/routes.php', $responder, $controllerFactory, $debug);
