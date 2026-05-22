import { ec as EC } from 'elliptic';

const ec = new EC('secp256k1');

const textEncoder = new TextEncoder();

/**
 * Decodes a base64url string into a UTF-8 string.
 *
 * @param {string} value - Base64url encoded value.
 * @returns {string} Decoded string.
 */
const decodeBase64Url = (value) => {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);

  return atob(padded);
};

/**
 * Converts a byte array to a hex string.
 *
 * @param {Uint8Array} bytes - Input bytes.
 * @returns {string} Hexadecimal string.
 */
const bytesToHex = (bytes) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

/**
 * Converts a base64url encoded string into a hex string.
 *
 * @param {string} value - Base64url encoded value.
 * @returns {string} Hexadecimal string.
 */
const base64UrlToHex = (value) => bytesToHex(new Uint8Array(
  Array.from(decodeBase64Url(value), (character) => character.charCodeAt(0))
));

/**
 * Parses a wallet key exported as a base64url encoded JSON payload.
 *
 * @param {string} encodedKey - Encoded wallet key.
 * @returns {object} JWK payload.
 */
const parseWalletKey = (encodedKey) => JSON.parse(decodeBase64Url(encodedKey));

/**
 * Produces the deterministic transaction hash used by the blockchain model.
 *
 * @param {object} params - Transaction fields.
 * @returns {Promise<string>} SHA-256 hex digest.
 */
const hashTransaction = async ({ fromAddress, toAddress, amount, timestamp }) => {
  const normalizedAmount = Number(amount);
  const payload = `${fromAddress}${toAddress}${normalizedAmount}${timestamp}`;
  const digest = await window.crypto.subtle.digest('SHA-256', textEncoder.encode(payload));

  return bytesToHex(new Uint8Array(digest));
};

/**
 * Hashes the transaction digest again to mirror the backend signing input.
 *
 * @param {string} transactionHash - Hex transaction hash.
 * @returns {Promise<string>} SHA-256 hex digest of the hash string.
 */
const hashDigestForSigning = async (transactionHash) => {
  const digest = await window.crypto.subtle.digest('SHA-256', textEncoder.encode(transactionHash));

  return bytesToHex(new Uint8Array(digest));
};

/**
 * Signs a transaction payload with a locally stored secp256k1 private key.
 *
 * @param {object} params - Transaction fields.
 * @param {string} params.fromAddress - Wallet address being used as the sender.
 * @param {string} params.toAddress - Recipient wallet address.
 * @param {number|string} params.amount - Transaction amount.
 * @param {string} params.privateKey - Base64url encoded private JWK.
 * @param {number} params.timestamp - Transaction timestamp.
 * @returns {Promise<{signature: string, timestamp: number}>} Signed payload.
 */
export const signTransactionPayload = async ({
  fromAddress,
  toAddress,
  amount,
  privateKey,
  timestamp,
}) => {
  const keyData = parseWalletKey(privateKey);
  const signingKey = ec.keyFromPrivate(base64UrlToHex(keyData.d), 'hex');
  const transactionHash = await hashTransaction({ fromAddress, toAddress, amount, timestamp });
  const signingHash = await hashDigestForSigning(transactionHash);
  const signature = signingKey.sign(signingHash, 'hex', { canonical: true }).toDER('hex');

  return {
    signature,
    timestamp,
  };
};