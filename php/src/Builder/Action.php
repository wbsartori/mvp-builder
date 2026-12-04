<?php

declare(strict_types=1);

namespace Builder;

/**
 * Toda ação de backend estende esta classe.
 *
 * O nome usado no front ("Orcamento/Salvar") é convertido no nome da classe
 * (App\Actions\Orcamento\Salvar). Basta criar o arquivo: não há rota para editar.
 */
abstract class Action
{
    /** Regras no formato "campo" => "required|numeric|min:0". Aceita curinga: "itens.*.preco". */
    public function rules(): array
    {
        return [];
    }

    /** Retorne false para bloquear (HTTP 403). Ex.: checar permissão do usuário logado. */
    public function authorize(Request $request): bool
    {
        return true;
    }

    abstract public function handle(Request $request): Response;
}
