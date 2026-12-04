<?php

declare(strict_types=1);

require dirname(__DIR__) . '/php/bootstrap.php';

// Único endpoint de ações. Nunca precisa ser editado: crie classes em php/app/Actions.
(new Builder\Dispatcher(namespace: 'App\\Actions\\', debug: false))->handle();
