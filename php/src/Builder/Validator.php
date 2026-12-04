<?php

declare(strict_types=1);

namespace Builder;

/**
 * Validador simples. Regras: required, string, numeric, integer, array, date,
 * email, min:n, max:n, in:a,b,c. Campos vazios sem "required" pulam as demais regras.
 */
final class Validator
{
    /** @return array<string,string> erros por caminho */
    public static function validate(array $data, array $rules): array
    {
        $errors = [];
        foreach ($rules as $field => $ruleSet) {
            $ruleList = is_array($ruleSet) ? $ruleSet : explode('|', $ruleSet);
            foreach (self::expand($data, explode('.', $field)) as $path) {
                $value = Arr::get($data, $path);
                foreach ($ruleList as $rule) {
                    [$name, $param] = array_pad(explode(':', $rule, 2), 2, null);
                    if ($name !== 'required' && self::isEmpty($value)) {
                        break;
                    }
                    $message = self::check($name, $param, $value);
                    if ($message !== null) {
                        $errors[$path] = $message;
                        break;
                    }
                }
            }
        }
        return $errors;
    }

    /** Expande "itens.*.preco" em "itens.0.preco", "itens.1.preco"... */
    private static function expand(array $data, array $segments, string $prefix = ''): array
    {
        $index = array_search('*', $segments, true);
        if ($index === false) {
            return [$prefix . implode('.', $segments)];
        }
        $head = implode('.', array_slice($segments, 0, $index));
        $base = $prefix . $head;
        $list = $head === '' ? $data : Arr::get($data, $base);
        if (!is_array($list)) {
            return [];
        }
        $paths = [];
        foreach (array_keys($list) as $key) {
            $paths = [...$paths, ...self::expand($data, array_slice($segments, $index + 1), ($base === '' ? '' : $base . '.') . $key . '.')];
        }
        return $paths;
    }

    private static function isEmpty(mixed $value): bool
    {
        return $value === null || $value === '' || $value === [];
    }

    private static function check(string $rule, ?string $param, mixed $value): ?string
    {
        $size = static fn (mixed $v): float => match (true) {
            is_array($v) => count($v),
            is_numeric($v) => (float) $v,
            default => mb_strlen((string) $v),
        };

        return match ($rule) {
            'required' => self::isEmpty($value) ? 'Campo obrigatório.' : null,
            'string'   => is_string($value) ? null : 'Deve ser um texto.',
            'numeric'  => is_numeric($value) ? null : 'Deve ser um número.',
            'integer'  => filter_var($value, FILTER_VALIDATE_INT) !== false ? null : 'Deve ser um número inteiro.',
            'array'    => is_array($value) ? null : 'Formato inválido.',
            'email'    => filter_var($value, FILTER_VALIDATE_EMAIL) ? null : 'E-mail inválido.',
            'date'     => is_string($value) && ($d = \DateTimeImmutable::createFromFormat('!Y-m-d', $value)) && $d->format('Y-m-d') === $value
                ? null : 'Data inválida.',
            'min'      => $size($value) >= (float) $param ? null : (is_array($value) ? "Informe pelo menos {$param} item(ns)." : "Mínimo: {$param}."),
            'max'      => $size($value) <= (float) $param ? null : "Máximo: {$param}.",
            'in'       => in_array((string) $value, explode(',', (string) $param), true) ? null : 'Opção inválida.',
            default    => throw new \LogicException("Regra de validação desconhecida: {$rule}"),
        };
    }
}
