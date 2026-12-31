/**
 * Numbers and colours that tune the game, kept in one place so they are easy
 * to find and change.
 */
export const GAME_CONFIG = {
  background: "#7c95be",
  /**
   * Font for every Pixi text, loaded in assets.ts (Fredoka: rounded and
   * friendly, easy to read even small. SIL Open Font License, see
   * public/assets/fonts/OFL.txt). The fallback is used if a text is drawn
   * before the font has loaded.
   */
  fontFamily: "Fredoka, sans-serif",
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
  /** The on/off switch made by game/elements/toggle.ts */
  toggle: {
    width: 64,
    height: 34,
    onColor: "#21eaa7",
    offColor: "#2b2d42",
    knobColor: "#ffffff",
    /** Space between the switch and its label, in pixels */
    gap: 12,
    textColor: "#ffffff",
    fontSize: 20,
    /** Seconds the knob takes to slide across */
    duration: 0.15,
  },
  /** The "Ticker" tab: rotation with and without deltaTime */
  tickerDemo: {
    /** Radians added per frame (60 fps) */
    spinSpeed: 0.05,
    spriteScale: 3,
    /** Distance between the centres of the two sprites, in pixels */
    spacing: 300,
    /** FPS limit the button switches on */
    fpsLimit: 30,
    textColor: "#ffffff",
  },
  /** The "Sine wave" tab: movement along a sine wave driven by time */
  sineWave: {
    /** How far the bunny goes up and down from the middle line, in pixels */
    amplitude: 80,
    /** Seconds for one full up-and-down cycle */
    period: 5,
    /** Horizontal length of one cycle, in pixels */
    wavelength: 300,
    /** How many cycles fit across the track before the bunny wraps around */
    waves: 5,
    lineColor: "#ffffff",
    textColor: "#ffffff",
  },
  /** The "Coin rain" tab: falling coins with a HUD on top */
  coinRain: {
    coinCount: 50,
    /** Radius of the coin drawing, in pixels, before random scaling */
    coinRadius: 22,
    /** Each coin gets a random size between these scales */
    minScale: 0.6,
    maxScale: 1.1,
    /** Fall speed, in pixels per frame at 60 fps */
    minSpeed: 2,
    maxSpeed: 6,
    /** Biggest spin, in radians per frame at 60 fps (either direction) */
    maxSpin: 0.08,
    hud: {
      height: 76,
      color: "#1b2233",
      alpha: 0.85,
      /** Space between the HUD's edge and its contents, in pixels */
      padding: 16,
      counterColor: "#ffd23f",
      counterFontSize: 30,
      /** Room kept free on the left for the "Pixi PET" title React draws */
      leftInset: 110,
    },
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
  /** The dim panels with a title that demos sit in (game/elements/panel.ts) */
  panel: {
    color: "#1b2233",
    alpha: 0.35,
    radius: 16,
    titleColor: "#ffd23f",
    textColor: "#ffffff",
    /** Where a panel's content starts, below its title and hint */
    contentTop: 80,
  },
  /** The "Event System" tab: hover and click, drag and drop, bubbling */
  eventSystem: {
    /** Size of each of the three panels, in pixels */
    panelWidth: 300,
    panelHeight: 480,
    /** Space between the panels, in pixels */
    gap: 24,
    textColor: "#ffffff",
    bunnyScale: 4,
    /** Colour the bunny takes while the pointer is over it */
    hoverTint: "#ff6b6b",
    /** See-through while it is being dragged */
    dragAlpha: 0.7,
    /** Fill colours of the nested boxes, outermost first */
    levelColors: ["#3a86ff", "#8338ec", "#ff006e"],
  },
  /** The "Hit area and Button State" tab */
  hitAreaDemo: {
    /** Space between the two panels, in pixels */
    gap: 24,
    hitPanel: { width: 440, height: 460 },
    /** Size of each of the three Button panels */
    buttonPanel: { width: 300, height: 460 },
    /** How many lines the event log keeps */
    logLines: 8,
    /** The clickable panel the nested button sits on */
    clickablePanelColor: "#2b3550",
    clickablePanelFlash: "#ffd23f",
    bunnyScale: 3,
    /** Extra room the padded hit area adds on every side, in texture pixels */
    padding: 10,
    /** Radius of the round hit area, in texture pixels */
    circleRadius: 9,
    hoverTint: "#ff6b6b",
    outlineColor: "#21eaa7",
    textColor: "#ffffff",
  },
  /** The Button class in game/elements/stateButton.ts */
  stateButton: {
    /** Size of the drawn rect button; the atlas one is its picture's size */
    width: 220,
    height: 64,
    radius: 16,
    fontSize: 22,
    /**
     * Radius of the round button, in pixels. The atlas picture is drawn by
     * tools/make-atlas.py, which uses the same number.
     */
    circleRadius: 44,
    /** How much bigger the round button's clickable circle is, in pixels */
    touchPadding: 24,
    /** Label colour of each state, for both skins */
    textColors: {
      idle: "#ffffff",
      hover: "#ffffff",
      pressed: "#dfe7f5",
      disabled: "#a0a6b5",
    },
    /** The "drawn" skin: one white shape, coloured with tint per state */
    drawn: {
      idle: { color: "#2b2d42", scale: 1 },
      hover: { color: "#4361ee", scale: 1.05 },
      pressed: { color: "#1d3bb3", scale: 0.95 },
      disabled: { color: "#5c6378", scale: 1 },
    },
    /**
     * The "atlas" skin: a picture per state from the UI atlas. textOffsetY
     * keeps the label centred on the button's face, which sits higher or
     * lower in each picture.
     */
    atlas: {
      idle: { scale: 1, textOffsetY: -2 },
      hover: { scale: 1.05, textOffsetY: -2 },
      pressed: { scale: 0.97, textOffsetY: 2 },
      disabled: { scale: 1, textOffsetY: 2 },
    },
  },
  /** The "Spritesheets and AnimatedSprite" tab */
  spritesheets: {
    /** Space between the panels, in pixels */
    gap: 24,
    atlasPanel: { width: 420, height: 520 },
    buttonPanel: { width: 300, height: 520 },
    coinPanel: { width: 500, height: 520 },
    /** Size the whole atlas is shown at, in pixels */
    atlasPreviewWidth: 380,
    coinScale: 2.5,
    /** Frames per frame: 0.15 at 60 fps is 9 coin frames a second */
    coinSpeed: 0.15,
    textColor: "#ffffff",
  },
  /** The "Adaptive Layout" tab: a small slot screen that fits any screen */
  adaptiveLayout: {
    /**
     * Draws the design area (and the safe area) as outlines, to check the
     * layout while working on it. The tab's "Design area" switch starts
     * from this value.
     */
    showDesignArea: true,
    /**
     * The size the game is designed at, one per orientation. Everything in
     * the game world is placed in these coordinates; layout() then scales
     * the whole world to fit the real screen.
     */
    design: {
      landscape: { width: 1280, height: 720 },
      portrait: { width: 720, height: 1280 },
    },
    /** Reels: columns x rows of icon cells */
    columns: 5,
    rows: 3,
    /** Size of one reel cell, in design pixels */
    cellSize: { landscape: 120, portrait: 132 },
    /** Centre of the reels, in design pixels */
    reelsCentre: {
      landscape: { x: 640, y: 340 },
      portrait: { x: 360, y: 560 },
    },
    /** Centre of the title, in design pixels */
    titleCentre: { landscape: { x: 640, y: 90 }, portrait: { x: 360, y: 230 } },
    /** Space between the HUD and the screen edge, in screen pixels */
    hudMargin: 16,
    /** The HUD follows the world's scale, but stays between these */
    minUiScale: 0.6,
    maxUiScale: 1.25,
    /**
     * Where each HUD item sits, per orientation: which screen edges it
     * hangs on (h: left | center | right, v: top | center | bottom), plus
     * an extra offset in HUD pixels. Nothing here is an absolute position,
     * so the HUD follows any screen size.
     */
    hud: {
      landscape: {
        balance: { h: "left", v: "bottom", x: 0, y: 0 },
        spin: { h: "right", v: "center", x: 0, y: 0 },
        bet: { h: "center", v: "bottom", x: 0, y: 0 },
      },
      portrait: {
        balance: { h: "center", v: "top", x: 0, y: 0 },
        spin: { h: "center", v: "bottom", x: 0, y: -100 },
        bet: { h: "center", v: "bottom", x: 0, y: 0 },
      },
    },
    /**
     * Insets the "Fake notch" switch pretends the screen has, in CSS
     * pixels, roughly an iPhone 15's. Desktop browsers report 0 for the
     * real safe area, so this is how to test it there.
     */
    fakeNotch: {
      portrait: { top: 59, right: 0, bottom: 34, left: 0 },
      landscape: { top: 0, right: 59, bottom: 21, left: 59 },
    },
    startBalance: 1000,
    bets: [1, 2, 5, 10, 20, 50],
    background: { top: "#2b1055", bottom: "#7597de" },
    reelsColor: "#1b2233",
    titleColor: "#ffd23f",
    textColor: "#ffffff",
    designAreaColor: "#21eaa7",
    safeAreaColor: "#ff4d6d",
  },
  /** The "Masks, filters, blend modes" tab: five small demos */
  masksFilters: {
    /** Space between the panels, in pixels */
    gap: 24,
    /** Every panel's size; panels wrap into as many columns as fit best */
    panel: { width: 440, height: 390 },
    /** The masked window from the task: 400 x 200 */
    window: { width: 400, height: 200 },
    /** The picture moving behind the window, bigger than the window */
    windowContent: { width: 760, height: 380 },
    /** Radius of the spotlight's hole, in pixels */
    spotlightRadius: 60,
    /** How dark the spotlight's cover is (0 = clear, 1 = black) */
    spotlightDarkness: 0.85,
    /** BlurFilter settings for the modal's background */
    blur: { strength: 8, quality: 4 },
    /** How many icons bounce behind the modal */
    bouncers: 40,
    /** Symbols in the "win glow" row */
    glowSymbols: 5,
    glowColor: "#ffd23f",
    /** How many icons the "disabled button" stress test greys out */
    stressCount: 300,
    /** tint multiplies every colour: this grey keeps 40% of each */
    disabledTint: "#666666",
    areaColor: "#0e1220",
    textColor: "#ffffff",
    windowColors: { top: "#ff9a8b", bottom: "#6a82fb" },
  },
  /** The "Slot Control Panel" mini-project */
  slotPanel: {
    startBalance: 1000,
    /** The bets the − and + buttons step through, and the one to start on */
    bets: [1, 2, 5, 10, 20, 50, 100],
    startBet: 10,
    /**
     * Pays for the middle row: this many equal symbols from the left win
     * the bet times this much
     */
    pays: { 3: 5, 4: 20, 5: 100 },
    reels: {
      columns: 5,
      rows: 3,
      /** One symbol's square, in design pixels */
      cell: 120,
      /** Space between two reels */
      gap: 10,
      /** Padding of the dark frame around the reels */
      padding: 16,
      /** Symbol size inside its cell */
      symbolSize: 92,
      /**
       * How far each reel travels per spin, in symbols, and for how long.
       * Each next reel goes a bit further and longer, so they stop one by
       * one from left to right.
       */
      normal: { symbols: 10, extraPerReel: 3, duration: 1.1, extraTime: 0.25 },
      fast: { symbols: 5, extraPerReel: 1, duration: 0.45, extraTime: 0.08 },
    },
    /**
     * The world (title + reels) is laid out in these design pixels, then
     * scaled to fit the space above the HUD
     */
    world: { width: 760, height: 500 },
    /** Height of the bottom HUD panel, in design pixels, per orientation */
    hudHeight: { landscape: 130, portrait: 250 },
    /** The HUD scales with the screen, but stays readable on phones */
    minUiScale: 0.55,
    maxUiScale: 1.2,
    /** Screen widths the HUD is designed for (uiScale 1) */
    designWidth: { landscape: 1280, portrait: 720 },
    margin: 20,
    /** Where each HUD item hangs inside the HUD panel (see anchorTo) */
    hud: {
      landscape: {
        balance: { h: "left", v: "center", x: 0, y: 0 },
        spin: { h: "center", v: "center", x: 0, y: -24 },
        bet: { h: "right", v: "center", x: 0, y: 0 },
      },
      portrait: {
        balance: { h: "left", v: "bottom", x: 0, y: 0 },
        spin: { h: "center", v: "top", x: 0, y: -40 },
        bet: { h: "right", v: "bottom", x: 0, y: 0 },
      },
    },
    /** The Spin button is drawn the atlas circle's size, then scaled up */
    spinScale: 1.3,
    /** The Spin button's own look (game/slot/spinSkin.ts) */
    spinLook: {
      faces: {
        idle: { top: "#ff9b45", bottom: "#e8243c" },
        hover: { top: "#ffb366", bottom: "#ff3d55" },
        pressed: { top: "#e0702f", bottom: "#b81a30" },
        disabled: { top: "#a3a9b6", bottom: "#5c6378" },
      },
      rim: { top: "#fff3b0", bottom: "#c4860f", shine: "#ffffff" },
      glow: "#ffcf4a",
    },
    /**
     * The settings button's soft 3D ("neumorphic") look
     * (game/slot/gearSkin.ts). Neumorphism makes a button look pressed out
     * of the surface it sits on, so `surface` is close to the background's
     * top colour, with a darker shadow one way and a lighter one the other.
     */
    gearLook: {
      surface: { light: "#2c406d", dark: "#111a33" },
      shadow: "#03060e",
      highlight: "#4d6aad",
      gear: { light: "#f2f5ff", dark: "#9aa6c8" },
      hoverGear: { light: "#fff3b0", dark: "#e0a526" },
    },
    smallButtonScale: 0.62,
    /** Coin frames per frame for the spinning icon (0.25 = 15 a second) */
    coinSpeed: 0.25,
    blur: { strength: 10, quality: 4 },
    /** How long the settings modal takes to fade in and out, in seconds */
    modalFade: 0.2,
    background: { top: "#14213d", bottom: "#4a2c6e" },
    panelColor: "#0d1321",
    frameColor: "#1b2233",
    cellColor: "#26304a",
    titleColor: "#ffd23f",
    textColor: "#ffffff",
    winColor: "#21eaa7",
  },
  startButton: {
    width: 180,
    height: 60,
    radius: 12,
    colors: { default: "#dce3db", hover: "#21eaa7", pressed: "#1787d6" },
    textColor: "#4a4a4a",
  },
} as const;
