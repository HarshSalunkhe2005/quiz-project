import { formatDate, formatTime } from '../lib/schedule';

export const NotStarted = ({ settings }) => (
  <>
    <h2>Sprint Not Started</h2>
    <p className="lead">
      The competition window opens {settings.dateEnabled && <>on <b>{formatDate(settings.sprintDate)}</b> </>}
      at <b>{formatTime(settings.start)} IST</b>.
    </p>
    <p>Keep this page open. It starts by itself when the window opens.</p>
  </>
);

export const Ended = () => (
  <>
    <h2>Sprint Ended</h2>
    <p className="lead">The competition window for today has closed.</p>
    <p>Thank you for participating!</p>
  </>
);

export const AlreadyPlayed = () => (
  <>
    <h2>Sprint Completed</h2>
    <p className="lead">You have already participated in today's competition.</p>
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
