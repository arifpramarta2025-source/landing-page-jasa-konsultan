// Formulir "Kirim ringkasan kebutuhan": validasi, draf otomatis, pengiriman via Google Apps Script (apps-script/Code.gs).
(() => {
  const form = document.querySelector("#contact-form");
  const status = document.querySelector("#contact-form-status");
  const serviceSelect = document.querySelector("#contact-service");
  const submitButton = form?.querySelector(".contact-submit");
  const submitLabel = submitButton?.querySelector(".contact-submit-label");
  const consentCopy = document.querySelector("#contact-consent-copy");
  const localDeliveryActions = document.querySelector("#local-delivery-actions");
  const localGmailLink = document.querySelector("#local-gmail-link");
  const localMailtoLink = document.querySelector("#local-mailto-link");
  const localCopyButton = document.querySelector("#local-copy-button");
  const contactTriggers = Array.from(document.querySelectorAll("[data-select-service]"));
  const formTitle = document.querySelector("#contact-form-title");
  let localClipboardText = "";

  if (!form || !status || !serviceSelect || !submitButton || !submitLabel) return;

  // Tombol Kirim nonaktif di HTML dan baru dihidupkan di sini, supaya isian tidak hilang
  // lewat kiriman bawaan browser bila skrip ini gagal dimuat.
  submitButton.disabled = false;
  document.querySelector("#contact-form-loading")?.remove();
  const copyButtonLabel = localCopyButton?.textContent || "Salin Ringkasan";
  let copyLabelTimer = 0;

  // Alamat email dirakit saat runtime agar tidak tersaji polos di HTML bagi bot pemanen email.
  // Tautan ber-atribut data-mail-user/data-mail-domain (menu HP, footer) diisi di sini.
  // GANTI: email Anda, dipakai tombol cadangan (Buka Gmail, Aplikasi Email, Salin Ringkasan).
  const contactEmail = ["email-anda", "contoh.com"].join("@");
  document.querySelectorAll("a[data-mail-user][data-mail-domain]").forEach((link) => {
    const address = `${link.dataset.mailUser}@${link.dataset.mailDomain}`;
    link.href = `mailto:${address}`;
    link.textContent = address;
  });

  // Validasi berbahasa Indonesia dengan pesan di bawah tiap kolom (menggantikan balon bawaan browser).
  form.noValidate = true;
  const needsInput = form.elements["kebutuhan"];
  const needsCount = document.querySelector("#contact-needs-count");
  const consentInput = form.elements["persetujuan"];
  const NEEDS_MIN = 20;

  // Nomor WhatsApp boleh ditulis dengan spasi, tanda hubung, titik, atau kurung; dirapikan sebelum dikirim.
  const tidyPhone = (raw) => String(raw || "").replace(/[.\-()]/g, " ").replace(/\s+/g, " ").trim();
  const isPhoneValid = (raw) => {
    const tidy = tidyPhone(raw);
    const digits = tidy.replace(/\D/g, "").length;
    return /^\+?[0-9 ]+$/.test(tidy) && digits >= 9 && digits <= 15 && tidy.length <= 20;
  };

  // Asal kunjungan, ikut dikirim bersama formulir: ?utm_source= di tautan, lalu situs perujuk, lalu "langsung".
  // "langsung" juga mencakup tautan tanpa utm_source yang dibuka dari WhatsApp atau aplikasi lain.
  const visitSource = () => {
    const tidy = (raw) => String(raw || "").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
    const tagged = tidy(new URLSearchParams(window.location.search).get("utm_source"));
    if (tagged) return tagged;
    try {
      const host = new URL(document.referrer).hostname;
      if (host && host !== window.location.hostname) return tidy(host.replace(/^www\./, ""));
    } catch (_) {
      // document.referrer kosong: tidak ada situs perujuk.
    }
    return "langsung";
  };

  const fieldMessage = (el) => {
    const value = String(el.value || "").trim();
    switch (el.name) {
      case "nama":
        return value ? "" : "Nama wajib diisi.";
      case "email":
        if (!value) return "Email wajib diisi.";
        return el.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
          ? "Format email belum benar. Contoh: nama@email.com"
          : "";
      case "whatsapp":
        return value && !isPhoneValid(value)
          ? "Nomor belum lengkap atau memuat huruf. Contoh: 0812-3456-7890 atau +62 812 3456 7890"
          : "";
      case "layanan":
        return value ? "" : "Pilih salah satu jenis layanan.";
      case "kebutuhan":
        if (!value) return "Ceritakan kebutuhan Anda secara singkat.";
        return value.length < NEEDS_MIN
          ? `Tuliskan minimal ${NEEDS_MIN} karakter (sekarang ${value.length}).`
          : "";
      case "persetujuan":
        return el.checked ? "" : "Centang persetujuan agar ringkasan dapat dikirim.";
      default:
        return "";
    }
  };

  const validatedFields = ["nama", "email", "whatsapp", "layanan", "kebutuhan", "persetujuan"]
    .map((name) => form.elements[name])
    .filter(Boolean);

  const errorElementFor = (el) => {
    const id = `${el.id}-error`;
    let node = document.getElementById(id);
    if (node) return node;
    node = document.createElement("span");
    node.className = "form-error";
    node.id = id;
    node.hidden = true;
    const host = el === consentInput ? el.closest(".contact-consent") : el.closest(".form-field");
    if (el === consentInput) host.insertAdjacentElement("afterend", node);
    else host.appendChild(node);
    const described = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
    el.setAttribute("aria-describedby", [...described, id].join(" "));
    return node;
  };

  const showFieldState = (el) => {
    const message = fieldMessage(el);
    const node = errorElementFor(el);
    node.textContent = message;
    node.hidden = !message;
    if (message) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
    return !message;
  };

  const validateForm = () => {
    const invalid = validatedFields.filter((el) => !showFieldState(el));
    if (invalid.length) invalid[0].focus();
    return invalid.length === 0;
  };

  const clearFieldErrors = () => {
    validatedFields.forEach((el) => {
      const node = document.getElementById(`${el.id}-error`);
      if (node) {
        node.textContent = "";
        node.hidden = true;
      }
      el.removeAttribute("aria-invalid");
    });
  };

  // Kolom yang sudah ditandai keliru diperiksa ulang saat diperbaiki; kolom lain diperiksa saat ditinggalkan.
  validatedFields.forEach((el) => {
    el.addEventListener("blur", () => {
      if (String(el.value || "").trim() || el.hasAttribute("aria-invalid")) showFieldState(el);
    });
    el.addEventListener(el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input", () => {
      if (el.hasAttribute("aria-invalid")) showFieldState(el);
    });
  });

  const updateNeedsCount = () => {
    if (!needsInput || !needsCount) return;
    needsCount.hidden = false;
    needsCount.textContent = `${needsInput.value.length}/${needsInput.maxLength > 0 ? needsInput.maxLength : 900}`;
  };
  needsInput?.addEventListener("input", updateNeedsCount);

  // Draft autosave & recovery via sessionStorage
  const DRAFT_KEY = "contact_form_draft";
  const saveDraft = () => {
    try {
      const fd = new FormData(form);
      const draftObj = {
        nama: fd.get("nama") || "",
        email: fd.get("email") || "",
        whatsapp: fd.get("whatsapp") || "",
        organisasi: fd.get("organisasi") || "",
        layanan: fd.get("layanan") || "",
        tenggat: fd.get("tenggat") || "",
        kebutuhan: fd.get("kebutuhan") || ""
      };
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draftObj));
    } catch (_) {
      // sessionStorage bisa ditolak (mode privat/kuota); draf otomatis bersifat opsional, jadi diabaikan.
    }
  };

  const restoreDraft = () => {
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      if (!saved) return;
      const data = JSON.parse(saved);
      ["nama", "email", "whatsapp", "organisasi", "kebutuhan"].forEach((field) => {
        const el = form.elements[field];
        if (el && data[field] && !el.value) {
          el.value = data[field];
        }
      });
      if (data.layanan && serviceSelect && !serviceSelect.value) {
        serviceSelect.value = data.layanan;
      }
      const deadlineSelect = form.elements["tenggat"];
      if (data.tenggat && deadlineSelect && !deadlineSelect.value) {
        deadlineSelect.value = data.tenggat;
      }
    } catch (_) {
      // sessionStorage bisa ditolak (mode privat/kuota); draf otomatis bersifat opsional, jadi diabaikan.
    }
  };

  const clearDraft = () => {
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch (_) {
      // sessionStorage bisa ditolak (mode privat/kuota); draf otomatis bersifat opsional, jadi diabaikan.
    }
  };

  restoreDraft();
  updateNeedsCount();

  const localHostnames = ["localhost", "127.0.0.1", "[::1]"];
  const isLocalPreview = window.location.protocol === "file:" || localHostnames.includes(window.location.hostname);
  if (isLocalPreview) {
    submitLabel.textContent = "Siapkan Pengiriman";
    if (consentCopy) {
      consentCopy.textContent = "Saya setuju informasi di atas dimasukkan ke draf email untuk dikirim kepada pemilik situs.";
    }
  }

  const buildDeliveryDraft = () => {
    const formData = new FormData(form);
    const service = String(formData.get("layanan") || "Belum ditentukan").trim();
    const name = String(formData.get("nama") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const organization = String(formData.get("organisasi") || "").trim();
    const whatsapp = tidyPhone(formData.get("whatsapp"));
    const deadline = String(formData.get("tenggat") || "").trim();
    const needs = String(formData.get("kebutuhan") || "").trim();
    const subject = `Permintaan diskusi — ${service}`;
    const body = [
      "Halo,", // GANTI bila perlu: sapaan pada draf email cadangan
      "",
      `Nama: ${name}`,
      `Email: ${email}`,
      `WhatsApp: ${whatsapp || "Tidak dicantumkan"}`,
      `Organisasi / institusi: ${organization || "Tidak dicantumkan"}`,
      `Jenis layanan: ${service}`,
      `Perkiraan tenggat: ${deadline || "Belum ditentukan"}`,
      "",
      "Ringkasan kebutuhan:",
      needs
    ].join("\n");

    return {
      service,
      subject,
      gmailUrl: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(contactEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      mailtoUrl: `mailto:${encodeURIComponent(contactEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      clipboardText: [
        `Tujuan: ${contactEmail}`,
        `Subjek: ${subject}`,
        "",
        body
      ].join("\n")
    };
  };

  const escapeHtml = (str) =>
    String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const hideFallbackActions = ({ announce = false } = {}) => {
    const wasVisible = localDeliveryActions && !localDeliveryActions.hidden;
    localClipboardText = "";
    if (localDeliveryActions) localDeliveryActions.hidden = true;
    if (localGmailLink) localGmailLink.href = "https://mail.google.com/";
    if (localMailtoLink) localMailtoLink.href = `mailto:${contactEmail}`;
    if (announce && wasVisible && !status.classList.contains("is-success")) {
      status.classList.remove("is-error");
      status.textContent = "Isi formulir berubah. Siapkan kembali pengiriman agar draf memakai informasi terbaru.";
    }
  };

  const showFallbackActions = ({ isError = false } = {}) => {
    const draft = buildDeliveryDraft();
    localClipboardText = draft.clipboardText;
    if (localGmailLink) localGmailLink.href = draft.gmailUrl;
    if (localMailtoLink) localMailtoLink.href = draft.mailtoUrl;
    if (localDeliveryActions) {
      localDeliveryActions.hidden = false;
      window.requestAnimationFrame(() => localDeliveryActions.scrollIntoView({ block: "nearest" }));
    }
    status.classList.toggle("is-error", isError);
    return draft;
  };

  const copyLocalSummary = async () => {
    if (!localCopyButton) return;
    const draft = buildDeliveryDraft();
    localClipboardText = draft.clipboardText;
    let copied = false;

    try {
      await navigator.clipboard.writeText(localClipboardText);
      copied = true;
    } catch (error) {
      const temporaryInput = document.createElement("textarea");
      temporaryInput.value = localClipboardText;
      temporaryInput.setAttribute("readonly", "");
      temporaryInput.style.position = "fixed";
      temporaryInput.style.opacity = "0";
      document.body.appendChild(temporaryInput);
      temporaryInput.select();
      copied = document.execCommand("copy");
      temporaryInput.remove();
    }

    if (!copied) {
      status.classList.add("is-error");
      status.textContent = "Ringkasan belum dapat disalin otomatis. Gunakan Buka Gmail sebagai alternatif.";
      return;
    }

    status.classList.remove("is-error");
    localCopyButton.textContent = "Ringkasan Tersalin";
    status.textContent = "Ringkasan sudah disalin. Tempelkan ke aplikasi email atau kanal komunikasi pilihan Anda.";
    window.clearTimeout(copyLabelTimer);
    copyLabelTimer = window.setTimeout(() => {
      localCopyButton.textContent = copyButtonLabel;
    }, 2200);
  };

  localCopyButton?.addEventListener("click", copyLocalSummary);
  localGmailLink?.addEventListener("click", () => {
    localGmailLink.href = buildDeliveryDraft().gmailUrl;
  });
  localMailtoLink?.addEventListener("click", () => {
    localMailtoLink.href = buildDeliveryDraft().mailtoUrl;
  });

  form.addEventListener("input", () => {
    hideFallbackActions({ announce: true });
    saveDraft();
  });
  form.addEventListener("change", () => {
    hideFallbackActions({ announce: true });
    saveDraft();
  });

  contactTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      form.classList.remove("has-success");
      status.classList.remove("is-success");
      status.removeAttribute("role");
      status.innerHTML = "";
      const selectedService = trigger.dataset.selectService;
      if (selectedService && Array.from(serviceSelect.options).some((option) => option.value === selectedService)) {
        serviceSelect.value = selectedService;
        saveDraft();
      }
      window.setTimeout(() => formTitle?.focus({ preventScroll: true }), 450);
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    const formData = new FormData(form);
    const service = String(formData.get("layanan") || "Belum ditentukan").trim();
    const senderName = String(formData.get("nama") || "").trim();
    const honeypot = String(formData.get("_honey") || "").trim();

    const renderSuccessView = () => {
      const safeName = escapeHtml(senderName) || "Bapak/Ibu";
      const safeService = escapeHtml(service);
      form.classList.add("has-success");
      status.classList.remove("is-error");
      status.classList.add("is-success");
      status.setAttribute("role", "alert");
      status.innerHTML = `
        <div class="contact-success-banner" id="contact-success-card">
          <div class="contact-success-header">
            <div class="contact-success-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10" fill="#10b981" stroke="#059669"></circle>
                <polyline points="7.5 12 10.5 15 16.5 9" stroke="#ffffff" stroke-width="2.5"></polyline>
              </svg>
            </div>
            <div class="contact-success-header-text">
              <h4 class="contact-success-title">Ringkasan Kebutuhan Berhasil Dikirim!</h4>
              <p class="contact-success-subtitle">Pesan Anda telah saya terima dan akan segera saya tinjau.</p>
            </div>
          </div>
          <div class="contact-success-body">
            <p>Terima kasih, <strong>${safeName}</strong>. Detail ringkasan kebutuhan Anda sudah berhasil diteruskan ke email <strong>${contactEmail}</strong>.</p>
            <div class="contact-success-meta">
              <span class="contact-success-badge">
                <span class="badge-icon" aria-hidden="true">⏱️</span> <strong>Estimasi respons:</strong> maksimal 1×24 jam kerja
              </span>
              ${safeService && safeService !== "Belum ditentukan" && safeService !== "Pilih layanan" ? `
              <span class="contact-success-badge">
                <span class="badge-icon" aria-hidden="true">📋</span> <strong>Layanan:</strong> ${safeService}
              </span>` : ""}
            </div>
          </div>
          <div class="contact-success-actions">
            <button type="button" class="button button-secondary contact-success-reset" id="contact-success-reset-btn">
              <span>Kirim Ringkasan Lain</span>
            </button>
          </div>
        </div>
      `;

      form.reset();
      clearFieldErrors();
      updateNeedsCount();
      clearDraft();
      hideFallbackActions();

      window.requestAnimationFrame(() => {
        status.scrollIntoView({ behavior: "smooth", block: "center" });
      });

      const resetBtn = status.querySelector("#contact-success-reset-btn");
      resetBtn?.addEventListener("click", () => {
        form.classList.remove("has-success");
        status.classList.remove("is-success");
        status.removeAttribute("role");
        status.innerHTML = "";
        submitButton.disabled = false;
        submitLabel.textContent = isLocalPreview ? "Siapkan Pengiriman" : "Kirim Ringkasan";
        const firstInput = form.querySelector("#contact-name");
        firstInput?.focus();
      });
    };

    if (honeypot) {
      renderSuccessView();
      return;
    }

    if (isLocalPreview) {
      showFallbackActions();
      status.textContent = "Ringkasan siap. Pilih Buka Gmail untuk membuat draf di browser atau Salin Ringkasan sebagai alternatif.";
      return;
    }

    submitButton.disabled = true;
    form.setAttribute("aria-busy", "true");
    submitLabel.textContent = "Mengirim...";
    status.classList.remove("is-error", "is-success");
    status.innerHTML = "";
    status.textContent = "Ringkasan sedang dikirim...";

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      // text/plain: "simple request", tanpa preflight CORS yang tidak dilayani Apps Script.
      const response = await fetch(form.dataset.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), whatsapp: tidyPhone(formData.get("whatsapp")), sumber: visitSource() }),
        redirect: "follow",
        signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));

      const explicitlyAccepted = result.success === true || result.success === "true";
      if (!response.ok || !explicitlyAccepted) {
        const err = new Error(result.message || "Pengiriman belum terkonfirmasi");
        err.result = result;
        throw err;
      }

      renderSuccessView();
    } catch (error) {
      showFallbackActions({ isError: true });
      // Alasan dari server (mis. batas kiriman tercapai) ditampilkan apa adanya, lalu jalur alternatif.
      const serverReason = String(error?.result?.message || "").trim();
      const alternatives = "Gunakan Buka Gmail, Aplikasi Email, atau Salin Ringkasan sebagai alternatif.";
      if (error?.name === "AbortError") {
        status.textContent = "Status pengiriman belum dapat dipastikan karena koneksi melewati batas waktu. Gunakan Buka Gmail, Aplikasi Email, atau Salin Ringkasan agar kebutuhan tetap dapat dikirim.";
      } else if (serverReason) {
        status.textContent = `Ringkasan belum terkirim: ${serverReason} ${alternatives}`;
      } else {
        status.textContent = `Ringkasan belum berhasil dikirim otomatis. ${alternatives}`;
      }
    } finally {
      window.clearTimeout(timeoutId);
      submitButton.disabled = false;
      form.removeAttribute("aria-busy");
      submitLabel.textContent = "Kirim Ringkasan";
    }
  });
})();
