<?php /** @var callable $e @var string $csrf @var string $apiBase */ ?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="<?= $e($csrf) ?>">
    <meta name="api-base" content="<?= $e($apiBase) ?>">
    <title>MVP Builder — Orçamentos</title>
    <link rel="stylesheet" href="assets/builder.css">
</head>
<body class="ui-page">
    <main class="ui-shell">
        <p class="ui-eyebrow">Protótipo · MVP Builder</p>
        <h1>Orçamentos</h1>
        <p class="ui-lead">
            As telas são montadas em TypeScript dentro de modais com layout fixo
            (header, content e footer). Cada ação chama <code>POST /api/Pasta/Classe</code>,
            que o Symfony Routing direciona para a classe em <code>php/app/Actions</code>.
        </p>
        <div class="ui-row">
            <button type="button" class="ui-btn ui-btn--primary" data-open="novo-orcamento">Novo orçamento</button>
            <button type="button" class="ui-btn ui-btn--secondary" data-open="lista-orcamentos">Ver orçamentos</button>
            <button type="button" class="ui-btn ui-btn--ghost" data-open="layout-invalido">Testar layout inválido</button>
        </div>
    </main>
    <script type="module" src="dist/app.js"></script>
</body>
</html>
