import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FileEnvService } from './env';

describe('FileEnvService', () => {
  let tmpDir: string;
  let envPath: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'deployer-env-test-'));
    envPath = path.join(tmpDir, '.env');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('setEnvValue', () => {
    it('writes a new key correctly', async () => {
      fs.writeFileSync(envPath, 'EXISTING=value\n');
      const svc = new FileEnvService(envPath);
      await svc.setEnvValue('NEW_KEY', 'hello');
      const contents = fs.readFileSync(envPath, 'utf8');
      expect(contents).toContain('NEW_KEY=hello');
    });

    it('updates an existing key correctly when value contains no special chars', async () => {
      fs.writeFileSync(envPath, 'MY_KEY=old\n');
      const svc = new FileEnvService(envPath);
      await svc.setEnvValue('MY_KEY', 'new-value');
      const contents = fs.readFileSync(envPath, 'utf8');
      expect(contents).toContain('MY_KEY=new-value');
      expect(contents).not.toContain('old');
    });

    it('preserves $& literally when updating an existing key', async () => {
      fs.writeFileSync(envPath, 'PWD=old\n');
      const svc = new FileEnvService(envPath);
      await svc.setEnvValue('PWD', 'a$&b');
      const contents = fs.readFileSync(envPath, 'utf8');
      expect(contents).toContain('PWD=a$&b');
    });

    it('preserves $$ literally when updating an existing key', async () => {
      fs.writeFileSync(envPath, 'SECRET=old\n');
      const svc = new FileEnvService(envPath);
      await svc.setEnvValue('SECRET', 'pass$$word');
      const contents = fs.readFileSync(envPath, 'utf8');
      expect(contents).toContain('SECRET=pass$$word');
    });

    it("preserves $' literally when updating an existing key", async () => {
      fs.writeFileSync(envPath, 'DB_URL=old\n');
      const svc = new FileEnvService(envPath);
      await svc.setEnvValue('DB_URL', "postgresql://user:p$'ass@host/db");
      const contents = fs.readFileSync(envPath, 'utf8');
      expect(contents).toContain("DB_URL=postgresql://user:p$'ass@host/db");
    });

    it('preserves a database URL with multiple $ signs when updating', async () => {
      fs.writeFileSync(envPath, 'DATABASE_URL=postgres://old\n');
      const svc = new FileEnvService(envPath);
      const url = 'postgres://user:p$$word$&extra@host:5432/db';
      await svc.setEnvValue('DATABASE_URL', url);
      const contents = fs.readFileSync(envPath, 'utf8');
      expect(contents).toContain(`DATABASE_URL=${url}`);
    });
  });

  describe('getEnvValue', () => {
    it('returns the value for an existing key', async () => {
      fs.writeFileSync(envPath, 'MY_KEY=hello\n');
      const svc = new FileEnvService(envPath);
      const val = await svc.getEnvValue('MY_KEY');
      expect(val).toBe('hello');
    });

    it('returns null for a missing key', async () => {
      fs.writeFileSync(envPath, '');
      const svc = new FileEnvService(envPath);
      const val = await svc.getEnvValue('MISSING');
      expect(val).toBeNull();
    });
  });
});
