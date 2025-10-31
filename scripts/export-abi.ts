/**
 * Export contract ABIs to dedicated ABI directory
 * This script extracts ABIs from compiled artifacts and creates
 * clean JSON files for easier consumption by SDK users
 */

import fs from 'fs';
import path from 'path';

interface ArtifactFile {
  contractName: string;
  abi: any[];
  bytecode: string;
  deployedBytecode: string;
  linkReferences: Record<string, any>;
  deployedLinkReferences: Record<string, any>;
}

interface ExportedABI {
  contractName: string;
  abi: any[];
  bytecode: string;
  deployedBytecode: string;
  linkReferences: Record<string, any>;
  deployedLinkReferences: Record<string, any>;
  networks: Record<string, NetworkDeployment>;
}

interface NetworkDeployment {
  address: string;
  transactionHash: string;
  deployedAt: number;
}

// Directories
const ARTIFACTS_DIR = path.join(__dirname, '../artifacts/contracts');
const ABI_OUTPUT_DIR = path.join(__dirname, '../abi');
const DEPLOYMENTS_DIR = path.join(__dirname, '../deployments');

// Contracts to export
const CONTRACTS_TO_EXPORT = [
  'AegisDNFT',
  'AegisGameEconomy',
  'interfaces/IAegisDNFT',
  'interfaces/IAegisGameEconomy',
];

// Networks
const NETWORKS: Record<string, string> = {
  '1284': 'moonbeam',
  '1285': 'moonriver',
  '1287': 'moonbase',
};

/**
 * Read artifact file
 */
function readArtifact(contractPath: string): ArtifactFile | null {
  const artifactPath = path.join(ARTIFACTS_DIR, `${contractPath}.sol`, `${path.basename(contractPath)}.json`);

  if (!fs.existsSync(artifactPath)) {
    console.warn(`⚠️  Artifact not found: ${artifactPath}`);
    return null;
  }

  try {
    const content = fs.readFileSync(artifactPath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`❌ Error reading artifact ${contractPath}:`, error);
    return null;
  }
}

/**
 * Load deployment addresses for all networks
 */
function loadDeploymentAddresses(contractName: string): Record<string, NetworkDeployment> {
  const deployments: Record<string, NetworkDeployment> = {};

  for (const [chainId, networkName] of Object.entries(NETWORKS)) {
    const deploymentPath = path.join(DEPLOYMENTS_DIR, networkName, `${contractName}.json`);

    if (fs.existsSync(deploymentPath)) {
      try {
        const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf-8'));
        deployments[chainId] = {
          address: deployment.address,
          transactionHash: deployment.transactionHash || '',
          deployedAt: deployment.receipt?.blockNumber || 0,
        };
      } catch (error) {
        console.warn(`⚠️  Could not load deployment for ${contractName} on ${networkName}`);
      }
    }
  }

  return deployments;
}

/**
 * Export ABI to file
 */
function exportABI(contractPath: string): void {
  const artifact = readArtifact(contractPath);
  if (!artifact) return;

  const contractName = path.basename(contractPath);
  const deployments = loadDeploymentAddresses(contractName);

  const exportedABI: ExportedABI = {
    contractName: artifact.contractName,
    abi: artifact.abi,
    bytecode: artifact.bytecode,
    deployedBytecode: artifact.deployedBytecode,
    linkReferences: artifact.linkReferences,
    deployedLinkReferences: artifact.deployedLinkReferences,
    networks: deployments,
  };

  // Create output directory if it doesn't exist
  if (!fs.existsSync(ABI_OUTPUT_DIR)) {
    fs.mkdirSync(ABI_OUTPUT_DIR, { recursive: true });
  }

  // Write ABI file
  const outputPath = path.join(ABI_OUTPUT_DIR, `${contractName}.json`);
  fs.writeFileSync(outputPath, JSON.stringify(exportedABI, null, 2));

  console.log(`✅ Exported ABI: ${contractName}.json`);

  // Log network deployments
  if (Object.keys(deployments).length > 0) {
    console.log(`   Networks:`);
    for (const [chainId, deployment] of Object.entries(deployments)) {
      console.log(`   - ${NETWORKS[chainId]} (${chainId}): ${deployment.address}`);
    }
  }
}

/**
 * Generate TypeScript type definitions from ABIs
 */
function generateTypeDefinitions(): void {
  const typesPath = path.join(ABI_OUTPUT_DIR, 'index.d.ts');

  let typeDefinitions = `/**
 * Aegis SDK Contract ABIs
 * Auto-generated type definitions
 */

`;

  for (const contractPath of CONTRACTS_TO_EXPORT) {
    const contractName = path.basename(contractPath);
    typeDefinitions += `export { default as ${contractName} } from './${contractName}.json';\n`;
  }

  typeDefinitions += `
export interface NetworkDeployment {
  address: string;
  transactionHash: string;
  deployedAt: number;
}

export interface ContractABI {
  contractName: string;
  abi: any[];
  bytecode: string;
  deployedBytecode: string;
  linkReferences: Record<string, any>;
  deployedLinkReferences: Record<string, any>;
  networks: Record<string, NetworkDeployment>;
}
`;

  fs.writeFileSync(typesPath, typeDefinitions);
  console.log(`✅ Generated type definitions: index.d.ts`);
}

/**
 * Generate package.json for ABI package
 */
function generatePackageJson(): void {
  const packageJson = {
    name: '@aegis-sdk/abi',
    version: '1.0.0',
    description: 'Aegis SDK Contract ABIs',
    main: 'index.js',
    types: 'index.d.ts',
    files: ['*.json', 'index.d.ts', 'README.md'],
    keywords: ['aegis', 'moonbeam', 'web3', 'abi', 'smart-contracts'],
    license: 'MIT',
    repository: {
      type: 'git',
      url: 'https://github.com/aegis-sdk/aegis-sdk.git',
      directory: 'abi',
    },
  };

  const packagePath = path.join(ABI_OUTPUT_DIR, 'package.json');
  fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
  console.log(`✅ Generated package.json`);
}

/**
 * Main export function
 */
async function main() {
  console.log('🚀 Exporting contract ABIs...\n');

  // Export each contract
  for (const contractPath of CONTRACTS_TO_EXPORT) {
    exportABI(contractPath);
  }

  console.log('');

  // Generate type definitions
  generateTypeDefinitions();

  // Generate package.json
  generatePackageJson();

  console.log('\n✨ ABI export complete!');
  console.log(`📁 ABIs exported to: ${ABI_OUTPUT_DIR}`);
}

// Run the export
main().catch((error) => {
  console.error('❌ Export failed:', error);
  process.exit(1);
});
