import {x2, slice, penalty, smoothedPenalty, sliceMinimum} from './bigap-smoothing-model.mjs';

const demo = document.querySelector('[data-smoothing-demo]');
const radiusSlider = demo.querySelector('#bigap-smoothing-radius');
const positionSlider = demo.querySelector('#bigap-smoothing-x1');
const disk = demo.querySelector('[data-smoothing-disk]');
const chart = demo.querySelector('[data-smoothing-curve]');
const colors = {
  raw: '#617286', smooth: '#087468', switch: '#69457f',
  grid: '#d8e0eb', ink: '#203548'
};
const format = (v, digits = 3) => v.toFixed(digits).replace('-', '−');

function canvasView(canvas) {
  const {width, height} = canvas.getBoundingClientRect();
  if (width === 0 || height === 0) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = '12px system-ui, sans-serif';
  return {ctx, width, height};
}

function line(ctx, points, stroke, width = 1, dash = []) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

function dot(ctx, x, y, radius, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function label(ctx, text, x, y, align = 'center', fill = colors.ink) {
  ctx.textAlign = align;
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawDisk(position, rho) {
  const view = canvasView(disk);
  if (!view) return;
  const {ctx, width, height} = view;
  const xMin = -0.46, xMax = 0.05, yMin = -0.35, yMax = -0.05;
  const unit = Math.min((width - 47) / (xMax - xMin), (height - 50) / (yMax - yMin));
  const left = 36 + Math.max(0, (width - 47 - unit * (xMax - xMin)) / 2);
  const top = 20 + Math.max(0, (height - 50 - unit * (yMax - yMin)) / 2);
  const right = left + unit * (xMax - xMin);
  const bottom = top + unit * (yMax - yMin);
  const X = v => left + (v - xMin) * unit;
  const Y = v => bottom - (v - yMin) * unit;

  ctx.fillStyle = '#fbf2e2';
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.fillStyle = '#e6f3ef';
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(X(yMax), top);
  ctx.lineTo(X(yMin), bottom);
  ctx.lineTo(left, bottom);
  ctx.closePath();
  ctx.fill();

  for (const v of [-0.4, -0.2, 0]) {
    line(ctx, [[X(v), top], [X(v), bottom]], colors.grid);
    label(ctx, format(v, 1), X(v), bottom + 16);
  }
  for (const v of [-0.3, -0.2, -0.1]) {
    line(ctx, [[left, Y(v)], [right, Y(v)]], colors.grid);
    label(ctx, format(v, 1), left - 4, Y(v) + 4, 'right');
  }
  line(ctx, [[X(yMin), bottom], [X(yMax), top]], colors.switch, 1.5, [5, 3]);
  line(ctx, [[left, Y(x2)], [right, Y(x2)]], colors.raw, 1, [2, 4]);
  label(ctx, 'Corridor 1', X(-0.37), Y(-0.08), 'center', colors.smooth);
  label(ctx, 'Corridor 3', X(-0.04), Y(-0.32), 'center', '#925b16');
  label(ctx, 'x₁ = x₂', X(-0.05) + 4, top - 6, 'center', colors.switch);

  if (rho > 0) {
    ctx.beginPath();
    ctx.arc(X(position), Y(x2), rho * unit, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(53, 74, 198, .13)';
    ctx.fill();
    ctx.strokeStyle = '#354ac6';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  dot(ctx, X(position), Y(x2), 4.5, '#354ac6', '#fff');
  label(ctx, 'x', X(position) + 8, Y(x2) - 7, 'left', '#354ac6');
  label(ctx, 'x₁', (left + right) / 2, height - 2);
  label(ctx, 'x₂', left, top - 6, 'left');
}

function drawCurve(position, rho, minimum) {
  const view = canvasView(chart);
  if (!view) return;
  const {ctx, width, height} = view;
  const left = 40, right = width - 14, top = 20, bottom = height - 36;
  const low = 0.15, high = 0.26;
  const X = v => left + (v - slice[0]) / (slice[1] - slice[0]) * (right - left);
  const Y = v => bottom - (v - low) / (high - low) * (bottom - top);

  // The disk intersects both response regions over this range of centers.
  const halfWidth = Math.SQRT2 * rho;
  ctx.fillStyle = '#f3eef8';
  const bandLeft = Math.max(slice[0], x2 - halfWidth);
  const bandRight = Math.min(slice[1], x2 + halfWidth);
  ctx.fillRect(X(bandLeft), top, X(bandRight) - X(bandLeft), bottom - top);
  for (const value of [0.16, 0.18, 0.20, 0.22, 0.24, 0.26]) {
    line(ctx, [[left, Y(value)], [right, Y(value)]], colors.grid);
    label(ctx, value.toFixed(2), left - 5, Y(value) + 4, 'right');
  }
  line(ctx, [[left, bottom], [right, bottom]], colors.raw);
  line(ctx, [[X(x2), top], [X(x2), bottom]], colors.switch, 1.2, [4, 3]);
  label(ctx, 'Cut switch', X(x2), top - 5, 'center', colors.switch);
  line(ctx, [[X(position), top], [X(position), bottom]], colors.grid);

  const positions = Array.from({length: 141}, (_, i) => slice[0] + i / 140 * (slice[1] - slice[0]));
  line(ctx, positions.map(v => [X(v), Y(smoothedPenalty(v, rho))]), colors.smooth, 2.6);
  line(ctx, positions.map(v => [X(v), Y(penalty(v))]), colors.raw, 1.6, [5, 4]);
  dot(ctx, X(position), Y(penalty(position)), 3, colors.raw);
  dot(ctx, X(position), Y(smoothedPenalty(position, rho)), 4.5, colors.smooth, '#fff');
  dot(ctx, X(minimum), Y(smoothedPenalty(minimum, rho)), 5.5, '#fff', colors.smooth);

  for (const v of [slice[0], x2, slice[1]]) {
    label(ctx, format(v, 2), X(v), bottom + 16);
  }
  label(ctx, 'x₁', (left + right) / 2, height - 3);
  label(ctx, 'Penalty', left, top - 5, 'left');
}

function render() {
  const rho = radiusSlider.valueAsNumber;
  const position = positionSlider.valueAsNumber;
  const minimum = sliceMinimum(rho);
  demo.querySelector('output[for="bigap-smoothing-radius"]').value = format(rho);
  demo.querySelector('output[for="bigap-smoothing-x1"]').value = format(position);
  demo.querySelector('[data-smoothing-raw]').textContent = format(penalty(position), 5);
  demo.querySelector('[data-smoothing-value]').textContent = format(smoothedPenalty(position, rho), 5);
  demo.querySelector('[data-smoothing-minimum]').textContent = format(minimum, 4);
  const status = demo.querySelector('[data-smoothing-status]');
  let description = 'At ϱ = 0, the two curves coincide and the penalty has a kink at the cut switch.';
  if (rho > 0) {
    const intersects = Math.abs(position - x2) < Math.SQRT2 * rho;
    const region = intersects ? 'The disk spans both cut regions.' : 'The disk lies on one side of the cut switch.';
    description = region + ' The shaded interval on the penalty plot shows the positions whose disks cross the switch.';
  }
  if (status.textContent !== description) status.textContent = description;
  drawDisk(position, rho);
  drawCurve(position, rho, minimum);
}

demo.hidden = false;
for (const slider of [radiusSlider, positionSlider]) slider.addEventListener('input', render);
new ResizeObserver(render).observe(demo);
render();
