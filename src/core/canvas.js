/**
 * Canvas setup with device-pixel-ratio scaling. Drawing code always works in
 * logical units, CSS keeps the canvas responsive.
 */
export function setupCanvas(stage, width, height, { maxWidth } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = Math.round(width * Math.min(window.devicePixelRatio || 1, 2));
  canvas.height = Math.round(height * Math.min(window.devicePixelRatio || 1, 2));
  canvas.style.aspectRatio = `${width} / ${height}`;
  canvas.style.maxWidth = `${maxWidth || width}px`;

  const context = canvas.getContext('2d');
  const scale = canvas.width / width;
  context.setTransform(scale, 0, 0, scale, 0, 0);

  stage.appendChild(canvas);

  return {
    canvas,
    context,
    width,
    height,
    destroy() {
      canvas.remove();
    },
  };
}
