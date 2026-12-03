window.BlogFeature = {
  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  render() {
    const container = document.getElementById("tab-blog");
    if (!container) return;

    const d = window.HomeFeature ? HomeFeature.ensureData() : App.state.data || {};
    const cv = d.cv || {};
    const posts = Array.isArray(d.posts) ? d.posts : [];
    const isAdmin = App.state.isAdmin;

    const heading = cv.blogHeading || "Góc chia sẻ & Tài liệu";
    const subheading = cv.blogSubheading || "Những bài viết, ghi chép học tập và tài liệu chọn lọc";

    const cardsHtml = posts.length
      ? posts
          .map((post, idx) => {
            const cover = post.cover || post.image || "";
            const tags = Array.isArray(post.tags) ? post.tags : post.tag ? [post.tag] : [];
            const content = post.content ?? post.desc ?? post.description ?? "";
            const dateStr = post.date || "";
            const attachments = Array.isArray(post.attachments) ? post.attachments : [];
            const ratioStyle =
              window.ProjectsFeature
                ? ProjectsFeature.getCoverStyle(post)
                : { boxStyle: "height:auto; aspect-ratio:16/9;", imgStyle: "width:100%; height:100%; object-fit:cover;" };

            return `
              <article class="item-card">
                ${
                  cover
                    ? `
                  <div class="item-cover" style="${ratioStyle.boxStyle}">
                    <img src="${this.esc(cover)}" alt="${this.esc(post.title)}" style="${ratioStyle.imgStyle}" />
                  </div>
                `
                    : ""
                }
                <div class="item-body">
                  <div class="tag-list">
                    ${dateStr ? `<span class="tag">${this.esc(dateStr)}</span>` : ""}
                    ${tags.map((t) => `<span class="tag">${this.esc(t)}</span>`).join("")}
                  </div>
                  <h3 class="item-title">${this.esc(post.title || "Bài viết chưa có tiêu đề")}</h3>
                  <p class="item-desc">${this.esc(content)}</p>

                  ${
                    attachments.length || isAdmin
                      ? `
                    <div class="item-attachments">
                      ${attachments
                        .map(
                          (att) => `
                        <a class="btn btn-sm" href="${this.esc(att.url || att.dataUrl)}" target="_blank" rel="noopener noreferrer">
                          <i class="fa-solid fa-file-lines"></i> ${this.esc(att.label || att.name || "Mở tài liệu")}
                        </a>
                      `
                        )
                        .join("")}
                      ${
                        isAdmin
                          ? `
                        <button class="btn btn-sm btn-primary" onclick="BlogFeature.openModal(${idx})">
                          <i class="fa-solid fa-pen"></i> Sửa
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="BlogFeature.deletePost(${idx})">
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
      : `<div class="card"><p style="color:var(--text-muted);">Chưa có bài viết hoặc tài liệu nào được đăng.</p></div>`;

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
            <button class="btn btn-sm" onclick="BlogFeature.openEditHeaderModal()">
              <i class="fa-solid fa-heading"></i> Sửa tiêu đề mục
            </button>
            <button class="btn btn-primary" onclick="BlogFeature.openModal(-1)">
              <i class="fa-solid fa-plus"></i> Viết bài mới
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
      <h3 style="margin-bottom:14px;">Sửa tiêu đề mục Góc chia sẻ</h3>
      <div class="form-group">
        <label>Tiêu đề chính</label>
        <input id="blog-sec-heading" type="text" class="form-control" value="${this.esc(d.cv.blogHeading)}" />
      </div>
      <div class="form-group">
        <label>Mô tả phụ bên dưới tiêu đề</label>
        <input id="blog-sec-sub" type="text" class="form-control" value="${this.esc(d.cv.blogSubheading)}" />
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button class="btn" onclick="AdminFeature.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="BlogFeature.saveHeaderModal()">Lưu</button>
      </div>
    `);
  },

  async saveHeaderModal() {
    const d = HomeFeature.ensureData();
    d.cv.blogHeading = (document.getElementById("blog-sec-heading")?.value || "").trim() || "Góc chia sẻ & Tài liệu";
    d.cv.blogSubheading = (document.getElementById("blog-sec-sub")?.value || "").trim();
    AdminFeature.closeModal();
    await App.saveData();
  },

  openModal(index) {
    const posts = Array.isArray(App.state.data.posts) ? App.state.data.posts : [];
    const post = index >= 0 && posts[index] ? posts[index] : {};

    const title = post.title || "";
    const dateStr = post.date || new Date().toLocaleDateString("vi-VN");
    const tags = Array.isArray(post.tags) ? post.tags.join(", ") : post.tag || "";
    const content = post.content ?? post.desc ?? post.description ?? "";
    const cover = post.cover || post.image || "";
    const ratioVal = post.imageRatio || "16/9";
    const fitVal = post.imageFit || "cover";
    const linksText = (post.attachments || []).map((a) => `${a.label || a.name} | ${a.url || a.dataUrl}`).join("\n");

    AdminFeature.showModal(`
      <h3 style="margin-bottom:14px;">${index >= 0 ? "Chỉnh sửa Bài viết" : "Thêm Bài viết / Tài liệu"}</h3>
      <div class="form-group">
        <label>Tiêu đề bài viết</label>
        <input id="blog-title" type="text" class="form-control" value="${this.esc(title)}" />
      </div>
      <div class="form-group">
        <label>Ngày đăng</label>
        <input id="blog-date" type="text" class="form-control" value="${this.esc(dateStr)}" />
      </div>
      <div class="form-group">
        <label>Thẻ chủ đề (ngăn cách bởi dấu phẩy)</label>
        <input id="blog-tags" type="text" class="form-control" value="${this.esc(tags)}" />
      </div>
      <div class="form-group">
        <label>Nội dung bài viết</label>
        <textarea id="blog-content" class="form-control" style="min-height:130px;">${this.esc(content)}</textarea>
      </div>
      <div class="form-group">
        <label>Ảnh bìa (tải từ máy hoặc dán link)</label>
        <input id="blog-cover-file" type="file" accept="image/*" class="form-control" style="margin-bottom:8px;" />
        <input id="blog-cover-url" type="text" class="form-control" value="${this.esc(cover)}" placeholder="https://..." />
      </div>
      <div class="ratio-grid" style="margin-bottom:14px;">
        <div class="form-group" style="margin-bottom:0;">
          <label>Tỉ lệ khung ảnh</label>
          <select id="blog-img-ratio" class="form-control">
            <option value="auto" ${ratioVal === "auto" ? "selected" : ""}>Tự động (Giữ nguyên gốc)</option>
            <option value="16/9" ${ratioVal === "16/9" ? "selected" : ""}>16:9 (Ngang chuẩn)</option>
            <option value="4/3" ${ratioVal === "4/3" ? "selected" : ""}>4:3</option>
            <option value="1/1" ${ratioVal === "1/1" ? "selected" : ""}>1:1 (Vuông)</option>
            <option value="4/5" ${ratioVal === "4/5" ? "selected" : ""}>4:5 (Dọc)</option>
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label>Kiểu hiển thị ảnh</label>
          <select id="blog-img-fit" class="form-control">
            <option value="cover" ${fitVal === "cover" ? "selected" : ""}>Lấp đầy khung</option>
            <option value="contain" ${fitVal === "contain" ? "selected" : ""}>Giữ trọn ảnh không cắt</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Tài liệu / Liên kết đính kèm (Mỗi dòng: Tên nút | URL)</label>
        <textarea id="blog-links" class="form-control" style="min-height:70px;">${this.esc(linksText)}</textarea>
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button class="btn" onclick="AdminFeature.closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="BlogFeature.savePost(${index})">Lưu Bài viết</button>
      </div>
    `);
  },

  async savePost(index) {
    if (!Array.isArray(App.state.data.posts)) App.state.data.posts = [];

    const title = (document.getElementById("blog-title")?.value || "").trim();
    if (!title) {
      alert("Vui lòng nhập tiêu đề bài viết!");
      return;
    }

    let cover = (document.getElementById("blog-cover-url")?.value || "").trim();
    const fileInput = document.getElementById("blog-cover-file");
    if (fileInput && fileInput.files && fileInput.files[0]) {
      try {
        cover = await App.readImageCompressed(fileInput.files[0], 1000);
      } catch (e) {
        alert("Lỗi đọc ảnh: " + e.message);
        return;
      }
    }

    const attachments = (document.getElementById("blog-links")?.value || "")
      .split("\n")
      .map((line) => line.split("|").map((s) => s.trim()))
      .filter((parts) => parts.length >= 2 && parts[0] && parts[1])
      .map((parts) => ({ label: parts[0], url: parts[1] }));

    const item = {
      id: index >= 0 && App.state.data.posts[index]?.id ? App.state.data.posts[index].id : Date.now(),
      title,
      date: (document.getElementById("blog-date")?.value || "").trim(),
      tags: (document.getElementById("blog-tags")?.value || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      content: (document.getElementById("blog-content")?.value || "").trim(),
      cover,
      imageRatio: document.getElementById("blog-img-ratio")?.value || "16/9",
      imageFit: document.getElementById("blog-img-fit")?.value || "cover",
      attachments
    };

    if (index >= 0) {
      App.state.data.posts[index] = item;
    } else {
      App.state.data.posts.unshift(item);
    }

    AdminFeature.closeModal();
    await App.saveData();
  },

  async deletePost(index) {
    if (!confirm("Bạn có chắc muốn xóa bài viết này không?")) return;
    App.state.data.posts.splice(index, 1);
    await App.saveData();
  }
};
