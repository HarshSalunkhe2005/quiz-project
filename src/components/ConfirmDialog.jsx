import { useEffect, useRef } from 'react';

/** Asks before something is deleted. Shown for as long as it is rendered. */
const ConfirmDialog = ({ title, children, confirmLabel, cancelLabel = 'Cancel', onConfirm, onCancel }) => {
  const ref = useRef(null);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="dialog-title" onCancel={(event) => { event.preventDefault(); onCancel(); }}>
      <h2 id="dialog-title">{title}</h2>
      <p>{children}</p>
      <div className="dialog-actions">
        <button type="button" className="btn" autoFocus onClick={onCancel}>{cancelLabel}</button>
        <button type="button" className="btn btn-danger" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;
