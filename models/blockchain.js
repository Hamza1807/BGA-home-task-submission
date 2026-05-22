const crypto = require('crypto');
const {
  createPublicKeyObject,
  createPrivateKeyObject,
  serializeWalletKey,
} = require('../utils/walletKeys');

class Block {
  constructor(timestamp, transactions, previousHash = '') {
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.nonce = 0;
    this.hash = this.calculateHash();
  }

  calculateHash() {
    return crypto
      .createHash('sha256')
      .update(
        this.previousHash +
          this.timestamp +
          JSON.stringify(this.transactions) +
          this.nonce
      )
      .digest('hex');
  }

  mineBlock(difficulty) {
    const target = Array(difficulty + 1).join('0');

    while (this.hash.substring(0, difficulty) !== target) {
      this.nonce++;
      this.hash = this.calculateHash();
    }
  }

  hasValidTransactions() {
    for (const tx of this.transactions) {
      if (!tx.isValid()) {
        return false;
      }
    }
    return true;
  }

  /**
   * Recreates a Block instance from plain JSON data.
   *
   * @param {object} data - Serialized block data.
   * @returns {Block} Rehydrated block instance.
   */
  static fromJSON(data) {
    const transactions = Array.isArray(data.transactions)
      ? data.transactions.map((transaction) => Transaction.fromJSON(transaction))
      : [];
    const block = new Block(data.timestamp, transactions, data.previousHash);
    block.nonce = data.nonce ?? 0;
    block.hash = data.hash || block.calculateHash();
    return block;
  }
}

class Transaction {
  constructor(fromAddress, toAddress, amount, timestamp = Date.now(), signature = '') {
    this.fromAddress = fromAddress;
    this.toAddress = toAddress;
    this.amount = amount;
    this.timestamp = timestamp;
    this.signature = signature;
  }

  calculateHash() {
    return crypto
      .createHash('sha256')
      .update(this.fromAddress + this.toAddress + this.amount + this.timestamp)
      .digest('hex');
  }

  signTransaction(signingKey) {
    const privateKey = createPrivateKeyObject(signingKey);
    const publicKey = crypto.createPublicKey(privateKey);
    const publicKeyAddress = serializeWalletKey(publicKey.export({ format: 'jwk' }));

    if (publicKeyAddress !== this.fromAddress) {
      throw new Error('You cannot sign transactions for other wallets!');
    }

    const signature = crypto.sign('sha256', Buffer.from(this.calculateHash()), privateKey);
    this.signature = signature.toString('hex');

    return this.signature;
  }

  isValid() {
    if (this.fromAddress === null) return true;

    if (!this.signature || this.signature.length === 0) {
      return false;
    }

    try {
      const publicKey = createPublicKeyObject(this.fromAddress);

      return crypto.verify(
        'sha256',
        Buffer.from(this.calculateHash()),
        publicKey,
        Buffer.from(this.signature, 'hex')
      );
    } catch {
      return false;
    }
  }

  /**
   * Recreates a Transaction instance from plain JSON data.
   *
   * @param {object} data - Serialized transaction data.
   * @returns {Transaction} Rehydrated transaction instance.
   */
  static fromJSON(data) {
    return new Transaction(
      data.fromAddress,
      data.toAddress,
      data.amount,
      data.timestamp,
      data.signature
    );
  }
}

class Blockchain {
  constructor(difficulty, miningReward) {
    this.chain = [this.createGenesisBlock()];
    this.difficulty = difficulty || 2;
    this.pendingTransactions = [];
    this.miningReward = miningReward || 100;
  }

  createGenesisBlock() {
    return new Block(Date.now(), [], '0');
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  minePendingTransactions(miningRewardAddress) {
    const rewardTx = new Transaction(null, miningRewardAddress, this.miningReward);
    this.pendingTransactions.push(rewardTx);

    const block = new Block(
      Date.now(),
      this.pendingTransactions,
      this.getLatestBlock().hash
    );
    block.mineBlock(this.difficulty);

    this.chain.push(block);
    this.pendingTransactions = [];
  }

  addTransaction(transaction) {
    if (!transaction.fromAddress || !transaction.toAddress) {
      throw new Error('Transaction must include from and to address');
    }

    if (transaction.fromAddress !== null && (!transaction.signature || transaction.signature.length === 0)) {
      throw new Error('Unsigned transactions are not allowed');
    }

    if (!transaction.isValid()) {
      throw new Error('Cannot add invalid transaction to chain');
    }

    this.pendingTransactions.push(transaction);
  }

  getBalanceOfAddress(address) {
    let balance = 0;

    for (const block of this.chain) {
      for (const trans of block.transactions) {
        if (trans.fromAddress === address) balance -= trans.amount;
        if (trans.toAddress === address) balance += trans.amount;
      }
    }

    return balance;
  }

  isChainValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const current = this.chain[i];
      const previous = this.chain[i - 1];

      if (!current.hasValidTransactions()) return false;
      if (current.hash !== current.calculateHash()) return false;
      if (current.previousHash !== previous.hash) return false;
    }

    return true;
  }

  getAllTransactions() {
    return this.chain.flatMap((block) => block.transactions);
  }

  /**
   * Recreates a Blockchain instance from persisted plain JSON data.
   *
   * @param {object} data - Serialized blockchain state.
   * @returns {Blockchain} Rehydrated blockchain instance.
   */
  static fromJSON(data) {
    const blockchain = new Blockchain(data.difficulty, data.miningReward);
    blockchain.chain = Array.isArray(data.chain)
      ? data.chain.map((block) => Block.fromJSON(block))
      : [blockchain.createGenesisBlock()];
    blockchain.pendingTransactions = Array.isArray(data.pendingTransactions)
      ? data.pendingTransactions.map((transaction) => Transaction.fromJSON(transaction))
      : [];
    return blockchain;
  }
}

module.exports = { Blockchain, Block, Transaction };
