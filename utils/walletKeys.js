/**
 * Wallet key helpers shared across the blockchain domain and wallet controller.
 * Keys are transported as base64url-encoded JSON strings so they stay URL-safe
 * and can be stored in client-side state without leaking into the server.
 */

const crypto = require('crypto');

/**
 * Serialises a JWK wallet key into a compact base64url string.
 *
 * @param {object} keyObject - JWK representation of a wallet key.
 * @returns {string} URL-safe serialised key.
 */
const serializeWalletKey = (keyObject) =>
  Buffer.from(JSON.stringify(keyObject)).toString('base64url');

/**
 * Deserialises a wallet key from a base64url string or returns the JWK object.
 *
 * @param {string|object} keyValue - Encoded wallet key.
 * @returns {object} JWK representation of the wallet key.
 */
const deserializeWalletKey = (keyValue) => {
  if (!keyValue) {
    throw new Error('Wallet key is required');
  }

  if (typeof keyValue === 'object') {
    return keyValue;
  }

  return JSON.parse(Buffer.from(String(keyValue), 'base64url').toString('utf8'));
};

/**
 * Builds a Node.js public key object from a serialized wallet address.
 *
 * @param {string|object} publicKey - Serialized wallet public key.
 * @returns {crypto.KeyObject} Public key object.
 */
const createPublicKeyObject = (publicKey) =>
  crypto.createPublicKey({ key: deserializeWalletKey(publicKey), format: 'jwk' });

/**
 * Builds a Node.js private key object from a serialized wallet secret.
 *
 * @param {string|object|crypto.KeyObject} privateKey - Serialized wallet private key.
 * @returns {crypto.KeyObject} Private key object.
 */
const createPrivateKeyObject = (privateKey) => {
  if (privateKey && typeof privateKey === 'object' && privateKey.type === 'private') {
    return privateKey;
  }

  return crypto.createPrivateKey({ key: deserializeWalletKey(privateKey), format: 'jwk' });
};

module.exports = {
  serializeWalletKey,
  deserializeWalletKey,
  createPublicKeyObject,
  createPrivateKeyObject,
};