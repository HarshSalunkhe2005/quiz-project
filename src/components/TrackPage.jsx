import quiz from '../data/questions.json';

const LANES = [0, 1, 2, 3, 4, 5];

/** The page frame: a running track with the quiz title on one side, the content on the other. */
const TrackPage = ({ children, overlay }) => (
  <div className="track-page">
    <header className="track">
      <svg className="track-lanes" viewBox="0 0 800 900" preserveAspectRatio="xMinYMax slice" fill="none" aria-hidden="true">
        {LANES.map((lane) => (
          <path key={lane} pathLength="1" style={{ '--i': lane }}
            d={`M ${470 + lane * 62} 900 V 560 A ${470 + lane * 62} ${470 + lane * 62} 0 0 0 0 ${90 - lane * 62}`} />
        ))}
      </svg>
      <h1 className="track-title">{quiz.quizTitle}</h1>
      {overlay}
    </header>
    <main className="panel">
      <div className="panel-body">{children}</div>
    </main>
  </div>
);

export default TrackPage;
