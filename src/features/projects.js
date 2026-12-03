window.ProjectsFeature = {
  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  presetRatios: ["auto", "16/9", "16/10", "4/3", "3/2", "1/1", "4/5", "21/9"],

  normalizeRatio(raw) {
    if (!raw || raw === "auto") return "auto";
    const cleaned = String(raw).trim().replace(":", "/");
    return /^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/.test(cleaned) ? cleaned.replace(/\s+/g, "") : "16/9";
  },

  getCoverStyle(project) {
    const ratio = this.normalizeRatio(project.imageRatio || "16/9");
    const fit = project.imageFit === "contain" ? "contain" : "cover";
    const pos = project.imagePosition || "center";
    if (ratio === "auto") {
      return {
        boxStyle: "height:auto; aspect-ratio:auto;",
        imgStyle: "width:100%; height:auto; display:block; object-fit:contain;"
      };
    }
    return {
      boxStyle: `height:auto; aspect-ratio:${ratio};`,
      imgStyle: `width:100%; height:100%; object-fit:${fit}; object-position:${pos};`
    };
  },

  render() {
    const container = document.getElementById("tab-projects");
    if (!container) return;

    const d = window.HomeFeature ? HomeFeature.ensureData() : App.state.data || {};
    const cv = d.cv || {};
    const projects = Array.isArray(d.projects) ? d.projects : [];
    const isAdmin = App.state.isAdmin;

    const heading = cv.projectsHeading || "Dự án & Hoạt động Nổi bật";
    const subheading = cv.projectsSubheading || "Các sản phẩm công nghệ, dự án khởi nghiệp và sự kiện mình đã thực hiện";

    const cardsHtml = projects.length
      ? projects
          .map((p, idx) => {
            const cover = p.cover || p.image || "";
            const tags = Array.isArray(p.tags)
              ? p.tags
              : p.category
              ? [p.category]
              : p.tag
              ? [p.tag]
              : [];
            const desc = p.desc ?? p.description ?? "";
            const attachments = Array.isArray(p.attachments)
              ? p.attachments
              : Array.isArray(p.links)
              ? p.links
              : [];
            const { boxStyle, imgStyle } = this.getCoverStyle(p);

            return `
              <article class="item-card">
                ${
                  cover
                    ? `
                  <div class="item-cover" style="${boxStyle}">
                    <img src="${this.esc(cover)}" alt="${this.esc(p.title)}" style="${imgStyle}" />
                  </div>
                `
                    : ""
                }
                <div class="item-body">
                  ${
                    tags.length
                      ? `<div class="tag-list">${tags.map((t) => `<span class="tag">${this.esc(t)}</span>`).join("")}</div>`
                      : ""
                  }
                  <h3 class="item-title">${this.esc(p.title || "Dự án chưa đặt tên")}</h3>
                  <p class="item-desc">${this.esc(desc)}</p>

                  ${
                    attachments.length || isAdmin
                      ? `
                    <div class="item-attachments">
                      ${attachments
                        .map(
                          (att) => `
                        <a class="btn btn-sm" href="${this.esc(att.url || att.dataUrl)}" target="_blank" rel="noopener noreferrer">
                          <i class="fa-solid fa-paperclip"></i> ${this.esc(att.label || att.name || "Xem tài liệu")}
                        </a>
                      `
                        )
                        .join("")}
                      ${
                        isAdmin
                          ? `
                        <button class="btn btn-sm btn-primary" onclick="ProjectsFeature.openModal(${idx})">
                          <i class="fa-solid fa-pen"></i> Sửa
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="ProjectsFeature.deleteProject(${idx})">
                          <i class="fa-solid fa-trash"></i> Xóa
                        </button>
                      `
                          : ""
                      }
                    </div>
                  `
                      : ""
                  }
                </div>
              </article>
            `;
          })
          .join("")
      : `<div class="card"><p style="color:var(--text-muted);">Chưa có dự án hoặc hoạt động nào được đăng.</p></div>`;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-heading">${this.esc(heading)}</h2>
          <p class="section-subheading">${this.esc(subheading)}</p>
        </div>
        ${
          isAdmin
            ? `
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-sm" onclick="ProjectsFeature.openEditHeaderModal()">
              <i class="fa-solid fa-heading"></i> Sửa tiêu đề mục
            </button>
            <button class="btn btn-primary" onclick="ProjectsFeature.openModal(-1)">
              <i class="fa-solid fa-plus"></i> Thêm Dự án mới
            </button>
          </div>
        `
            : ""
        }
      </div>
      <div class="grid-2">${cardsHtml}</div>
    `;
  },

  openEditHeaderModal() {
    const d = HomeFeature.ensureData();
    AdminFeature.showModal(`
      <h3 style="margin-bottom:14px;">Sửa tiêu đề mục Dự án</h3>
      <div class="form-group">
        <label>Tiêu đề chính</label>
        <input id="proj-sec-heading" type="text" class="form-control" value="${this.esc(d.cv.projectsHeading)}" />
      </div>
      <div class="form-group">
        <label>Mô tả phụ bên dưới tiêu đề</label>
        <input id="proj-sec-sub" type="text" class="form-control" value="${this.esc(d.cv.projectsSubheading)}" />
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button class="btn" onclick="AdminFeature.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="ProjectsFeature.saveHeaderModal()">Lưu</button>
      </div>
    `);
  },

  async saveHeaderModal() {
    const d = HomeFeature.ensureData();
    d.cv.projectsHeading = (document.getElementById("proj-sec-heading")?.value || "").trim() || "Dự án & Hoạt động Nổi bật";
    d.cv.projectsSubheading = (document.getElementById("proj-sec-sub")?.value || "").trim();
    AdminFeature.closeModal();
    await App.saveData();
  },

  openModal(index) {
    const projects = Array.isArray(App.state.data.projects) ? App.state.data.projects : [];
    const p = index >= 0 && projects[index] ? projects[index] : {};

    const title = p.title || "";
    const tags = Array.isArray(p.tags) ? p.tags.join(", ") : p.category || p.tag || "";
    const desc = p.desc ?? p.description ?? "";
    const cover = p.cover || p.image || "";
    const savedRatio = this.normalizeRatio(p.imageRatio || "16/9");
    const isPreset = this.presetRatios.includes(savedRatio);
    const ratioSelectVal = isPreset ? savedRatio : "custom";
    const customRatioVal = isPreset ? "" : savedRatio;
    const fitVal = p.imageFit === "contain" ? "contain" : "cover";
    const posVal = p.imagePosition || "center";

    const attachments = Array.isArray(p.attachments)
      ? p.attachments
      : Array.isArray(p.links)
      ? p.links
      : [];
    const linksText = attachments.map((a) => `${a.label || a.name || "Liên kết"} | ${a.url || a.dataUrl}`).join("\n");

    AdminFeature.showModal(`
      <h3 style="margin-bottom:14px;">${index >= 0 ? "Chỉnh sửa Dự án" : "Thêm Dự án mới"}</h3>
      <div class="form-group">
        <label>Tên dự án / Hoạt động</label>
        <input id="proj-title" type="text" class="form-control" value="${this.esc(title)}" />
      </div>
      <div class="form-group">
        <label>Thẻ phân loại (ngăn cách bởi dấu phẩy)</label>
        <input id="proj-tags" type="text" class="form-control" value="${this.esc(tags)}" placeholder="VD: Cuộc thi học thuật, Sự kiện" />
      </div>
      <div class="form-group">
        <label>Mô tả chi tiết</label>
        <textarea id="proj-desc" class="form-control">${this.esc(desc)}</textarea>
      </div>

      <div class="form-group">
        <label>Ảnh minh họa (Tải ảnh từ máy)</label>
        <input id="proj-cover-file" type="file" accept="image/*" class="form-control" onchange="ProjectsFeature.handleFilePreview(this)" />
      </div>
      <div class="form-group">
        <label>Hoặc dán đường dẫn ảnh</label>
        <input id="proj-cover-url" type="text" class="form-control" value="${this.esc(cover)}" oninput="ProjectsFeature.updateImagePreview()" placeholder="https://..." />
      </div>

      <!-- Bộ điều chỉnh tỉ lệ ảnh minh họa -->
      <div class="ratio-control-box">
        <div style="font-weight:700; font-size:0.88rem; margin-bottom:10px;">
          <i class="fa-solid fa-crop-simple"></i> Tùy chỉnh tỉ lệ & khung ảnh minh họa
        </div>
        <div class="ratio-grid">
          <div class="form-group" style="margin-bottom:0;">
            <label>Tỉ lệ khung ảnh</label>
            <select id="proj-img-ratio" class="form-control" onchange="ProjectsFeature.toggleCustomRatio(); ProjectsFeature.updateImagePreview();">
              <option value="auto" ${ratioSelectVal === "auto" ? "selected" : ""}>Tự động (Giữ nguyên ảnh gốc)</option>
              <option value="16/9" ${ratioSelectVal === "16/9" ? "selected" : ""}>16:9 (Ngang chuẩn)</option>
              <option value="16/10" ${ratioSelectVal === "16/10" ? "selected" : ""}>16:10 (Ngang rộng vừa)</option>
              <option value="4/3" ${ratioSelectVal === "4/3" ? "selected" : ""}>4:3 (Cổ điển)</option>
              <option value="3/2" ${ratioSelectVal === "3/2" ? "selected" : ""}>3:2 (Ảnh chụp)</option>
              <option value="1/1" ${ratioSelectVal === "1/1" ? "selected" : ""}>1:1 (Vuông)</option>
              <option value="4/5" ${ratioSelectVal === "4/5" ? "selected" : ""}>4:5 (Khung dọc)</option>
              <option value="21/9" ${ratioSelectVal === "21/9" ? "selected" : ""}>21:9 (Banner siêu rộng)</option>
              <option value="custom" ${ratioSelectVal === "custom" ? "selected" : ""}>Tùy chỉnh tỉ lệ riêng...</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label>Kiểu hiển thị</label>
            <select id="proj-img-fit" class="form-control" onchange="ProjectsFeature.updateImagePreview()">
              <option value="cover" ${fitVal === "cover" ? "selected" : ""}>Lấp đầy khung (Cắt mép dư)</option>
              <option value="contain" ${fitVal === "contain" ? "selected" : ""}>Giữ trọn ảnh (Không cắt chữ)</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label>Vị trí căn ảnh</label>
            <select id="proj-img-pos" class="form-control" onchange="ProjectsFeature.updateImagePreview()">
              <option value="center" ${posVal === "center" ? "selected" : ""}>Chính giữa</option>
              <option value="top" ${posVal === "top" ? "selected" : ""}>Lấy phần trên</option>
              <option value="bottom" ${posVal === "bottom" ? "selected" : ""}>Lấy phần dưới</option>
              <option value="left" ${posVal === "left" ? "selected" : ""}>Lấy bên trái</option>
              <option value="right" ${posVal === "right" ? "selected" : ""}>Lấy bên phải</option>
            </select>
          </div>
        </div>

        <div id="proj-custom-ratio-wrap" class="form-group" style="margin-top:10px; margin-bottom:0; display:${ratioSelectVal === "custom" ? "block" : "none"};">
          <label>Nhập tỉ lệ riêng (VD: 5/3 hoặc 2:1 hoặc 9/16)</label>
          <input id="proj-custom-ratio" type="text" class="form-control" value="${this.esc(customRatioVal)}" placeholder="VD: 5/3" oninput="ProjectsFeature.updateImagePreview()" />
        </div>

        <div id="proj-preview-wrap" style="margin-top:12px;">
          <label style="font-size:0.8rem; color:var(--text-muted); display:block; margin-bottom:6px;">Xem trước khung ảnh:</label>
          <div id="proj-preview-box" class="item-cover" style="border:1px dashed var(--border-frost); border-radius:10px; max-height:280px;"></div>
        </div>
      </div>

      <div class="form-group" style="margin-top:14px;">
        <label>Liên kết / Tài liệu đính kèm (Mỗi dòng: Tên nút | Đường dẫn URL)</label>
        <textarea id="proj-links" class="form-control" style="min-height:75px;" placeholder="Xem Slide | https://...">${this.esc(linksText)}</textarea>
      </div>

      <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px;">
        <button class="btn" onclick="AdminFeature.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="ProjectsFeature.saveProject(${index})">Lưu Dự án</button>
      </div>
    `);

    this._pendingPreviewUrl = cover;
    this.updateImagePreview();
  },

  toggleCustomRatio() {
    const sel = document.getElementById("proj-img-ratio")?.value;
    const wrap = document.getElementById("proj-custom-ratio-wrap");
    if (wrap) wrap.style.display = sel === "custom" ? "block" : "none";
  },

  async handleFilePreview(input) {
    if (input.files && input.files[0]) {
      try {
        const dataUrl = await App.readImageCompressed(input.files[0], 1100);
        this._pendingPreviewUrl = dataUrl;
        const urlEl = document.getElementById("proj-cover-url");
        if (urlEl) urlEl.value = dataUrl;
        this.updateImagePreview();
      } catch (e) {
        alert("Lỗi đọc ảnh: " + e.message);
      }
    }
  },

  getSelectedRatioValue() {
    const sel = document.getElementById("proj-img-ratio")?.value || "16/9";
    if (sel === "custom") {
      return this.normalizeRatio(document.getElementById("proj-custom-ratio")?.value || "16/9");
    }
    return this.normalizeRatio(sel);
  },

  updateImagePreview() {
    const box = document.getElementById("proj-preview-box");
    const wrap = document.getElementById("proj-preview-wrap");
    if (!box || !wrap) return;

    const url = (document.getElementById("proj-cover-url")?.value || this._pendingPreviewUrl || "").trim();
    if (!url) {
      wrap.style.display = "none";
      return;
    }

    wrap.style.display = "block";
    const ratio = this.getSelectedRatioValue();
    const fit = document.getElementById("proj-img-fit")?.value || "cover";
    const pos = document.getElementById("proj-img-pos")?.value || "center";
    const { boxStyle, imgStyle } = this.getCoverStyle({
      imageRatio: ratio,
      imageFit: fit,
      imagePosition: pos
    });

    box.setAttribute("style", `${boxStyle} border:1px dashed var(--border-frost); border-radius:10px; overflow:hidden;`);
    box.innerHTML = `<img src="${this.esc(url)}" alt="Xem trước" style="${imgStyle}" />`;
  },

  async saveProject(index) {
    if (!Array.isArray(App.state.data.projects)) App.state.data.projects = [];

    const title = (document.getElementById("proj-title")?.value || "").trim();
    if (!title) {
      alert("Vui lòng nhập tên dự án!");
      return;
    }

    const tags = (document.getElementById("proj-tags")?.value || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const desc = (document.getElementById("proj-desc")?.value || "").trim();
    const cover = (document.getElementById("proj-cover-url")?.value || "").trim();
    const imageRatio = this.getSelectedRatioValue();
    const imageFit = document.getElementById("proj-img-fit")?.value || "cover";
    const imagePosition = document.getElementById("proj-img-pos")?.value || "center";

    const attachments = (document.getElementById("proj-links")?.value || "")
      .split("\n")
      .map((line) => line.split("|").map((s) => s.trim()))
      .filter((parts) => parts.length >= 2 && parts[0] && parts[1])
      .map((parts) => ({ label: parts[0], url: parts[1] }));

    const item = {
      id: index >= 0 && App.state.data.projects[index]?.id ? App.state.data.projects[index].id : Date.now(),
      title,
      tags,
      desc,
      description: desc,
      cover,
      imageRatio,
      imageFit,
      imagePosition,
      attachments
    };

    if (index >= 0) {
      App.state.data.projects[index] = item;
    } else {
      App.state.data.projects.unshift(item);
    }

    AdminFeature.closeModal();
    await App.saveData();
  },

  async deleteProject(index) {
    if (!confirm("Bạn có chắc muốn xóa dự án này không?")) return;
    App.state.data.projects.splice(index, 1);
    await App.saveData();
  }
};
