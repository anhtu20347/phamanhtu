(() => {
  const christmasCode = "2006";
  const codePanel = document.getElementById("christmas-code");
  const codeInput = document.getElementById("code-input");
  const codeStatus = document.getElementById("code-status");
  const codeDots = codePanel.querySelectorAll(".code-dots span");
  const treeTitle = document.getElementById("tree-title");
  const canvas = document.getElementById("christmas-canvas");
  const context = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fullTurn = 2 * Math.PI;
  const formationDuration = 4900;

  let revealedAt = null;
  let width = 0;
  let height = 0;
  let frameId = 0;

  function setCode(value) {
    const digits = value.replace(/\D/g, "").slice(0, christmasCode.length);
    codeInput.value = digits;
    codeDots.forEach((dot, index) => dot.classList.toggle("filled", index < digits.length));
    codeStatus.textContent = "";
    if (digits.length < christmasCode.length) return;

    if (digits === christmasCode) {
      revealedAt = performance.now();
      codePanel.hidden = true;
      treeTitle.hidden = false;
      treeTitle.focus();
      requestFrame();
      return;
    }

    codeInput.value = "";
    codeDots.forEach((dot) => dot.classList.remove("filled"));
    codeStatus.textContent = "Mã chưa đúng. Hãy thử lại.";
  }

  codeInput.addEventListener("input", () => setCode(codeInput.value));
  codePanel.addEventListener("submit", (event) => event.preventDefault());
  codePanel.querySelectorAll("[data-digit]").forEach((button) => {
    button.addEventListener("click", () => setCode(codeInput.value + button.dataset.digit));
  });
  document.getElementById("code-delete").addEventListener("click", () => {
    setCode(codeInput.value.slice(0, -1));
  });

  if (!context) {
    treeTitle.classList.remove("visually-hidden");
    treeTitle.textContent = "🎄 Cây thông Giáng sinh";
    return;
  }

  const rotation = document.getElementById("rotation");
  const drag = document.getElementById("tree-drag");
  let pointer = null;
  let yaw = 0;
  rotation.addEventListener("input", () => {
    yaw = Number(rotation.value) * Math.PI / 180;
    drag.setAttribute("aria-valuenow", Math.round(Number(rotation.value)));
    requestFrame();
  });
  function turnTree(degrees) {
    rotation.value = ((degrees + 180) % 360 + 360) % 360 - 180;
    rotation.dispatchEvent(new Event("input"));
  }
  drag.addEventListener("keydown", event => {
    const step = { ArrowLeft: -10, ArrowRight: 10, ArrowDown: -10, ArrowUp: 10 }[event.key];
    if (!step) return;
    event.preventDefault();
    turnTree(Number(rotation.value) + step);
  });
  drag.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag.setPointerCapture(event.pointerId);
    pointer = { id: event.pointerId, x: event.clientX, start: Number(rotation.value) };
  });
  drag.addEventListener("pointermove", event => {
    if (pointer?.id !== event.pointerId) return;
    const degrees = pointer.start + (event.clientX - pointer.x) * 270 / drag.clientWidth;
    turnTree(degrees);
  });
  drag.addEventListener("lostpointercapture", () => { pointer = null; });

  const snow = Array.from({ length: 170 }, () => ({
    x: Math.random(),
    y: Math.random(),
    speed: .018 + Math.random() * .055,
    radius: .55 + Math.random() * 1.45,
    opacity: .18 + Math.random() * .60
  }));

  const foliage = ["#1f7f68", "#38ad8c", "#62cead", "#90efc8", "#caffdf"];
  const ornaments = ["#fff0a3", "#ffaac5", "#9ceeff", "#e4beff"];
  const choose = (colors) => colors[Math.floor(Math.random() * colors.length)];
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const mix = (from, to, amount) => from + (to - from) * amount;

  function spark(x, y, color, size, delay, bright = false) {
    return {
      x, y, color, size, bright,
      originX: Math.random(),
      originY: Math.random(),
      delay: delay + Math.random() * 260,
      phase: Math.random() * fullTurn,
      spin: 3.7 + Math.random() * 1.6
    };
  }

  function branchSpark(level, angle, spread, color, size, bright) {
    const tier = 1 - .23 * ((level * 6) % 1);
    const radius = (1 - level) * .48 * tier * spread;
    const point = spark(0, 0, color, size, 280 + level * 560, bright);
    point.angle = angle;
    point.radius = radius;
    point.altitude = .125 + level * .815;
    return point;
  }

  const needles = Array.from({ length: 1900 }, () => branchSpark(
    Math.random(), Math.random() * fullTurn, Math.sqrt(Math.random()), choose(foliage), .6 + Math.random() * 1.45
  ));
  const garland = Array.from({ length: 310 }, (_, index) => {
    const level = index / 310;
    const bright = index % 6 === 0;
    const bulb = branchSpark(level, level * fullTurn * 4.6, 1, bright ? choose(ornaments) : "#dbb665",
      bright ? 2.4 : 1.05, bright);
    bulb.radius = (1 - level) * .465;
    return bulb;
  });
  const trunk = Array.from({ length: 165 }, () => {
    const y = .004 + Math.random() * .165;
    const x = (Math.random() - .5) * (.09 - y * .25);
    return spark(x, y, choose(["#795745", "#ad7954", "#d3a576", "#efc895"]), .9 + Math.random() * 1.4, 130);
  });
  const star = Array.from({ length: 150 }, () => {
    const edge = Math.floor(Math.random() * 10);
    const angle = edge * fullTurn / 10;
    const next = angle + fullTurn / 10;
    const radius = edge % 2 ? .018 : .044;
    const nextRadius = edge % 2 ? .044 : .018;
    const across = Math.random();
    const distance = Math.sqrt(Math.random());
    const x = mix(Math.sin(angle) * radius, Math.sin(next) * nextRadius, across) * distance;
    const y = mix(Math.cos(angle) * radius, Math.cos(next) * nextRadius, across) * distance;
    return spark(x, 1.006 + y, choose(["#ffe59d", "#fff4ca", "#fffbe4"]), 1.5, 930, true);
  });
  const settlingSnow = snow.map(() => branchSpark(
    Math.random(), Math.random() * fullTurn, 1, "#e8fbff", 1.25, true
  ));
  const branches = [...needles, ...garland, ...settlingSnow];
  const particles = [...trunk, ...needles, ...garland, ...star];
  let projectedYaw = null;

  function projectTree() {
    if (projectedYaw === yaw) return;
    projectedYaw = yaw;
    for (const point of branches) {
      const angle = point.angle + yaw;
      const z = point.radius * Math.cos(angle);
      const perspective = 1 / (1 - z * .23);
      point.x = point.radius * Math.sin(angle) * perspective;
      point.y = .5 + (point.altitude - .5 - z * .065) * perspective;
      point.depth = Math.cos(angle);
    }
  }

  function drawLights(scene) {
    const light = ease((scene.elapsed - 3900) / 950);
    if (!light) return;
    context.save();
    context.lineWidth = scene.scale * 1.4;
    context.strokeStyle = "#ffda89";
    context.globalAlpha = light * .73;
    context.beginPath();
    for (let i = 0; i < garland.length; i++) {
      const bulb = garland[i];
      const x = scene.center + bulb.x * scene.size;
      const y = scene.base - bulb.y * scene.size;
      if (i === 0 || bulb.depth < 0 || garland[i - 1].depth < 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
    for (const bulb of garland) {
      if (!bulb.bright || bulb.depth <= 0) continue;
      const x = scene.center + bulb.x * scene.size;
      const y = scene.base - bulb.y * scene.size;
      const intensity = light * (.76 + .23 * Math.sin(scene.seconds * 2 + bulb.phase));
      drawGlow(x, y, scene.scale * 15, bulb.color + "bf", intensity);
      oval(context, x, y, scene.scale * 3.5, scene.scale * 3.5, bulb.color);
      oval(context, x, y, scene.scale * 1.7, scene.scale * 1.7, "#fffde0");
    }
    context.restore();
  }

  function oval(ctx, x, y, rx, ry, color, angle = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, fullTurn);
    ctx.fill();
  }

  function box(ctx, x, y, w, h, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }

  function paintGift(ctx, color) {
    const ribbon = "#ffdf85";
    box(ctx, -35, -52, 70, 52, 5, color);
    box(ctx, -35, -51, 70, 13, 2, "#3e15394d");
    box(ctx, -39, -59, 78, 15, 4, color);
    box(ctx, -6, -59, 12, 59, 1, ribbon);
    for (const side of [-1, 1]) {
      oval(ctx, side * 11, -66, 15, 8, ribbon, -side * .5);
      oval(ctx, side * 12, -66, 8, 3, "#ad562b", -side * .5);
    }
    oval(ctx, 0, -60, 7, 6, "#fff1c0");
  }

  // Four two-second phrases: side steps, high kicks, a dip and a jump.
  function danceMotion(time, phase) {
    const beat = time * Math.PI * 2 + phase + .43 * Math.sin(time * Math.PI / 4 + phase);
    const phrase = Math.floor(time / 2) % 4;
    const accent = Math.sin(Math.PI * (time % 2) / 2) ** 2;
    const sway = Math.sin(beat);
    const kick = phrase === 1 ? accent : 0;
    const crouch = phrase === 2 ? accent : 0;
    const leap = phrase === 3 ? accent * Math.max(0, -Math.cos(beat)) : 0;
    const bounce = 3 * sway * sway + 9 * leap - 5 * crouch;
    return { sway, kick, crouch, leap, bounce, lean: (.11 + .18 * crouch) * sway };
  }

  function paintDancer(ctx, color, role, time, phase, linked = false, gaze = 0) {
    const santa = role === "santa";
    const child = role === "child";
    const trim = santa ? "#fff9eb" : "#ffd06a";
    const { sway, kick, crouch, leap, bounce, lean } = danceMotion(time, phase);
    const skin = child && phase > 2 ? "#cf8d68" : "#ffc49b";
    const dark = "#302239";
    for (const side of [-1, 1]) {
      const lift = Math.max(0, side * sway) * (7 + 9 * kick);
      ctx.save();
      ctx.translate(side * 11, -20 - 9 * leap);
      ctx.rotate(-side * lift * .065);
      box(ctx, -5, -4, 10, 21, 3, santa ? color : "#fff1bf");
      if (!santa) box(ctx, -5, 6, 10, 4, 1, "#df4251");
      box(ctx, side * 3 - 9, 11, 18, 9, 4, dark);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(4 * sway, -18 - bounce);
    ctx.rotate(lean);
    const waist = santa ? 23 : 18;
    box(ctx, -waist, -35, waist * 2, 38, 15, color);
    box(ctx, -waist, -4, waist * 2, 7, 3, trim);
    box(ctx, -waist, -13, waist * 2, 7, 3, dark);
    box(ctx, -5, -14, 10, 9, 2, "#ffcf57");
    box(ctx, -2, -12, 4, 5, 1, dark);
    // Sleeves, cuffs and mittens sit in front of the coat.
    for (const side of [-1, 1]) {
      if (linked) continue;
      const holding = !child && side === -1;
      const reach = holding ? 1.22 + .36 * sway + .38 * kick
        : 1.45 + side * sway * .75 + leap - crouch * .75 + kick * .55;
      ctx.save();
      ctx.translate(side * 12, -23);
      ctx.rotate(side * reach);
      oval(ctx, 0, 0, 8, 8, color);
      box(ctx, -6.5, -5, 13, 23, 6, color);
      ctx.translate(0, 13);
      ctx.rotate(side * (.28 + .19 * sway));
      box(ctx, -6, -6, 12, 18, 5, color);
      box(ctx, -6.5, 6, 13, 5, 2, trim);
      oval(ctx, 0, 15, 6, 7, dark);
      oval(ctx, -side * 5, 13, 3, 4, dark);
      if (holding) {
        ctx.translate(0, 18);
        ctx.rotate(reach + .1 * sway);
        ctx.scale(.28, .28);
        paintGift(ctx, santa ? "#078c7c" : "#cc3257");
      }
      ctx.restore();
    }
    if (!child) {
      for (const side of [-1, 1]) oval(ctx, side * 18, -44, 5, santa ? 6 : 10, skin, side * .85);
    }
    oval(ctx, 0, -46, 20, 18, skin);
    if (santa) {
      oval(ctx, 0, -35, 20, 16, trim);
      oval(ctx, 0, -41, 12, 5, skin);
    }
    for (const side of [-1, 1]) {
      oval(ctx, side * 7 + gaze * 3, -47, 2, 2.6, dark);
      oval(ctx, side * 12, -42, 3.5, 2, "#ef8878");
    }
    oval(ctx, 0, -37, 4, 2.8, "#843542");
    if (santa) {
      for (const side of [-1, 1]) oval(ctx, side * 6, -39, 8, 3, "#fff", side * .28);
    }
    oval(ctx, gaze * 3, -42, 4, 3, "#f08e71");
    if (child) {
      oval(ctx, 0, -56, 21, 10, "#513134");
      oval(ctx, 0, -61, 21, 14, color);
      box(ctx, -22, -60, 44, 8, 4, trim);
      oval(ctx, 0, -76, 6, 6, trim);
      ctx.restore();
      return;
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-20, -56);
    ctx.quadraticCurveTo(-10, -94, 23, -69);
    ctx.lineTo(28, -58);
    ctx.lineTo(15, -64);
    ctx.lineTo(20, -55);
    ctx.fill();
    box(ctx, -22, -60, 44, 9, 4, trim);
    oval(ctx, 28, -58, 6, 6, trim);
    ctx.restore();
  }

  // Sample the actual artwork so each incoming point lands on its final color.
  function makeFigure(offset, scale, delay, paint) {
    const stamp = document.createElement("canvas");
    stamp.width = stamp.height = 128;
    const brush = stamp.getContext("2d");
    brush.translate(64, 118);
    paint(brush, 0);
    const pixels = brush.getImageData(0, 0, 128, 128).data;
    const points = [];
    for (let y = 0; y < 128; y += 3) {
      for (let x = 0; x < 128; x += 3) {
        const i = (y * 128 + x) * 4;
        if (pixels[i + 3] < 110) continue;
        const color = `rgb(${pixels[i]},${pixels[i + 1]},${pixels[i + 2]})`;
        points.push(spark(x - 64, 118 - y, color, 2.2, delay));
      }
    }
    return { offset, scale, delay, paint, points };
  }

  const figures = [
    makeFigure(-.15, .145, 510, ctx => paintGift(ctx, "#397fc1")),
    makeFigure(.12, .17, 580, ctx => paintGift(ctx, "#d5375d")),
    makeFigure(-.035, .105, 650, ctx => paintGift(ctx, "#9971cf")),
  ];
  const cast = [
    ["elf", "#229e7a", .16, .72], ["santa", "#e13445", .50, .91],
    ["elf", "#4089c5", .84, .72], ["child", "#c44568", .10, .54],
    ["child", "#8167cd", .36, .54], ["child", "#da793f", .62, .54],
    ["child", "#159399", .88, .54]
  ];
  cast.forEach(([role, color, position, ratio], index) => {
    const paint = (ctx, time, linked, gaze) => paintDancer(ctx, color, role, time, index * 1.31, linked, gaze);
    const figure = makeFigure(position, ratio, 690 + index * 68, paint);
    figure.role = role;
    figure.color = color;
    figures.push(figure);
  });

  function placeFigure(figure, scene) {
    const groupWidth = Math.min(scene.center - scene.size * .18, scene.size * 1.08);
    const x = figure.role
      ? scene.center - scene.size * .18 - groupWidth * (1 - figure.offset)
      : scene.center + figure.offset * scene.size;
    const row = figure.role === "child" ? .78 : .06;
    const y = groundY(x) + (figure.role ? Math.min(height * .10, groupWidth * .18) * row : scene.size * .025);
    const unit = figure.scale * (figure.role ? groupWidth * .325 : scene.size) / 100;
    return { figure, x, y, unit, depth: row, gaze: 0 };
  }

  function ease(value) {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  }

  function choreography(scene) {
    const time = scene.time % 40;
    const train = ease(time / 3) * ease((22 - time) / 3);
    const circle = ease((time - 21) / 2) * ease((32 - time) / 2);
    const group = Math.min(scene.center - scene.size * .18, scene.size * 1.08);
    const middle = scene.center - scene.size * .18 - group / 2;
    const runWidth = Math.min(width * .385, scene.size * .91);
    const track = Math.min(scene.center, width - runWidth - group * .11);
    const depthRange = Math.min(height * .085, group * .16);
    const people = figures.filter(item => item.role).map((figure, index) => {
      const pose = placeFigure(figure, scene);
      const sway = Math.sin(time * 2.5 + index * .45) * group * .044;
      const home = pose.x + sway * ease(time) * ease(40 - time);
      const angle = (time - 23) * fullTurn / 7 + index * fullTurn / 7;
      const spacing = Math.min(.26, group * .147 / runWidth);
      const path = Math.PI + (time - 3) * fullTurn / 16 - (index - 3) * spacing;
      const ringX = middle + group * .36 * Math.cos(angle);
      const trainX = track + runWidth * Math.cos(path);
      const depth = mix(mix(pose.depth, Math.sin(angle), circle), Math.sin(path), train);
      const run = Math.max(circle, train);
      pose.x = mix(mix(home, ringX, circle), trainX, train);
      pose.y = mix(pose.y, groundY(pose.x) + depthRange * (.33 + .88 * depth), run);
      pose.unit *= 1 + run * depth * .1;
      pose.depth = depth;
      pose.gaze = mix(Math.tanh((middle - pose.x) / (group * .14)), -Math.sin(path), train);
      pose.behind = train > .3 && depth < 0;
      pose.linked = circle > .83 || train > .96;
      pose.index = index;
      pose.motion = danceMotion(scene.time, index * 1.31);
      return pose;
    });
    return { people, train: train > .96 };
  }

  // Match the translation and rotation used by paintDancer for every shoulder.
  function shoulder(person, side) {
    const { sway, lean, bounce } = person.motion;
    const x = 4 * sway + side * 12 * Math.cos(lean) + 23 * Math.sin(lean);
    const y = -18 - bounce + side * 12 * Math.sin(lean) - 23 * Math.cos(lean);
    return { x: person.x + x * person.unit, y: person.y + y * person.unit };
  }

  function drawSleeve(person, start, hand, side) {
    const { unit, figure } = person;
    // A short reach leaves a bent elbow. A distant neighbour never stretches the sleeve.
    const dx = hand.x - start.x;
    const dy = hand.y - start.y;
    const distance = Math.hypot(dx, dy);
    const reach = Math.min(distance, 32 * unit);
    const angle = Math.atan2(dy, dx);
    const bend = Math.sqrt(Math.max(0, (16 * unit) ** 2 - (reach / 2) ** 2));
    const elbowX = start.x + Math.cos(angle) * reach / 2 - side * Math.sin(angle) * bend;
    const elbowY = start.y + Math.sin(angle) * reach / 2 + side * Math.cos(angle) * bend;
    const wristX = start.x + Math.cos(angle) * reach;
    const wristY = start.y + Math.sin(angle) * reach;
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = unit * 11;
    context.strokeStyle = figure.color;
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(elbowX, elbowY);
    context.lineTo(wristX, wristY);
    context.stroke();
    context.translate(wristX, wristY);
    context.rotate(Math.atan2(wristY - elbowY, wristX - elbowX));
    context.scale(unit, unit);
    box(context, -10, -6, 6, 12, 2, figure.role === "santa" ? "#fff5e8" : "#ffd780");
    oval(context, 0, 0, 6, 5.4, "#40273a");
    oval(context, -2, -4, 3.5, 2.7, "#40273a");
    context.restore();
  }

  function drawArms(pose, group) {
    const { people, train } = group;
    for (const side of [-1, 1]) {
      const other = people[(pose.index + (train ? -1 : side) + people.length) % people.length];
      const direction = other.x >= pose.x ? 1 : -1;
      const start = shoulder(pose, train ? side : direction);
      const end = shoulder(other, train ? side : -direction);
      if (!train) {
        end.x = (start.x + end.x) / 2;
        end.y = (start.y + end.y) / 2 + 3 * (pose.unit + other.unit);
      } else if (pose.index === 0 || pose.behind !== other.behind) {
        end.x = start.x + pose.unit * (side * 14 + pose.gaze * 8);
        end.y = start.y + pose.unit * (18 + side * pose.motion.sway * 8);
      }
      drawSleeve(pose, start, end, side);
    }
  }

  function drawFigure(pose, scene, group) {
    const { figure, x, y, unit } = pose;
    const solid = clamp((scene.elapsed - figure.delay - 2970) / 650);
    if (solid < 1) {
      for (const point of figure.points) {
        drawSpark(point, point.originX * width, point.originY * height, scene,
          .35 * clamp(scene.elapsed / 500), 0, x + point.x * unit, y - point.y * unit, 1 - solid);
      }
    }
    if (!solid) return;
    context.save();
    context.globalAlpha = solid;
    context.translate(x, y);
    context.scale(unit, unit);
    oval(context, 0, 0, 34, 5, "#234b7545");
    figure.paint(context, scene.time, pose.linked, pose.gaze);
    context.restore();
    if (pose.linked) {
      context.globalAlpha = 1;
      drawArms(pose, group);
    }
  }

  const fireflies = Array.from({ length: 32 }, (_, i) =>
    spark((i % 2 ? 1 : -1) * (.24 + Math.random() * .43),
      .15 + Math.random() * .85, "#fff6a2", 2.4, 600 + Math.random() * 600, true)
  );

  function drawFireflies(scene) {
    const time = scene.time;
    for (const fly of fireflies) {
      const phase = time * fly.spin * .2 + fly.phase;
      const x = width * (.5 + .46 * Math.sin(phase * .42 + fly.originX * fullTurn)
        + .026 * Math.sin(phase * 2.1));
      const y = height * (.46 + .38 * Math.cos(phase * .53 + fly.originY * fullTurn)
        + .049 * Math.sin(phase * 1.6));
      const pulse = .64 + .34 * Math.sin(phase * 3);
      const glow = ease((scene.elapsed - 4050) / 850);
      if (glow < 1) drawSpark(fly, fly.originX * width, fly.originY * height, scene,
        clamp(scene.elapsed / 400), 1.3, x, y, 1 - glow);
      if (glow > 0) {
        drawGlow(x, y, 15 * scene.scale, "#eaff6599", pulse * glow);
        context.globalAlpha = pulse * glow;
        oval(context, x, y, 2 * scene.scale, 2 * scene.scale, "#fffbc0");
      }
    }
  }

  const butterflyColors = ["#ffbfde", "#9ceeff", "#ffdb93"];
  function drawButterflies(scene, behind) {
    const appearance = ease((scene.elapsed - 3600) / 1300);
    if (!appearance) return;
    butterflyColors.forEach((color, index) => {
      const angle = scene.time * .69 + index * fullTurn / 3;
      const depth = Math.sin(angle);
      if ((depth < 0) !== behind) return;
      const range = Math.min(scene.size * .65, (width - scene.center) * .87);
      const x = scene.center + range * Math.cos(angle);
      const y = scene.base - scene.size * (.37 + index * .21 + .12 * Math.sin(angle * 2.5 + index));
      const flap = .25 + .75 * Math.abs(Math.cos(scene.time * 7 + index));
      const size = scene.scale * (1 + depth * .22) * appearance;
      context.save();
      context.translate(x, y);
      context.rotate(.35 * Math.sin(angle * 3));
      context.scale(size, size);
      drawGlow(0, 0, 29, color + "55", .65);
      context.globalAlpha = .95;
      oval(context, 0, 0, 1.3, 6, "#fff3cf");
      for (const side of [-1, 1]) {
        context.save();
        context.scale(flap * side, 1);
        for (const upper of [true, false]) {
          const cx = upper ? 9 : 6;
          const cy = upper ? -7 : 6;
          const rx = upper ? 10 : 6;
          const ry = upper ? 6 : 4;
          const tilt = upper ? -.78 : .68;
          oval(context, cx, cy, rx, ry, color + "26", tilt);
          for (let i = 0; i < 24; i++) {
            const dx = rx * Math.cos(i * fullTurn / 24);
            const dy = ry * Math.sin(i * fullTurn / 24);
            oval(context, cx + dx * Math.cos(tilt) - dy * Math.sin(tilt),
              cy + dx * Math.sin(tilt) + dy * Math.cos(tilt), i % 3 ? .62 : 1, .75, color);
          }
        }
        context.restore();
      }
      context.restore();
    });
  }

  // Cover the corners of wide and tall screens with long, curved light trails.
  const streaks = Array.from({ length: 420 }, (_, i) => ({
    angle: Math.random() * fullTurn,
    radius: .12 + Math.sqrt(Math.random()) * 1.38,
    speed: 1.9 + Math.random() * 1.5,
    color: choose(["#c7fff5", "#fff6cb", "#a5dfff", "#ffe5ad"]),
    width: i % 13 ? .8 : 2
  }));

  function drawVortex(scene) {
    const t = scene.elapsed / 2500;
    if (t >= 1 || t < 0) return;
    const strength = ease(t * 5) * (1 - ease((t - .65) / .35));
    const radius = Math.hypot(width, height) * .5;
    context.save();
    context.globalCompositeOperation = "lighter";
    context.lineCap = "round";
    for (const streak of streaks) {
      const angle = streak.angle + t * streak.speed * 2;
      const distance = radius * streak.radius * (1 - .52 * t ** 4);
      const length = strength * .027 * streak.speed;
      context.globalAlpha = strength * (streak.width > 1 ? .69 : .39);
      context.lineWidth = streak.width;
      context.strokeStyle = streak.color;
      context.beginPath();
      context.arc(width / 2, height / 2, distance, angle - length, angle);
      context.stroke();
    }
    context.restore();
  }

  function groundY(x) {
    const crest = Math.max(40, height * .14);
    const proportion = x / width;
    return height - crest + Math.sin(proportion * fullTurn * 2.25) * 4
      + Math.sin(proportion * fullTurn * 4.1 + .9) * 2.5;
  }

  function drawGround() {
    const gradient = context.createLinearGradient(0, height * .88, 0, height);
    gradient.addColorStop(0, "#f4fbff");
    gradient.addColorStop(1, "#89b2d0");
    context.globalAlpha = 1;
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(0, groundY(0));
    for (let step = 1; step <= 64; step += 1) {
      const x = width * step / 64;
      context.lineTo(x, groundY(x));
    }
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();
  }

  function snowPosition(flake, seconds) {
    return {
      x: flake.x * width + Math.sin(flake.y * 20 + seconds * .65) * 12,
      y: ((flake.y + seconds * flake.speed) % 1) * height
    };
  }

  function drawSnow(seconds, opacity) {
    context.fillStyle = "#e4f4ff";
    for (const flake of snow) {
      const { x, y } = snowPosition(flake, seconds);
      context.globalAlpha = flake.opacity * opacity;
      context.beginPath();
      context.arc(x, y, flake.radius, 0, fullTurn);
      context.fill();
    }
  }

  function drawSpark(particle, sourceX, sourceY, scene, startOpacity, startRadius = 0,
    targetX = scene.center + particle.x * scene.size,
    targetY = scene.base - particle.y * scene.size, opacity = 1) {
    const flight = clamp((scene.elapsed - particle.delay * .18) / (3100 + particle.delay * .82));
    const progress = ease((flight - .41) / .59);
    const attract = progress * progress * (3 - 2 * progress);
    let x = targetX;
    let y = targetY;
    if (progress < 1) {
      const turn = flight * particle.spin * 1.65;
      const dx = sourceX - width / 2;
      const dy = sourceY - height / 2;
      const orbitX = width / 2 + dx * Math.cos(turn) - dy * Math.sin(turn);
      const orbitY = height / 2 + dx * Math.sin(turn) + dy * Math.cos(turn);
      x = mix(orbitX, x, attract);
      y = mix(orbitY, y, attract);
    }
    const shimmer = .84 + .16 * Math.sin(scene.seconds * 2.1 + particle.phase);
    const size = particle.size * scene.scale / 2;
    const radius = mix(startRadius || size * .7, size, attract);

    context.globalAlpha = mix(startOpacity, shimmer * (particle.depth == null ? 1 : .65 + .35 * particle.depth), attract) * opacity;
    context.fillStyle = particle.color;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    if (particle.bright && attract > .45 && shimmer > .80) {
      context.globalAlpha *= .55;
      context.fillRect(x - radius * 2.6, y - .35, radius * 5.2, .7);
      context.fillRect(x - .35, y - radius * 2.6, .7, radius * 5.2);
    }
  }

  function drawTrunk(scene) {
    const { center, base, size, elapsed } = scene;
    context.globalAlpha = clamp((elapsed - 2450) / 1150) * .79;
    const gradient = context.createLinearGradient(center - size * .04, 0, center + size * .04, 0);
    gradient.addColorStop(0, "#382d2c");
    gradient.addColorStop(.46, "#95694d");
    gradient.addColorStop(1, "#4d3935");
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(center - size * .048, base);
    context.lineTo(center - size * .026, base - size * .155);
    context.lineTo(center + size * .023, base - size * .155);
    context.lineTo(center + size * .043, base);
    context.closePath();
    context.fill();
  }

  function drawGlow(x, y, radius, color, opacity) {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color.slice(0, 7) + "00");
    context.globalAlpha = opacity;
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function draw(now) {
    frameId = 0;
    if (!width || !height) return;
    const still = reducedMotion.matches;
    const seconds = still ? 0 : now / 1000;
    context.clearRect(0, 0, width, height);

    if (revealedAt === null) {
      drawGround();
      drawSnow(seconds, 1);
    } else {
      const elapsed = still ? formationDuration : now - revealedAt;
      const size = Math.min(height * .69, width * .60, 640);
      const center = width / 2;
      projectTree();
      if (canvas.dataset.layout !== [center, size, height].join()) {
        canvas.dataset.layout = [center, size, height].join();
        canvas.parentElement.style.setProperty("--tree-x", center + "px");
        canvas.parentElement.style.setProperty("--tree-y", groundY(center) + "px");
        canvas.parentElement.style.setProperty("--tree-size", size + "px");
      }
      if (elapsed >= formationDuration) document.getElementById("letters").hidden = false;
      const base = groundY(center) + 3;
      const scene = {
        center, base, size, elapsed, seconds,
        time: Math.max(0, elapsed - formationDuration) / 1000,
        orbitY: base - size * .47,
        scale: Math.max(.68, size / 445)
      };
      const group = choreography(scene);
      const ordered = [...group.people].sort((a, b) => a.depth - b.depth);
      drawGround();
      drawVortex(scene);
      drawButterflies(scene, true);
      for (const pose of ordered) {
        if (pose.behind) drawFigure(pose, scene, group);
      }
      if (elapsed > 3350) {
        // The back of the train passes behind the lower boughs.
        context.globalAlpha = ease((elapsed - 3350) / 850);
        const shade = context.createLinearGradient(0, base - size * .9, 0, base);
        shade.addColorStop(0, "#174649");
        shade.addColorStop(1, "#0a242d");
        context.fillStyle = shade;
        context.beginPath();
        context.moveTo(center, base - size * .94);
        for (let tier = 1; tier <= 6; tier++) {
          const radius = tier * size * .071;
          const y = base - size * (.94 - tier * .136);
          context.lineTo(center - radius, y);
          context.lineTo(center - radius * .76, y - size * .008);
        }
        context.quadraticCurveTo(center, base - size * .058, center + size * .426, base - size * .124);
        for (let tier = 5; tier >= 1; tier--) {
          const radius = tier * size * .071;
          const y = base - size * (.94 - tier * .136);
          context.lineTo(center + radius * .76, y - size * .008);
          context.lineTo(center + radius, y);
        }
        context.fill();
      }
      drawGlow(center, scene.orbitY, size * .74, "#4ac6a287", clamp(elapsed / 2700));
      drawGlow(center, base - size * 1.006, size * .16, "#ffdf8f8c", clamp((elapsed - 3050) / 1200));
      drawTrunk(scene);
      for (const particle of particles) {
        drawSpark(particle, particle.originX * width, particle.originY * height,
          scene, .58 * clamp(elapsed / 320));
      }
      drawLights(scene);
      for (let index = 0; index < snow.length; index += 1) {
        const flake = snow[index];
        const source = snowPosition(flake, (revealedAt + Math.min(elapsed, settlingSnow[index].delay * .18)) / 1000);
        drawSpark(settlingSnow[index], source.x, source.y, scene, flake.opacity, flake.radius);
      }
      for (const gift of figures.slice(0, 3)) drawFigure(placeFigure(gift, scene), scene);
      for (const pose of ordered) {
        if (!pose.behind) drawFigure(pose, scene, group);
      }
      drawFireflies(scene);
      drawButterflies(scene, false);
      const newSnow = clamp((elapsed - formationDuration) / 1250);
      if (newSnow > 0) drawSnow(seconds, newSnow * .65);
    }

    context.globalAlpha = 1;
    if (!still) requestFrame();
  }

  function requestFrame() {
    if (!context || frameId || document.hidden) return;
    frameId = requestAnimationFrame(draw);
  }

  function resize() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    requestFrame();
  }

  new ResizeObserver(resize).observe(canvas);
  reducedMotion.addEventListener("change", requestFrame);
  document.addEventListener("visibilitychange", requestFrame);
  resize();
})();
