/**
 * Gerador de Assinatura HTML compatível com Webmail Locaweb, Outlook e Gmail.
 *
 * Regras de compatibilidade estritas:
 * - Apenas <table> com cellpadding="0" cellspacing="0" border="0" role="presentation"
 * - CSS 100% inline (sem <style>, <link>, <script>, flex, grid, position: absolute)
 * - Apenas imagens .png (nunca SVG inline nem .svg em <img src>)
 * - Todas as entradas de texto escapadas para evitar quebra de markup/XSS
 */
(function (global) {
  "use strict";

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeTelHref(phone) {
    var cleaned = String(phone || "").replace(/[^\d+]/g, "");
    if (!cleaned) return "";
    return cleaned.charAt(0) === "+" ? cleaned : "+" + cleaned;
  }

  function ensureTrailingSlash(url) {
    if (!url) return "";
    return url.endsWith("/") ? url : url + "/";
  }

  /**
   * Resolve a URL HTTPS pública dos assets para o código HTML exportado.
   * Retorna { baseUrl, isPublicHttps, isRelativeFallback }.
   */
  function resolveAssetBase(config) {
    var manual = (config && config.publicBaseUrl ? String(config.publicBaseUrl) : "").trim();
    if (manual) {
      var normalizedManual = ensureTrailingSlash(manual);
      return {
        baseUrl: normalizedManual,
        isPublicHttps: /^https:\/\//i.test(normalizedManual),
        isRelativeFallback: !/^https?:\/\//i.test(normalizedManual),
      };
    }

    if (typeof window !== "undefined" && window.location) {
      var loc = window.location;
      if (loc.protocol === "https:") {
        var dirPath = loc.pathname.replace(/\/[^/]*$/, "/");
        return {
          baseUrl: ensureTrailingSlash(loc.origin + dirPath),
          isPublicHttps: true,
          isRelativeFallback: false,
        };
      }
    }

    return {
      baseUrl: "",
      isPublicHttps: false,
      isRelativeFallback: true,
    };
  }

  function buildContactRow(iconUrl, contentHtml) {
    return (
      '<tr>' +
        '<td width="20" valign="middle" style="width: 20px; padding: 2px 6px 2px 0; line-height: 1; font-size: 1px;">' +
          '<img src="' + escapeHtml(iconUrl) + '" width="14" height="14" alt="" style="display: block; border: 0; outline: none; width: 14px; height: 14px;">' +
        '</td>' +
        '<td valign="middle" style="padding: 2px 0; font-family: Arial, Helvetica, sans-serif; font-size: 12px; line-height: 1.4; color: #706f6f; word-break: break-word;">' +
          contentHtml +
        '</td>' +
      '</tr>'
    );
  }

  /**
   * Gera o markup HTML inline completo da assinatura.
   *
   * @param {Object} data - Dados normalizados do colaborador
   * @param {Object} config - window.ATHOS_CONFIG
   * @param {Object} [options]
   * @param {string} [options.assetBaseUrl] - Sobrescreve a base de URLs (ex.: "" para preview local)
   * @returns {string}
   */
  function buildSignatureHtml(data, config, options) {
    var cfg = config || global.ATHOS_CONFIG || {};
    var colors = cfg.colors || {};
    var nameColor = colors.name || "#364395";
    var roleColor = colors.role || "#36a9e1";
    var textColor = colors.text || "#706f6f";
    var dividerColor = colors.divider || "#e5e7eb";
    var bgColor = colors.background || "#ffffff";

    var assetInfo = resolveAssetBase(cfg);
    var base =
      options && typeof options.assetBaseUrl === "string"
        ? options.assetBaseUrl
        : assetInfo.baseUrl;
    if (base && !base.endsWith("/")) {
      base += "/";
    }

    var logoSrc = base + "assets/athos-logo.png";
    var logoAlt = "ATHOS - " + (cfg.slogan || "Tecnologia para gestão eficiente.");

    var nameText = (data.name || "").trim().toUpperCase();
    var roleText = (data.role || "").trim().toUpperCase();
    var quoteText = (data.quote || "").trim();
    var unitText = (data.unit || "").trim();
    var fullEmail = (data.email || "").trim();
    var phoneText = data.showPhone && data.phone ? data.phone.trim() : "";
    var mobileText = (data.mobile || "").trim();
    var showFacebook = Boolean(data.showFacebook && cfg.social && cfg.social.enabled);

    var linkStyle = "color: " + textColor + "; text-decoration: none;";
    var rows = [];

    if (unitText) {
      rows.push(
        buildContactRow(
          base + "assets/icons/pin.png",
          '<span style="color: ' + textColor + ';">' + escapeHtml(unitText) + "</span>"
        )
      );
    }

    if (showFacebook) {
      rows.push(
        buildContactRow(
          base + "assets/icons/facebook.png",
          '<a href="' +
            escapeHtml(cfg.social.url) +
            '" target="_blank" rel="noopener noreferrer" style="' +
            linkStyle +
            '">' +
            escapeHtml(cfg.social.label) +
            "</a>"
        )
      );
    }

    if (fullEmail) {
      rows.push(
        buildContactRow(
          base + "assets/icons/email.png",
          '<a href="mailto:' +
            escapeHtml(fullEmail) +
            '" style="' +
            linkStyle +
            '">' +
            escapeHtml(fullEmail) +
            "</a>"
        )
      );
    }

    if (cfg.website && cfg.websiteUrl) {
      rows.push(
        buildContactRow(
          base + "assets/icons/globe.png",
          '<a href="' +
            escapeHtml(cfg.websiteUrl) +
            '" target="_blank" rel="noopener noreferrer" style="' +
            linkStyle +
            '">' +
            escapeHtml(cfg.website) +
            "</a>"
        )
      );
    }

    if (phoneText) {
      var telHref = sanitizeTelHref(phoneText);
      rows.push(
        buildContactRow(
          base + "assets/icons/phone.png",
          '<a href="tel:' +
            escapeHtml(telHref) +
            '" style="' +
            linkStyle +
            '">' +
            escapeHtml(phoneText) +
            "</a>"
        )
      );
    }

    if (mobileText) {
      var mobileHref = sanitizeTelHref(mobileText);
      rows.push(
        buildContactRow(
          base + "assets/icons/phone.png",
          '<a href="tel:' +
            escapeHtml(mobileHref) +
            '" style="' +
            linkStyle +
            '">' +
            escapeHtml(mobileText) +
            "</a>"
        )
      );
    }

    var quoteBlock = "";
    if (quoteText) {
      quoteBlock =
        '<tr>' +
          '<td style="padding: 6px 0 10px 0; font-family: Arial, Helvetica, sans-serif; font-size: 12px; font-style: italic; line-height: 1.4; color: ' +
            textColor +
            '; word-break: break-word;">' +
            "&ldquo;" + escapeHtml(quoteText) + "&rdquo;" +
          "</td>" +
        "</tr>";
    } else {
      quoteBlock =
        '<tr>' +
          '<td style="height: 10px; font-size: 1px; line-height: 10px;">&nbsp;</td>' +
        "</tr>";
    }

    var html =
      '<table cellpadding="0" cellspacing="0" border="0" role="presentation" width="660" style="width: 100%; max-width: 660px; border-collapse: collapse; background-color: ' +
        bgColor +
        '; font-family: Arial, Helvetica, sans-serif;">' +
        "<tr>" +
          '<td width="268" valign="middle" style="width: 268px; padding: 14px 18px 14px 12px; vertical-align: middle; background-color: ' +
            bgColor +
            ';">' +
            '<img src="' +
              escapeHtml(logoSrc) +
              '" width="238" height="93" alt="' +
              escapeHtml(logoAlt) +
              '" style="display: block; border: 0; outline: none; text-decoration: none; width: 238px; height: auto; background-color: ' +
              bgColor +
              ';">' +
          "</td>" +
          '<td width="1" valign="middle" style="width: 1px; padding: 14px 0; background-color: ' +
            bgColor +
            ';">' +
            '<table cellpadding="0" cellspacing="0" border="0" role="presentation" width="1" style="width: 1px; border-collapse: collapse;">' +
              '<tr><td style="width: 1px; height: 144px; background-color: ' +
                dividerColor +
                '; font-size: 1px; line-height: 1px;">&nbsp;</td></tr>' +
            "</table>" +
          "</td>" +
          '<td valign="middle" style="padding: 14px 12px 14px 18px; vertical-align: middle; background-color: ' +
            bgColor +
            '; font-family: Arial, Helvetica, sans-serif;">' +
            '<table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%" style="width: 100%; border-collapse: collapse;">' +
              "<tr>" +
                '<td style="padding: 0; font-family: Arial, Helvetica, sans-serif; font-size: 17px; font-weight: bold; line-height: 1.25; letter-spacing: 0.3px; color: ' +
                  nameColor +
                  '; word-break: break-word;">' +
                  escapeHtml(nameText) +
                "</td>" +
              "</tr>" +
              "<tr>" +
                '<td style="padding: 2px 0 0 0; font-family: Arial, Helvetica, sans-serif; font-size: 13px; font-weight: bold; line-height: 1.3; letter-spacing: 0.2px; color: ' +
                  roleColor +
                  '; word-break: break-word;">' +
                  escapeHtml(roleText) +
                "</td>" +
              "</tr>" +
              quoteBlock +
              "<tr>" +
                '<td style="padding: 0;">' +
                  '<table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%" style="width: 100%; border-collapse: collapse;">' +
                    rows.join("") +
                  "</table>" +
                "</td>" +
              "</tr>" +
            "</table>" +
          "</td>" +
        "</tr>" +
      "</table>";

    return html;
  }

  /**
   * Versão em texto puro (fallback para clipboard text/plain).
   */
  function buildPlainText(data, config) {
    var cfg = config || global.ATHOS_CONFIG || {};
    var lines = [];
    if (data.name) lines.push(data.name.trim().toUpperCase());
    if (data.role) lines.push(data.role.trim().toUpperCase());
    if (data.quote && data.quote.trim()) lines.push('"' + data.quote.trim() + '"');
    lines.push("");
    if (data.unit) lines.push(data.unit.trim());
    if (data.showFacebook && cfg.social && cfg.social.enabled) lines.push(cfg.social.label);
    if (data.email) lines.push(data.email.trim());
    if (cfg.website) lines.push(cfg.website);
    if (data.showPhone && data.phone) lines.push(data.phone.trim());
    if (data.mobile) lines.push(data.mobile.trim());
    return lines.join("\n").trim();
  }

  global.AthosSignatureHtml = {
    escapeHtml: escapeHtml,
    sanitizeTelHref: sanitizeTelHref,
    resolveAssetBase: resolveAssetBase,
    buildSignatureHtml: buildSignatureHtml,
    buildPlainText: buildPlainText,
  };
})(window);
