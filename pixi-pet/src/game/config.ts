/**
 * Numbers and colours that tune the game, kept in one place so they are easy
 * to find and change.
 */
export const GAME_CONFIG = {
  background: "#7c95be",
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
  startButton: {
    width: 180,
    height: 60,
    radius: 12,
    colors: { default: "#dce3db", hover: "#21eaa7", pressed: "#1787d6" },
    textColor: "#4a4a4a",
  },
} as const;
