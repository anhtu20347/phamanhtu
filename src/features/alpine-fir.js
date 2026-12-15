// Small evergreen sprays are painted once, then projected at their individual
// branch positions. The atlas stays in memory as the camera moves.
function createAlpineFir(project, onTree) {
  const turn = 2 * Math.PI;
  let seed = 241206;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function texture(width, height) {
    const layer = document.createElement("canvas");
    layer.width = width;
    layer.height = height;
    return layer.getContext("2d");
  }

  function stroke(ctx, x, y, tx, ty, color, weight) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tx, ty);
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function spray(frost, warm) {
    const ctx = texture(194, 256);
    ctx.lineCap = "round";
    const pine = warm
      ? ["#061713", "#10281b", "#203d28", "#405633", "#859259"]
      : ["#031219", "#092329", "#0e3938", "#24554e", "#54847a"];
    // Fine needles follow each twig, with a narrow band of frost on its upper face.
    for (let n = 0; n < 28; n++) {
      const side = n % 2 ? 1 : -1;
      const y = 7 + n * 6.9;
      const x = 97 + Math.sin(y / 52) * 4;
      const dx = side * (64 - n * 1.9) * (.7 + random() * .52);
      const dy = 33 + 19 * random();
      const snow = frost && random() < .72;
      stroke(ctx, x, y, x + dx, y + dy, pine[1], 6);
      for (let i = 0; i < 48; i++) {
        const u = i / 48;
        const px = x + dx * u;
        const py = y + dy * u + 6 * Math.sin(Math.PI * u);
        const theta = Math.atan2(dy, dx) + (random() - .5) * 2.15;
        const length = 8 + random() * 14;
        const index = Math.min(4, Math.floor(random() * 3 + u * 1.75));
        stroke(ctx, px, py, px + length * Math.cos(theta), py + length * Math.sin(theta),
          pine[index], 1.2 + 2 * random());
        if (snow && u > .32 && random() < .55) {
          const r = 1.6 + random() * 3.7;
          ctx.fillStyle = warm ? "#f3daa68c" : "#c4e2ff91";
          ctx.beginPath();
          ctx.arc(px, py - 5 - random() * 5, r, 0, turn);
          ctx.fill();
        }
      }
    }
    return ctx.canvas;
  }

  const sprays = Array.from({ length: 12 }, (_, i) => spray(i % 3 === 0, i >= 6));
  const branches = [];
  for (let tier = 0; tier < 19; tier++) {
    const level = tier / 19;
    const count = Math.round(47 - level * 33);
    for (let i = 0; i < count; i++) {
      const angle = (i + random() * .52) * turn / count + tier * 2.4;
      const radius = (.393 - .381 * level) * (.91 + random() * .17);
      const altitude = .127 + .817 * level + (random() - .5) * .045;
      branches.push({
        angle, radius, altitude, tier,
        length: (.044 + .30 * radius) * (.83 + .36 * random()),
        variant: Math.floor(random() * 6),
        twist: (random() - .5) * .36
      });
    }
  }

  const glassColors = [
    ["#ffc396", "#d5372c", "#700818", "#280815"],
    ["#fff5c7", "#efba5e", "#885121", "#422115"],
    ["#fff5e6", "#c6dded", "#536487", "#131d37"]
  ];
  function glass(colors) {
    const ctx = texture(128, 128);
    const paint = ctx.createRadialGradient(43, 32, 2, 64, 64, 64);
    [0, .32, .75, 1].forEach((stop, i) => paint.addColorStop(stop, colors[i]));
    ctx.beginPath();
    ctx.arc(64, 64, 63, 0, turn);
    ctx.clip();
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, 128, 128);
    // Cool reflection of the snowfield and the warm windows opposite it.
    const horizon = ctx.createLinearGradient(0, 30, 0, 128);
    horizon.addColorStop(0, "#0c21380b");
    horizon.addColorStop(.42, "#07112082");
    horizon.addColorStop(.49, "#b0d8ff52");
    horizon.addColorStop(.82, "#d9e9ff0c");
    horizon.addColorStop(1, "#ffd79b9e");
    ctx.fillStyle = horizon;
    ctx.fillRect(0, 0, 128, 128);
    for (const [x, y, rx, ry, a] of [[34, 25, 19, 7, -.75], [105, 50, 4, 13, -.34], [23, 53, 4, 5, 0]]) {
      ctx.fillStyle = "#fffaeabf";
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, a, 0, turn);
      ctx.fill();
    }
    for (let i = 0; i < 14; i++) {
      const x = 9 + random() * 110;
      ctx.fillStyle = "#ffdb94d6";
      ctx.fillRect(x, 62 + 8 * Math.sin(x * .16) + random() * 8, 3, 4);
    }
    ctx.strokeStyle = "#fff4d698";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(64, 64, 61, .46, 2.55);
    ctx.stroke();
    return ctx.canvas;
  }
  const glassBalls = glassColors.map(glass);
  const decorations = Array.from({ length: 86 }, (_, i) => {
    const level = .065 + .832 * (1 - Math.sqrt((i + .5) / 86));
    return {
      angle: i * 2.39996 + random() * .1, altitude: .137 + level * .827,
      radius: .395 * (1 - level) + .014,
      diameter: (.017 + random() * .019) * (1 - level * .38),
      texture: glassBalls[i % 5 === 0 ? 2 : i % 2]
    };
  });

  function drawStar(ctx, x, y, radius) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    const points = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? .43 : 1;
      return [r * Math.sin(i * turn / 10), -r * Math.cos(i * turn / 10)];
    });
    const gold = ["#ffed99", "#a7541b", "#fff7d4", "#db7e22", "#ffd46c"];
    for (let i = 0; i < 10; i++) {
      const current = points[i];
      const next = points[(i + 1) % points.length];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(...current);
      ctx.lineTo(...next);
      ctx.closePath();
      const paint = ctx.createLinearGradient(0, 0, current[0], current[1]);
      paint.addColorStop(0, "#ffffff");
      paint.addColorStop(.38, gold[i % 5]);
      paint.addColorStop(1, i % 2 ? "#ffdfa0" : "#f9a437");
      ctx.fillStyle = paint;
      ctx.fill();
      stroke(ctx, ...current, ...next, "#fff9d7", .035);
    }
    ctx.restore();
  }

  function render(ctx, scene, yaw, starHeight, starRadius) {
    const { center, base, size } = scene;
    function position(radius, y, angle) {
      const pos = onTree(radius, y, angle);
      return { x: center + size * pos.x, y: base - size * pos.y, scale: pos.scale };
    }
    for (const bough of branches) bough.depth = Math.cos(bough.angle + yaw);
    branches.sort((a, b) => a.tier - b.tier || a.depth - b.depth);
    const tip = project(0, starHeight - .016, 0);
    const stem = project(0, .132, 0);
    ctx.fillStyle = "#031818";
    ctx.beginPath();
    ctx.moveTo(center, base - size * tip.y);
    ctx.lineTo(center - size * .31, base - size * stem.y);
    ctx.lineTo(center + size * .31, base - size * stem.y);
    ctx.fill();
    for (const { radius, angle, altitude, depth, length, variant, twist } of branches) {
      const start = position(radius * .60, Math.min(.963, altitude + length * .82), angle);
      const end = position(radius, altitude, angle);
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const span = size * length * end.scale;
      const warm = Math.sin(yaw + angle) < -.24;
      ctx.save();
      ctx.translate(start.x, start.y);
      ctx.rotate(Math.atan2(-dx, dy) + twist);
      ctx.globalAlpha = .82 + .17 * depth;
      ctx.drawImage(sprays[variant + (warm ? 6 : 0)], -span * .45, -span * .12,
        span * .90, Math.hypot(dx, dy) + .31 * span);
      ctx.restore();
    }
    for (const ornament of decorations) {
      const facing = Math.cos(ornament.angle + yaw);
      if (facing < 0) continue;
      const p = position(ornament.radius, ornament.altitude, ornament.angle);
      const r = size * ornament.diameter * p.scale * .5;
      ctx.globalAlpha = Math.min(1, facing * 6);
      ctx.fillStyle = "#dbad62";
      ctx.fillRect(p.x - .29 * r, p.y - 1.32 * r, r * .58, .5 * r);
      ctx.drawImage(ornament.texture, p.x - r, p.y - r, 2 * r, 2 * r);
    }
    ctx.globalAlpha = 1;
    // A tapered central shoot connects the upper whorl to the socket of the star.
    const socket = position(0, starHeight - .017, 0);
    stroke(ctx, center, socket.y, center, base - project(0, .88, 0).y * size, "#47623a", size * .006);
    for (let i = 0; i < 72; i++) {
      const t = i / 72;
      const angle = i * 2.39996;
      const altitude = .856 + t * .184;
      const radius = .074 * (1 - t) + .002;
      const from = position(0, Math.min(starHeight - .016, altitude + .057), 0);
      const to = position(radius, altitude, angle);
      const span = size * (.044 * (1 - t) + .013);
      ctx.save();
      ctx.translate(from.x, from.y);
      ctx.rotate(Math.atan2(from.x - to.x, to.y - from.y));
      ctx.drawImage(sprays[i % 12], -span / 2, 0, span, Math.hypot(to.x - from.x, to.y - from.y));
      ctx.restore();
    }
    drawStar(ctx, center, base - size * project(0, starHeight, 0).y, size * starRadius);
  }
  return render;
}
