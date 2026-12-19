export class EconomySystem {
  constructor(private readonly readBalance: () => number, private readonly writeBalance: (value: number) => void) {}
  public get balance(): number { return Math.max(0, Math.floor(this.readBalance())); }
  public canAfford(cost: number): boolean { return Number.isFinite(cost) && cost >= 0 && this.balance >= cost; }
  public spend(cost: number): boolean {
    if (!Number.isSafeInteger(cost) || cost < 0 || !this.canAfford(cost)) return false;
    this.writeBalance(this.balance - cost);
    return true;
  }
  public earn(amount: number): number {
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    const previous = this.balance;
    const next = Math.min(Number.MAX_SAFE_INTEGER, previous + Math.floor(amount));
    this.writeBalance(next);
    return next - previous;
  }
}
