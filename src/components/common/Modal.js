import React, { useEffect } from 'react';

function Modal({ isOpen, onClose, children, ariaLabel = 'Dialog' }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-panel" role="dialog" aria-modal="true" aria-label={ariaLabel}>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close dialog">×</button>
        <div>{children}</div>
      </section>
    </div>
  );
}

export default Modal;
