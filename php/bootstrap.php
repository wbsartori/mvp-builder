<?php

declare(strict_types=1);

/*
 * Autoload PSR-4 mínimo (sem Composer). Se usar Composer, troque por
 * require 'vendor/autoload.php' — o composer.json já declara os mesmos namespaces.
 */
spl_autoload_register(static function (string $class): void {
    $map = [
        'Builder\\' => __DIR__ . '/src/Builder/',
        'App\\'     => __DIR__ . '/app/',
    ];
    foreach ($map as $prefix => $dir) {
        if (str_starts_with($class, $prefix)) {
            $file = $dir . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
            if (is_file($file)) {
                require $file;
            }
            return;
        }
    }
});

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax']);
}
