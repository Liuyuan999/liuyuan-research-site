import {cell, sizeAt} from './bigap-sizing-model.mjs';

const demo = document.querySelector('[data-sizing-demo]');
const slider = demo.querySelector('input[type="range"]');
const positionLabel = demo.querySelector('output');
const [placement, chart] = demo.querySelectorAll('canvas');
const wireLabel = demo.querySelector('[data-size-wire]');
const gapLabel = demo.querySelector('[data-size-gap]');
const result = demo.querySelector('[data-size-result]');
const color = {x1: '#195998', x2: '#087468', axis: '#617286', line: '#aabbc9', ink: '#203548'};
const domain = [cell.min, cell.max];
const curve = Array.from({length: 101}, (_, i) => {
  const position = domain[0] + (domain[1] - domain[0]) * i / 100;
  return [position, sizeAt(position).costChange * 1e6];
});
const ticks = [-10, 0, 10, 20];

function prepareCanvas(canvas) {
  const {width, height} = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = '13px system-ui, sans-serif';
  return {ctx, width, height};
}

function line(ctx, points, stroke, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

function dot(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

function label(ctx, text, x, y, alignment = 'center', fill = color.ink) {
  ctx.textAlign = alignment;
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawPlacement(position, selectedColor, sizeLabel) {
  const view = prepareCanvas(placement);
  if (!view) return;
  const {ctx, width, height} = view;
  const scale = (height - 68) / (cell.receivers[0].position[1] - cell.min);
  const mapY = y => height - 32 - (y - cell.min) * scale;
  const mapX = x => width / 2 - 12 + (x - cell.reference[0]) * scale;
  const railX = mapX(cell.reference[0]);
  const gateY = mapY(position);
  ctx.fillStyle = '#f3f7fb';
  ctx.fillRect(0, 0, width, height);
  ctx.setLineDash([4, 4]);
  line(ctx, [[railX, mapY(cell.min)], [railX, mapY(cell.max)]], color.axis);
  ctx.setLineDash([]);

  for (const receiver of cell.receivers) {
    const x = mapX(receiver.position[0]);
    const y = mapY(receiver.position[1]);
    line(ctx, [[railX, gateY], [x, y]], color.line, 2);
    dot(ctx, x, y, 4, color.ink);
  }
  label(ctx, 'Two fixed receivers', width / 2 + 7, 20);

  const gateWidth = sizeLabel === 'X2' ? 47 : 36;
  ctx.fillStyle = selectedColor;
  ctx.fillRect(railX - gateWidth / 2, gateY - 11, gateWidth, 22);
  label(ctx, sizeLabel, railX, gateY + 4.5, 'center', '#fff');
  label(ctx, 'Movable NOR gate', width / 2, height - 8);
}

function drawChart(position, reading, selectedColor) {
  const view = prepareCanvas(chart);
  if (!view) return;
  const {ctx, width, height} = view;
  const left = 39;
  const right = width - 17;
  const top = 23;
  const bottom = height - 37;
  const mapX = x => left + (x - domain[0]) / (domain[1] - domain[0]) * (right - left);
  const mapY = v => bottom - (v - ticks[0]) / (ticks.at(-1) - ticks[0]) * (bottom - top);
  const zero = mapY(0);
  ctx.fillStyle = '#eaf2fb';
  ctx.fillRect(left, top, right - left, zero - top);
  ctx.fillStyle = '#e8f3f0';
  ctx.fillRect(left, zero, right - left, bottom - zero);
  for (const tick of ticks) {
    const y = mapY(tick);
    line(ctx, [[left, y], [right, y]], tick === 0 ? color.axis : '#cfdae6');
    label(ctx, String(tick).replace('-', '−'), left - 5, y + 4, 'right');
  }
  const plotPoints = curve.map(([position, value]) => [mapX(position), mapY(value)]);
  line(ctx, plotPoints, color.ink, 2);
  const pointX = mapX(position);
  line(ctx, [[pointX, top], [pointX, bottom]], color.axis);
  dot(ctx, pointX, mapY(reading.costChange * 1e6), 5, selectedColor);
  for (const x of [domain[0], cell.reference[1], domain[1]]) {
    label(ctx, x.toFixed(1), mapX(x), bottom + 16);
  }
  label(ctx, 'Cost difference (×10⁻⁶)', left, 15, 'left');
  label(ctx, 'xᵢ₂ (µm)', (left + right) / 2, height - 3);
}

function render() {
  const position = slider.valueAsNumber;
  const reading = sizeAt(position);
  const {choice} = reading;
  const sizeLabel = choice === null ? 'Tie' : choice === 1 ? 'X2' : 'X1';
  const selectedColor = choice === null ? color.axis : choice === 1 ? color.x2 : color.x1;
  positionLabel.value = position.toFixed(2) + ' µm';
  wireLabel.textContent = reading.wireLoad.toFixed(3) + ' fF';
  const gap = reading.costChange * 1e6;
  gapLabel.textContent = gap.toFixed(2).replace('-', '−') + ' × 10⁻⁶';
  const status = choice === 1
    ? 'Selected: NOR2_X2 (yᵢ = 1). The timing savings outweigh the extra area and leakage.'
    : choice === 0
      ? 'Selected: NOR2_X1 (yᵢ = 0). The timing savings from X2 are too small to offset its extra cost.'
      : 'Both sizes have the same lower-level cost.';
  if (result.textContent !== status) result.textContent = status;
  result.style.setProperty('--sizing-choice', selectedColor);
  drawPlacement(position, selectedColor, sizeLabel);
  drawChart(position, reading, selectedColor);
}

slider.addEventListener('input', render);
for (const button of demo.querySelectorAll('[data-size-position]')) {
  button.addEventListener('click', () => {
    slider.value = button.dataset.sizePosition === 'far' ? cell.min : cell.max;
    render();
  });
}
demo.hidden = false;
new ResizeObserver(render).observe(demo);
render();
