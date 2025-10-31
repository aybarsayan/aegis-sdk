/**
 * Performance Benchmark Suite for Aegis SDK
 * Tests gas costs, execution times, and throughput
 */

import { ethers } from 'hardhat';
import { performance } from 'perf_hooks';
import fs from 'fs';
import path from 'path';

interface BenchmarkResult {
  name: string;
  category: string;
  iterations: number;
  totalTime: number;
  averageTime: number;
  minTime: number;
  maxTime: number;
  gasUsed?: number;
  gasPrice?: number;
  transactionCost?: string;
}

interface GasReport {
  contractName: string;
  method: string;
  min: number;
  max: number;
  avg: number;
  calls: number;
}

class Benchmark {
  private results: BenchmarkResult[] = [];
  private gasReports: GasReport[] = [];

  /**
   * Run a benchmark test
   */
  async run(
    name: string,
    category: string,
    fn: () => Promise<void>,
    iterations: number = 100
  ): Promise<BenchmarkResult> {
    const times: number[] = [];
    let gasUsed = 0;

    console.log(`\n📊 Running benchmark: ${name}`);
    console.log(`   Iterations: ${iterations}`);

    for (let i = 0; i < iterations; i++) {
      const start = performance.now();
      await fn();
      const end = performance.now();
      times.push(end - start);

      if ((i + 1) % 10 === 0) {
        process.stdout.write(`\r   Progress: ${i + 1}/${iterations}`);
      }
    }
    console.log('\r   Progress: ✓ Complete');

    const totalTime = times.reduce((a, b) => a + b, 0);
    const averageTime = totalTime / iterations;
    const minTime = Math.min(...times);
    const maxTime = Math.max(...times);

    const result: BenchmarkResult = {
      name,
      category,
      iterations,
      totalTime,
      averageTime,
      minTime,
      maxTime,
      gasUsed: gasUsed > 0 ? gasUsed : undefined,
    };

    this.results.push(result);
    return result;
  }

  /**
   * Benchmark gas usage for a transaction
   */
  async benchmarkGas(
    contractName: string,
    method: string,
    fn: () => Promise<any>
  ): Promise<void> {
    const gasUsages: number[] = [];

    console.log(`\n⛽ Gas benchmark: ${contractName}.${method}`);

    for (let i = 0; i < 10; i++) {
      const tx = await fn();
      const receipt = await tx.wait();
      gasUsages.push(receipt.gasUsed.toNumber());
    }

    const gasReport: GasReport = {
      contractName,
      method,
      min: Math.min(...gasUsages),
      max: Math.max(...gasUsages),
      avg: Math.floor(gasUsages.reduce((a, b) => a + b, 0) / gasUsages.length),
      calls: gasUsages.length,
    };

    this.gasReports.push(gasReport);
    console.log(`   Min gas: ${gasReport.min.toLocaleString()}`);
    console.log(`   Max gas: ${gasReport.max.toLocaleString()}`);
    console.log(`   Avg gas: ${gasReport.avg.toLocaleString()}`);
  }

  /**
   * Print results to console
   */
  printResults(): void {
    console.log('\n\n' + '='.repeat(80));
    console.log('📊 BENCHMARK RESULTS');
    console.log('='.repeat(80));

    const categories = [...new Set(this.results.map((r) => r.category))];

    for (const category of categories) {
      console.log(`\n📁 ${category}`);
      console.log('-'.repeat(80));

      const categoryResults = this.results.filter((r) => r.category === category);

      for (const result of categoryResults) {
        console.log(`\n  ${result.name}`);
        console.log(`    Iterations: ${result.iterations}`);
        console.log(`    Average:    ${result.averageTime.toFixed(2)}ms`);
        console.log(`    Min:        ${result.minTime.toFixed(2)}ms`);
        console.log(`    Max:        ${result.maxTime.toFixed(2)}ms`);
        console.log(`    Total:      ${result.totalTime.toFixed(2)}ms`);
        if (result.gasUsed) {
          console.log(`    Gas Used:   ${result.gasUsed.toLocaleString()}`);
        }
      }
    }

    if (this.gasReports.length > 0) {
      console.log('\n\n' + '='.repeat(80));
      console.log('⛽ GAS USAGE REPORT');
      console.log('='.repeat(80));

      for (const report of this.gasReports) {
        console.log(`\n  ${report.contractName}.${report.method}`);
        console.log(`    Min:     ${report.min.toLocaleString()} gas`);
        console.log(`    Max:     ${report.max.toLocaleString()} gas`);
        console.log(`    Average: ${report.avg.toLocaleString()} gas`);
        console.log(`    Calls:   ${report.calls}`);
      }
    }
  }

