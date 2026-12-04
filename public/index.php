<?php

declare(strict_types=1);

use Builder\Http\Kernel;
use Builder\Http\SapiEmitter;
use Nyholm\Psr7\Factory\Psr17Factory;
use Nyholm\Psr7Server\ServerRequestCreator;

// Servidor embutido do PHP (php -S): entrega arquivos estáticos diretamente.
if (PHP_SAPI === 'cli-server' && is_file(__DIR__ . parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH))) {
    return false;
}

/** @var Kernel $kernel */
$kernel = require dirname(__DIR__) . '/php/bootstrap.php';

$psr17 = new Psr17Factory();
$request = (new ServerRequestCreator($psr17, $psr17, $psr17, $psr17))->fromGlobals();

(new SapiEmitter())->emit($kernel->handle($request));
