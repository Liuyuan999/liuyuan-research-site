import {cell, sizeAt} from './bigap-sizing-model.mjs';

const demo = document.querySelector('[data-sizing-demo]');
const slider = demo.querySelector('input[type="range"]');
const positionLabel = demo.querySelector('output');
const [placement, chart] = demo.querySelectorAll('canvas');
const handle = demo.querySelector('[data-sizing-handle]');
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
const switchPosition = findSizeSwitch();
const switchColor = '#69457f';
const switchLabel = switchPosition.toFixed(3) + ' µm';
demo.querySelector('[data-size-switch]').textContent = switchLabel;

let rail;
let drag;

function findSizeSwitch() {
  // Both receivers are above the track, so raising the gate shortens the wire
  // and increases the cost of X2 relative to X1 throughout this interval.
  let lower = cell.min;
  let upper = cell.max;
  while (upper - lower > 1e-9) {
    const center = (lower + upper) / 2;
    if (sizeAt(center).costChange < 0) lower = center;
    else upper = center;
  }
  return (lower + upper) / 2;
}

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
  const railBottom = height - 34;
  const railTop = 76;
  const scale = (railBottom - railTop) / (cell.max - cell.min);
  const mapY = y => railBottom - (y - cell.min) * scale;
  const mapX = x => width / 2 - 12 + (x - cell.reference[0]) * scale;
  const railX = mapX(cell.reference[0]);
  const gateY = mapY(position);
  const switchY = mapY(switchPosition);
  rail = {bottom: railBottom, scale, gateY};
  handle.style.left = railX + 'px';
  handle.style.top = gateY + 'px';
  ctx.fillStyle = '#f3f7fb';
  ctx.fillRect(0, 0, width, height);
  ctx.setLineDash([4, 4]);
  line(ctx, [[railX, mapY(cell.min)], [railX, switchY]], color.x2);
  line(ctx, [[railX, switchY], [railX, mapY(cell.max)]], color.x1);
  ctx.setLineDash([]);

  for (const receiver of cell.receivers) {
    const x = mapX(receiver.position[0]);
    // Leave room to drag by giving the legal travel more vertical space.
    const y = railTop + (cell.max - receiver.position[1]) * 12;
    line(ctx, [[railX, gateY], [x, y]], color.line, 2);
    dot(ctx, x, y, 4, color.ink);
  }
  label(ctx, 'Two fixed receivers', width / 2 + 7, 20);
  ctx.setLineDash([4, 3]);
  line(ctx, [[railX - 33, switchY], [railX + 32, switchY]], switchColor);
  ctx.setLineDash([]);
  dot(ctx, railX, switchY, 6.5, switchColor);
  dot(ctx, railX, switchY, 4.5, '#fff');
  label(ctx, 'Equal cost', railX + 36, switchY - 3, 'left', switchColor);
  label(ctx, switchLabel, railX + 36, switchY + 12, 'left', switchColor);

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
  const switchX = mapX(switchPosition);
  ctx.fillStyle = '#e8f3f0';
  ctx.fillRect(left, top, switchX - left, bottom - top);
  ctx.fillStyle = '#eaf2fb';
  ctx.fillRect(switchX, top, right - switchX, bottom - top);
  for (const tick of ticks) {
    const y = mapY(tick);
    line(ctx, [[left, y], [right, y]], tick === 0 ? color.axis : '#cfdae6');
    label(ctx, String(tick).replace('-', '−'), left - 5, y + 4, 'right');
  }
  const plotPoints = curve.map(([position, value]) => [mapX(position), mapY(value)]);
  line(ctx, plotPoints, color.ink, 2);
  const pointX = mapX(position);
  line(ctx, [[pointX, top], [pointX, bottom]], color.axis);
  ctx.setLineDash([4, 3]);
  line(ctx, [[switchX, top], [switchX, bottom]], switchColor);
  ctx.setLineDash([]);
  dot(ctx, pointX, mapY(reading.costChange * 1e6), 5, selectedColor);
  dot(ctx, switchX, zero, 6.5, switchColor);
  dot(ctx, switchX, zero, 4.5, '#fff');
  label(ctx, 'Equal cost', switchX + 9, zero + 16, 'left', switchColor);
  label(ctx, switchLabel, switchX + 9, zero + 31, 'left', switchColor);
  label(ctx, 'X2', (left + switchX) / 2, top + 16, 'center', color.x2);
  label(ctx, 'X1', (switchX + right) / 2, top + 16, 'center', color.x1);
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

handle.addEventListener('pointerdown', event => {
  if (event.button !== 0 || drag) return;
  const offset = event.clientY - placement.getBoundingClientRect().top - rail.gateY;
  drag = {pointerId: event.pointerId, offset};
  handle.setPointerCapture(event.pointerId);
  handle.setAttribute('data-dragging', '');
});

handle.addEventListener('pointermove', event => {
  if (event.pointerId !== drag?.pointerId) return;
  const y = event.clientY - placement.getBoundingClientRect().top - drag.offset;
  const position = cell.min + (rail.bottom - y) / rail.scale;
  slider.value = String(position);
  render();
});

handle.addEventListener('lostpointercapture', event => {
  if (event.pointerId !== drag?.pointerId) return;
  drag = undefined;
  handle.removeAttribute('data-dragging');
});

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
