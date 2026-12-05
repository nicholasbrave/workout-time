# Workout Time

A workout timer and round tracker (AMRAP), built as an installable web app with React and Vite.

Live: https://nicholasbrave.github.io/workout-time/

## Develop

```sh
npm install
npm run dev
```

## Release

1. Bump `version` in `package.json` (it's shown at the bottom of the Workout tab).
2. Commit and push to `main`. GitHub Actions builds the app and publishes it to GitHub Pages.
3. Open the app on your phone, go to the Workout or Log tab, and tap **Reload** on the "New version available" banner.

Workouts and history are stored on the device (localStorage), not on the server. To move them to another install, use **Backup** at the bottom of the Log tab: Copy backup on one, Restore on the other.
