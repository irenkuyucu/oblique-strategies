export const CARD_CANVAS_WIDTH = 1024;
export const CARD_CANVAS_HEIGHT = 640;

const roundedRectPath = (context, x, y, rectW, rectH, radius) => {
  const r = Math.max(0, Math.min(radius, rectW / 2, rectH / 2));
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + rectW - r, y);
  context.arcTo(x + rectW, y, x + rectW, y + r, r);
  context.lineTo(x + rectW, y + rectH - r);
  context.arcTo(x + rectW, y + rectH, x + rectW - r, y + rectH, r);
  context.lineTo(x + r, y + rectH);
  context.arcTo(x, y + rectH, x, y + rectH - r, r);
  context.lineTo(x, y + r);
  context.arcTo(x, y, x + r, y, r);
  context.closePath();
};

export function buildCardCanvas({
  bodyText = "",
  bulletItems = [],
  edgeRadius = 0.08,
  cardWidth = 3.0,
  cardHeight = 1.85,
  width = CARD_CANVAS_WIDTH,
  height = CARD_CANVAS_HEIGHT,
  backgroundColor = "#f9f9f4",
  textColor = "#262626",
} = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }

  const radiusPx = Math.min(
    (edgeRadius / cardWidth) * width,
    (edgeRadius / cardHeight) * height
  );
  const basePadding = radiusPx * 4;
  const padding = bulletItems.length ? basePadding * 1.2 : basePadding;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  roundedRectPath(ctx, 0, 0, canvas.width, canvas.height, radiusPx);
  ctx.clip();

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = textColor;
  ctx.textBaseline = "middle";
  ctx.font = "48px system-ui, -apple-system, Segoe UI, Roboto, Arial";

  const maxWidth = Math.max(0, canvas.width - padding * 2);
  const wrapText = (value, maxWidthInner) => {
    if (!value) return [""];
    const words = value.trim().length ? value.split(/\s+/) : [""];
    const lines = [];
    let line = "";
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width <= maxWidthInner) {
        line = test;
      } else {
        if (line) lines.push(line);
        line = words[i];
      }
    }
    if (line) lines.push(line);
    return lines;
  };

  const bodySegments = bodyText.split("\n");
  const bodyLines = [];
  for (const segment of bodySegments) {
    if (segment === "") {
      bodyLines.push("");
      continue;
    }
    bodyLines.push(...wrapText(segment, maxWidth));
  }

  const bulletPrefix = "• ";
  const bulletIndent = ctx.measureText(bulletPrefix).width;
  const bulletLines = [];
  for (const item of bulletItems) {
    const wrapped = wrapText(item, Math.max(0, maxWidth - bulletIndent));
    wrapped.forEach((lineText, index) => {
      bulletLines.push({
        text: lineText,
        hasBullet: index === 0,
      });
    });
  }

  const bodyMaxWidth = bodyLines.length
    ? Math.max(...bodyLines.map((line) => ctx.measureText(line).width))
    : 0;
  const bulletBlockWidth = bulletLines.length
    ? Math.max(
        ...bulletLines.map(
          (line) => bulletIndent + ctx.measureText(line.text).width
        )
      )
    : 0;

  const hasBullets = bulletLines.length > 0;
  const lineHeight = 72;
  const totalLines = bodyLines.length + bulletLines.length;
  const totalHeight = totalLines * lineHeight;
  let y = canvas.height / 2 - totalHeight / 2 + lineHeight / 2;

  if (!hasBullets) {
    const isSingleLine = bodyLines.length <= 1;
    ctx.textAlign = isSingleLine ? "center" : "left";
    const bodyTextX = isSingleLine
      ? canvas.width / 2
      : Math.max(padding, (canvas.width - bodyMaxWidth) / 2);
    for (const line of bodyLines) {
      ctx.fillText(line, bodyTextX, y);
      y += lineHeight;
    }
  } else {
    ctx.textAlign = "left";
    const bodyTextX = padding;
    for (const line of bodyLines) {
      ctx.fillText(line, bodyTextX, y);
      y += lineHeight;
    }

    const bulletX = Math.max(
      padding,
      canvas.width - padding - bulletBlockWidth
    );
    for (const line of bulletLines) {
      if (line.hasBullet) {
        ctx.fillText("•", bulletX, y);
      }
      ctx.fillText(line.text, bulletX + bulletIndent, y);
      y += lineHeight;
    }
  }

  ctx.restore();
  return canvas;
}

