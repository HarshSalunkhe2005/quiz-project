# Sunday Sprint Quiz

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)

A timed quiz for school students, played in a fixed window. Built with React and Vite, stored in Supabase, hosted on Netlify.

Students enter their name, class and school, read the rules in English, Hindi or Marathi, and answer each question against a 15-second clock. Admins sign in at `/admin` to see the leaderboard, export it to Excel and change the schedule.

## Fair play

- **Schedule**: the quiz only opens between the start and end time, on the sprint date if one is set. The time comes from the web server, not from the student's device.
- **India only**: the device clock must be on Indian Standard Time.
- **Refresh**: a refresh returns to the same question with the same clock.
- **One attempt**: Double Guard blocks a repeated name, class and school. Anti-Refresh allows one attempt a day on each device.
- **Limits**: the questions, answers and score are handled in the browser, so a determined student could still send a false score.

## Code

| Folder | What is in it |
|---|---|
| `src/player` | The screens a student sees |
| `src/admin` | Sign-in, leaderboard and settings, loaded only at `/admin` |
| `src/components` | Parts shared by both |
| `src/lib` | Schedule, clock, attempt and database calls, with no React in them |
| `src/data` | Questions and instructions |
| `supabase/security.sql` | Who may read and change what |

To change the quiz, edit `src/data/questions.json` and run `npm test`, which checks that every answer matches one of its options.

## Tech Stack

- **Frontend**: React 18, Vite
- **Backend & Database**: Supabase (PostgreSQL)
- **Data Export**: XLSX
- **Hosting Target**: Netlify

## Getting Started

### Prerequisites

- Node.js 22 or newer
- A Supabase project with your database schema configured

### Installation

1. Clone the repository and navigate into the directory:
   ```bash
   cd quiz-project
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Environment Variables:
   Create a `.env` file in the root directory and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. Set up the database rules: run `supabase/security.sql` in the Supabase SQL Editor. Players can then only read the settings and submit a result.

5. Add an admin: create the user under **Authentication > Users**, then run the last line of `supabase/security.sql` with their email. Admins sign in at `/admin`.

6. Start the development server:
   ```bash
   npm run dev
   ```

### Tests

```bash
npm test
```

### Building for Production

To create an optimized production build:

```bash
npm run build
```

You can preview the built application locally using:

```bash
npm run preview
```