import "./Hud.css";

type HudProps = {
  rounds: number;
  bunnies: number;
};

/** HTML overlay drawn by React on top of the Pixi canvas */
export function Hud({ rounds, bunnies }: HudProps) {
  return (
    <div className="hud">
      <h1>Pixi PET</h1>
      <p>
        Rounds: {rounds} · Bunnies: {bunnies}
      </p>
    </div>
  );
}