export function buildIntroCardCanvas({
  title = "OBLIQUE STRATEGIES",
  subtitleLines = [],
  bodyLines = [],
  edgeRadius = 0.08,
  cardWidth = 3.0,
  cardHeight = 1.85,
  width = CARD_CANVAS_WIDTH,
  height = CARD_CANVAS_HEIGHT,
  backgroundColor = "#f9f9f4",
  textColor = "#262626",
  fontFamily = "system-ui, -apple-system, Segoe UI, Roboto, Arial",
  fontSize = 48,
  lineHeight = null,
  blockGap = 24,
  paddingPx = null,
} = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }

  const radiusPx = Math.min(
    (edgeRadius / cardWidth) * width,
    (edgeRadius / cardHeight) * height
  );
  const basePadding = radiusPx * 4;
  const paddingX = typeof paddingPx === "number" ? paddingPx : basePadding;
  const paddingY = 0;
  const resolvedLineHeight = lineHeight || Math.round(fontSize * 1.5);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  roundedRectPath(ctx, 0, 0, canvas.width, canvas.height, radiusPx);
  ctx.clip();

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = textColor;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  const blocks = [];
  if (title) {
    blocks.push({
      lines: [{ text: title, weight: 600 }],
    });
  }
  if (subtitleLines.length) {
    blocks.push({
      lines: subtitleLines.map((line) => ({
        text: line,
        weight: 400,
      })),
    });
  }
  if (bodyLines.length) {
    blocks.push({
      lines: bodyLines.map((line) => ({
        text: line,
        weight: 400,
      })),
    });
  }

  const availableWidth = canvas.width - paddingX * 2;

  let maxWidth = 0;
  for (const block of blocks) {
    for (const line of block.lines) {
      ctx.font = `${line.weight} ${fontSize}px ${fontFamily}`;
      const width = ctx.measureText(line.text).width;
      if (width > maxWidth) maxWidth = width;
    }
  }

  const x = paddingX + Math.max(0, (availableWidth - maxWidth) / 2);

  const flatLines = [];
  blocks.forEach((block, blockIndex) => {
    block.lines.forEach((line, lineIndex) => {
      flatLines.push({
        ...line,
        isBlockEnd:
          lineIndex === block.lines.length - 1 && blockIndex < blocks.length - 1,
      });
    });
  });

  let baseline = 0;
  const layout = [];
  let minTop = Infinity;
  let maxBottom = -Infinity;

  flatLines.forEach((line) => {
    ctx.font = `${line.weight} ${fontSize}px ${fontFamily}`;
    const metrics = ctx.measureText(line.text);
    const ascent =
      metrics.actualBoundingBoxAscent ?? Math.round(fontSize * 0.8);
    const descent =
      metrics.actualBoundingBoxDescent ?? Math.round(fontSize * 0.2);
    const top = baseline - ascent;
    const bottom = baseline + descent;
    minTop = Math.min(minTop, top);
    maxBottom = Math.max(maxBottom, bottom);
    layout.push({
      ...line,
      baseline,
    });
    baseline += resolvedLineHeight;
    if (line.isBlockEnd) {
      baseline += blockGap;
    }
  });

  const totalHeight = maxBottom - minTop;
  const offsetY = (canvas.height - totalHeight) / 2 - minTop;

  layout.forEach((line) => {
    ctx.font = `${line.weight} ${fontSize}px ${fontFamily}`;
    ctx.fillText(line.text, x, line.baseline + offsetY);
  });

  ctx.restore();
  return canvas;
}
