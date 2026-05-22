/**
 * Persisted blockchain file shape:
 * {
 *   "difficulty": number,
 *   "miningReward": number,
 *   "chain": [
 *     {
 *       "timestamp": number,
 *       "transactions": [
 *         {
 *           "fromAddress": string | null,
 *           "toAddress": string,
 *           "amount": number,
 *           "timestamp": number,
 *           "signature": string
 *         }
 *       ],
 *       "previousHash": string,
 *       "nonce": number,
 *       "hash": string
 *     }
 *   ],
 *   "pendingTransactions": [same transaction shape]
 * }
 */

const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');
const { Blockchain } = require('../models/blockchain');

const STORAGE_PATH = path.resolve(__dirname, '..', 'blockchain.json');

/**
 * Serializes the blockchain and writes it to disk.
 *
 * @param {import('../models/blockchain').Blockchain} blockchain - Blockchain instance.
 * @returns {boolean} True when persistence succeeded, false otherwise.
 */
const save = (blockchain) => {
  try {
    const payload = {
      difficulty: blockchain.difficulty,
      miningReward: blockchain.miningReward,
      chain: blockchain.chain,
      pendingTransactions: blockchain.pendingTransactions,
    };

    fs.writeFileSync(STORAGE_PATH, JSON.stringify(payload, null, 2), 'utf8');
    logger.info(`Saved blockchain state to ${STORAGE_PATH}`);
    return true;
  } catch (error) {
    logger.error(`Failed to save blockchain state: ${error.message}`);
    return false;
  }
};

/**
 * Loads the blockchain from disk, validating the restored chain before use.
 *
 * @returns {Blockchain|null} Restored blockchain instance or null.
 */
const load = () => {
  try {
    const raw = fs.readFileSync(STORAGE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const blockchain = Blockchain.fromJSON(parsed);

    if (!blockchain.isChainValid()) {
      logger.warn('Loaded blockchain failed validation; starting fresh');
      return null;
    }

    logger.info(`Loaded blockchain state from ${STORAGE_PATH}`);
    return blockchain;
  } catch (error) {
    if (error.code === 'ENOENT') {
      logger.info('No persisted blockchain state found; starting fresh');
      return null;
    }

    if (error instanceof SyntaxError) {
      logger.warn('Persisted blockchain file is corrupt or invalid JSON; starting fresh');
      return null;
    }

    logger.error(`Failed to load blockchain state: ${error.message}`);
    return null;
  }
};

/**
 * Deletes the persisted blockchain file if it exists.
 *
 * @returns {boolean} True when cleared or already absent, false otherwise.
 */
const clear = () => {
  try {
    fs.unlinkSync(STORAGE_PATH);
    logger.info(`Cleared blockchain state at ${STORAGE_PATH}`);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return true;
    }

    logger.error(`Failed to clear blockchain state: ${error.message}`);
    return false;
  }
};

module.exports = {
  save,
  load,
  clear,
  STORAGE_PATH,
};