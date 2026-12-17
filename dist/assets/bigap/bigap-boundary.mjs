import {boundaryPartition, cells, cutBudget, edges} from './bigap-boundary-model.mjs';

const figure = document.querySelector('[data-boundary-demo]');
const controls = ['n1', 'n2', 'b'].map(name => figure.querySelector('#bigap-boundary-' + name));
const budget = figure.querySelector('[data-boundary-budget]');
const plots = [...figure.querySelectorAll('canvas')];
const text = name => figure.querySelector('[data-boundary-' + name + ']');
const palette = {
  zero: '#2853a3',
  one: '#087468',
  disconnected: '#a9531f',
  outline: '#784b26',
};
const plotCorners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

function splitPlot(score) {
  const positive = [];
  const crossings = [];
  for (const [i, a] of plotCorners.entries()) {
    const b = plotCorners[(i + 1) % plotCorners.length];
    const sa = score(a);
    const sb = score(b);
    if (sa >= 0) positive.push(a);
    if ((sa >= 0) !== (sb >= 0)) {
      const fraction = sa / (sa - sb);
      const point = a.map((value, axis) => value + fraction * (b[axis] - value));
      positive.push(point);
      crossings.push(point);
    }
  }
  return {positive, crossings};
}

function drawPlot(canvas, score, labels, changed) {
  const {width, height} = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const scale = Math.min((width - 22) / 2, (height - 18) / 2);
  const point = ([r1, r2]) => [width / 2 + r1 * scale, height / 2 - r2 * scale];
  const path = positions => {
    ctx.beginPath();
    ctx.moveTo(...point(positions[0]));
    for (const position of positions.slice(1)) ctx.lineTo(...point(position));
  };

  const {positive, crossings} = splitPlot(score);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);
  path(plotCorners);
  ctx.closePath();
  ctx.fillStyle = '#eaf0fc';
  ctx.fill();
  if (positive.length > 2) {
    path(positive);
    ctx.closePath();
    ctx.fillStyle = '#e4f2ee';
    ctx.fill();
  }
  ctx.strokeStyle = '#bdcad8';
  ctx.lineWidth = 1;
  path(plotCorners);
  ctx.closePath();
  ctx.stroke();

  if (crossings.length === 2) {
    path(crossings);
    ctx.strokeStyle = '#303d4f';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const {i, j, large} of edges) {
    const cut = labels[i] !== labels[j];
    path([cells[i], cells[j]]);
    ctx.strokeStyle = cut && large ? palette.disconnected : large ? '#8e9bb0' : '#bdc7d5';
    ctx.lineWidth = cut && large ? 1.8 : 1;
    ctx.stroke();
  }

  for (const [i, position] of cells.entries()) {
    const [x, y] = point(position);
    if (changed?.[i]) {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, 2 * Math.PI);
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = labels[i] ? palette.one : palette.zero;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (labels[i]) {
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x - 6, y);
      ctx.closePath();
    } else {
      ctx.arc(x, y, 5.5, 0, 2 * Math.PI);
    }
    ctx.fill();
    ctx.stroke();
  }
}

function render() {
  const [n1, n2, b] = controls.map(input => input.valueAsNumber);
  for (const input of controls) {
    figure.querySelector('output[for="' + input.id + '"]').value = input.valueAsNumber.toFixed(2).replace('-', '−');
  }

  const partition = boundaryPartition(n1, n2, b, budget.checked);
  const score = ([r1, r2]) => n1 * r1 + n2 * r2 - b;
  drawPlot(plots[0], score, partition.preferred);
  drawPlot(plots[1], score, partition.labels, partition.changed);

  const die1 = labels => labels.reduce((sum, label) => sum + label, 0);
  text('preferred-count').textContent = die1(partition.preferred) + ' of 10 cells favor die 1';
  text('solved-count').textContent = die1(partition.labels) + ' of 10 cells assigned to die 1';
  text('preferred-cuts').textContent = partition.preferredCuts + ' separated pairs in the five-pin net';
  text('solved-cuts').textContent = partition.largeCuts + ' separated pairs in the five-pin net';
  const count = partition.changed.filter(Boolean).length;
  const comparison = count === 0
    ? 'Every cell with a strict preference stays on its preferred die.'
    : count === 1
      ? 'One cell switches from its preferred die in the graph partition.'
      : count + ' cells switch from their preferred dies in the graph partition.';
  const boundaryNote = n1 === 0 && n2 === 0
    ? b === 0 ? ' All boundary scores are zero.' : ' All cells have the same boundary score.'
    : '';
  const status = comparison + boundaryNote + (budget.checked ? ' Cut budget: ' + partition.largeCuts + ' of ' + cutBudget + ' pairs used.' : ' Cut budget off.');
  if (text('status').textContent !== status) text('status').textContent = status;
}

for (const input of [...controls, budget]) input.addEventListener('input', render);
figure.querySelector('button').addEventListener('click', () => {
  for (const input of controls) input.value = input.defaultValue;
  budget.checked = budget.defaultChecked;
  render();
});
figure.hidden = false;
new ResizeObserver(render).observe(figure);
render();
