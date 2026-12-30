/**
 * The rules of the slot, with no Pixi in it: the balance, the bet, whether
 * a spin may start, and what a spin pays. The scene asks this object and
 * draws what it says, so the rules can be unit tested on their own (see
 * slotMachine.test.ts).
 */

type SlotRules = {
  startBalance: number;
  /** The bets to step through, smallest first */
  bets: readonly number[];
  startBet: number;
  /** Equal symbols in a row from the left → multiplier of the bet */
  pays: Readonly<Record<number, number>>;
};

/**
 * What a row of symbols pays: the run of equal symbols from the left,
 * looked up in `pays`. ["gem", "gem", "gem", "star", "gem"] is a run of 3.
 */
export function lineWin(
  row: readonly string[],
  bet: number,
  pays: Readonly<Record<number, number>>,
): number {
  const first = row[0];
  let run = 0;
  while (run < row.length && row[run] === first) run++;
  return (pays[run] ?? 0) * bet;
}

export class SlotMachine {
  private readonly rules: SlotRules;
  private betIndex: number;
  private balanceValue: number;
  private spinningValue = false;

  constructor(rules: SlotRules) {
    this.rules = rules;
    this.balanceValue = rules.startBalance;
    this.betIndex = Math.max(0, rules.bets.indexOf(rules.startBet));
  }

  get balance() {
    return this.balanceValue;
  }

  get bet(): number {
    return this.rules.bets[this.betIndex] ?? 0;
  }

  get spinning() {
    return this.spinningValue;
  }

  /** The bet can't change mid-spin, and stops at both ends of the list */
  canChangeBet(by: -1 | 1) {
    const next = this.betIndex + by;
    return !this.spinningValue && next >= 0 && next < this.rules.bets.length;
  }

  changeBet(by: -1 | 1) {
    if (this.canChangeBet(by)) this.betIndex += by;
  }

  /** One spin at a time, and only with enough money for the bet */
  get canSpin() {
    return !this.spinningValue && this.balanceValue >= this.bet;
  }

  /** Takes the bet. Returns false (and changes nothing) if it can't spin. */
  startSpin(): boolean {
    if (!this.canSpin) return false;
    this.balanceValue -= this.bet;
    this.spinningValue = true;
    return true;
  }

  /** Ends the spin, pays the middle row's win and returns it */
  finishSpin(middleRow: readonly string[]): number {
    if (!this.spinningValue) return 0;
    this.spinningValue = false;
    const win = lineWin(middleRow, this.bet, this.rules.pays);
    this.balanceValue += win;
    return win;
  }
}
