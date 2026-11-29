import { errorCode } from '../utils/index.js';
import fs from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export class MusicCardCache {
    directory;
    constructor(directory) {
        this.directory = directory instanceof URL ? fileURLToPath(directory) : resolve(directory);
    }
    path(key) {
        return join(this.directory, createHash('sha256').update(key).digest('hex') + '.json');
    }
    async manage(action) {
        const total = { count: 0, bytes: 0 };
        let directory;
        try {
            directory = await fs.opendir(this.directory);
        }
        catch (error) {
            if (errorCode(error) === 'ENOENT')
                return total;
            throw error;
        }
        for await (const entry of directory) {
            if (!entry.isFile() || !/^[a-f0-9]{64}\.json$/.test(entry.name))
                continue;
            const path = join(this.directory, entry.name);
            const { size } = await fs.stat(path);
            if (action === 'clear')
                await fs.unlink(path);
            total.count++;
            total.bytes += size;
        }
        return total;
    }
    async get(key) {
        let text;
        try {
            text = await fs.readFile(this.path(key), 'utf8');
        }
        catch (error) {
            if (errorCode(error) === 'ENOENT')
                return null;
            throw error;
        }
        const record = JSON.parse(text);
        if (record?.version !== 1 || record.key !== key)
            return null;
        if (typeof record.raw !== 'string' || !record.request)
            throw new Error('音卡缓存记录不完整');
        return record;
    }
    async set(key, raw, request) {
        await fs.mkdir(this.directory, { recursive: true });
        const path = this.path(key);
        const temporary = path + '.' + randomUUID() + '.tmp';
        try {
            await fs.writeFile(temporary, JSON.stringify({ version: 1, key, request, raw }), 'utf8');
            await fs.rename(temporary, path);
        }
        catch (error) {
            await fs.rm(temporary, { force: true }).catch(() => { });
            throw error;
        }
    }
}
