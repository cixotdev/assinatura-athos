/**
 * Aplicação principal — Gerador de Assinatura Sistema Athos
 * Controla formulário, sanitização/máscaras, live preview (HTML e PNG),
 * cópia para área de transferência, downloads e feedback via toasts.
 */
(function () {
  "use strict";

  var CONFIG = window.ATHOS_CONFIG;
  var HTML_GEN = window.AthosSignatureHtml;
  var PNG_GEN = window.AthosSignaturePng;

  var CUSTOM_QUOTE_VALUE = "__custom__";
  var NO_QUOTE_VALUE = "__none__";

  var els = {
    form: document.getElementById("signature-form"),
    name: document.getElementById("field-name"),
    role: document.getElementById("field-role"),
    unit: document.getElementById("field-unit"),
    quoteSelect: document.getElementById("field-quote-select"),
    customQuoteWrap: document.getElementById("custom-quote-wrap"),
    customQuote: document.getElementById("field-custom-quote"),
    customQuoteCounter: document.getElementById("custom-quote-counter"),
    customQuoteWarning: document.getElementById("custom-quote-warning"),
    emailUser: document.getElementById("field-email-user"),
    emailDomainLabel: document.getElementById("email-domain-suffix"),
    phone: document.getElementById("field-phone"),
    showPhone: document.getElementById("field-show-phone"),
    btnResetPhone: document.getElementById("btn-reset-phone"),
    mobile: document.getElementById("field-mobile"),
    showFacebook: document.getElementById("field-show-facebook"),
    btnResetAll: document.getElementById("btn-reset-all"),

    errName: document.getElementById("error-name"),
    errRole: document.getElementById("error-role"),

    tabHtml: document.getElementById("tab-btn-html"),
    tabPng: document.getElementById("tab-btn-png"),
    panelHtml: document.getElementById("panel-html"),
    panelPng: document.getElementById("panel-png"),

    bgLight: document.getElementById("bg-btn-light"),
    bgDark: document.getElementById("bg-btn-dark"),
    previewStageHtml: document.getElementById("preview-stage-html"),
    previewStagePng: document.getElementById("preview-stage-png"),
    previewBadge: document.getElementById("preview-sample-badge"),
    htmlMount: document.getElementById("html-signature-mount"),
    pngCanvas: document.getElementById("png-signature-canvas"),
    httpsWarning: document.getElementById("https-warning-banner"),
    codeOutput: document.getElementById("generated-html-code"),

    btnCopyHtmlCode: document.getElementById("btn-copy-html-code"),
    btnCopyHtmlVisual: document.getElementById("btn-copy-html-visual"),
    btnOpenWebmailImage: document.getElementById("btn-open-webmail-image"),
    btnDownloadHtml: document.getElementById("btn-download-html"),
    btnCopyCodeInline: document.getElementById("btn-copy-code-inline"),
    btnDownloadPng: document.getElementById("btn-download-png"),
    btnCopyPng: document.getElementById("btn-copy-png"),
    btnDownloadWebmail: document.getElementById("btn-download-webmail"),
    btnCopyWebmail: document.getElementById("btn-copy-webmail"),
    webmailResult: document.getElementById("webmail-result"),

    toastContainer: document.getElementById("toast-container"),
  };

  var activeTab = "html";
  var pngRenderTimer = null;
  var pngRenderSeq = 0;

  /**
   * Sanitiza o campo de usuário de e-mail:
   * - remove espaços
   * - se o usuário colar o e-mail completo (ex.: joao.cardoso@sistemaathos.com.br),
   *   remove tudo a partir do '@'
   * - converte para minúsculas
   */
  function sanitizeEmailUser(raw) {
    var str = String(raw || "").trim().toLowerCase();
    var atIdx = str.indexOf("@");
    if (atIdx !== -1) {
      str = str.slice(0, atIdx);
    }
    return str.replace(/\s+/g, "").replace(/[^a-z0-9._+-]/g, "");
  }

  /**
   * Máscara dinâmica de celular brasileiro suportando 8 ou 9 dígitos:
   * - 8 dígitos: +55 0## #### ####
   * - 9 dígitos: +55 0## ##### ####
   */
  function formatBrazilianMobile(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (!digits) return "";

    // Distingue o DDI explícito ou um número internacional completo do DDD 55.
    if (digits.startsWith("55") && (String(raw).trim().startsWith("+") || digits.length > 11)) {
      digits = digits.slice(2);
    }
    // Remove zero à esquerda do DDD se digitado
    if (digits.startsWith("0")) {
      digits = digits.slice(1);
    }

    // Limite máximo: 2 dígitos DDD + 9 dígitos número = 11 dígitos
    digits = digits.slice(0, 11);

    if (digits.length === 0) return "";
    if (digits.length <= 2) {
      return "+55 0" + digits;
    }

    var ddd = digits.slice(0, 2);
    var subscriber = digits.slice(2);

    if (subscriber.length <= 4) {
      return "+55 0" + ddd + " " + subscriber;
    }
    if (subscriber.length <= 8) {
      return (
        "+55 0" +
        ddd +
        " " +
        subscriber.slice(0, 4) +
        " " +
        subscriber.slice(4)
      );
    }
    return (
      "+55 0" +
      ddd +
      " " +
      subscriber.slice(0, 5) +
      " " +
      subscriber.slice(5, 9)
    );
  }

  function slugify(value) {
    return (
      String(value || "colaborador")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "colaborador"
    );
  }

  function showToast(message, type) {
    var toast = document.createElement("div");
    toast.className = "toast toast--" + (type || "info");
    toast.setAttribute("role", "status");
    toast.textContent = message;
    els.toastContainer.appendChild(toast);

    requestAnimationFrame(function () {
      toast.classList.add("is-visible");
    });

    setTimeout(function () {
      toast.classList.remove("is-visible");
      setTimeout(function () {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 250);
    }, 3400);
  }

  function populateSelects() {
    els.unit.innerHTML = "";
    CONFIG.units.forEach(function (unit) {
      var opt = document.createElement("option");
      opt.value = unit;
      opt.textContent = unit;
      els.unit.appendChild(opt);
    });

    els.quoteSelect.innerHTML = "";
    CONFIG.quotes.forEach(function (quote) {
      var opt = document.createElement("option");
      opt.value = quote;
      opt.textContent = quote;
      els.quoteSelect.appendChild(opt);
    });

    var optNone = document.createElement("option");
    optNone.value = NO_QUOTE_VALUE;
    optNone.textContent = "Sem frase";
    els.quoteSelect.appendChild(optNone);

    var optCustom = document.createElement("option");
    optCustom.value = CUSTOM_QUOTE_VALUE;
    optCustom.textContent = "Frase personalizada...";
    els.quoteSelect.appendChild(optCustom);

    els.emailDomainLabel.textContent = "@" + CONFIG.emailDomain;
    els.phone.value = CONFIG.defaultPhone;
    els.showPhone.checked = true;
    els.showFacebook.checked = Boolean(CONFIG.social && CONFIG.social.enabled);
  }

  function getSelectedQuote() {
    var val = els.quoteSelect.value;
    if (val === NO_QUOTE_VALUE) return "";
    if (val === CUSTOM_QUOTE_VALUE) {
      return els.customQuote.value.trim();
    }
    return val;
  }

  function getFormData(options) {
    var forPreview = Boolean(options && options.forPreview);
    var rawName = els.name.value.trim();
    var rawRole = els.role.value.trim();
    var emailUser = sanitizeEmailUser(els.emailUser.value);
    var isSample = forPreview && !rawName && !rawRole;

    var fullEmail = emailUser
      ? emailUser + "@" + CONFIG.emailDomain
      : isSample
      ? "nome.sobrenome@" + CONFIG.emailDomain
      : "";

    return {
      isSample: isSample,
      name: rawName || (forPreview ? "SEU NOME COMPLETO" : ""),
      role: rawRole || (forPreview ? "SEU CARGO OU DEPARTAMENTO" : ""),
      unit: els.unit.value || CONFIG.units[0],
      quote: getSelectedQuote(),
      emailUser: emailUser,
      email: fullEmail,
      phone: els.phone.value.trim(),
      showPhone: els.showPhone.checked,
      mobile: els.mobile.value.trim(),
      showFacebook: els.showFacebook.checked,
    };
  }

  function validateRequiredFields() {
    var valid = true;
    var nameOk = els.name.value.trim().length > 0;
    var roleOk = els.role.value.trim().length > 0;
    els.name.setAttribute("aria-invalid", String(!nameOk));
    els.role.setAttribute("aria-invalid", String(!roleOk));

    if (!nameOk) {
      els.name.classList.add("is-invalid");
      els.errName.textContent = "Informe o nome do colaborador.";
      valid = false;
    } else {
      els.name.classList.remove("is-invalid");
      els.errName.textContent = "";
    }

    if (!roleOk) {
      els.role.classList.add("is-invalid");
      els.errRole.textContent = "Informe o cargo ou departamento.";
      valid = false;
    } else {
      els.role.classList.remove("is-invalid");
      els.errRole.textContent = "";
    }

    if (!valid) {
      var firstInvalid = !nameOk ? els.name : els.role;
      firstInvalid.focus();
      showToast("Preencha Nome e Cargo ou Departamento antes de exportar.", "warning");
    }
    return valid;
  }

  function updateCustomQuoteUi() {
    var isCustom = els.quoteSelect.value === CUSTOM_QUOTE_VALUE;
    els.customQuoteWrap.hidden = !isCustom;
    if (!isCustom) return;

    var len = els.customQuote.value.trim().length;
    var maxRec = CONFIG.quoteMaxRecommendedLength || 110;
    els.customQuoteCounter.textContent = len + " / " + maxRec;

    var tooLong = len > maxRec;
    els.customQuoteCounter.classList.toggle("is-over", tooLong);
    els.customQuoteWarning.hidden = !tooLong;
  }

  function updateHttpsBanner() {
    var info = HTML_GEN.resolveAssetBase(CONFIG);
    els.httpsWarning.hidden = info.isPublicHttps;
  }

  function updatePreviews() {
    var previewData = getFormData({ forPreview: true });
    els.previewBadge.hidden = !previewData.isSample;

    // 1) Preview HTML local (usa caminhos relativos para sempre carregar no navegador)
    var localHtml = HTML_GEN.buildSignatureHtml(previewData, CONFIG, {
      assetBaseUrl: "",
    });
    els.htmlMount.innerHTML = localHtml;

    // 2) Código HTML de exportação (usa URL HTTPS pública configurada/detectada)
    var exportHtml = HTML_GEN.buildSignatureHtml(previewData, CONFIG);
    els.codeOutput.textContent = exportHtml;

    // 3) Preview PNG (debounced levemente para digitação fluida)
    clearTimeout(pngRenderTimer);
    pngRenderTimer = setTimeout(function () {
      var seq = ++pngRenderSeq;
      PNG_GEN.renderSignatureToCanvas(els.pngCanvas, previewData, CONFIG, 2).catch(
        function (err) {
          if (seq === pngRenderSeq) {
            console.error("Erro ao renderizar preview PNG:", err);
          }
        }
      );
    }, activeTab === "png" ? 30 : 120);
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error("execCommand falhou"));
      } catch (e) {
        reject(e);
      }
    });
  }

  function copyRichHtmlFallback(html) {
    var container = document.createElement("div");
    container.contentEditable = "true";
    container.style.position = "fixed";
    container.style.left = "-9999px";
    container.style.top = "0";
    container.style.backgroundColor = "#ffffff";
    container.innerHTML = html;
    document.body.appendChild(container);

    var range = document.createRange();
    range.selectNodeContents(container);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    var ok = false;
    try {
      ok = document.execCommand("copy");
    } finally {
      selection.removeAllRanges();
      document.body.removeChild(container);
    }
    return ok;
  }

  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function handleCopyHtmlCode() {
    if (!validateRequiredFields()) return;
    var data = getFormData({ forPreview: false });
    var html = HTML_GEN.buildSignatureHtml(data, CONFIG);

    copyTextToClipboard(html)
      .then(function () {
        showToast("Código HTML copiado! Cole no botão <> (Código fonte) do Webmail Locaweb.", "success");
      })
      .catch(function () {
        showToast("Não foi possível copiar automaticamente. Use o bloco de código abaixo.", "error");
      });
  }

  async function handleCopyHtmlVisual() {
    if (!validateRequiredFields()) return;
    var data = getFormData({ forPreview: false });
    var html = HTML_GEN.buildSignatureHtml(data, CONFIG);
    var plain = HTML_GEN.buildPlainText(data, CONFIG);

    if (
      navigator.clipboard &&
      typeof navigator.clipboard.write === "function" &&
      typeof window.ClipboardItem === "function"
    ) {
      try {
        var item = new window.ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([plain], { type: "text/plain" }),
        });
        await navigator.clipboard.write([item]);
        showToast("Assinatura formatada copiada! Cole em um editor com suporte a formatação.", "success");
        return;
      } catch (err) {
        // Tenta copiar pela seleção quando o navegador recusa a API de área de transferência.
      }
    }
    try {
      if (copyRichHtmlFallback(html)) {
        showToast("Assinatura formatada copiada!", "success");
        return;
      }
    } catch (err) {
      // A seleção também pode ser bloqueada pelo navegador.
    }
    showToast("Falha ao copiar visual formatado. Use 'Copiar código HTML (<>)'.", "error");
  }

  function handleDownloadHtml() {
    if (!validateRequiredFields()) return;
    var data = getFormData({ forPreview: false });
    var html = HTML_GEN.buildSignatureHtml(data, CONFIG);
    var fullDoc =
      '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n<meta charset="UTF-8">\n<title>Assinatura - ' +
      HTML_GEN.escapeHtml(data.name) +
      "</title>\n</head>\n<body>\n" +
      html +
      "\n</body>\n</html>\n";
    var blob = new Blob([fullDoc], { type: "text/html;charset=utf-8" });
    var filename = "assinatura-athos-" + slugify(data.name) + ".html";
    triggerDownload(blob, filename);
    showToast("Arquivo " + filename + " baixado.", "success");
  }

  function handleDownloadPng() {
    if (!validateRequiredFields()) return;
    var data = getFormData({ forPreview: false });
    var filename = "assinatura-athos-" + slugify(data.name) + ".png";

    PNG_GEN.renderSignatureToBlob(data, CONFIG, 2)
      .then(function (blob) {
        triggerDownload(blob, filename);
        showToast("Imagem " + filename + " baixada (2200x578 px).", "success");
      })
      .catch(function (err) {
        console.error(err);
        showToast(
          "Não foi possível exportar o PNG neste modo local (file://). Abra pelo link HTTPS publicado ou servidor local.",
          "error"
        );
      });
  }

  function handleCopyPng() {
    if (!validateRequiredFields()) return;
    var data = getFormData({ forPreview: false });
    var filename = "assinatura-athos-" + slugify(data.name) + ".png";

    PNG_GEN.renderSignatureToBlob(data, CONFIG, 2)
      .then(function (blob) {
        if (
          navigator.clipboard &&
          typeof navigator.clipboard.write === "function" &&
          typeof window.ClipboardItem === "function"
        ) {
          var item = new window.ClipboardItem({ "image/png": blob });
          return navigator.clipboard.write([item]).then(
            function () {
              showToast("Imagem PNG copiada para a área de transferência!", "success");
            },
            function () {
              triggerDownload(blob, filename);
              showToast("Cópia de imagem bloqueada pelo navegador — download iniciado automaticamente.", "info");
            }
          );
        }
        triggerDownload(blob, filename);
        showToast("Navegador sem suporte a copiar imagem — download iniciado automaticamente.", "info");
      })
      .catch(function (err) {
        console.error(err);
        showToast(
          "Não foi possível gerar a imagem PNG neste modo local (file://). Abra pelo link HTTPS publicado.",
          "error"
        );
      });
  }

  async function handleWebmailImage(copy) {
    if (!validateRequiredFields()) return;
    var data = getFormData({ forPreview: false });
    els.btnDownloadWebmail.disabled = true;
    els.btnCopyWebmail.disabled = true;
    els.webmailResult.textContent = "Gerando imagem para o Webmail…";

    try {
      var result = await PNG_GEN.renderWebmailImage(data, CONFIG);
      if (!result.withinLimit) {
        els.webmailResult.textContent = "Não foi possível gerar uma imagem de até 65.536 bytes.";
        return;
      }

      var isJpeg = result.mime === "image/jpeg";
      var size = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(result.size / 1024);
      var bytes = result.size.toLocaleString("pt-BR");
      var details = (isJpeg ? "JPEG" : "PNG") + " · " + result.width + " px · " + size + " KiB (" + bytes + " bytes).";
      if (isJpeg || result.width < PNG_GEN.BASE_WIDTH) {
        details += " " + (isJpeg ? "Convertida para JPEG" : "Imagem");
        if (result.width < PNG_GEN.BASE_WIDTH) details += " com largura reduzida";
        details += " para respeitar o limite.";
      }
      var filename = "assinatura-athos-" + slugify(data.name) + (isJpeg ? ".jpg" : ".png");

      if (copy && navigator.clipboard && typeof navigator.clipboard.write === "function" &&
          typeof window.ClipboardItem === "function") {
        try {
          await navigator.clipboard.write([new window.ClipboardItem({ [result.mime]: result.blob })]);
          els.webmailResult.textContent = "Imagem copiada. " + details;
          return;
        } catch (err) {
          // Alguns navegadores aceitam PNG no clipboard, mas recusam JPEG.
        }
      }

      triggerDownload(result.blob, filename);
      els.webmailResult.textContent = (copy ? "Cópia indisponível. Download iniciado. " : "Download iniciado. ") + details;
    } catch (err) {
      els.webmailResult.textContent = window.location.protocol === "file:"
        ? "Abra o gerador pelo endereço publicado ou por um servidor local para exportar a imagem."
        : "Não foi possível exportar a imagem para o Webmail.";
    } finally {
      els.btnDownloadWebmail.disabled = false;
      els.btnCopyWebmail.disabled = false;
    }
  }

  function switchTab(tab) {
    activeTab = tab;
    var isHtml = tab === "html";

    els.tabHtml.classList.toggle("is-active", isHtml);
    els.tabHtml.setAttribute("aria-selected", String(isHtml));
    els.tabPng.classList.toggle("is-active", !isHtml);
    els.tabPng.setAttribute("aria-selected", String(!isHtml));
    els.tabHtml.tabIndex = isHtml ? 0 : -1;
    els.tabPng.tabIndex = isHtml ? -1 : 0;

    els.panelHtml.hidden = !isHtml;
    els.panelPng.hidden = isHtml;

    if (!isHtml) {
      updatePreviews();
    }
  }

  function setPreviewTheme(theme) {
    var isDark = theme === "dark";
    els.bgLight.classList.toggle("is-active", !isDark);
    els.bgDark.classList.toggle("is-active", isDark);
    els.bgLight.setAttribute("aria-pressed", String(!isDark));
    els.bgDark.setAttribute("aria-pressed", String(isDark));
    els.previewStageHtml.classList.toggle("is-dark", isDark);
    els.previewStagePng.classList.toggle("is-dark", isDark);
  }

  function resetAll() {
    els.name.value = "";
    els.role.value = "";
    els.unit.selectedIndex = 0;
    els.quoteSelect.selectedIndex = 0;
    els.customQuote.value = "";
    els.emailUser.value = "";
    els.phone.value = CONFIG.defaultPhone;
    els.showPhone.checked = true;
    els.phone.disabled = false;
    els.mobile.value = "";
    els.showFacebook.checked = Boolean(CONFIG.social && CONFIG.social.enabled);

    els.name.classList.remove("is-invalid");
    els.role.classList.remove("is-invalid");
    els.name.removeAttribute("aria-invalid");
    els.role.removeAttribute("aria-invalid");
    els.errName.textContent = "";
    els.errRole.textContent = "";

    updateCustomQuoteUi();
    updatePreviews();
    showToast("Formulário restaurado para o padrão.", "info");
  }

  function bindEvents() {
    // Limpa erro visual enquanto digita nos campos obrigatórios
    els.name.addEventListener("input", function () {
      if (els.name.value.trim()) {
        els.name.classList.remove("is-invalid");
        els.name.removeAttribute("aria-invalid");
        els.errName.textContent = "";
      }
      updatePreviews();
    });

    els.role.addEventListener("input", function () {
      if (els.role.value.trim()) {
        els.role.classList.remove("is-invalid");
        els.role.removeAttribute("aria-invalid");
        els.errRole.textContent = "";
      }
      updatePreviews();
    });

    els.unit.addEventListener("change", updatePreviews);

    els.quoteSelect.addEventListener("change", function () {
      updateCustomQuoteUi();
      if (els.quoteSelect.value === CUSTOM_QUOTE_VALUE) {
        els.customQuote.focus();
      }
      updatePreviews();
    });

    els.customQuote.addEventListener("input", function () {
      updateCustomQuoteUi();
      updatePreviews();
    });

    // Sanitização anti-duplicação de domínio no campo de e-mail
    function syncEmailField() {
      var sanitized = sanitizeEmailUser(els.emailUser.value);
      if (els.emailUser.value !== sanitized) {
        els.emailUser.value = sanitized;
      }
      updatePreviews();
    }

    els.emailUser.addEventListener("input", syncEmailField);
    els.emailUser.addEventListener("paste", function () {
      setTimeout(syncEmailField, 0);
    });

    // Telefone fixo: editável, ocultar/exibir e restaurar padrão
    els.phone.addEventListener("input", updatePreviews);

    els.showPhone.addEventListener("change", function () {
      els.phone.disabled = !els.showPhone.checked;
      updatePreviews();
    });

    els.btnResetPhone.addEventListener("click", function () {
      els.phone.value = CONFIG.defaultPhone;
      els.showPhone.checked = true;
      els.phone.disabled = false;
      updatePreviews();
      showToast("Telefone fixo restaurado para o padrão.", "info");
    });

    // Celular / WhatsApp com máscara dinâmica 8 ou 9 dígitos
    function syncMobileField() {
      var formatted = formatBrazilianMobile(els.mobile.value);
      if (els.mobile.value !== formatted) {
        els.mobile.value = formatted;
      }
      updatePreviews();
    }

    els.mobile.addEventListener("input", syncMobileField);
    els.mobile.addEventListener("paste", function () {
      setTimeout(syncMobileField, 0);
    });

    els.showFacebook.addEventListener("change", updatePreviews);
    els.btnResetAll.addEventListener("click", resetAll);

    els.form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (activeTab === "html") {
        handleCopyHtmlCode();
      } else {
        handleDownloadPng();
      }
    });

    // Abas e contraste
    els.tabHtml.addEventListener("click", function () {
      switchTab("html");
    });
    els.tabPng.addEventListener("click", function () {
      switchTab("png");
    });
    els.tabHtml.parentElement.addEventListener("keydown", function (event) {
      var key = event.key;
      if (key !== "ArrowLeft" && key !== "ArrowRight" && key !== "Home" && key !== "End") return;
      event.preventDefault();
      var toHtml = key === "Home" || (key !== "End" && activeTab === "png");
      switchTab(toHtml ? "html" : "png");
      (toHtml ? els.tabHtml : els.tabPng).focus();
    });
    els.btnOpenWebmailImage.addEventListener("click", function () {
      switchTab("png");
      els.btnDownloadWebmail.focus();
    });
    els.bgLight.addEventListener("click", function () {
      setPreviewTheme("light");
    });
    els.bgDark.addEventListener("click", function () {
      setPreviewTheme("dark");
    });

    // Botões de exportação
    els.btnCopyHtmlCode.addEventListener("click", handleCopyHtmlCode);
    els.btnCopyHtmlVisual.addEventListener("click", handleCopyHtmlVisual);
    els.btnDownloadHtml.addEventListener("click", handleDownloadHtml);
    els.btnCopyCodeInline.addEventListener("click", handleCopyHtmlCode);
    els.btnDownloadPng.addEventListener("click", handleDownloadPng);
    els.btnCopyPng.addEventListener("click", handleCopyPng);
    els.btnDownloadWebmail.addEventListener("click", function () {
      handleWebmailImage(false);
    });
    els.btnCopyWebmail.addEventListener("click", function () {
      handleWebmailImage(true);
    });
  }

  function init() {
    populateSelects();
    updateCustomQuoteUi();
    updateHttpsBanner();
    bindEvents();
    updatePreviews();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
