import TrackPage from '../components/TrackPage';

const Bib = ({ name, score, outOf }) => (
  <div className="bib">
    <p>Your total score</p>
    <strong>{score}</strong>
    <p>out of {outOf}</p>
    <p className="bib-name">{name}</p>
  </div>
);

const Result = ({ name, score, outOf }) => (
  <TrackPage overlay={<Bib name={name} score={score} outOf={outOf} />}>
    <h2>Sprint Finished!</h2>
    <p className="lead">Great effort, <b>{name}</b>!</p>
    <p>Your score has been submitted. Results and rankings will be shared in the <b>School's Official Group</b>.</p>
    <p className="signoff">Thank you for participating in the Sunday Sprint Tech Edition. See you next week!</p>
  </TrackPage>
);

export default Result;
