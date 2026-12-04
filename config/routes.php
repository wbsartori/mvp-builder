<?php

declare(strict_types=1);

use App\Controllers\HomeController;
use Builder\Http\ActionController;
use Symfony\Component\Routing\Route;
use Symfony\Component\Routing\RouteCollection;

/*
 * Rotas da aplicação (Symfony Routing).
 *
 * A rota "builder_action" atende TODAS as ações do builder:
 *   POST /api/Orcamento/Salvar  =>  App\Actions\Orcamento\Salvar
 * Para uma ação nova, crie a classe; não é preciso mexer aqui.
 *
 * Adicione abaixo as rotas próprias do sistema (páginas, downloads, webhooks...).
 */
$routes = new RouteCollection();

$routes->add('home', new Route(
    '/',
    ['_controller' => [HomeController::class, 'index']],
    [],
    [],
    '',
    [],
    ['GET']
));

$routes->add('builder_action', new Route(
    '/api/{action}',
    ['_controller' => ActionController::class],
    ['action' => ActionController::NAME_PATTERN],
    [],
    '',
    [],
    ['POST']
));

return $routes;
