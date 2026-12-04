<?php

declare(strict_types=1);

namespace Builder;

final class Arr
{
    public static function get(array $data, string $path, mixed $default = null): mixed
    {
        foreach (explode('.', $path) as $key) {
            if (!is_array($data) || !array_key_exists($key, $data)) {
                return $default;
            }
            $data = $data[$key];
        }
        return $data;
    }
}
