<?php

declare(strict_types=1);

namespace App\Support;

/** "Banco" em arquivo JSON, só para o protótipo. */
final class JsonStore
{
    /** @var string */
    private $file;

    public function __construct(string $name)
    {
        $this->file = dirname(__DIR__, 3) . "/storage/{$name}.json";
    }

    public function all(): array
    {
        if (!is_file($this->file)) {
            return [];
        }
        $rows = json_decode((string) file_get_contents($this->file), true);
        return is_array($rows) ? $rows : [];
    }

    public function insert(array $record): array
    {
        $handle = fopen($this->file, 'c+');
        flock($handle, LOCK_EX);
        $rows = json_decode((string) stream_get_contents($handle), true) ?: [];
        $record['id'] = count($rows) + 1;
        $rows[] = $record;
        ftruncate($handle, 0);
        rewind($handle);
        fwrite($handle, json_encode($rows, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        flock($handle, LOCK_UN);
        fclose($handle);
        return $record;
    }
}
