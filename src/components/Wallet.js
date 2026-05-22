import React, { useEffect, useState } from 'react';
import './Wallet.css';
import { createWallet, fetchBalance } from '../api/blockchain.api';
import { signTransactionPayload } from '../utils/walletSigning';

/**
 * Wallet panel for generating a local secp256k1 key pair and exposing the
 * current public key plus balance to the rest of the app.
 *
 * @param {object} props - Component props.
 * @param {function} props.onWalletChange - Receives the active wallet signer.
 * @returns {JSX.Element}
 */
const Wallet = ({ onWalletChange }) => {
  const [wallet, setWallet] = useState({ publicKey: '', privateKey: '' });
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!wallet.publicKey || !wallet.privateKey) {
      onWalletChange(null);
      return undefined;
    }

    onWalletChange({
      publicKey: wallet.publicKey,
      signTransaction: async (payload) =>
        signTransactionPayload({
          ...payload,
          fromAddress: wallet.publicKey,
          privateKey: wallet.privateKey,
        }),
    });

    return undefined;
  }, [wallet, onWalletChange]);

  useEffect(() => {
    if (!wallet.publicKey) {
      setBalance(null);
      return undefined;
    }

    let cancelled = false;

    const loadBalance = async () => {
      try {
        setBalanceLoading(true);
        const response = await fetchBalance(wallet.publicKey);
        if (!cancelled) {
          setBalance(response.balance);
        }
      } catch (err) {
        if (!cancelled) {
          setMessage(err.message || 'Failed to load wallet balance');
        }
      } finally {
        if (!cancelled) {
          setBalanceLoading(false);
        }
      }
    };

    loadBalance();

    return () => {
      cancelled = true;
    };
  }, [wallet.publicKey]);

  const handleCreateWallet = async () => {
    try {
      setLoading(true);
      setMessage('');
      setBalance(null);

      const response = await createWallet();
      setWallet({
        publicKey: response.publicKey,
        privateKey: response.privateKey,
      });
    } catch (err) {
      setMessage(err.message || 'Failed to create wallet');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="wallet-panel">
      <div className="wallet-header">
        <div>
          <p className="wallet-eyebrow">Client-side wallet</p>
          <h2 className="panel-title">Generate Wallet</h2>
        </div>
        <button className="wallet-button" onClick={handleCreateWallet} disabled={loading}>
          {loading ? 'Generating...' : wallet.publicKey ? 'New Wallet' : 'Create Wallet'}
        </button>
      </div>

      <p className="wallet-note">
        The private key stays in local browser state and is never sent to the server.
      </p>

      {message && <div className="wallet-message">{message}</div>}

      {wallet.publicKey && (
        <div className="wallet-details">
          <div className="wallet-field">
            <span className="wallet-label">Public Key</span>
            <code className="wallet-value">{wallet.publicKey}</code>
          </div>

          <div className="wallet-field">
            <span className="wallet-label">Balance</span>
            <div className="wallet-balance">
              {balanceLoading ? 'Loading...' : balance ?? '0'}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Wallet;