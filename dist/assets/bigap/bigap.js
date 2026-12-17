const demo = document.querySelector('[data-bigap-demo]');
const x1 = demo.querySelector('#bigap-x1');
const x2 = demo.querySelector('#bigap-x2');
const lengths = [...demo.querySelectorAll('[data-length]')];
const result = demo.querySelector('[data-cut-result]');
const optimum = demo.querySelector('[data-bigap-optimum]');

function showCut() {
  // Use hundredths so exact ties are stable at all slider positions.
  const first = Math.round(100 * x1.valueAsNumber);
  const second = Math.round(100 * x2.valueAsNumber);
  const costs = [400 + 2 * first, 400 - 2 * first, 400 + 2 * second];
  const lowest = Math.min(...costs);
  const winners = [];
  for (const [i, cost] of costs.entries()) {
    const isMinimum = cost === lowest;
    lengths[i].textContent = (cost / 100).toFixed(2);
    lengths[i].parentElement.classList.toggle('minimum', isMinimum);
    if (isMinimum) winners.push(i + 1);
  }
  for (const input of [x1, x2]) {
    demo.querySelector('output[for="' + input.id + '"]').value = input.valueAsNumber.toFixed(2).replace('-', '−');
  }
  if (winners.length === 1) {
    result.textContent = 'Corridor ' + winners[0] + ' is the unique minimum cut.';
  } else {
    const target = winners.includes(1) ? ' The upper level selects the target, corridor 1.' : '';
    result.textContent = 'Corridors ' + winners.join(' and ') + ' tie for the minimum cut.' + target;
  }
}

for (const input of [x1, x2]) input.addEventListener('input', showCut);
optimum.addEventListener('click', () => {
  x1.value = '-0.2';
  x2.value = '-0.2';
  showCut();
});
showCut();
demo.querySelector('.bigap-controls').hidden = false;
optimum.hidden = false;
