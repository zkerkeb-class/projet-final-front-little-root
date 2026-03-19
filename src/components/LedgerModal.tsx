import React, { useEffect } from 'react';
import { useTransactionStore } from '../store/transactionStore';
import './LedgerModal.css';

interface LedgerModalProps {
  onClose: () => void;
}

export function LedgerModal({ onClose }: LedgerModalProps) {
  const { transactions, isLoading, error, nextCursor, fetchTransactions, reset } = useTransactionStore();

  useEffect(() => {
    reset();
    fetchTransactions(true);
  }, [fetchTransactions, reset]);

  return (
    <div className="modal-backdrop">
      <div className="ledger-modal pixel-box">
        <div className="ledger-header">
          <h2>Spore Ledger</h2>
          <button className="btn-close" onClick={onClose}>X</button>
        </div>
        
        {error && <div className="ledger-error">{error}</div>}

        <div className="ledger-list">
          {transactions.map((t, index) => {
            const id = t._id || t.id || index.toString();
            const isPositive = t.amount > 0;
            const description = t.description || t.reason || 'Unknown transaction';
            const dateStr = t.createdAt || t.timestamp;
            const date = dateStr ? new Date(dateStr).toLocaleString() : 'Just now';

            return (
              <div key={id} className="ledger-item">
                <div className="ledger-item-info">
                  <span className="ledger-desc">{description}</span>
                  <span className="ledger-date">{date}</span>
                </div>
                <div className={`ledger-amount ${isPositive ? 'positive' : 'negative'}`}>
                  {isPositive ? '+' : ''}{t.amount}
                </div>
              </div>
            );
          })}
          
          {transactions.length === 0 && !isLoading && !error && (
            <div className="empty-ledger">No transactions yet. Complete some quests!</div>
          )}

          {isLoading && <div className="ledger-loading">Loading records...</div>}
        </div>

        {nextCursor && !isLoading && (
          <button className="btn-load-more" onClick={() => fetchTransactions()}>
            Load Older Records
          </button>
        )}
      </div>
    </div>
  );
}
