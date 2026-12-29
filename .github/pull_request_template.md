## What and why

<!-- One or two sentences: what this PR changes and why. Link the task or issue if there is one. -->

## Type of change

- [ ] ✨ Feature (new tab, scene or behaviour)
- [ ] 🐛 Bug fix
- [ ] 🧹 Tech debt / refactor (no visible change)
- [ ] ⚡ Performance
- [ ] 🔧 Tooling, CI or config
- [ ] 📝 Docs
- [ ] Other: <!-- describe -->

## Tests

- [ ] Unit tests added or updated
- [ ] Integration tests added or updated
- [ ] End-to-end tests added or updated
- [ ] No automated tests: checked by hand (describe below)

**How I checked it:**
<!-- Steps to try it, sizes or devices you tried, before/after numbers (FPS etc.). -->

## Screenshots / video

<!-- For anything visible. Drag files here. Delete this section if not needed. -->

## Checklist

- [ ] `npm run build` passes (oxlint + tsc + vite build)
- [ ] `npm run format` applied
- [ ] No `console.log` or commented-out code left behind
- [ ] Scene cleans up after itself (ticker, renderer and gsap listeners removed on `destroyed`)
- [ ] New values live in `game/config.ts`, not hard-coded
- [ ] README updated if a convention changed
