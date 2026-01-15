export const CARD_CANVAS_WIDTH = 1024;
export const CARD_CANVAS_HEIGHT = 640;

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
