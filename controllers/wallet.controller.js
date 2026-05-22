const { generateKeyPairSync } = require('crypto');
const { sendSuccess } = require('../utils/response');
const { serializeWalletKey } = require('../utils/walletKeys');

/**
 * Generates a new secp256k1 wallet pair and returns URL-safe key strings.
 *
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 */
const createWallet = (req, res) => {
  const { publicKey, privateKey } = generateKeyPairSync('ec', {
    namedCurve: 'secp256k1',
    publicKeyEncoding: { format: 'jwk' },
    privateKeyEncoding: { format: 'jwk' },
  });

  sendSuccess(
    res,
    {
      publicKey: serializeWalletKey(publicKey),
      privateKey: serializeWalletKey(privateKey),
    },
    201
  );
};

module.exports = { createWallet };