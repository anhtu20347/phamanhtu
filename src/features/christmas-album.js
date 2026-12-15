window.ChristmasAlbum = (() => {
  const get = id => document.getElementById(id);
  const data = get("album-data");
  const embedded = JSON.parse(data.textContent);
  const standalone = document.documentElement.hasAttribute("data-standalone");
  // Take the template before the scene or any visitor data is rendered.
  const template = standalone ? document.documentElement.cloneNode(true) : null;
  const dialog = get("memory");
  const image = get("memory-photo");
  const choose = get("choose-photo");
  const remove = get("remove-photo");
  const picker = get("album-file");
  const save = get("save-album");
  const gifts = [...get("gift-boxes").children];
  const photos = get("tree-photos");
  const rotation = get("rotation");
  const slots = [
    [36, -.74], [56, .86], [77, -.46],
    [39, 2.56], [61, -2.33], [78, 3.48]
  ];
  const records = new Map(Object.entries(embedded.photos || {}));
  const albumId = embedded.id || location.pathname;
  let activeKey = "";
  let project;
  let database;
  let busy = false;

  function openStorage() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("anhtu-christmas-photos", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("albums");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("Storage unavailable"));
    });
  }

  const ready = openStorage().then(db => {
    database = db;
    return new Promise((resolve, reject) => {
      const request = db.transaction("albums").objectStore("albums").get(albumId);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        if (request.result) {
          records.clear();
          for (const [key, photo] of Object.entries(request.result)) records.set(key, photo);
        }
        resolve();
      };
    });
  }).catch(() => { database = null; }).then(render);

  async function changePhoto(photo) {
    const key = activeKey;
    if (photo) records.set(key, photo);
    else records.delete(key);
    render();
    if (photo && key.startsWith("tree")) {
      get("reset-view").click();
      rotation.value = -slots[Number(key.slice(4))][1] * 180 / Math.PI;
      rotation.dispatchEvent(new Event("input"));
    }
    if (database) {
      try {
        await new Promise((resolve, reject) => {
          const transaction = database.transaction("albums", "readwrite");
          transaction.oncomplete = resolve;
          transaction.onabort = () => reject(transaction.error);
          transaction.objectStore("albums").put(Object.fromEntries(records), albumId);
        });
      } catch {
        database = null;
      }
    }
    if (database) dialog.close();
    else {
      showMemory(key);
      get("memory-error").textContent = "Trình duyệt chỉ giữ thay đổi trong phiên này. Hãy lưu bản HTML để giữ ảnh.";
    }
  }

  function positionItem(item) {
    if (!project) return;
    const point = project(Number(item.dataset.level), Number(item.dataset.angle), Number(item.dataset.radius));
    item.style.left = point.x + "px";
    item.style.top = point.y + "px";
    item.style.visibility = point.depth < .04 ? "hidden" : "visible";
    item.style.scale = point.scale;
    item.style.zIndex = Math.round(point.depth * 10);
  }

  function updateProjection(projectPoint) {
    project = projectPoint;
    for (const item of photos.children) positionItem(item);
    for (const item of get("envelopes").children) positionItem(item);
  }

  function placeGift(index, x, y, size) {
    const button = gifts[index];
    button.style.left = x + "px";
    button.style.top = y + "px";
    button.style.width = Math.max(40, size) + "px";
    button.style.height = Math.max(40, size * .96) + "px";
  }

  function render() {
    photos.replaceChildren();
    slots.forEach(([level, angle], index) => {
      const key = "tree" + index;
      if (!records.has(key)) return;
      const frame = document.createElement("button");
      frame.className = "photo-frame";
      frame.type = "button";
      frame.setAttribute("aria-label", "Xem ảnh trên cây " + (index + 1));
      frame.dataset.level = level;
      frame.dataset.angle = angle;
      frame.dataset.radius = level * .55;
      frame.style.rotate = (index % 2 ? 7 : -6) + "deg";
      const thumb = document.createElement("img");
      thumb.src = records.get(key);
      thumb.alt = "";
      thumb.draggable = false;
      frame.append(thumb);
      frame.onclick = () => showMemory(key);
      photos.append(frame);
      positionItem(frame);
    });
    gifts.forEach((button, index) => {
      const filled = records.has("gift" + index);
      button.classList.toggle("filled", filled);
      button.title = filled ? "Mở quà" : "Đặt ảnh vào hộp quà";
    });
    save.hidden = !standalone || !records.size;
  }

  function showMemory(key) {
    activeKey = key;
    const photo = records.get(key);
    const isGift = key.startsWith("gift");
    get("memory-title").textContent = isGift ? gifts[Number(key.slice(4))].getAttribute("aria-label") : "Ảnh trên cây";
    image.hidden = remove.hidden = !photo;
    if (photo) image.src = photo;
    else image.removeAttribute("src");
    choose.textContent = photo ? "Đổi ảnh" : "Chọn ảnh";
    get("memory-info").textContent = photo ? "" : "Chọn một ảnh JPG, PNG hoặc WebP tối đa 8 MB. Ảnh được lưu trên trình duyệt này.";
    get("memory-error").textContent = "";
    if (!dialog.open) dialog.showModal();
  }

  gifts.forEach((button, index) => {
    button.onclick = async () => {
      await ready;
      showMemory("gift" + index);
    };
  });
  get("hang-photo").onclick = async () => {
    await ready;
    const index = slots.findIndex((slot, i) => !records.has("tree" + i));
    if (index < 0) {
      const delivery = get("delivery");
      const text = "Đã treo đủ 6 ảnh. Chạm vào một ảnh để đổi hoặc gỡ.";
      delivery.textContent = text;
      setTimeout(() => {
        if (delivery.textContent === text) delivery.textContent = "";
      }, 3600);
      return;
    }
    showMemory("tree" + index);
  };
  get("close-memory").onclick = () => dialog.close();
  dialog.oncancel = event => { if (busy) event.preventDefault(); };
  choose.onclick = () => picker.click();
  async function edit(file) {
    if (busy) return;
    busy = true;
    choose.disabled = remove.disabled = get("close-memory").disabled = true;
    try {
      await changePhoto(file ? await photoData(file) : "");
    } catch (error) {
      get("memory-error").textContent = error.message;
    } finally {
      busy = false;
      choose.disabled = remove.disabled = get("close-memory").disabled = false;
    }
  }
  picker.onchange = () => {
    if (picker.files.length) edit(picker.files[0]);
    picker.value = "";
  };
  remove.onclick = () => edit(null);

  save.onclick = () => {
    const copy = template.cloneNode(true);
    const album = { id: crypto.randomUUID(), photos: Object.fromEntries(records) };
    copy.querySelector("#album-data").textContent = JSON.stringify(album).replace(/</g, "\\u003c");
    const blob = new Blob(["<!DOCTYPE html>\n", copy.outerHTML], { type: "text/html;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Giang-sinh-cua-Tu.html";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };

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

  return { photoData, updateProjection, placeGift };
})();

