/**
 * Jest test setup file
 * Runs before all tests
 */

import { config } from 'dotenv';

// Load test environment variables
config({ path: '.env.test' });

// Global test timeout
jest.setTimeout(30000);

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Add custom matchers
expect.extend({
  toBeValidAddress(received: string) {
    const pass = /^0x[a-fA-F0-9]{40}$/.test(received);
    if (pass) {
      return {
        message: () => `expected ${received} not to be a valid Ethereum address`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be a valid Ethereum address`,
        pass: false,
      };
    }
  },

  toBeValidPrivateKey(received: string) {
    const cleaned = received.startsWith('0x') ? received.slice(2) : received;
    const pass = /^[a-fA-F0-9]{64}$/.test(cleaned);
    if (pass) {
      return {
        message: () => `expected ${received} not to be a valid private key`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be a valid private key`,
        pass: false,
      };
    }
  },

  toBeValidIPFSCID(received: string) {
    const pass =
      /^Qm[1-9A-HJ-NP-Za-km-z]{44,}$/.test(received) || /^[a-z2-7]{59}$/.test(received);
    if (pass) {
      return {
        message: () => `expected ${received} not to be a valid IPFS CID`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be a valid IPFS CID`,
        pass: false,
      };
    }
  },
});

// Declare custom matchers for TypeScript
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeValidAddress(): R;
      toBeValidPrivateKey(): R;
      toBeValidIPFSCID(): R;
    }
  }
}

// Global test utilities
export const TEST_CONSTANTS = {
  MOONBASE_CHAIN_ID: 1287,
  MOONRIVER_CHAIN_ID: 1285,
  MOONBEAM_CHAIN_ID: 1284,
  ZERO_ADDRESS: '0x0000000000000000000000000000000000000000',
  MAX_UINT256: '0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
};

// Mock addresses for testing
export const MOCK_ADDRESSES = {
  owner: '0x1234567890123456789012345678901234567890',
  user1: '0x2345678901234567890123456789012345678901',
  user2: '0x3456789012345678901234567890123456789012',
  oracle: '0x4567890123456789012345678901234567890123',
};

// Helper to skip tests that require network connection
export const skipIfOffline = () => {
  if (process.env.SKIP_NETWORK_TESTS === 'true') {
    return test.skip;
  }
  return test;
};

// Helper to skip tests that require AI API keys
export const skipIfNoAPIKeys = () => {
  if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY && !process.env.GEMINI_API_KEY) {
    return test.skip;
  }
  return test;
};
