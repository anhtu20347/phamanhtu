(() => {
  const get = id => document.getElementById(id);
  const form = get("letter-form");
  const stationery = get("stationery");
  const greeting = get("greeting");
  const greetingBody = get("greeting-body");
  greetingBody.textContent = DEFAULT_CHRISTMAS_GREETING;
  const envelopes = get("envelopes");
  const rotation = get("rotation");
  const next = get("next-letters");
  const delivery = get("delivery");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const names = new Map();
  let page = 0;
  let sending = false;
  let admin = false;
  let connected = false;
  let database;
  let pendingId;
  let noticeTimer;

  function notify(message) {
    clearTimeout(noticeTimer);
    delivery.textContent = message;
    noticeTimer = setTimeout(() => { delivery.textContent = ""; }, 4500);
  }

  function webLink(value) {
    if (!value) return "";
    try {
      const url = new URL(value);
      if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url.href;
    } catch {}
    return "";
  }

  async function readLetter(id) {
    get("from").textContent = names.get(id);
    const message = get("message");
    const link = get("attachment");
    const image = get("picture");
    link.hidden = image.hidden = true;
    image.removeAttribute("src");
    link.removeAttribute("href");
    const reader = get("reader");
    reader.dataset.letter = id;
    reader.showModal();
    if (!admin) {
      message.textContent = "Đã gửi lời chúc riêng đến Anh Tú.";
      return;
    }
    message.textContent = "Đang mở thư…";
    try {
      const letter = await mailbox.read(id);
      if (reader.dataset.letter !== id) return;
      message.textContent = letter.message;
      const url = webLink(letter.link);
      if (url) {
        link.href = link.textContent = url;
        link.hidden = false;
      }
      if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(letter.photo)) {
        image.src = letter.photo;
        image.hidden = false;
      }
    } catch {
      message.textContent = "Chưa mở được thư. Hãy kiểm tra kết nối và tài khoản quản trị.";
    }
  }

  function positionEnvelope(button) {
    const angle = Number(rotation.value) * Math.PI / 180 + Number(button.dataset.angle);
    const depth = Math.cos(angle);
    button.style.left = (50 + Math.sin(angle) * Number(button.dataset.radius)) + "%";
    button.style.top = (Number(button.dataset.level) + 2 * (depth - 1)) + "%";
    button.style.visibility = depth < -.05 ? "hidden" : "visible";
    button.style.scale = .75 + .25 * Math.max(0, depth);
    button.style.zIndex = Math.round(depth * 10);
  }

  rotation.addEventListener("input", () => {
    for (const button of envelopes.children) positionEnvelope(button);
  });

  function render(flyingId) {
    const small = envelopes.clientWidth < 310;
    const slots = small ? [[50, 19], [34, 52], [68, 52]]
      : [[50, 21], [37, 44], [64, 44], [25, 68], [50, 68], [75, 68]];
    const ids = [...names.keys()].sort().reverse();
    if (flyingId) page = Math.floor(ids.indexOf(flyingId) / slots.length);
    if (page * slots.length >= ids.length || page < 0) page = 0;
    next.hidden = ids.length <= slots.length;
    envelopes.replaceChildren();
    ids.slice(page * slots.length, (page + 1) * slots.length).forEach((id, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "envelope";
      const [left, level] = slots[index];
      const radius = level * .48;
      button.dataset.level = level;
      button.dataset.radius = radius;
      button.dataset.angle = Math.asin((left - 50) / radius);
      positionEnvelope(button);
      button.style.animationDelay = -index * .9 + "s";
      const name = document.createElement("span");
      name.textContent = names.get(id);
      button.title = name.textContent;
      button.append(document.createElement("i"), name);
      button.addEventListener("click", () => readLetter(id));
      envelopes.append(button);
      if (id === flyingId && !reduced.matches && button.animate) {
        const rect = button.getBoundingClientRect();
        const dx = innerWidth / 2 - rect.left - rect.width / 2;
        const dy = innerHeight / 2 - rect.top;
        const flight = Array.from({ length: 91 }, (_, step) => {
          const t = step / 90;
          const land = clampFlight((t - .58) / .42);
          const angle = t * Math.PI * 3.6;
          const sweep = Math.sin(Math.PI * Math.min(1, t * 1.12));
          const x = dx * (1 - land) + innerWidth * .32 * sweep * Math.sin(angle);
          const y = dy * (1 - land) + innerHeight * .26 * sweep * Math.cos(angle);
          const tilt = 24 * Math.sin(angle) * sweep - 6;
          return { transform: `translate(${x}px,${y}px) scale(${2.1 - 1.1 * t}) rotate(${tilt}deg)` };
        });
        button.animate(flight, { duration: 3200, easing: "ease-in-out" });
      }
    });
  }

  function clampFlight(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  next.addEventListener("click", () => { page++; render(); });
  new ResizeObserver(() => render()).observe(envelopes);

  async function photoData(file) {
    if (!file) return "";
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
      throw new Error("Hãy chọn ảnh JPG, PNG hoặc WebP tối đa 8 MB.");
    }
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) throw new Error("Không đọc được ảnh này. Hãy chọn ảnh khác.");
    const surface = document.createElement("canvas");
    const scale = Math.min(1, 1080 / Math.max(bitmap.width, bitmap.height));
    surface.width = Math.max(1, Math.round(bitmap.width * scale));
    surface.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = surface.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, surface.width, surface.height);
    ctx.drawImage(bitmap, 0, 0, surface.width, surface.height);
    bitmap.close();
    const photo = surface.toDataURL("image/jpeg", .75);
    if (photo.length > 900000) throw new Error("Ảnh còn quá lớn. Hãy chọn ảnh nhỏ hơn.");
    return photo;
  }

  const mailbox = {
    async ready() {
      if (!database || !connected) return false;
      const probe = database.ref("christmas/private").push();
      try {
        const response = await fetch(probe.toString() + ".json", { cache: "no-store", credentials: "omit" });
        return response.status === 401 || response.status === 403;
      } catch {
        return false;
      }
    },
    connect() {
      if (!window.firebase) return;
      const config = safeParseJSON(localStorage.getItem("anhtu_firebase_config"), null);
      firebase.initializeApp(config?.firebaseConfig || DEFAULT_CLOUD_CONFIG.firebaseConfig);
      database = firebase.database();
      database.ref("portfolioData/christmasGreeting").on("value", snapshot => {
        const saved = snapshot.val();
        greetingBody.textContent = typeof saved === "string" && saved.trim()
          ? saved : DEFAULT_CHRISTMAS_GREETING;
      }, () => notify("Chưa tải được thư mới nhất của Tú."));
      firebase.auth().onAuthStateChanged(user => {
        admin = Boolean(user?.emailVerified && user.email === (config?.adminEmail || DEFAULT_CLOUD_CONFIG.adminEmail));
        if (!admin) get("reader").close();
      });
      database.ref(".info/connected").on("value", snap => { connected = snap.val() === true; });
      database.ref("christmas/names").on("value", snapshot => {
        names.clear();
        snapshot.forEach(child => {
          if (child.key !== pendingId) names.set(child.key, String(child.val()).slice(0, 32));
        });
        render();
      }, () => notify("Chưa có quyền tải phong bì từ Firebase."));
    },
    async send(name, letter) {
      if (!connected) throw new Error("Chưa kết nối được hộp thư. Hãy thử lại sau.");
      if (!await this.ready()) throw new Error("Hộp thư riêng chưa sẵn sàng. Vui lòng thử lại sau.");
      const id = database.ref("christmas/names").push().key;
      pendingId = id;
      await database.ref("christmas").update({
        ["names/" + id]: name,
        ["private/" + id]: letter
      }).catch(() => { throw new Error("Firebase chưa cho phép gửi. Thư vẫn ở đây để bạn thử lại."); });
      return id;
    },
    async read(id) {
      return (await database.ref("christmas/private/" + id).once("value")).val();
    }
  };

  get("compose").onclick = () => {
    greeting.showModal();
    greeting.scrollTop = 0;
  };
  get("close-greeting").onclick = () => greeting.close();
  get("reply").onclick = () => {
    greeting.close();
    stationery.showModal();
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    get("privacy").textContent = "Đang kiểm tra hộp thư…";
    mailbox.ready().then(ready => {
      submit.disabled = !ready;
      get("privacy").textContent = ready
        ? "Tên bạn sẽ hiện công khai trên cây. Chỉ Anh Tú đọc được thư và xem tệp đính kèm."
        : "Hộp thư riêng chưa sẵn sàng. Bạn có thể viết nháp và thử lại sau.";
    });
  };
  get("cancel-letter").onclick = () => stationery.close();
  stationery.oncancel = event => { if (sending) event.preventDefault(); };
  form.onsubmit = async event => {
    event.preventDefault();
    if (sending) return;
    const fields = form.elements;
    const name = fields.sender.value.trim();
    const message = fields.message.value.trim();
    const link = webLink(fields.link.value.trim());
    const error = get("letter-error");
    error.textContent = "";
    if (!name || !message) {
      error.textContent = "Bạn hãy điền tên và viết lời chúc.";
      return;
    }
    if ((fields.link.value && !link) || link.length > 1500) {
      error.textContent = "Hãy nhập địa chỉ http hoặc https hợp lệ.";
      return;
    }
    sending = true;
    const submit = form.querySelector('[type="submit"]');
    submit.textContent = "Đang gửi…";
    for (const field of fields) field.disabled = true;
    try {
      const photo = await photoData(fields.photo.files[0]);
      const id = await mailbox.send(name, { message, link, photo });
      if (!reduced.matches && stationery.animate) {
        await stationery.animate([
          { transform: "scale(1)" },
          { transform: "perspective(800px) rotateX(68deg) scale(.38)", opacity: .6 },
          { transform: "scale(.15,.055)", opacity: 0 }
        ], { duration: 560, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
      }
      stationery.close();
      stationery.getAnimations?.().forEach(animation => animation.cancel());
      form.reset();
      names.set(id, name);
      rotation.value = 0;
      rotation.dispatchEvent(new Event("input"));
      render(id);
      notify("Đã treo thư của bạn lên cây.");
    } catch (reason) {
      error.textContent = reason.message;
    } finally {
      pendingId = null;
      sending = false;
      for (const field of fields) field.disabled = false;
      submit.textContent = "Gửi thư";
    }
  };
  mailbox.connect();
})();
