// A small netlist with one five-pin net and seven two-pin nets.
export const cells = [
  [-0.76, 0.57], [-0.78, -0.41], [-0.42, 0.36], [-0.27, -0.37], [-0.12, 0.06],
  [0.13, 0.43], [0.24, -0.21], [0.46, 0.16], [0.73, 0.55], [0.73, -0.46],
];

export const cutBudget = 4;
const largeNet = [2, 3, 4, 5, 6];
const smallNets = [[0, 2], [1, 3], [5, 8], [6, 7], [6, 9], [7, 8], [7, 9]];

const largeNetPairs = largeNet.flatMap((i, index) => largeNet.slice(index + 1).map(j => [i, j]));
export const edges = [...largeNetPairs, ...smallNets].map(([i, j], index) => {
  const [dx, dy] = cells[i].map((coordinate, axis) => coordinate - cells[j][axis]);
  return {i, j, large: index < largeNetPairs.length, weight: Math.exp(-(dx * dx + dy * dy) / 0.12)};
});

const labelings = Array.from({length: 2 ** cells.length}, (_, mask) => {
  const labels = cells.map((_, i) => (mask >> i) & 1);
  let largeCuts = 0;
  let edgeCost = 0;
  for (const {i, j, large, weight} of edges) {
    if (labels[i] === labels[j]) continue;
    edgeCost += weight;
    if (large) largeCuts++;
  }
  return {labels, largeCuts, edgeCost};
});

export function boundaryPartition(n1, n2, b, enforceBudget) {
  const scores = cells.map(([r1, r2]) => n1 * r1 + n2 * r2 - b);
  const preferred = scores.map(score => score > 1e-10 ? 1 : 0);
  let optimum;
  let lowest = Infinity;
  for (const candidate of labelings) {
    if (enforceBudget && candidate.largeCuts > cutBudget) continue;
    // q_i^1(x) − q_i^0(x) = −90 s_i(x). The sum of q_i^0(x) is common to all labelings.
    const energy = candidate.labels.reduce((cost, label, i) => cost - 90 * scores[i] * label, candidate.edgeCost);
    if (energy < lowest) {
      optimum = candidate;
      lowest = energy;
    }
  }
  const preferredCuts = largeNetPairs.filter(([i, j]) => preferred[i] !== preferred[j]).length;
  const changed = optimum.labels.map((label, i) => Math.abs(scores[i]) > 1e-10 && label !== preferred[i]);
  return {scores, preferred, preferredCuts, changed, ...optimum};
}
