import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

function ConfirmDialog({ isOpen, title, message, confirmLabel = 'Confirm', onConfirm, onClose, busy = false, tone = 'danger' }) {
  return <Modal isOpen={isOpen} onClose={onClose} ariaLabel={title}>
    <div className="confirm-dialog"><span className={`confirm-dialog-icon confirm-dialog-${tone}`}><AlertTriangle size={20} /></span><div><h2>{title}</h2><p>{message}</p></div><div className="confirm-dialog-actions"><button className="app-button" type="button" onClick={onClose} disabled={busy}>Cancel</button><button className={`app-button confirm-dialog-submit confirm-dialog-submit-${tone}`} type="button" onClick={onConfirm} disabled={busy}>{busy ? 'Please wait…' : confirmLabel}</button></div></div>
  </Modal>;
}

export default ConfirmDialog;
