const Leaderboard = ({ results, isLoading, emptyText, onRemove }) => {
  if (!results.length) return <p className="empty" role="status">{isLoading ? 'Fetching results…' : emptyText}</p>;

  return (
    <table className="board" aria-busy={isLoading}>
      <thead>
        <tr>
          <th scope="col">Rank</th>
          <th scope="col">Name</th>
          <th scope="col">Class</th>
          <th scope="col">School</th>
          <th scope="col">Score</th>
          <th scope="col">Time (s)</th>
          <th scope="col"><span className="sr-only">Remove</span></th>
        </tr>
      </thead>
      <tbody>
        {results.map((result, i) => (
          <tr key={result.id}>
            <td className="board-rank">{i + 1}</td>
            <td className="board-name">{result.name}</td>
            <td className="board-class">{result.class}</td>
            <td className="board-school">{result.school}</td>
            <td className="board-score">{result.score}</td>
            <td className="board-time">{(result.totalMs / 1000).toFixed(2)}</td>
            <td className="board-remove">
              <button type="button" className="btn btn-quiet" onClick={() => onRemove(result)} aria-label={`Remove ${result.name}`}>Remove</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default Leaderboard;
