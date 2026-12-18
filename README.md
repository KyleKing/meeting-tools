# meeting-tools

A meeting clock that gives each person an equal turn. Type the roster once as groups, toggle who is here for today's meeting, and the clock shuffles the speaking order and shows time left, the current speaker, and that speaker's turn budget. The budget splits the time left, minus the wrap-up reserve, across the people still to speak.

The roster lives in the browser's localStorage and nothing is sent anywhere. Press Space or N to start and to advance. Live at https://kyleking.github.io/meeting-tools/.

## Run locally

```sh
mise install
pnpm install
pnpm serve   # http://localhost:8000
pnpm test    # Playwright runs the clock through a short meeting
```
