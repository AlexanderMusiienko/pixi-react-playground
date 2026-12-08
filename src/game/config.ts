/**
 * Numbers and colours that tune the game, kept in one place so they are easy
 * to find and change.
 */
export const GAME_CONFIG = {
  background: "#7c95be",
  /**
   * Font for every Pixi text, loaded in assets.ts (Pixelify Sans, SIL Open
   * Font License, see public/assets/fonts/OFL.txt). The fallback is used if
   * a text is drawn before the font has loaded.
   */
  fontFamily: "Pixelify Sans, sans-serif",
  /** Empty space kept around the content when it is fitted to the screen */
  margin: 40,
  /** Width and height of the 3D cube view, in pixels */
  cubeSize: 300,
  grid: {
    columns: 10,
    rows: 10,
    /** Distance between neighbouring cells, in pixels */
    cellSize: 40,
    /** Gap between the button and the grid, in pixels */
    gapAbove: 20,
  },
  solarSystem: {
    /** Radii of the bodies, in pixels */
    sunRadius: 50,
    planetRadius: 20,
    moonRadius: 8,
    /** Distance from the centre of each body to what it circles, in pixels */
    planetOrbit: 220,
    moonOrbit: 50,
    /** Turn speeds, in radians per frame at 60 fps (Math.PI * 2 = one turn) */
    planetOrbitSpeed: 0.01,
    moonOrbitSpeed: 0.05,
    planetSpinSpeed: 0.03,
    colors: {
      sun: "#ffd23f",
      planet: "#3a86ff",
      planetSpot: "#1d4ea8",
      moon: "#d9d9d9",
      orbit: "#ffffff",
    },
  },
  /** The plain Pixi button made by game/elements/button.ts */
  button: {
    width: 200,
    height: 56,
    radius: 14,
    color: "#2b2d42",
    hoverColor: "#4361ee",
    textColor: "#ffffff",
    fontSize: 18,
  },
  /** The "UI basics" tab: two buttons, a colour grid and a balance counter */
  uiBasics: {
    /** Space between the buttons and the panels, and between the panels */
    gap: 24,
    colorGrid: {
      columns: 10,
      rows: 10,
      /** Distance between neighbouring cells, in pixels */
      cellSize: 30,
      /** Empty space between cells, in pixels */
      cellGap: 3,
      /** How fast the colours move, in full colour-wheel turns per second */
      hueSpeed: 0.15,
      /** Colour difference between neighbouring diagonals, in degrees */
      hueStep: 12,
    },
    balance: {
      width: 300,
      start: 1000,
      /** Seconds between two wins */
      winInterval: 1.5,
      /** Biggest single win; each win is a random amount up to this */
      maxWin: 250,
      /** Seconds the counter takes to roll up to the new balance */
      rollDuration: 0.8,
      textColor: "#ffffff",
      captionColor: "#dfe7f5",
    },
  },
  startButton: {
    width: 180,
    height: 60,
    radius: 12,
    colors: { default: "#dce3db", hover: "#21eaa7", pressed: "#1787d6" },
    textColor: "#4a4a4a",
  },
} as const;
