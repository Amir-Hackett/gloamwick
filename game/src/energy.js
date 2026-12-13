// Energy: refilled to the maximum at the start of each player turn, spent by playing cards.

export const BASE_ENERGY = 3;

export function createEnergy(max = BASE_ENERGY) {
  return { current: 0, max };
}

export function refillEnergy(energy) {
  energy.current = energy.max;
}

export function canAfford(energy, cost) {
  return energy.current >= cost;
}

export function spendEnergy(energy, cost) {
  energy.current -= cost;
}

export function gainEnergy(energy, amount) {
  energy.current += amount;
}
