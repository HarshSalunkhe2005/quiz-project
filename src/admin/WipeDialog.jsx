import { forwardRef } from 'react';

const WipeDialog = forwardRef(function WipeDialog({ participants, onConfirm }, ref) {
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="wipe-title">
      <form method="dialog">
        <h2 id="wipe-title">Wipe all scores?</h2>
        <p>This deletes the scores of all {participants} participants. It cannot be undone, so export them first if you need them.</p>
        <div className="dialog-actions">
          <button className="btn" autoFocus>Keep scores</button>
          <button className="btn btn-danger" onClick={onConfirm}>Wipe all scores</button>
        </div>
      </form>
    </dialog>
  );
});

export default WipeDialog;
