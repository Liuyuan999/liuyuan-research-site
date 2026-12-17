// Cell _509_ in the prepared OpenROAD gcd instance linked on the project page.
// The remaining cells stay at xref with their X1 or fixed library variant.
export const cell = {
  "name": "_509_",
  "variants": [
    "NOR2_X1",
    "NOR2_X2"
  ],
  "reference": [
    23.085,
    10.5
  ],
  "min": 9.5,
  "max": 11.5,
  "epsilon": 0.02,
  "intrinsicDelay": [
    0.0190992384467009,
    0.019108843434746867
  ],
  "resistance": [
    0.004019850040578048,
    0.002009402584172492
  ],
  "baseCapacitance": 0.00704396,
  "timingWeight": 1.0,
  "area": [
    0.798,
    1.33
  ],
  "leakage": [
    21.199545,
    42.399074
  ],
  "normalizers": {
    "timing": 20.817270086768254,
    "area": 274.512,
    "leakage": 6250.093398000001
  },
  "costWeights": {
    "area": 0.01,
    "leakage": 0.01
  },
  "receivers": [
    {
      "name": "_511_",
      "position": [
        24.225,
        14.7
      ],
      "wireCapacitance": 0.05225615,
      "pinCapacitance": 1.664199
    },
    {
      "name": "_510_",
      "position": [
        23.56,
        14.7
      ],
      "wireCapacitance": 0.05225615,
      "pinCapacitance": 1.676853
    }
  ],
  "incoming": [
    {
      "resistance": 0.0027798433184596264,
      "weight": 1.0,
      "pinCapacitance": [
        1.714471,
        3.293307
      ]
    },
    {
      "resistance": 0.0013891713813190601,
      "weight": 1.0,
      "pinCapacitance": [
        1.651345,
        3.346923
      ]
    }
  ]
};

export function sizeAt(position) {
  const wireLoad = cell.receivers.reduce((sum, receiver) => {
    // Equation (49): smooth Manhattan length between the centers.
    const length = Math.hypot(cell.reference[0] - receiver.position[0], cell.epsilon)
      + Math.hypot(position - receiver.position[1], cell.epsilon);
    return sum + receiver.wireCapacitance * length;
  }, 0);
  const outputLoad = wireLoad + cell.baseCapacitance
    + cell.receivers.reduce((sum, receiver) => sum + receiver.pinCapacitance, 0);
  const delays = cell.intrinsicDelay.map((delay, label) => delay + cell.resistance[label] * outputLoad);

  // Equation (50) also charges a larger input capacitance to the upstream drivers.
  const upstreamDelayChange = cell.incoming.reduce((sum, input) =>
    sum + input.weight * input.resistance * (input.pinCapacitance[1] - input.pinCapacitance[0]), 0);
  const timingChange = (cell.timingWeight * (delays[1] - delays[0]) + upstreamDelayChange)
    / cell.normalizers.timing;
  const resourceChange = cell.costWeights.area * (cell.area[1] - cell.area[0]) / cell.normalizers.area
    + cell.costWeights.leakage * (cell.leakage[1] - cell.leakage[0]) / cell.normalizers.leakage;
  const costChange = timingChange + resourceChange;
  const choice = Math.abs(costChange) < 1e-12 ? null : Number(costChange < 0);
  return {wireLoad, delays, timingChange, resourceChange, costChange, choice};
}
