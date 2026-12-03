window.HomeFeature = {
  esc(str) {
    return String(str === undefined || str === null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  toArray(val) {
    if (Array.isArray(val)) return val.filter(function (x) { return x !== null && x !== undefined; });
    if (val && typeof val === "object") {
      return Object.values(val).filter(function (x) { return x !== null && x !== undefined; });
    }
    return [];
  },

  ensureData() {
    if (!window.App) return { profile: {}, skills: [], projects: [], posts: [], cv: {} };
    if (!App.state.data || typeof App.state.data !== "object") App.state.data = {};
    const d = App.state.data;
    if (!d.profile || typeof d.profile !== "object") d.profile = {};
    const p = d.profile;

    // Đồng bộ cả tên trường cũ trên Firebase (avatarUrl, headline, profile.skills) và tên mới
    if (!p.avatarUrl && p.avatar) p.avatarUrl = p.avatar;
    if (!p.avatar && p.avatarUrl) p.avatar = p.avatarUrl;
    if (!p.headline && (p.role || p.title || p.subtitle)) {
      p.headline = p.role || p.title || p.subtitle;
    }
    if (!p.role && p.headline) p.role = p.headline;

    const mergedSkills = this.toArray(d.skills).length > 0
      ? this.toArray(d.skills)
      : this.toArray(p.skills);
    d.skills = mergedSkills;
    p.skills = mergedSkills;
    p.links = this.toArray(p.links);

    if (!d.cv || typeof d.cv !== "object") d.cv = {};
    const cv = d.cv;

    if (cv.gateEyebrow === undefined) cv.gateEyebrow = "CHÂM NGÔN SỐNG";
    if (cv.gateQuote === undefined) cv.gateQuote = "Chọn hành trình của bạn.";
    if (cv.gateSub === undefined) cv.gateSub = "Một con người, hai góc nhìn. Bạn muốn bắt đầu từ đâu?";

    if (cv.eyebrow === undefined) cv.eyebrow = "HỒ SƠ NĂNG LỰC CÁ NHÂN";
    if (cv.contactLine === undefined) cv.contactLine = "TP. Hồ Chí Minh • Sẵn sàng kết nối và hợp tác";
    if (cv.introTitle === undefined) cv.introTitle = "01 · Giới thiệu bản thân";
    if (cv.goalTitle === undefined) cv.goalTitle = "02 · Mục tiêu & Định hướng";
    if (cv.goalContent === undefined) {
      cv.goalContent =
        "Kết hợp tư duy quản trị, truyền thông và công nghệ để xây dựng trải nghiệm, dự án và hoạt động có giá trị thực tiễn.";
    }
    if (cv.expTitle === undefined) cv.expTitle = "03 · Kinh nghiệm & Hoạt động";
    if (cv.experiences === undefined) {
      cv.experiences = [
        {
          role: "Thành viên Ban Tổ chức",
          org: "Các cuộc thi học thuật & Sự kiện sinh viên",
          period: "2025 - Hiện tại",
          detail: "Tham gia lập kế hoạch, điều phối sự kiện và kết nối đối ngoại cho các chương trình quy mô sinh viên."
        }
      ];
    } else {
      cv.experiences = this.toArray(cv.experiences);
    }

    if (cv.eduTitle === undefined) cv.eduTitle = "04 · Học vấn";
    if (cv.educations === undefined) {
      cv.educations = [
        {
          school: "Trường Đại học Ngân hàng TP. Hồ Chí Minh (HUB)",
          major: "Quản trị Kinh doanh & Marketing",
          period: "Đang theo học",
          note: ""
        }
      ];
    } else {
      cv.educations = this.toArray(cv.educations);
    }

    if (cv.skillTitle === undefined) cv.skillTitle = "05 · Kỹ năng & Năng lực";
    if (cv.skillBoxLabel === undefined) cv.skillBoxLabel = "CHUYÊN MÔN CHÍNH";
    if (cv.skillBoxValue === undefined) cv.skillBoxValue = p.badge || "Quản trị Kinh doanh • HUB";
    if (cv.highlightTitle === undefined) cv.highlightTitle = "06 · Thành tích & Chứng chỉ";
    cv.highlights = this.toArray(cv.highlights);

    if (cv.projectsHeading === undefined) cv.projectsHeading = "Dự án & Hoạt động Nổi bật";
    if (cv.projectsSubheading === undefined) {
      cv.projectsSubheading = "Các sản phẩm công nghệ, dự án khởi nghiệp và sự kiện mình đã thực hiện";
    }
    if (cv.blogHeading === undefined) cv.blogHeading = "Góc chia sẻ & Tài liệu";
    if (cv.blogSubheading === undefined) {
      cv.blogSubheading = "Những bài viết, ghi chép học tập và tài liệu chọn lọc";
    }

    return d;
  },

  render() {
    const container = document.getElementById("tab-home");
    if (!container) return;

    const d = this.ensureData();
    const p = d.profile;
    const cv = d.cv;
    const isAdmin = Boolean(App.state.isAdmin);

    const name = p.name || "Phạm Anh Tú";
    const role = p.headline || p.role || p.title || "Sinh viên ngành Quản trị Kinh doanh";
    const bio =
      p.bio ||
      "Xin chào! Mình là Anh Tú, hiện đang theo học ngành Quản trị Kinh doanh tại Trường Đại học Ngân hàng TP.HCM (HUB).";
    const avatar = p.avatarUrl || p.avatar || "";
    const links = this.toArray(p.links);
    const skills = this.toArray(d.skills);

    const adminControls = isAdmin
      ? `
        <div class="cv-admin-bar">
          <button class="btn btn-sm btn-primary" onclick="HomeFeature.openEditGateModal()">
            <i class="fa-solid fa-quote-left"></i> Sửa Châm ngôn cổng vào
          </button>
          <button class="btn btn-sm btn-primary" onclick="HomeFeature.openEditBasicModal()">
            <i class="fa-solid fa-pen-to-square"></i> Sửa Hồ sơ & Tiêu đề CV
          </button>
          <button class="btn btn-sm" onclick="HomeFeature.openEditExpModal()">
            <i class="fa-solid fa-briefcase"></i> Sửa Kinh nghiệm
          </button>
          <button class="btn btn-sm" onclick="HomeFeature.openEditEduModal()">
            <i class="fa-solid fa-graduation-cap"></i> Sửa Học vấn
          </button>
          <button class="btn btn-sm" onclick="HomeFeature.openEditSkillsModal()">
            <i class="fa-solid fa-award"></i> Sửa Kỹ năng & Thành tích
          </button>
        </div>
      `
      : "";

    const linksHtml = links
      .map(
        (l) => `
        <a class="pill-link" href="${this.esc(l.url)}" target="_blank" rel="noopener noreferrer">
          <i class="${this.esc(l.icon || "fa-solid fa-arrow-up-right-from-square")}"></i> ${this.esc(l.label)}
        </a>
      `
      )
      .join("");

    let cvFileBtn = "";
    if (p.cvFileData) {
      cvFileBtn = `
        <a class="pill-link pill-link-accent" href="${this.esc(p.cvFileData)}" download="${this.esc(p.cvFileName || "CV_PhamAnhTu.pdf")}">
          <i class="fa-solid fa-file-arrow-down"></i> Tải CV (${this.esc(p.cvFileName || "PDF")})
        </a>
      `;
    } else if (p.cvUrl) {
      cvFileBtn = `
        <a class="pill-link pill-link-accent" href="${this.esc(p.cvUrl)}" target="_blank" rel="noopener noreferrer">
          <i class="fa-solid fa-file-arrow-down"></i> Tải bản CV
        </a>
      `;
    }

    const expHtml = cv.experiences.length
      ? cv.experiences
          .map(
            (item) => `
          <div class="cv-entry">
            <div class="cv-entry-head">
              <strong>${this.esc(item.role)}</strong>
              ${item.period ? `<span class="cv-period">${this.esc(item.period)}</span>` : ""}
            </div>
            ${item.org ? `<div class="cv-entry-sub">${this.esc(item.org)}</div>` : ""}
            ${item.detail ? `<p class="cv-entry-desc">${this.esc(item.detail)}</p>` : ""}
          </div>
        `
          )
          .join("")
      : `<p class="cv-empty">Chưa có mục kinh nghiệm nào.</p>`;

    const eduHtml = cv.educations.length
      ? cv.educations
          .map(
            (item) => `
          <div class="cv-entry">
            <div class="cv-entry-head">
              <strong>${this.esc(item.school)}</strong>
              ${item.period ? `<span class="cv-period">${this.esc(item.period)}</span>` : ""}
            </div>
            ${item.major ? `<div class="cv-entry-sub">${this.esc(item.major)}</div>` : ""}
            ${item.note ? `<p class="cv-entry-desc">${this.esc(item.note)}</p>` : ""}
          </div>
        `
          )
          .join("")
      : `<p class="cv-empty">Chưa có thông tin học vấn.</p>`;

    const skillsHtml = skills.length
      ? `<div class="tag-list" style="margin-top:12px;">${skills
          .map((s) => `<span class="tag">${this.esc(s)}</span>`)
          .join("")}</div>`
      : "";

    const highlightsHtml =
      cv.highlights.length > 0
        ? `
          <div class="cv-block">
            <h3 class="cv-block-title">${this.esc(cv.highlightTitle)}</h3>
            <ul class="cv-bullet-list">
              ${cv.highlights.map((h) => `<li>${this.esc(h)}</li>`).join("")}
            </ul>
          </div>
        `
        : isAdmin
        ? `
          <div class="cv-block">
            <h3 class="cv-block-title">${this.esc(cv.highlightTitle)}</h3>
            <p class="cv-empty">Chưa có mục nào — bấm "Sửa Kỹ năng & Thành tích" để thêm.</p>
          </div>
        `
        : "";

    container.innerHTML = `
      <article class="card cv-sheet">
        ${adminControls}

        <header class="cv-header">
          <div class="avatar-wrap cv-avatar">
            ${
              avatar
                ? `<img src="${this.esc(avatar)}" alt="${this.esc(name)}" />`
                : `<div class="cv-avatar-placeholder"><i class="fa-regular fa-user"></i></div>`
            }
          </div>
          <div class="cv-identity">
            ${cv.eyebrow ? `<div class="cv-eyebrow">${this.esc(cv.eyebrow)}</div>` : ""}
            <h1 class="hero-title cv-name">${this.esc(name)}</h1>
            <p class="cv-role">${this.esc(role)}</p>
            ${cv.contactLine ? `<p class="cv-contact">${this.esc(cv.contactLine)}</p>` : ""}
            <div class="link-pills">
              ${linksHtml}
              ${cvFileBtn}
            </div>
          </div>
        </header>

        <div class="cv-divider"></div>

        <div class="cv-columns">
          <div class="cv-col">
            <div class="cv-block">
              <h3 class="cv-block-title">${this.esc(cv.introTitle)}</h3>
              <p class="cv-paragraph">${this.esc(bio)}</p>
            </div>

            <div class="cv-block">
              <h3 class="cv-block-title">${this.esc(cv.goalTitle)}</h3>
              <p class="cv-paragraph">${this.esc(cv.goalContent)}</p>
            </div>

            <div class="cv-block">
              <h3 class="cv-block-title">${this.esc(cv.expTitle)}</h3>
              <div class="cv-timeline">${expHtml}</div>
            </div>
          </div>

          <div class="cv-col">
            <div class="cv-block">
              <h3 class="cv-block-title">${this.esc(cv.eduTitle)}</h3>
              <div class="cv-timeline">${eduHtml}</div>
            </div>

            <div class="cv-block">
              <h3 class="cv-block-title">${this.esc(cv.skillTitle)}</h3>
              ${
                cv.skillBoxValue || cv.skillBoxLabel
                  ? `
                <div class="cv-specialty-box">
                  <span class="cv-specialty-label">${this.esc(cv.skillBoxLabel)}</span>
                  <div class="cv-specialty-value">${this.esc(cv.skillBoxValue)}</div>
                </div>
              `
                  : ""
              }
              ${skillsHtml}
            </div>

            ${highlightsHtml}
          </div>
        </div>
      </article>
    `;
  },

  openEditGateModal() {
    const d = this.ensureData();
    const cv = d.cv;
    AdminFeature.showModal(`
      <h3 style="margin-bottom:14px;">Chỉnh sửa Câu châm ngôn cổng vào</h3>
      <div class="form-group">
        <label>Nhãn nhỏ phía trên (để trống nếu muốn ẩn)</label>
        <input id="gate-edit-eyebrow" type="text" class="form-control" value="${this.esc(cv.gateEyebrow)}" placeholder="VD: CHÂM NGÔN SỐNG" />
      </div>
      <div class="form-group">
        <label>Câu châm ngôn chính (có thể nhấn Enter để xuống dòng)</label>
        <textarea id="gate-edit-quote" class="form-control" style="min-height:90px;" placeholder="Nhập câu châm ngôn của bạn...">${this.esc(cv.gateQuote)}</textarea>
      </div>
      <div class="form-group">
        <label>Dòng chữ nhỏ bên dưới (để trống nếu muốn ẩn)</label>
        <input id="gate-edit-sub" type="text" class="form-control" value="${this.esc(cv.gateSub)}" placeholder="VD: Tác giả hoặc lời nhắn ngắn..." />
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px;">
        <button class="btn" onclick="AdminFeature.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="HomeFeature.saveGateModal()">Lưu lên Cloud</button>
      </div>
    `);
  },

  async saveGateModal() {
    const d = this.ensureData();
    d.cv.gateEyebrow = (document.getElementById("gate-edit-eyebrow").value || "").trim();
    d.cv.gateQuote = (document.getElementById("gate-edit-quote").value || "").trim() || "Chọn hành trình của bạn.";
    d.cv.gateSub = (document.getElementById("gate-edit-sub").value || "").trim();
    AdminFeature.closeModal();
    await App.saveData();
  },

  openEditBasicModal() {
    const d = this.ensureData();
    const p = d.profile;
    const cv = d.cv;

    const linksText = this.toArray(p.links).map((l) => `${l.label} | ${l.url}`).join("\n");

    AdminFeature.showModal(`
      <h3 style="margin-bottom:14px;">Chỉnh sửa Hồ sơ & Tiêu đề CV</h3>

      <div class="form-group">
        <label>Ảnh đại diện (Tải ảnh mới từ máy)</label>
        <input id="cv-avatar-file" type="file" accept="image/*" class="form-control" />
      </div>
      <div class="form-group">
        <label>Hoặc dán đường dẫn ảnh đại diện</label>
        <input id="cv-avatar-url" type="text" class="form-control" value="${this.esc(p.avatarUrl || p.avatar || "")}" placeholder="https://..." />
      </div>

      <div class="form-group">
        <label>Nhãn tiêu đề trên cùng</label>
        <input id="cv-eyebrow" type="text" class="form-control" value="${this.esc(cv.eyebrow)}" />
      </div>
      <div class="form-group">
        <label>Họ và tên</label>
        <input id="cv-name" type="text" class="form-control" value="${this.esc(p.name || "")}" />
      </div>
      <div class="form-group">
        <label>Chức danh / Ngành học</label>
        <input id="cv-role" type="text" class="form-control" value="${this.esc(p.headline || p.role || "")}" />
      </div>
      <div class="form-group">
        <label>Dòng thông tin liên hệ nhanh (Địa điểm, Email, SĐT...)</label>
        <input id="cv-contact" type="text" class="form-control" value="${this.esc(cv.contactLine)}" />
      </div>
      <div class="form-group">
        <label>Tải file CV từ máy (PDF/DOCX dưới 2.5MB)</label>
        <input id="cv-upload-file" type="file" accept=".pdf,.doc,.docx" class="form-control" />
        ${p.cvFileName ? `<small style="color:var(--accent)">File đang lưu: ${this.esc(p.cvFileName)}</small>` : ""}
      </div>
      <div class="form-group">
        <label>Hoặc dán link CV (Google Drive / Canva — để trống nếu không dùng)</label>
        <input id="cv-file-url" type="text" class="form-control" value="${this.esc(p.cvUrl || "")}" placeholder="https://drive.google.com/..." />
      </div>
      <div class="form-group">
        <label>Các nút liên kết (Mỗi dòng: Tên hiển thị | Đường dẫn URL)</label>
        <textarea id="cv-links" class="form-control" style="min-height:80px;">${this.esc(linksText)}</textarea>
      </div>

      <hr style="border:none; border-top:1px dashed var(--border-frost); margin:18px 0;" />

      <div class="form-group">
        <label>Tiêu đề Mục 01</label>
        <input id="cv-intro-title" type="text" class="form-control" value="${this.esc(cv.introTitle)}" />
      </div>
      <div class="form-group">
        <label>Nội dung Giới thiệu bản thân</label>
        <textarea id="cv-bio" class="form-control">${this.esc(p.bio || "")}</textarea>
      </div>

      <div class="form-group">
        <label>Tiêu đề Mục 02</label>
        <input id="cv-goal-title" type="text" class="form-control" value="${this.esc(cv.goalTitle)}" />
      </div>
      <div class="form-group">
        <label>Nội dung Mục tiêu & Định hướng</label>
        <textarea id="cv-goal-content" class="form-control" style="min-height:85px;">${this.esc(cv.goalContent)}</textarea>
      </div>

      <div class="form-group">
        <label>Tiêu đề Mục 03 (Kinh nghiệm)</label>
        <input id="cv-exp-title" type="text" class="form-control" value="${this.esc(cv.expTitle)}" />
      </div>
      <div class="form-group">
        <label>Tiêu đề Mục 04 (Học vấn)</label>
        <input id="cv-edu-title" type="text" class="form-control" value="${this.esc(cv.eduTitle)}" />
      </div>
      <div class="form-group">
        <label>Tiêu đề Mục 05 (Kỹ năng)</label>
        <input id="cv-skill-title" type="text" class="form-control" value="${this.esc(cv.skillTitle)}" />
      </div>
      <div class="form-group">
        <label>Tiêu đề Mục 06 (Thành tích & Chứng chỉ)</label>
        <input id="cv-highlight-title" type="text" class="form-control" value="${this.esc(cv.highlightTitle)}" />
      </div>

      <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:18px;">
        <button class="btn" onclick="AdminFeature.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="HomeFeature.saveBasicModal()">Lưu thay đổi</button>
      </div>
    `);
  },

  async saveBasicModal() {
    const d = this.ensureData();
    const p = d.profile;
    const cv = d.cv;

    const fileInput = document.getElementById("cv-avatar-file");
    let avatarVal = (document.getElementById("cv-avatar-url").value || "").trim();
    if (fileInput && fileInput.files && fileInput.files[0]) {
      try {
        avatarVal = await App.readImageCompressed(fileInput.files[0], 600);
      } catch (e) {
        alert("Không thể đọc ảnh: " + e.message);
        return;
      }
    }

    const cvUpload = document.getElementById("cv-upload-file");
    if (cvUpload && cvUpload.files && cvUpload.files[0]) {
      try {
        p.cvFileData = await App.readFileAsDataURL(cvUpload.files[0]);
        p.cvFileName = cvUpload.files[0].name;
      } catch (e) {
        alert(e.message);
        return;
      }
    }

    p.avatarUrl = avatarVal;
    p.avatar = avatarVal;
    p.name = (document.getElementById("cv-name").value || "").trim();
    p.headline = (document.getElementById("cv-role").value || "").trim();
    p.role = p.headline;
    p.title = p.headline;
    p.bio = (document.getElementById("cv-bio").value || "").trim();
    p.cvUrl = (document.getElementById("cv-file-url").value || "").trim();

    const rawLinks = (document.getElementById("cv-links").value || "").split("\n");
    p.links = rawLinks
      .map((line) => line.split("|").map((s) => s.trim()))
      .filter((parts) => parts.length >= 2 && parts[0] && parts[1])
      .map((parts) => ({ label: parts[0], url: parts[1], icon: "fa-solid fa-arrow-up-right-from-square" }));

    cv.eyebrow = (document.getElementById("cv-eyebrow").value || "").trim();
    cv.contactLine = (document.getElementById("cv-contact").value || "").trim();
    cv.introTitle = (document.getElementById("cv-intro-title").value || "").trim() || "01 · Giới thiệu bản thân";
    cv.goalTitle = (document.getElementById("cv-goal-title").value || "").trim() || "02 · Mục tiêu & Định hướng";
    cv.goalContent = (document.getElementById("cv-goal-content").value || "").trim();
    cv.expTitle = (document.getElementById("cv-exp-title").value || "").trim() || "03 · Kinh nghiệm & Hoạt động";
    cv.eduTitle = (document.getElementById("cv-edu-title").value || "").trim() || "04 · Học vấn";
    cv.skillTitle = (document.getElementById("cv-skill-title").value || "").trim() || "05 · Kỹ năng & Năng lực";
    cv.highlightTitle = (document.getElementById("cv-highlight-title").value || "").trim() || "06 · Thành tích & Chứng chỉ";

    AdminFeature.closeModal();
    await App.saveData();
  },

  openEditExpModal() {
    const d = this.ensureData();
    const list = d.cv.experiences || [];
    const rowsHtml = list
      .map(
        (item, idx) => `
        <div class="cv-edit-row" data-exp-row>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong>Mục #${idx + 1}</strong>
            <button type="button" class="btn btn-sm btn-danger" onclick="this.closest('[data-exp-row]').remove()">Xóa</button>
          </div>
          <div class="form-group">
            <label>Vai trò / Chức vụ</label>
            <input type="text" class="form-control exp-role" value="${this.esc(item.role)}" />
          </div>
          <div class="form-group">
            <label>Tổ chức / Đơn vị</label>
            <input type="text" class="form-control exp-org" value="${this.esc(item.org)}" />
          </div>
          <div class="form-group">
            <label>Thời gian</label>
            <input type="text" class="form-control exp-period" value="${this.esc(item.period)}" />
          </div>
          <div class="form-group">
            <label>Mô tả công việc / Thành quả</label>
            <textarea class="form-control exp-detail" style="min-height:70px;">${this.esc(item.detail)}</textarea>
          </div>
        </div>
      `
      )
      .join("");

    AdminFeature.showModal(`
      <h3 style="margin-bottom:14px;">Quản lý Kinh nghiệm & Hoạt động</h3>
      <div id="exp-rows-wrap">${rowsHtml}</div>
      <button type="button" class="btn btn-sm" style="margin-bottom:16px;" onclick="HomeFeature.appendExpRow()">
        <i class="fa-solid fa-plus"></i> Thêm mục mới
      </button>
      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button class="btn" onclick="AdminFeature.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="HomeFeature.saveExpModal()">Lưu thay đổi</button>
      </div>
    `);
  },

  appendExpRow() {
    const wrap = document.getElementById("exp-rows-wrap");
    if (!wrap) return;
    const div = document.createElement("div");
    div.className = "cv-edit-row";
    div.setAttribute("data-exp-row", "");
    div.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <strong>Mục mới</strong>
        <button type="button" class="btn btn-sm btn-danger" onclick="this.closest('[data-exp-row]').remove()">Xóa</button>
      </div>
      <div class="form-group"><label>Vai trò / Chức vụ</label><input type="text" class="form-control exp-role" /></div>
      <div class="form-group"><label>Tổ chức / Đơn vị</label><input type="text" class="form-control exp-org" /></div>
      <div class="form-group"><label>Thời gian</label><input type="text" class="form-control exp-period" placeholder="VD: 2025 - 2026" /></div>
      <div class="form-group"><label>Mô tả công việc / Thành quả</label><textarea class="form-control exp-detail" style="min-height:70px;"></textarea></div>
    `;
    wrap.appendChild(div);
  },

  async saveExpModal() {
    const d = this.ensureData();
    const rows = document.querySelectorAll("[data-exp-row]");
    const updated = [];
    rows.forEach((row) => {
      const role = (row.querySelector(".exp-role").value || "").trim();
      const org = (row.querySelector(".exp-org").value || "").trim();
      const period = (row.querySelector(".exp-period").value || "").trim();
      const detail = (row.querySelector(".exp-detail").value || "").trim();
      if (role || org || detail) updated.push({ role, org, period, detail });
    });
    d.cv.experiences = updated;
    AdminFeature.closeModal();
    await App.saveData();
  },

  openEditEduModal() {
    const d = this.ensureData();
    const list = d.cv.educations || [];
    const rowsHtml = list
      .map(
        (item, idx) => `
        <div class="cv-edit-row" data-edu-row>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong>Học vấn #${idx + 1}</strong>
            <button type="button" class="btn btn-sm btn-danger" onclick="this.closest('[data-edu-row]').remove()">Xóa</button>
          </div>
          <div class="form-group">
            <label>Tên trường / Đơn vị đào tạo</label>
            <input type="text" class="form-control edu-school" value="${this.esc(item.school)}" />
          </div>
          <div class="form-group">
            <label>Chuyên ngành / Chương trình</label>
            <input type="text" class="form-control edu-major" value="${this.esc(item.major)}" />
          </div>
          <div class="form-group">
            <label>Thời gian / Trạng thái</label>
            <input type="text" class="form-control edu-period" value="${this.esc(item.period)}" />
          </div>
          <div class="form-group">
            <label>Ghi chú / GPA / Thành tích (tùy chọn)</label>
            <input type="text" class="form-control edu-note" value="${this.esc(item.note || "")}" />
          </div>
        </div>
      `
      )
      .join("");

    AdminFeature.showModal(`
      <h3 style="margin-bottom:14px;">Quản lý Học vấn</h3>
      <div id="edu-rows-wrap">${rowsHtml}</div>
      <button type="button" class="btn btn-sm" style="margin-bottom:16px;" onclick="HomeFeature.appendEduRow()">
        <i class="fa-solid fa-plus"></i> Thêm trường / khóa học
      </button>
      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button class="btn" onclick="AdminFeature.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="HomeFeature.saveEduModal()">Lưu thay đổi</button>
      </div>
    `);
  },

  appendEduRow() {
    const wrap = document.getElementById("edu-rows-wrap");
    if (!wrap) return;
    const div = document.createElement("div");
    div.className = "cv-edit-row";
    div.setAttribute("data-edu-row", "");
    div.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <strong>Mục mới</strong>
        <button type="button" class="btn btn-sm btn-danger" onclick="this.closest('[data-edu-row]').remove()">Xóa</button>
      </div>
      <div class="form-group"><label>Tên trường / Đơn vị đào tạo</label><input type="text" class="form-control edu-school" /></div>
      <div class="form-group"><label>Chuyên ngành / Chương trình</label><input type="text" class="form-control edu-major" /></div>
      <div class="form-group"><label>Thời gian / Trạng thái</label><input type="text" class="form-control edu-period" placeholder="VD: 2025 - 2029" /></div>
      <div class="form-group"><label>Ghi chú / GPA / Thành tích</label><input type="text" class="form-control edu-note" /></div>
    `;
    wrap.appendChild(div);
  },

  async saveEduModal() {
    const d = this.ensureData();
    const rows = document.querySelectorAll("[data-edu-row]");
    const updated = [];
    rows.forEach((row) => {
      const school = (row.querySelector(".edu-school").value || "").trim();
      const major = (row.querySelector(".edu-major").value || "").trim();
      const period = (row.querySelector(".edu-period").value || "").trim();
      const note = (row.querySelector(".edu-note").value || "").trim();
      if (school || major) updated.push({ school, major, period, note });
    });
    d.cv.educations = updated;
    AdminFeature.closeModal();
    await App.saveData();
  },

  openEditSkillsModal() {
    const d = this.ensureData();
    const cv = d.cv;
    const skillsText = this.toArray(d.skills).join(", ");
    const highlightsText = this.toArray(cv.highlights).join("\n");

    AdminFeature.showModal(`
      <h3 style="margin-bottom:14px;">Chỉnh sửa Kỹ năng & Thành tích</h3>
      <div class="form-group">
        <label>Nhãn khung chuyên môn</label>
        <input id="cv-spec-label" type="text" class="form-control" value="${this.esc(cv.skillBoxLabel)}" />
      </div>
      <div class="form-group">
        <label>Nội dung khung chuyên môn</label>
        <input id="cv-spec-value" type="text" class="form-control" value="${this.esc(cv.skillBoxValue)}" />
      </div>
      <div class="form-group">
        <label>Danh sách Kỹ năng (ngăn cách nhau bằng dấu phẩy)</label>
        <textarea id="cv-skills-list" class="form-control" style="min-height:85px;" placeholder="Quản trị sự kiện, Đối ngoại, Marketing số, Canva, Excel...">${this.esc(skillsText)}</textarea>
      </div>
      <div class="form-group">
        <label>Thành tích & Chứng chỉ (mỗi dòng 1 mục — để trống nếu muốn ẩn)</label>
        <textarea id="cv-highlights-list" class="form-control" style="min-height:95px;" placeholder="Mỗi dòng là một thành tích hoặc chứng chỉ...">${this.esc(highlightsText)}</textarea>
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button class="btn" onclick="AdminFeature.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="HomeFeature.saveSkillsModal()">Lưu thay đổi</button>
      </div>
    `);
  },

  async saveSkillsModal() {
    const d = this.ensureData();
    d.cv.skillBoxLabel = (document.getElementById("cv-spec-label").value || "").trim();
    d.cv.skillBoxValue = (document.getElementById("cv-spec-value").value || "").trim();
    d.profile.badge = d.cv.skillBoxValue;

    const skills = (document.getElementById("cv-skills-list").value || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    d.skills = skills;
    d.profile.skills = skills;

    d.cv.highlights = (document.getElementById("cv-highlights-list").value || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    AdminFeature.closeModal();
    await App.saveData();
  }
};
