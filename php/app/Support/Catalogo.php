<?php

declare(strict_types=1);

namespace App\Support;

/** Dados de exemplo. No seu sistema, troque por consultas ao banco. */
final class Catalogo
{
    public const CLIENTES = [
        1 => 'Padaria Pão Quente Ltda',
        2 => 'Mercado Bom Preço',
        3 => 'Oficina Mecânica Silva',
        4 => 'Clínica Sorriso',
    ];

    public const PRODUTOS = [
        10 => ['nome' => 'Consultoria (hora)', 'preco' => 180.00],
        11 => ['nome' => 'Licença do sistema (mensal)', 'preco' => 249.90],
        12 => ['nome' => 'Implantação', 'preco' => 1500.00],
        13 => ['nome' => 'Treinamento (turma)', 'preco' => 650.00],
    ];
}
