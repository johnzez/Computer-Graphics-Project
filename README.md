# Escape the Mansion

A first-person horror escape game built with Three.js, Vite, and vanilla
JavaScript.

## Development

- `npm run dev` starts the Vite development server.
- `npm run build` creates a production build.
- `npm run preview` serves the production build locally.

## Project structure

- `src/core/` contains the scene and renderer setup.
- `src/environment/` contains the modular mansion shell and procedurally
  generated Victorian materials.
- `src/player/`, `src/interactions/`, `src/puzzles/`, `src/horror/`, and
  `src/UI/` are reserved for future game systems.
- `public/models/`, `public/textures/`, and `public/audio/` hold static assets.

The current scene contains a single-story Gothic mansion with an entrance hall,
central corridor, four connected rooms, a detailed main exit door, and
procedural parquet, wallpaper, wood, and carpet textures. Decorative lighting
and architectural trim establish the Victorian horror atmosphere. External
assets and gameplay systems such as puzzles and inventory have not been added.

## Player controls

- Click **Click to play** to lock the mouse and begin.
- Use **W**, **A**, **S**, and **D** to move. Hold **Shift** together with a
  movement key to sprint.
- Move the mouse to look around. Press **Escape** to pause and release the mouse.