  /**
   * Export results to JSON
   */
  exportResults(filename: string = 'benchmark-results.json'): void {
    const outputDir = path.join(__dirname, '../benchmark-results');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const timestamp = new Date().toISOString();
    const output = {
      timestamp,
      results: this.results,
      gasReports: this.gasReports,
      summary: {
        totalTests: this.results.length,
        totalIterations: this.results.reduce((sum, r) => sum + r.iterations, 0),
        totalTime: this.results.reduce((sum, r) => sum + r.totalTime, 0),
      },
    };

    const outputPath = path.join(outputDir, filename);
    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
    console.log(`\n✅ Results exported to: ${outputPath}`);
  }
}

/**
 * SDK Benchmarks
 */
async function benchmarkSDK() {
  const benchmark = new Benchmark();

  // Deploy contracts for testing
  console.log('🚀 Deploying test contracts...');
  const [owner, user1] = await ethers.getSigners();

  const DNFT = await ethers.getContractFactory('AegisDNFT');
  const dnft = await DNFT.deploy();
  await dnft.deployed();

  const Economy = await ethers.getContractFactory('AegisGameEconomy');
  const economy = await Economy.deploy();
  await economy.deployed();

  console.log('✅ Contracts deployed');

  // ============ DNFT Benchmarks ============

  await benchmark.benchmarkGas('AegisDNFT', 'mintCharacter', async () => {
    return dnft.mintCharacter(
      user1.address,
      'ipfs://QmTest123',
      {
        level: 1,
        experience: 0,
        strength: 10,
        intelligence: 10,
        dexterity: 10,
        lastUpdated: Math.floor(Date.now() / 1000),
        evolutionStage: 0,
      }
    );
  });

  await benchmark.benchmarkGas('AegisDNFT', 'addExperience', async () => {
    return dnft.addExperience(1, 100);
  });

  await benchmark.benchmarkGas('AegisDNFT', 'updateAttributes', async () => {
    return dnft.updateAttributes(1, 15, 15, 15);
  });

  // ============ Economy Benchmarks ============

  await benchmark.benchmarkGas('AegisGameEconomy', 'rewardPlayer', async () => {
    return economy.rewardPlayer(user1.address, ethers.utils.parseEther('10'), 'quest');
  });

  await benchmark.benchmarkGas('AegisGameEconomy', 'stake', async () => {
    return economy.connect(user1).stake(ethers.utils.parseEther('100'));
  });

  // ============ View Function Benchmarks ============

  await benchmark.run(
    'getCharacterAttributes',
    'View Functions',
    async () => {
      await dnft.getCharacterAttributes(1);
    },
    1000
  );

  await benchmark.run(
    'getPlayerStats',
    'View Functions',
    async () => {
      await economy.getPlayerStats(user1.address);
    },
    1000
  );

  await benchmark.run(
    'balanceOf',
    'View Functions',
    async () => {
      await economy.balanceOf(user1.address);
    },
    1000
  );

  // ============ Batch Operations ============

  await benchmark.run(
    'Batch mint 10 NFTs',
    'Batch Operations',
    async () => {
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          dnft.mintCharacter(
            user1.address,
            `ipfs://QmTest${i}`,
            {
              level: 1,
              experience: 0,
              strength: 10,
              intelligence: 10,
              dexterity: 10,
              lastUpdated: Math.floor(Date.now() / 1000),
              evolutionStage: 0,
            }
          )
        );
      }
      await Promise.all(promises);
    },
    10
  );

  return benchmark;
}

/**
 * Main benchmark runner
 */
async function main() {
  console.log('🎯 Aegis SDK Performance Benchmark Suite\n');

  try {
    const benchmark = await benchmarkSDK();

    benchmark.printResults();
    benchmark.exportResults(`benchmark-${Date.now()}.json`);

    console.log('\n✨ Benchmark complete!\n');
  } catch (error) {
    console.error('❌ Benchmark failed:', error);
    process.exit(1);
  }
}

// Run benchmarks
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

export { Benchmark, BenchmarkResult, GasReport };
