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
        $list = $base === '' ? $data : Arr::get($data, $base);
        if (!is_array($list)) {
            return [];
        }
        $paths = [];
        foreach (array_keys($list) as $key) {
            $next = ($base === '' ? '' : $base . '.') . $key . '.';
            $paths = array_merge($paths, self::expand($data, array_slice($segments, $index + 1), $next));
        }
        return $paths;
    }

    /** @param mixed $value */
    private static function isEmpty($value): bool
    {
        return $value === null || $value === '' || $value === [];
    }

    /** @param mixed $value */
    private static function size($value): float
    {
        if (is_array($value)) {
            return (float) count($value);
        }
        if (is_numeric($value)) {
            return (float) $value;
        }
        return (float) mb_strlen((string) $value);
    }

    /** @param mixed $value */
    private static function check(string $rule, ?string $param, $value): ?string
    {
        switch ($rule) {
            case 'required':
                return self::isEmpty($value) ? 'Campo obrigatório.' : null;
            case 'string':
                return is_string($value) ? null : 'Deve ser um texto.';
            case 'numeric':
                return is_numeric($value) ? null : 'Deve ser um número.';
            case 'integer':
                return filter_var($value, FILTER_VALIDATE_INT) !== false ? null : 'Deve ser um número inteiro.';
            case 'array':
                return is_array($value) ? null : 'Formato inválido.';
            case 'email':
                return filter_var($value, FILTER_VALIDATE_EMAIL) ? null : 'E-mail inválido.';
            case 'date':
                if (!is_string($value)) {
                    return 'Data inválida.';
                }
                $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $value);
                return $date && $date->format('Y-m-d') === $value ? null : 'Data inválida.';
            case 'min':
                if (self::size($value) >= (float) $param) {
                    return null;
                }
                return is_array($value) ? "Informe pelo menos {$param} item(ns)." : "Mínimo: {$param}.";
            case 'max':
                return self::size($value) <= (float) $param ? null : "Máximo: {$param}.";
            case 'in':
                return in_array((string) $value, explode(',', (string) $param), true) ? null : 'Opção inválida.';
            default:
                throw new \LogicException("Regra de validação desconhecida: {$rule}");
        }
    }
}
