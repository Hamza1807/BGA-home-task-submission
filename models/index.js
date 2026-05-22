const config = require('../config');
const logger = require('../utils/logger');
const { generateKeyPairSync } = require('crypto');
const { Blockchain, Block, Transaction } = require('./blockchain');
const { serializeWalletKey } = require('../utils/walletKeys');
const { load } = require('../services/persistence.service');

const blockchain = new Blockchain(
  config.blockchain.difficulty,
  config.blockchain.miningReward
);

const { save } = require('../services/persistence.service');

/**
 * Persists the current singleton blockchain state to disk.
 */
const persistBlockchain = () => {
  void save(blockchain);
};

const originalAddTransaction = blockchain.addTransaction.bind(blockchain);

/**
 * Adds a transaction and immediately persists the updated pending pool.
 *
 * @param {import('./blockchain').Transaction} transaction - Transaction to add.
 * @returns {void}
 */
blockchain.addTransaction = (transaction) => {
  const result = originalAddTransaction(transaction);
  persistBlockchain();
  return result;
};

const originalMinePendingTransactions = blockchain.minePendingTransactions.bind(blockchain);

/**
 * Mines pending transactions and persists the newly mined chain state.
 *
 * @param {string} miningRewardAddress - Address that receives the mining reward.
 * @returns {void}
 */
blockchain.minePendingTransactions = (miningRewardAddress) => {
  const result = originalMinePendingTransactions(miningRewardAddress);
  persistBlockchain();
  return result;
};

const seedDemoData = () => {
  if (!config.demoData.enabled) {
    return;
  }

  const demoWalletA = generateKeyPairSync('ec', {
    namedCurve: 'secp256k1',
    publicKeyEncoding: { format: 'jwk' },
    privateKeyEncoding: { format: 'jwk' },
  });

  const demoWalletB = generateKeyPairSync('ec', {
    namedCurve: 'secp256k1',
    publicKeyEncoding: { format: 'jwk' },
    privateKeyEncoding: { format: 'jwk' },
  });

  const demoAddressA = serializeWalletKey(demoWalletA.publicKey);
  const demoAddressB = serializeWalletKey(demoWalletB.publicKey);

  const demoTransactions = [
    { from: demoAddressA, to: demoAddressB, amount: config.demoData.transactions[0].amount, privateKey: demoWalletA.privateKey },
    { from: demoAddressB, to: demoAddressA, amount: config.demoData.transactions[1].amount, privateKey: demoWalletB.privateKey },
  ];

  for (const { from, to, amount, privateKey } of demoTransactions) {
    const transaction = new Transaction(from, to, amount);
    transaction.signTransaction(privateKey);
    blockchain.addTransaction(transaction);
  }

  if (blockchain.pendingTransactions.length > 0) {
    blockchain.minePendingTransactions(config.blockchain.initialMinerAddress);
    logger.info('Seeded demo blockchain data');
  }
};

const savedBlockchain = load();

if (savedBlockchain) {
  blockchain.chain = savedBlockchain.chain;
  blockchain.pendingTransactions = savedBlockchain.pendingTransactions;
  blockchain.difficulty = savedBlockchain.difficulty;
  blockchain.miningReward = savedBlockchain.miningReward;
  logger.info('Restored blockchain state from disk');
} else {
  seedDemoData();
}

module.exports = {
  blockchain,
  Blockchain,
  Block,
  Transaction,
};
