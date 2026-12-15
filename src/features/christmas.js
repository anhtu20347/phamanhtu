(() => {
  const christmasCode = "2006";
  const codePanel = document.getElementById("christmas-code");
  const codeInput = document.getElementById("code-input");
  const codeStatus = document.getElementById("code-status");
  const codeDots = codePanel.querySelectorAll(".code-dots span");
  const treeTitle = document.getElementById("tree-title");
  const village = document.querySelector(".village");
  const canvas = document.getElementById("christmas-canvas");
  const context = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fullTurn = 2 * Math.PI;
  const formationDuration = 4900;
  const starHeight = 1.067;
  const starRadius = .056;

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
  const zoomIn = document.getElementById("zoom-in");
  const zoomOut = document.getElementById("zoom-out");
  const reset = document.getElementById("reset-view");
  const touches = new Map();
  const camera = { yaw: 0, pitch: .09, zoom: 1, focus: .5 };
  let zoomTarget = 1;
  let zoomAnchor = 0;
  let lastFrame = 0;
  let cameraChanged = true;

  function updateCamera() {
    cameraChanged = true;
    reset.textContent = Math.round(camera.zoom * 100) + "%";
    zoomIn.disabled = camera.zoom >= 2.4;
    zoomOut.disabled = camera.zoom <= .65;
    requestFrame();
  }

  rotation.addEventListener("input", () => {
    camera.yaw = Number(rotation.value) * Math.PI / 180;
    drag.setAttribute("aria-valuenow", Math.round(Number(rotation.value)));
    updateCamera();
  });

  function turnTree(degrees) {
    rotation.value = ((degrees + 180) % 360 + 360) % 360 - 180;
    rotation.dispatchEvent(new Event("input"));
  }

  function setZoom(zoom, y) {
    const previous = camera.zoom;
    camera.zoom = zoom;
    const size = treeSize();
    // Keep the branch under the fingers at the same height as the lens moves.
    const anchor = (groundY(width / 2) - size / 2 - y) / size;
    camera.focus += anchor * (1 / previous - 1 / camera.zoom);
    constrainFocus();
    if (camera.zoom > 1) {
      // Leave headroom for the crown while zooming. Vertical dragging still pans freely.
      const distance = size * camera.zoom;
      const base = groundY(width / 2) + (distance - size) / 2;
      const ceiling = (base - Math.min(34, height * .055)) / distance - .5 - starRadius;
      const vertical = ceiling / (Math.cos(camera.pitch) + ceiling * Math.sin(camera.pitch) * camera.zoom / 4.8);
      camera.focus = Math.max(camera.focus, starHeight - vertical);
    }
    updateCamera();
  }

  function zoomBy(factor, y = height / 2, pinch = false) {
    zoomTarget = Math.max(.65, Math.min(2.4, zoomTarget * factor));
    zoomAnchor = y;
    if (pinch || reducedMotion.matches) setZoom(zoomTarget, y);
    else requestFrame();
  }

  function constrainFocus() {
    const range = Math.max(0, (1 - 1 / camera.zoom) * .68);
    camera.focus = Math.min(.5 + range, Math.max(.5 - range, camera.focus));
  }

  zoomIn.onclick = () => zoomBy(1.2);
  zoomOut.onclick = () => zoomBy(1 / 1.2);
  reset.onclick = () => {
    zoomTarget = 1;
    camera.zoom = 1;
    camera.pitch = .09;
    camera.focus = .5;
    turnTree(0);
  };
  drag.addEventListener("keydown", event => {
    const step = { ArrowLeft: -10, ArrowRight: 10, ArrowDown: -10, ArrowUp: 10 }[event.key];
    if (step) turnTree(Number(rotation.value) + step);
    else if (event.key === "+" || event.key === "=") zoomIn.click();
    else if (event.key === "-") zoomOut.click();
    else if (event.key === "Home") reset.click();
    else return;
    event.preventDefault();
  });
  const interaction = document.getElementById("letters");
  interaction.addEventListener("wheel", event => {
    if (event.ctrlKey && !event.deltaY) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    zoomBy(Math.exp(-Math.max(-240, Math.min(delta, 240)) * .0018), event.clientY);
  }, { passive: false });

  drag.addEventListener("pointerdown", event => {
    if (event.button !== 0 || touches.size >= 2) return;
    drag.setPointerCapture(event.pointerId);
    touches.set(event.pointerId, event);
  });
  drag.addEventListener("pointermove", event => {
    const previous = touches.get(event.pointerId);
    if (!previous) return;
    touches.set(event.pointerId, event);
    if (touches.size === 2) {
      const other = [...touches.values()].find(point => point !== event);
      const distance = point => Math.hypot(point.clientX - other.clientX, point.clientY - other.clientY);
      zoomBy(distance(event) / Math.max(distance(previous), 1), (event.clientY + other.clientY) / 2, true);
      return;
    }
    const dy = (event.clientY - previous.clientY) / treeSize();
    if (camera.zoom > 1) {
      camera.focus += dy / camera.zoom;
      constrainFocus();
    } else {
      camera.pitch = Math.min(.34, Math.max(-.13, camera.pitch + dy * .7));
    }
    turnTree(Number(rotation.value) + (event.clientX - previous.clientX) * 195 / treeSize());
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    drag.addEventListener(event, e => touches.delete(e.pointerId));
  }

  const snow = Array.from({ length: 170 }, () => ({
    x: Math.random(),
    y: Math.random(),
    depth: Math.random() ** 2,
    phase: Math.random() * fullTurn,
    opacity: .3 + Math.random() * .62
  }));

  const foliage = ["#1f7f68", "#38ad8c", "#62cead", "#90efc8", "#caffdf"];
  const ornaments = ["#ff9638", "#ffc06a", "#ff5140", "#ff9f32", "#ffcd73"];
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
  const garland = Array.from({ length: 480 }, (_, index) => {
    const level = .048 + .90 * index / 480;
    const bright = index % (level > .68 ? 9 : 4) === 0;
    const bulb = branchSpark(level, level * fullTurn * 6.25, 1, bright ? choose(ornaments) : "#dbb665",
      bright ? 2.06 : .64, bright);
    bulb.radius = (1 - level) * .402 + .012;
    bulb.altitude += Math.sin(bulb.angle * 5) * .008;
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
    return spark(x, starHeight + y, choose(["#ffe59d", "#fff4ca", "#fffbe4"]), 1.5, 930, true);
  });
  const settlingSnow = snow.map(() => branchSpark(
    Math.random(), Math.random() * fullTurn, 1, "#e8fbff", 1.25, true
  ));
  const lights = Array.from({ length: 178 }, (_, index) => {
    const level = 1 - Math.sqrt(Math.random());
    const lamp = branchSpark(level, index * 2.39996, 1, choose(ornaments), .79 + Math.random() * .85, true);
    lamp.radius = (.38 + Math.random() * .035) * (1 - level);
    return lamp;
  });
  const lamps = [...lights, ...garland.filter(point => point.bright)];
  const branches = [...needles, ...garland, ...settlingSnow, ...lights];
  const particles = [...trunk, ...needles, ...garland, ...star];
  // All dimensions in this model are fractions of the tree height.
  function treeSize() {
    return Math.max(1, Math.min(height * .664, (height - 110) / 1.15, width * .91, 1024));
  }

  function project(x, y, z) {
    const sin = Math.sin(camera.pitch);
    const cos = Math.cos(camera.pitch);
    const vertical = y - camera.focus;
    const depth = z * cos + vertical * sin;
    const scale = 1 / (1 - depth * camera.zoom / 4.8);
    return { x: x * scale, y: .5 + (vertical * cos - z * sin) * scale, z: depth, scale };
  }

  function onTree(radius, altitude, angle) {
    const azimuth = camera.yaw + angle;
    return project(radius * Math.sin(azimuth), altitude, radius * Math.cos(azimuth));
  }

  function projectTree(scene) {
    if (!cameraChanged) return;
    const { center, size, base } = scene;
    for (const point of branches) {
      const pos = onTree(point.radius, point.altitude, point.angle);
      point.x = pos.x;
      point.y = pos.y;
      point.depth = Math.cos(camera.yaw + point.angle);
    }
    for (const point of [...star, ...trunk]) {
      point.altitude ??= point.y;
      point.y = project(0, point.altitude, 0).y;
    }
    canvas.parentElement.style.setProperty("--tree-size", size + "px");
    ChristmasAlbum.updateProjection((level, angle, radius) => {
      const pos = onTree(radius / 100, .97 - level * .95 / 100, angle);
      const depth = Math.cos(angle + camera.yaw);
      return {
        x: center + pos.x * size,
        y: base - pos.y * size,
        depth,
        scale: (.82 + .18 * Math.max(0, depth)) * pos.scale * Math.min(1.3, Math.sqrt(camera.zoom))
      };
    });
    if (!reducedMotion.matches) {
      const shift = -Math.sin(camera.yaw) * .6;
      const scale = 1.016 + Math.max(0, camera.zoom - 1) * .05;
      village.style.transform = `translateX(${shift}%) scale(${scale})`;
    }
    if (firLayer.width !== canvas.width || firLayer.height !== canvas.height) {
      firLayer.width = canvas.width;
      firLayer.height = canvas.height;
    }
    fir.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    fir.clearRect(0, 0, width, height);
    renderFir(fir, scene, camera.yaw, starHeight, starRadius);
  }

  const firLayer = document.createElement("canvas");
  const fir = firLayer.getContext("2d");
  const renderFir = createAlpineFir(project, onTree);

  // Reuse the same light falloff for all the bulbs instead of allocating gradients each frame.
  function bloomSprite(color) {
    const texture = document.createElement("canvas");
    texture.width = texture.height = 96;
    const ctx = texture.getContext("2d");
    const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [stop, alpha] of [[0, "ff"], [.09, "d4"], [.21, "75"], [.46, "27"], [1, "00"]]) {
      gradient.addColorStop(stop, color + alpha);
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
    return texture;
  }
  const glowAtlas = new Map(ornaments.map(color => [color, bloomSprite(color)]));

  function drawLights(scene) {
    const light = ease((scene.elapsed - 3350) / 1200);
    if (!light) return;
    context.save();
    context.lineWidth = Math.max(.6, scene.scale * .92);
    context.strokeStyle = "#d7a246";
    context.globalAlpha = light * .88;
    context.beginPath();
    let visible = false;
    for (const bulb of garland) {
      const x = scene.center + bulb.x * scene.size;
      const y = scene.base - bulb.y * scene.size;
      if (bulb.depth > 0 && visible) context.lineTo(x, y);
      else context.moveTo(x, y);
      visible = bulb.depth > 0;
    }
    context.stroke();
    context.globalCompositeOperation = "screen";
    for (const bulb of lamps) {
      if (bulb.depth < -.08) continue;
      const x = scene.center + bulb.x * scene.size;
      const y = scene.base - bulb.y * scene.size;
      const pulse = .83 + .16 * Math.sin(scene.seconds * 2 + bulb.phase);
      const r = scene.scale * bulb.size * (1 + .1 * bulb.depth) * (1.08 - .28 * bulb.altitude);
      context.globalAlpha = light * pulse * ease((bulb.depth + .08) * 6);
      context.drawImage(glowAtlas.get(bulb.color), x - r * 10, y - r * 10, r * 20, r * 20);
      oval(context, x, y, r, r * 1.12, "#ffebc4");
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

  // Painted toy materials use a cool rim and a soft lantern reflection.
  function velvet(ctx, x, y, radius, color) {
    const fill = ctx.createRadialGradient(x - radius * .35, y - radius * .46, 0, x, y, radius * 1.2);
    fill.addColorStop(0, color);
    fill.addColorStop(.6, color);
    fill.addColorStop(1, "#281635");
    return fill;
  }

  function paintDancer(ctx, color, role, time, phase, linked = false, gaze = 0) {
    const santa = role === "santa";
    const child = role === "child";
    const trim = santa ? "#fff5e2" : "#ffd280";
    const { sway, kick, crouch, leap, bounce, lean } = danceMotion(time, phase);
    const skin = child && phase > 4 && phase < 6 ? "#da956e" : "#ffcca0";
    const dark = "#2c1932";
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
    box(ctx, -waist, -35, waist * 2, 38, 15, velvet(ctx, 0, -21, waist, color));
    const fleece = velvet(ctx, 0, -2, waist * 1.1, trim);
    box(ctx, -waist, -4, waist * 2, 7, 3, fleece);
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
      ctx.rotate(-side * reach);
      oval(ctx, 0, 0, 8, 8, color);
      box(ctx, -6.5, -5, 13, 23, 6, velvet(ctx, 0, 6, 12, color));
      ctx.translate(0, 13);
      ctx.rotate(-side * (.28 + .19 * sway));
      box(ctx, -6, -6, 12, 18, 5, velvet(ctx, 0, 3, 10, color));
      box(ctx, -6.5, 6, 13, 5, 2, trim);
      oval(ctx, 0, 15, 6, 7, dark);
      oval(ctx, -side * 5, 13, 3, 4, dark);
      if (holding) {
        ctx.translate(0, 18);
        ctx.rotate(-reach - .28 - .1 * sway);
        ctx.scale(.28, .28);
        paintGift(ctx, santa ? "#078c7c" : "#cc3257");
      }
      ctx.restore();
    }
    if (!child) {
      for (const side of [-1, 1]) oval(ctx, side * 18, -44, 5, santa ? 6 : 10, skin, side * .85);
    }
    if (!santa) {
      const scarf = child ? "#f7e9c5" : "#a61231";
      box(ctx, 6, -33, 7, 19, 3, scarf);
      box(ctx, -18, -35, 36, 8, 4, scarf);
      oval(ctx, 0, -48, 21, 18, "#4b2530");
    }
    const face = ctx.createRadialGradient(-5, -48, 2, 0, -46, 21);
    face.addColorStop(0, "#ffe6bd");
    face.addColorStop(.61, skin);
    face.addColorStop(1, "#ad5943");
    oval(ctx, 0, -46, 20, 18, face);
    if (santa) {
      oval(ctx, 0, -35, 20, 16, velvet(ctx, 0, -36, 24, trim));
      for (let t = 0; t <= 10; t++) {
        const a = t * Math.PI / 10;
        oval(ctx, 16 * Math.cos(a), -37 + 14 * Math.sin(a), 5, 5, trim);
      }
      oval(ctx, 0, -41, 12, 5, skin);
    }
    for (const side of [-1, 1]) {
      const eye = side * 7 + gaze * 3;
      oval(ctx, eye, -47, 2.4, 3, dark);
      oval(ctx, eye - .6, -48, .84, .84, "#fffbe3");
      oval(ctx, side * 12, -42, 3.5, 2.4, "#e65f5485");
      if (santa) oval(ctx, eye, -51.5, 4, 1.45, trim, -side * .13);
    }
    ctx.strokeStyle = "#873137";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(gaze * 2, -41, 5.2, .55, Math.PI - .55);
    ctx.stroke();
    if (santa) {
      for (const side of [-1, 1]) oval(ctx, side * 6, -39, 8, 3, "#fff", side * .28);
    }
    oval(ctx, gaze * 3, -42, santa ? 4 : 2.2, santa ? 3 : 1.9, "#df785a");
    if (child) {
      oval(ctx, 0, -56, 21, 10, "#513134");
      oval(ctx, 0, -61, 21, 14, velvet(ctx, 0, -59, 19, color));
      box(ctx, -22, -60, 44, 8, 4, trim);
      oval(ctx, 0, -76, 6, 6, trim);
      ctx.restore();
      return;
    }
    ctx.fillStyle = velvet(ctx, 1, -60, 25, color);
    ctx.beginPath();
    ctx.moveTo(-20, -56);
    ctx.quadraticCurveTo(-10, -94, 23, -69);
    ctx.lineTo(28, -58);
    ctx.lineTo(15, -64);
    ctx.lineTo(20, -55);
    ctx.fill();
    box(ctx, -22, -60, 44, 9, 4, velvet(ctx, 0, -57, 25, trim));
    oval(ctx, 28, -58, 6, 6, velvet(ctx, 28, -58, 7, trim));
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

  const presents = [
    { offset: -.217, scale: .153, color: "#168d91", side: "#0a445c", lid: "#49c4bd" },
    { offset: 0, scale: .18, color: "#d4274b", side: "#881637", lid: "#fa5265" },
    { offset: .217, scale: .148, color: "#7854bc", side: "#41266d", lid: "#b399ed" }
  ];
  const gifts = presents.map(({ offset, scale, color }, i) =>
    makeFigure(offset, scale, 510 + i * 70, ctx => paintGift(ctx, color))
  );

  function paintPresent(pose, colors, opacity) {
    const { x, y, unit } = pose;
    context.save();
    context.globalAlpha = opacity;
    context.translate(x, y);
    context.scale(unit, unit);
    contactShadow(context, 0, 0, 62, 14, "#26143b", .82);
    // Orthogonal faces of the parcel, lid and ribbon, viewed from slightly above.
    const angle = colors.offset * 1.3 + Math.sin(camera.yaw) * .18;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    function face(color, vertices) {
      context.fillStyle = color;
      context.beginPath();
      for (const [u, v, z] of vertices) {
        const depth = z * cos - u * sin;
        context.lineTo(u * cos + z * sin, -v + depth * .25 - 10);
      }
      context.closePath();
      context.fill();
    }
    const foil = context.createLinearGradient(-6, -71, 5, -69);
    for (const [offset, tone] of [[0, "#ba651d"], [.24, "#fdd074"], [.56, "#fff3b6"], [1, "#d48930"]]) {
      foil.addColorStop(offset, tone);
    }
    function parcel(r, bottom, top, front) {
      const edge = sin > 0 ? -r : r;
      const paper = context.createLinearGradient(-r, -60, r * .68, 0);
      paper.addColorStop(0, colors.lid);
      paper.addColorStop(.5, front);
      paper.addColorStop(1, colors.side);
      face(colors.side, [[edge, bottom, -r], [edge, top, -r], [edge, top, r], [edge, bottom, r]]);
      face(paper, [[-r, bottom, r], [r, bottom, r], [r, top, r], [-r, top, r]]);
      face(foil, [[-5, bottom, r], [5, bottom, r], [5, top, r], [-5, top, r]]);
      if (bottom === 0) {
        for (let row = 0; row < 3; row++) {
          for (const left of [-29, -17, 14, 26]) {
            const u = left + (row % 2) * 2;
            const v = 8 + row * 12;
            face("#fff0a899", [[u - 1.4, v, r], [u, v - 2, r], [u + 1.4, v, r], [u, v + 2, r]]);
          }
        }
        face("#240d394f", [[-r, 37, r], [r, 37, r], [r, 43, r], [-r, 43, r]]);
      }
      face(colors.lid, [[-r, top, -r], [r, top, -r], [r, top, r], [-r, top, r]]);
      face("#ffe4a0", [[-5, top, -r], [5, top, -r], [5, top, r], [-5, top, r]]);
      face("#ffe4a0", [[-r, top, -5], [r, top, -5], [r, top, 5], [-r, top, 5]]);
    }
    parcel(35, 0, 43, colors.color);
    parcel(38, 43, 54, colors.lid);
    for (const side of [-1, 1]) {
      oval(context, side * 12, -71, 15, 8, foil, -side * .46);
      oval(context, side * 13, -71, 9, 3.5, "#b76424", -side * .46);
    }
    oval(context, 0, -65, 6.5, 7, foil);
    context.restore();
  }

  function drawPresents(scene) {
    const giftZoom = Math.max(.8, Math.min(1.35, camera.zoom));
    const size = Math.min(width * 1.16, Math.max(scene.size, 275) * giftZoom);
    gifts.forEach((gift, index) => {
      const pose = placeFigure(gift, { ...scene, size });
      const space = height - groundY(pose.x) - 62;
      pose.y = groundY(pose.x) + Math.min(space, (index === 1 ? .085 : .045) * size) + scene.groundShift;
      const solid = clamp((scene.elapsed - gift.delay - 2970) / 650);
      if (solid < 1) drawFormation(pose, scene, solid);
      if (solid > 0) paintPresent(pose, presents[index], solid);
      if (cameraChanged || scene.elapsed <= formationDuration) {
        ChristmasAlbum.placeGift(index, pose.x, pose.y - pose.unit * 38, pose.unit * 90);
      }
    });
  }

  const figures = [];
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

  function danceWidth(scene) {
    return width < height * .86
      ? Math.min(width * .77, (height - 50 - scene.base) * 1.65)
      : Math.min(scene.center - scene.size * .29, scene.size * 1.04);
  }

  function placeFigure(figure, scene) {
    const groupWidth = danceWidth(scene);
    const portrait = width < height * .86;
    const origin = portrait ? scene.center - groupWidth / 2 : scene.center - scene.size * .27 - groupWidth;
    const x = figure.role ? origin + groupWidth * figure.offset : scene.center + figure.offset * scene.size;
    const row = figure.role === "child" ? .78 : .06;
    const y = groundY(x) + (portrait ? groupWidth * .35 : 0) + Math.min(height * .10, groupWidth * .19) * row;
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
    const group = danceWidth(scene);
    const portrait = width < height * .86;
    const middle = portrait ? scene.center : scene.center - scene.size * .27 - group / 2;
    const runWidth = Math.min(width * .385, scene.size * .91);
    const track = Math.min(scene.center, width - runWidth - group * .11);
    const depthRange = Math.min(height * .085, group * .16);
    const people = figures.map((figure, index) => {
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
      const snowLevel = groundY(pose.x) + depthRange * (.33 + .88 * depth);
      const foreground = portrait ? group * .32 * Math.max(circle, train * ease((depth + .16) / .6)) : 0;
      pose.y = mix(pose.y, snowLevel + foreground, run);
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

  function drawFormation(pose, scene, solid) {
    const { figure, x, y, unit } = pose;
    for (const point of figure.points) {
      drawSpark(point, point.originX * width, point.originY * height, scene,
        .35 * clamp(scene.elapsed / 500), 0, x + point.x * unit, y - point.y * unit, 1 - solid);
    }
  }

  function drawFigure(pose, scene, group) {
    const { figure, x, y, unit } = pose;
    const solid = clamp((scene.elapsed - figure.delay - 2970) / 650);
    if (solid < 1) drawFormation(pose, scene, solid);
    if (!solid) return;
    context.save();
    context.globalAlpha = solid;
    context.translate(x, y);
    context.scale(unit, unit);
    contactShadow(context, 0, 1, 35, 7, "#311531", .66);
    figure.paint(context, scene.time, pose.linked, pose.gaze);
    context.restore();
    if (pose.linked) {
      context.globalAlpha = 1;
      drawArms(pose, group);
    }
  }

  const fireflies = Array.from({ length: 24 }, (_, i) =>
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
        drawGlow(x, y, 12 * scene.scale, "#ffd453a3", pulse * glow);
        context.globalAlpha = pulse * glow;
        oval(context, x, y, 2 * scene.scale, 2 * scene.scale, "#fff6ab");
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
    const crest = Math.max(86, height * .167, (height - treeSize()) * .49);
    const proportion = x / width;
    return height - crest + Math.sin(proportion * fullTurn * 2.25) * 4
      + Math.sin(proportion * fullTurn * 4.1 + .9) * 2.5;
  }

  function contactShadow(ctx, x, y, rx, ry, color, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, color);
    shadow.addColorStop(.5, color + "99");
    shadow.addColorStop(1, color + "00");
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function drawGround(scene) {
    const strength = ease((scene.elapsed - 2300) / 1800);
    if (!strength) return;
    const { center, size, base } = scene;
    context.save();
    context.globalAlpha = strength;
    contactShadow(context, center, base, size * .48, size * .064, "#301947", .66);
    contactShadow(context, center, base + size * .014, size * .27, size * .029, "#180d27", .64);
    context.globalCompositeOperation = "screen";
    for (let index = 0; index < 10; index++) {
      const x = center + size * .32 * Math.sin(index * 2.4);
      const opacity = .27 + .05 * Math.sin(scene.seconds * 1.6 + index);
      contactShadow(context, x, base + size * .066, size * .075, size * .145, "#ffad4b", opacity);
    }
    context.restore();
  }

  function snowPosition(flake, seconds) {
    const breeze = Math.sin(seconds * .46 + flake.phase) * (12 + flake.depth * 37);
    const fall = flake.y + seconds * (.032 + .102 * flake.depth);
    return {
      x: ((flake.x * width + breeze + seconds * (3 + 6 * flake.depth) + width) % width),
      y: (fall % 1) * height,
      radius: .55 + 2.6 * flake.depth
    };
  }

  const nearSnow = bloomSprite("#fffbf1");
  function drawSnow(seconds, opacity) {
    context.fillStyle = "#fff9eb";
    for (const flake of snow) {
      const { x, y, radius } = snowPosition(flake, seconds);
      context.globalAlpha = flake.opacity * opacity;
      if (flake.depth > .77) {
        const blur = radius * 3.8;
        context.drawImage(nearSnow, x - blur, y - blur, blur * 2, blur * 2);
      } else {
        context.beginPath();
        context.ellipse(x, y, radius, radius * 1.25, .28, 0, fullTurn);
        context.fill();
      }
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
    const { center, size, elapsed } = scene;
    const base = Math.max(groundY(center) + 3, scene.base - project(0, 0, 0).y * size);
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
    if (zoomTarget !== camera.zoom) {
      const amount = 1 - Math.exp(-Math.max(0, now - lastFrame) / 76);
      const close = Math.abs(zoomTarget - camera.zoom) < .002;
      setZoom(still || close ? zoomTarget : mix(camera.zoom, zoomTarget, amount), zoomAnchor);
    }
    lastFrame = now;
    const seconds = still ? 0 : now / 1000;
    context.clearRect(0, 0, width, height);

    if (revealedAt === null) {
      drawSnow(seconds, 1);
    } else {
      const elapsed = still ? formationDuration : now - revealedAt;
      const fit = treeSize();
      const size = fit * camera.zoom;
      const center = width / 2;
      const base = groundY(center) + Math.max(0, size - fit) / 2;
      if (elapsed >= formationDuration) interaction.hidden = false;
      const scene = {
        center, base, size, elapsed, seconds,
        time: Math.max(0, elapsed - formationDuration) / 1000,
        orbitY: base - size * .47,
        scale: Math.max(.68, size / 445)
      };
      projectTree(scene);
      const groundShift = Math.max(0, base - project(0, 0, 0).y * size - groundY(center));
      const stage = { ...scene, groundShift, size: fit, base: groundY(center), scale: Math.max(.68, fit / 445) };
      const group = choreography(stage);
      for (const person of group.people) person.y += groundShift;
      const ordered = [...group.people].sort((a, b) => a.depth - b.depth);
      drawGround({ ...stage, base: stage.base + groundShift });
      drawVortex(scene);
      drawButterflies(scene, true);
      for (const pose of ordered) {
        if (pose.behind) drawFigure(pose, stage, group);
      }
      context.save();
      if (elapsed >= formationDuration) {
        context.beginPath();
        context.moveTo(0, 0);
        for (let step = 0; step <= 64; step++) {
          const x = width * step / 64;
          context.lineTo(x, groundY(x) + groundShift + 2);
        }
        context.lineTo(width, 0);
        context.clip();
      }
      drawGlow(center, scene.orbitY, size * .73, "#ffd18859", clamp(elapsed / 2700));
      drawTrunk(scene);
      const reveal = ease((elapsed - 3000) / 1250);
      if (reveal > 0) {
        context.globalAlpha = reveal;
        context.drawImage(firLayer, 0, 0, width, height);
      }
      const top = project(0, starHeight, 0);
      const starY = base - size * top.y;
      const glow = ease((elapsed - 3050) / 1200);
      context.save();
      context.globalCompositeOperation = "screen";
      drawGlow(center, starY, size * .17, "#ffba50c9", glow * (.86 + .1 * Math.sin(seconds * 2)));
      contactShadow(context, center, starY, size * .145, size * .003, "#ffde9b", .8 * glow);
      contactShadow(context, center, starY, size * .003, size * .108, "#fff1c8", .72 * glow);
      context.restore();
      const sparkle = 1 - .88 * ease((elapsed - 3400) / 1200);
      for (const particle of particles) {
        drawSpark(particle, particle.originX * width, particle.originY * height,
          scene, .58 * clamp(elapsed / 320), 0, undefined, undefined, sparkle);
      }
      drawLights(scene);
      for (let index = 0; index < snow.length; index += 1) {
        const flake = snow[index];
        const source = snowPosition(flake, (revealedAt + Math.min(elapsed, settlingSnow[index].delay * .18)) / 1000);
        drawSpark(settlingSnow[index], source.x, source.y, scene, flake.opacity, source.radius, .28 + .72 * sparkle);
      }
      context.restore();
      for (const pose of ordered) {
        if (!pose.behind) drawFigure(pose, stage, group);
      }
      drawPresents(stage);
      cameraChanged = false;
      drawFireflies(stage);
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
    cameraChanged = true;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3400000 / Math.max(1, width * height)));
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
