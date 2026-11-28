# Manin Studio Agent Office

Private 3D office prototype for Orca. Version 0.2.0.

## Preview
Node.js 22.12+.
```sh
npm install --ignore-scripts
npm test
npm run build
npm run dev -- --port 5173 --strictPort
```
Use http://localhost:5173 locally or forward the port through SSH. Do not expose the development server publicly.

## Features
- Seven independent procedural streetwear agent models, seated poses, articulated head and arms.
- Isometric cyber-loft with original procedural artwork, rounded furniture, glass partitions, meeting area, coffee bar, server racks and decorative animated core.
- Camera orbit, zoom, top view, lighting switch, pause and agent selection.
- Explicit demonstration mode, status labels and selection rings.

## Integration status
The scene currently uses demo data by default. Dashboard textures and the animated core are decorative, not real metrics. The Orca manifest and host bridge remain provisional; do not install into production until validated against the installed Orca SDK and real agent ID/status methods. No arbitrary shell commands, agent mutation or external network requests are implemented by the application. Dependency installation requires registry access; review and commit a lockfile before release.

## Development
The scene uses Three.js with local bundled dependencies. No Bot World code or assets are included. Project code is private and proprietary; dependencies have their own licenses.
