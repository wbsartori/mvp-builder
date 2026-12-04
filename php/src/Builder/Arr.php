<?php

declare(strict_types=1);

namespace Builder;

final class Arr
{
    /**
     * @param mixed $default
     * @return mixed
     */
    public static function get(array $data, string $path, $default = null)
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
