import { config } from '../core/config.js';
import { MysqlRepository } from './mysqlRepository.js';
import { DemoRepository } from './demoRepository.js';

export async function createRepository(modeOverride = null) {
  const mode = (modeOverride || config.dbMode).toLowerCase();
  if (mode === 'demo') {
    const repo = new DemoRepository();
    await repo.init();
    return { repo, mode: 'demo' };
  }
  const repo = new MysqlRepository();
  await repo.init();
  return { repo, mode: 'mysql' };
}
