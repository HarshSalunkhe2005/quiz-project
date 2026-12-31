# Sunday Sprint Quiz

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-00E599?style=for-the-badge&logo=postgresql&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

**Live: [quizairg.vercel.app](https://quizairg.vercel.app)**

A timed quiz for school students, played in a fixed window. Built with React and Vite, with its API and hosting on Vercel and its data in Neon (PostgreSQL).

Students enter their name, class and school, read the rules in English, Hindi or Marathi, and answer each question against the clock. The admin signs in at `/admin` to write quizzes, plan them ahead, see each leaderboard and export it to Excel. When no quiz is published, the home page says "No Sprint Yet".

## Adding questions

At `/admin`, choose **New quiz**. Type the questions, or fill in the Excel template and upload it. **Save draft** keeps the quiz hidden; **Publish** opens it to students at the date and time you set. If an answer key turns out to be wrong after students have played, correct it and save: every score is worked out again.

Only one published quiz can cover any moment, so two quizzes never overlap.

## Setting or resetting the admin password

Run this in the Neon SQL Editor and open the link it returns. It works once, for one hour, and signs out every other device.

```sql
select new_admin_link();
```

## Fair play

- **Scoring**: the server marks every answer. The correct answers are never sent to the student's device.
- **Time**: the server times each question too, so an impossible time is not believed and a late answer does not count.
- **Schedule**: the server opens and closes the quiz. Changing the device clock does nothing.
- **India only**: the page asks for a device clock set to Indian Standard Time.
- **Refresh**: a refresh returns to the same question with the clock still running.
- **One attempt**: Double Guard blocks a repeated name, class and school. Anti-Refresh allows one attempt in each browser.
- **Limits**: a student who invents another name, or clears the browser, can still play again.

## Code

| Folder | What is in it |
|---|---|
| `src/player` | The screens a student sees |
| `src/admin` | Sign-in, question editor and results, loaded only at `/admin` |
| `src/components` | Parts shared by both |
| `src/lib` | Schedule, clock and server calls, with no React in them |
| `server` | The API, and `schema.sql` with the tables |
| `api/index.js` | Where Vercel hands requests to `server` |
| `test` | The tests, and the local server behind `npm run dev` |

[See how the parts connect](https://gitdiagram.com/HarshSalunkhe2005/quiz-project) on GitDiagram.

## Running it

You need Node.js 22 or newer. Nothing else: local work uses a database in memory.

```bash
npm install
npm run dev     # prints the address and a link to set a local admin password
npm test
```

## Deploying

Vercel deploys every push to `main`. It needs one setting, `DATABASE_URL`, the connection string of a Neon database. The build creates or updates the tables in that database, then builds the site.

## Status

Finished. Version 2.0.0 is the final version, and no more features are planned.
