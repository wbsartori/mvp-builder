<?php

declare(strict_types=1);

namespace App\Controllers;

use Builder\Csrf;
use Builder\Http\Responder;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class HomeController
{
    /** @var Responder */
    private $responder;

    public function __construct(Responder $responder)
    {
        $this->responder = $responder;
    }

    public function index(ServerRequestInterface $request): ResponseInterface
    {
        return $this->responder->html(self::render('home', [
            'csrf' => Csrf::token(),
            'apiBase' => $request->getAttribute('_basePath', '') . '/api',
        ]));
    }

    private static function render(string $template, array $vars): string
    {
        $e = static function ($value): string {
            return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
        };
        extract($vars, EXTR_SKIP);
        ob_start();
        require dirname(__DIR__, 2) . "/templates/{$template}.php";
        return (string) ob_get_clean();
    }
}
