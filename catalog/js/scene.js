const layers = [
  ['js', 'JS', [';', '(', ')']],
  ['css', 'CSS', ['{', ':', '}']],
  ['html', 'HTML', ['<', '/', '>']],
];

function node(tag, style, text) {
  const result = document.createElement(tag);
  result.className = style;
  if (text) result.textContent = text;
  return result;
}

function createLayer([id, label, symbols]) {
  const plate = node('div', 'plate plate-' + id);
  const face = node('div', 'plate-face');
  const trace = node('div', 'plate-trace');
  for (const [index, symbol] of symbols.entries()) {
    trace.append(node('span', 'point point-' + index, symbol));
  }
  face.append(node('strong', 'plate-label', label), trace);
  plate.append(face, node('div', 'plate-front'), node('div', 'plate-side'));
  return plate;
}

export function createScene(host) {
  if (!CSS.supports('transform-style', 'preserve-3d')) return;
  const scene = node('div', 'scene-live');
  const model = node('div', 'scene-model');
  model.replaceChildren(...layers.map(createLayer));
  scene.append(node('div', 'scene-orbit'), model);
  host.append(scene);
  host.classList.add('scene-ready');
}
