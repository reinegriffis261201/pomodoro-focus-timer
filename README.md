# Pomodoro Focus Timer 🍅

A Pomodoro timer that helps you work in focused sprints: 25 minutes of focus, 5 minutes of short break, and a 15-minute long break after every 4 focus sessions.

## Features

- Focus / short break / long break modes with a progress ring and live countdown in the tab title
- Start, pause, reset and skip controls
- Custom durations (focus, short break, long break), optional end-of-session sound (Web Audio, no files) and auto-start of the next session
- A "what are you working on?" field shown under the timer
- Today's task list with checkboxes — saved in the browser
- Daily stats: focus sessions today, total sessions, current cycle (of 4), minutes focused today — saved in `localStorage`, nothing leaves your device

## How it works

1. Pick a task and press **Start**.
2. Focus for 25 minutes, then take a 5-minute break.
3. After 4 focus sessions, take a 15-minute long break.
4. Repeat — counts reset each day, totals keep growing.

## Run it

Open `index.html` in a browser, or serve the folder with any static host. No build step, no server, no API key, no account.

## Files

- `index.html` — page structure
- `styles.css` — dark, responsive styling
- `app.js` — timer logic, stats and task list (localStorage)
