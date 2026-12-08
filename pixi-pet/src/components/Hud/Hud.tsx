import "./Hud.css";

type HudProps = {
  /** The main scene's score. Left out on tabs that have no score. */
  score?: { rounds: number; bunnies: number };
};

/** HTML overlay drawn by React on top of the Pixi canvas */
export function Hud({ score }: HudProps) {
  return (
    <div className="hud">
      <h1>Pixi PET</h1>
      {/* `&&` renders nothing when score is undefined */}
      {score && (
        <p>
          Rounds: {score.rounds} · Bunnies: {score.bunnies}
        </p>
      )}
    </div>
  );
}
