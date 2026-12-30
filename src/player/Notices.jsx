import { formatDate, formatTime } from '../lib/schedule';

const Opening = ({ quiz }) => <><b>{formatDate(quiz.opensAt)}</b> at <b>{formatTime(quiz.opensAt)} IST</b></>;

export const NotStarted = ({ quiz }) => (
  <>
    <h2>Sprint Not Started</h2>
    <p className="lead">The competition window opens on <Opening quiz={quiz} />.</p>
    <p>Keep this page open. It starts by itself when the window opens.</p>
  </>
);

export const NothingPlanned = () => (
  <>
    <h2>No Sprint Yet</h2>
    <p className="lead">The next competition has not been announced. Please check back later.</p>
  </>
);

export const Ended = ({ next }) => (
  <>
    <h2>Sprint Ended</h2>
    <p className="lead">The competition window for today has closed.</p>
    <p>Thank you for participating!{next && <> The next one opens on <Opening quiz={next} />.</>}</p>
  </>
);

export const AlreadyPlayed = () => (
  <>
    <h2>Sprint Completed</h2>
    <p className="lead">You have already participated in this competition.</p>
  </>
);

export const WrongTimezone = () => (
  <>
    <h2>Timezone Mismatch</h2>
    <p className="lead">
      To ensure a fair competition, please disable any VPNs and set your device clock to <b>India Standard Time (IST)</b>.
    </p>
    <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Retry connection</button>
  </>
);

export const Problem = ({ message, onRetry }) => (
  <div role="alert">
    <h2>Something Went Wrong</h2>
    <p className="lead">{message}</p>
    <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button>
  </div>
);
