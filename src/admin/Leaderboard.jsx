const Leaderboard = ({ results, isLoading }) => {
  if (!results.length) return <p className="empty" role="status">{isLoading ? 'Fetching results…' : 'No qualifiers found.'}</p>;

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
            <td className="board-time">{(result.total_time_ms / 1000).toFixed(2)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default Leaderboard;
