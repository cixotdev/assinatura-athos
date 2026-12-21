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
    var value = String(phone || "").trim();
    var digits = value.replace(/\D/g, "");
    if (!digits) return "";
    if (value.startsWith("+")) {
      return "+" + digits.replace(/^550(?=\d{10,11}$)/, "55");
    }
    if (/^0\d{10,11}$/.test(digits)) return "+55" + digits.slice(1);
    if (/^\d{10,11}$/.test(digits)) return "+55" + digits;
    return /^55\d{10,11}$/.test(digits) ? "+" + digits : digits;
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

  function buildContactRow(iconUrl, contentHtml, textColor) {
    return (
      '<tr>' +
        '<td width="19" valign="middle" style="width: 19px; padding: 1px 6px 1px 0; line-height: 1; font-size: 1px;">' +
          '<img src="' + escapeHtml(iconUrl) + '" width="13" height="13" alt="" style="display: block; border: 0; outline: none; width: 13px; height: 13px;">' +
        '</td>' +
        '<td valign="middle" style="padding: 1px 0; font-family: Arial, Helvetica, sans-serif; font-size: 12px; line-height: 1.2; color: ' + textColor + '; word-break: break-word;">' +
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
          '<span style="color: ' + textColor + ';">' + escapeHtml(unitText) + "</span>",
          textColor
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
            "</a>",
          textColor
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
            "</a>",
          textColor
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
            "</a>",
          textColor
        )
      );
    }

    var telHref = sanitizeTelHref(phoneText);
    if (telHref) {
      rows.push(
        buildContactRow(
          base + "assets/icons/phone.png",
          '<a href="tel:' +
            escapeHtml(telHref) +
            '" style="' +
            linkStyle +
            '">' +
            escapeHtml(phoneText) +
            "</a>",
          textColor
        )
      );
    }

    var mobileHref = sanitizeTelHref(mobileText);
    if (mobileHref) {
      rows.push(
        buildContactRow(
          base + "assets/icons/phone.png",
          '<a href="tel:' +
            escapeHtml(mobileHref) +
            '" style="' +
            linkStyle +
            '">' +
            escapeHtml(mobileText) +
            "</a>",
          textColor
        )
      );
    }

    var quoteBlock = "";
    if (quoteText) {
      quoteBlock =
        '<tr>' +
          '<td style="padding: 5px 0 8px 0; font-family: Arial, Helvetica, sans-serif; font-size: 13px; font-style: italic; line-height: 1.2; color: ' +
            textColor +
            '; word-break: break-word;">' +
            "&ldquo;" + escapeHtml(quoteText) + "&rdquo;" +
          "</td>" +
        "</tr>";
    } else {
      quoteBlock =
        '<tr>' +
          '<td style="height: 8px; font-size: 1px; line-height: 8px;">&nbsp;</td>' +
        "</tr>";
    }

    var showDivider = Boolean(cfg.showDivider);
    var middleCell = showDivider
      ? '<td width="32" valign="middle" align="center" style="width: 32px; padding: 8px 0; background-color: ' +
          bgColor +
          ';">' +
          '<table cellpadding="0" cellspacing="0" border="0" role="presentation" width="1" style="width: 1px; border-collapse: collapse;">' +
            '<tr><td style="width: 1px; height: 132px; background-color: ' +
              dividerColor +
              '; font-size: 1px; line-height: 1px;">&nbsp;</td></tr>' +
          "</table>" +
        "</td>"
      : '<td width="32" style="width: 32px; font-size: 1px; line-height: 1px; background-color: ' +
          bgColor +
          ';">&nbsp;</td>';

    var html =
      '<table cellpadding="0" cellspacing="0" border="0" role="presentation" width="720" style="width: 100%; max-width: 720px; border-collapse: collapse; background-color: ' +
        bgColor +
        '; font-family: Arial, Helvetica, sans-serif;">' +
        "<tr>" +
          '<td width="330" valign="bottom" style="width: 330px; padding: 10px 0 0 0; vertical-align: bottom; background-color: ' +
            bgColor +
            ';">' +
            '<img src="' +
              escapeHtml(logoSrc) +
              '" width="330" height="129" alt="' +
              escapeHtml(logoAlt) +
              '" style="display: block; border: 0; outline: none; text-decoration: none; width: 330px; height: auto; background-color: ' +
              bgColor +
              ';">' +
          "</td>" +
          middleCell +
          '<td width="358" valign="top" style="width: 358px; padding: 2px 8px 14px 0; vertical-align: top; background-color: ' +
            bgColor +
            '; font-family: Arial, Helvetica, sans-serif;">' +
            '<table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%" style="width: 100%; border-collapse: collapse;">' +
              "<tr>" +
                '<td style="padding: 0; font-family: Arial, Helvetica, sans-serif; font-size: 18px; font-weight: bold; line-height: 1.15; letter-spacing: 0.3px; color: ' +
                  nameColor +
                  '; word-break: break-word;">' +
                  escapeHtml(nameText) +
                "</td>" +
              "</tr>" +
              "<tr>" +
                '<td style="padding: 2px 0 0 0; font-family: Arial, Helvetica, sans-serif; font-size: 15px; font-weight: bold; line-height: 1.15; letter-spacing: 0.2px; color: ' +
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
