import { describe, expect, it } from "vitest";

import { SlotMachine, lineWin } from "@/game/slot/slotMachine.ts";

const pays = { 3: 5, 4: 20, 5: 100 };
const rules = { startBalance: 100, bets: [1, 10, 50], startBet: 10, pays };

describe("lineWin", () => {
  it.each([
    { row: ["a", "a", "a", "b", "a"], win: 50 },
    { row: ["a", "a", "a", "a", "b"], win: 200 },
    { row: ["a", "a", "a", "a", "a"], win: 1000 },
    // Only a run from the left counts
    { row: ["b", "a", "a", "a", "a"], win: 0 },
    { row: ["a", "a", "b", "b", "b"], win: 0 },
  ])("pays $win for $row", ({ row, win }) => {
    expect(lineWin(row, 10, pays)).toBe(win);
  });
});

describe("SlotMachine", () => {
  it("starts with the configured balance and bet", () => {
    const machine = new SlotMachine(rules);
    expect(machine.balance).toBe(100);
    expect(machine.bet).toBe(10);
  });

  it("steps the bet and stops at both ends", () => {
    const machine = new SlotMachine(rules);
    machine.changeBet(1);
    expect(machine.bet).toBe(50);
    expect(machine.canChangeBet(1)).toBe(false);
    machine.changeBet(1);
    expect(machine.bet).toBe(50);

    machine.changeBet(-1);
    machine.changeBet(-1);
    expect(machine.bet).toBe(1);
    expect(machine.canChangeBet(-1)).toBe(false);
  });

  it("takes the bet when a spin starts, and pays when it ends", () => {
    const machine = new SlotMachine(rules);
    expect(machine.startSpin()).toBe(true);
    expect(machine.balance).toBe(90);
    expect(machine.spinning).toBe(true);

    expect(machine.finishSpin(["a", "a", "a", "x", "y"])).toBe(50);
    expect(machine.balance).toBe(140);
    expect(machine.spinning).toBe(false);
  });

  it("allows one spin at a time, and no bet change during it", () => {
    const machine = new SlotMachine(rules);
    machine.startSpin();
    expect(machine.canSpin).toBe(false);
    expect(machine.startSpin()).toBe(false);
    expect(machine.canChangeBet(-1)).toBe(false);
    expect(machine.balance).toBe(90);
  });

  it("can't spin without enough money for the bet", () => {
    const machine = new SlotMachine({ ...rules, startBalance: 5 });
    expect(machine.canSpin).toBe(false);
    expect(machine.startSpin()).toBe(false);
    machine.changeBet(-1);
    expect(machine.canSpin).toBe(true);
  });
});
