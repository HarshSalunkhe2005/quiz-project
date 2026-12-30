import { todayIST } from '../lib/clock';

/** Downloads the leaderboard as an Excel file. The library is large, so it only loads when needed. */
export async function exportResults(results) {
  const XLSX = await import('xlsx');
  const rows = results.map((result, i) => ({
    Rank: i + 1,
    Name: result.name,
    Class: result.class,
    School: result.school,
    Score: result.score,
    'Time (s)': (result.total_time_ms / 1000).toFixed(2),
  }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Results');
  XLSX.writeFile(workbook, `results_${todayIST()}.xlsx`);
}
