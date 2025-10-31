/**
 * Migration Runner
 *
 * Runs all migrations in sequence and tracks their status.
 */

import fs from 'fs';
import path from 'path';
import migration001 from './001_deploy_dnft';
import migration002 from './002_deploy_economy';
import migration003 from './003_setup_integration';

interface MigrationStatus {
  migrationId: string;
  name: string;
  status: 'pending' | 'success' | 'failed';
  timestamp?: number;
  error?: string;
  result?: any;
}

interface MigrationHistory {
  network: string;
  chainId: number;
  lastRun: number;
  migrations: MigrationStatus[];
}

class MigrationRunner {
  private migrationsDir: string;
  private network: string;
  private chainId: number;
  private history: MigrationHistory;

  constructor(network: string, chainId: number) {
    this.network = network;
    this.chainId = chainId;
    this.migrationsDir = path.join(__dirname, '../../deployments', network);

    // Load or create migration history
    this.history = this.loadHistory();
  }

  /**
   * Load migration history
   */
  private loadHistory(): MigrationHistory {
    const historyPath = path.join(this.migrationsDir, 'migrations.json');

    if (fs.existsSync(historyPath)) {
      try {
        return JSON.parse(fs.readFileSync(historyPath, 'utf-8'));
      } catch (error) {
        console.warn('⚠️  Could not load migration history, starting fresh');
      }
    }

    return {
      network: this.network,
      chainId: this.chainId,
      lastRun: 0,
      migrations: [],
    };
  }

  /**
   * Save migration history
   */
  private saveHistory(): void {
    if (!fs.existsSync(this.migrationsDir)) {
      fs.mkdirSync(this.migrationsDir, { recursive: true });
    }

    const historyPath = path.join(this.migrationsDir, 'migrations.json');
    fs.writeFileSync(historyPath, JSON.stringify(this.history, null, 2));
  }

  /**
   * Get migration status
   */
  private getMigrationStatus(migrationId: string): MigrationStatus | undefined {
    return this.history.migrations.find((m) => m.migrationId === migrationId);
  }

  /**
   * Update migration status
   */
  private updateMigrationStatus(status: MigrationStatus): void {
    const index = this.history.migrations.findIndex(
      (m) => m.migrationId === status.migrationId
    );

    if (index >= 0) {
      this.history.migrations[index] = status;
    } else {
      this.history.migrations.push(status);
    }

    this.history.lastRun = Date.now();
    this.saveHistory();
  }

  /**
   * Run a single migration
   */
  async runMigration(
    migrationId: string,
    name: string,
    migrationFn: () => Promise<any>,
    options: { force?: boolean } = {}
  ): Promise<void> {
    const existingStatus = this.getMigrationStatus(migrationId);

    // Skip if already completed (unless forced)
    if (existingStatus?.status === 'success' && !options.force) {
      console.log(`⏭️  Skipping ${migrationId} (already completed)`);
      console.log('');
      return;
    }

    const status: MigrationStatus = {
      migrationId,
      name,
      status: 'pending',
      timestamp: Date.now(),
    };

    console.log(`🚀 Running ${migrationId}: ${name}`);
    console.log('─'.repeat(80));

    try {
      const result = await migrationFn();
      status.status = 'success';
      status.result = result;

      console.log('─'.repeat(80));
      console.log(`✅ ${migrationId} completed successfully`);
      console.log('');
    } catch (error: any) {
      status.status = 'failed';
      status.error = error.message;

      console.log('─'.repeat(80));
      console.error(`❌ ${migrationId} failed:`, error.message);
      console.log('');

      throw error;
    } finally {
      this.updateMigrationStatus(status);
    }
  }

  /**
   * Run all migrations
   */
  async runAll(options: { force?: boolean } = {}): Promise<void> {
    console.log('╔' + '═'.repeat(78) + '╗');
    console.log('║' + ' '.repeat(20) + 'AEGIS SDK MIGRATIONS' + ' '.repeat(38) + '║');
    console.log('╚' + '═'.repeat(78) + '╝');
    console.log('');
    console.log(`Network: ${this.network} (Chain ID: ${this.chainId})`);
    console.log('');

    const migrations = [
      { id: '001', name: 'Deploy AegisDNFT', fn: migration001 },
      { id: '002', name: 'Deploy AegisGameEconomy', fn: migration002 },
      { id: '003', name: 'Setup Integration', fn: migration003 },
    ];

    let successCount = 0;
    let failCount = 0;
    let skipCount = 0;

    for (const migration of migrations) {
      try {
        const existingStatus = this.getMigrationStatus(migration.id);
        if (existingStatus?.status === 'success' && !options.force) {
          skipCount++;
        }

        await this.runMigration(migration.id, migration.name, migration.fn, options);

        const status = this.getMigrationStatus(migration.id);
        if (status?.status === 'success') {
          successCount++;
        }
      } catch (error) {
        failCount++;
        console.error(`❌ Migration ${migration.id} failed, stopping...`);
        break;
      }
    }

    console.log('');
    console.log('╔' + '═'.repeat(78) + '╗');
    console.log('║' + ' '.repeat(23) + 'MIGRATION SUMMARY' + ' '.repeat(39) + '║');
    console.log('╠' + '═'.repeat(78) + '╣');
    console.log(`║  Total migrations:      ${migrations.length}` + ' '.repeat(53) + '║');
    console.log(`║  Successful:            ${successCount}` + ' '.repeat(53) + '║');
    console.log(`║  Failed:                ${failCount}` + ' '.repeat(53) + '║');
    console.log(`║  Skipped:               ${skipCount}` + ' '.repeat(53) + '║');
    console.log('╚' + '═'.repeat(78) + '╝');
    console.log('');

    if (failCount > 0) {
      throw new Error('Some migrations failed');
    }

    console.log('✨ All migrations completed successfully!');
  }

  /**
   * Show migration status
   */
  showStatus(): void {
    console.log('Migration Status for', this.network);
    console.log('─'.repeat(80));

    if (this.history.migrations.length === 0) {
      console.log('No migrations have been run yet.');
      return;
    }

    for (const migration of this.history.migrations) {
      const icon =
        migration.status === 'success' ? '✅' : migration.status === 'failed' ? '❌' : '⏳';
      console.log(`${icon} ${migration.migrationId}: ${migration.name}`);
      if (migration.timestamp) {
        console.log(`   Timestamp: ${new Date(migration.timestamp).toISOString()}`);
      }
      if (migration.error) {
        console.log(`   Error: ${migration.error}`);
      }
      console.log('');
    }
  }
}

/**
 * Main execution
 */
async function main() {
  const { ethers } = require('hardhat');
  const network = await ethers.provider.getNetwork();

  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const status = args.includes('--status');

  const runner = new MigrationRunner(network.name, network.chainId);

  if (status) {
    runner.showStatus();
    return;
  }

  await runner.runAll({ force });
}

// Execute if run directly
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('❌ Migration runner failed:', error);
      process.exit(1);
    });
}

export { MigrationRunner, MigrationStatus, MigrationHistory };
