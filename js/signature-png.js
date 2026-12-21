/**
 * Renderizador PNG de alta nitidez (Canvas 2D nativo) — Sistema Athos
 *
 * - Proporção fiel ao gabarito JOÃO CARDOSO: 1100x289 (exportado em 2x -> 2200x578)
 * - Aguarda `document.fonts.ready` (Montserrat) e o carregamento dos PNGs locais
 * - Ajuste automático de tamanho e quebra de linha para nomes, cargos e frases longas
 *   sem nunca cortar texto na borda direita
 */
(function (global) {
  "use strict";

  var BASE_WIDTH = 1100;
  var BASE_HEIGHT = 289;
  var DEFAULT_SCALE = 2;

  // Posição exata do bloco esquerdo (logo + slogan + triângulos) calibrada com ASSINATURA BASE.png
  var LOGO_RECT = {
    x: 32.23,
    y: 92.39,
    w: 504.88,
    h: 196.61,
  };

  var RIGHT_X = 598;
  var RIGHT_MAX_X = 1074;
  var RIGHT_MAX_W = RIGHT_MAX_X - RIGHT_X; // 476px

  var FONT_STACK = '"Montserrat", "Segoe UI", Arial, Helvetica, sans-serif';

  var imageCache = {};

  function loadImage(src) {
    if (imageCache[src]) {
      return imageCache[src];
    }
    var promise = new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error("Falha ao carregar imagem: " + src));
      };
      img.src = src;
    });
    imageCache[src] = promise;
    return promise;
  }

  function preloadAssets() {
    var srcs = {
      logo: "assets/athos-logo.png",
      pin: "assets/icons/pin.png",
      facebook: "assets/icons/facebook.png",
      email: "assets/icons/email.png",
      globe: "assets/icons/globe.png",
      phone: "assets/icons/phone.png",
    };
    var keys = Object.keys(srcs);
    return Promise.all(
      keys.map(function (key) {
        return loadImage(srcs[key]).then(function (img) {
          return [key, img];
        });
      })
    ).then(function (entries) {
      var map = {};
      entries.forEach(function (pair) {
        map[pair[0]] = pair[1];
      });
      return map;
    });
  }

  function waitForFonts() {
    if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
      return Promise.race([
        document.fonts.ready,
        new Promise(function (resolve) {
          setTimeout(resolve, 1500);
        }),
      ]);
    }
    return Promise.resolve();
  }

  function makeFont(weight, style, sizePx) {
    var st = style ? style + " " : "";
    return st + weight + " " + sizePx + "px " + FONT_STACK;
  }

  /**
   * Quebra um texto em linhas respeitando `maxWidth` (inclui quebra de palavra
   * longa caso um único token ultrapasse a largura).
   */
  function wrapText(ctx, text, maxWidth) {
    var clean = String(text || "").trim().replace(/\s+/g, " ");
    if (!clean) return [];

    var words = clean.split(" ");
    var lines = [];
    var current = "";

    function pushLongWord(word) {
      var chunk = "";
      for (var i = 0; i < word.length; i++) {
        var next = chunk + word[i];
        if (ctx.measureText(next).width > maxWidth && chunk) {
          lines.push(chunk);
          chunk = word[i];
        } else {
          chunk = next;
        }
      }
      if (chunk) {
        current = chunk;
      }
    }

    for (var w = 0; w < words.length; w++) {
      var word = words[w];
      var candidate = current ? current + " " + word : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = "";
        }
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          pushLongWord(word);
        }
      }
    }

    if (current) {
      lines.push(current);
    }
    return lines;
  }

  /**
   * Escolhe o maior tamanho de fonte dentro de [minSize..maxSize] que caiba em
   * `maxLines` linhas dentro de `maxWidth`.
   */
  function fitTextBlock(ctx, text, opts) {
    var weight = opts.weight || "400";
    var style = opts.style || "";
    var maxSize = opts.maxSize;
    var minSize = opts.minSize;
    var maxWidth = opts.maxWidth;
    var maxLines = opts.maxLines || 1;
    var step = opts.step || 0.5;

    for (var size = maxSize; size >= minSize; size -= step) {
      ctx.font = makeFont(weight, style, size);
      var lines = wrapText(ctx, text, maxWidth);
      if (lines.length <= maxLines) {
        return { size: size, lines: lines };
      }
    }

    ctx.font = makeFont(weight, style, minSize);
    var fallbackLines = wrapText(ctx, text, maxWidth);
    if (fallbackLines.length > maxLines) {
      var trimmed = fallbackLines.slice(0, maxLines);
      var last = trimmed[maxLines - 1];
      while (last.length > 3 && ctx.measureText(last + "…").width > maxWidth) {
        last = last.slice(0, -1).trim();
      }
      trimmed[maxLines - 1] = last + "…";
      return { size: minSize, lines: trimmed };
    }
    return { size: minSize, lines: fallbackLines };
  }

  /**
   * Renderiza a assinatura no elemento `<canvas>` fornecido.
   *
   * @param {HTMLCanvasElement} canvas
   * @param {Object} data
   * @param {Object} config
   * @param {number} [scale=2]
   * @returns {Promise<HTMLCanvasElement>}
   */
  function renderSignatureToCanvas(canvas, data, config, scale) {
    var cfg = config || global.ATHOS_CONFIG || {};
    var colors = cfg.colors || {};
    var s = scale || DEFAULT_SCALE;

    return Promise.all([waitForFonts(), preloadAssets()]).then(function (results) {
      var assets = results[1];

      canvas.width = Math.round(BASE_WIDTH * s);
      canvas.height = Math.round(BASE_HEIGHT * s);

      var ctx = canvas.getContext("2d");
      ctx.save();
      ctx.scale(s, s);

      // Fundo branco limpo
      ctx.fillStyle = colors.background || "#ffffff";
      ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

      // Logo vetorial rasterizada em alta nitidez (1200x467)
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(assets.logo, LOGO_RECT.x, LOGO_RECT.y, LOGO_RECT.w, LOGO_RECT.h);

      var nameText = (data.name || "").trim().toUpperCase();
      var roleText = (data.role || "").trim().toUpperCase();
      var quoteText = (data.quote || "").trim();
      var wrappedQuote = quoteText ? "\u201C" + quoteText + "\u201D" : "";

      // Montar lista de linhas de contato
      var contacts = [];
      if (data.unit && data.unit.trim()) {
        contacts.push({ icon: assets.pin, text: data.unit.trim() });
      }
      if (data.showFacebook && cfg.social && cfg.social.enabled) {
        contacts.push({ icon: assets.facebook, text: cfg.social.label });
      }
      if (data.email && data.email.trim()) {
        contacts.push({ icon: assets.email, text: data.email.trim() });
      }
      if (cfg.website) {
        contacts.push({ icon: assets.globe, text: cfg.website });
      }
      if (data.showPhone && data.phone && data.phone.trim()) {
        contacts.push({ icon: assets.phone, text: data.phone.trim() });
      }
      if (data.mobile && data.mobile.trim()) {
        contacts.push({ icon: assets.phone, text: data.mobile.trim() });
      }

      // 1) Nome (1 linha ideal, até 2 linhas se muito extenso)
      var nameFit = fitTextBlock(ctx, nameText, {
        weight: "700",
        maxSize: 27,
        minSize: 20,
        maxWidth: RIGHT_MAX_W,
        maxLines: 1,
      });
      if (nameText && nameFit.size === 20) {
        ctx.font = makeFont("700", "", 20);
        if (ctx.measureText(nameText).width > RIGHT_MAX_W) {
          nameFit = fitTextBlock(ctx, nameText, {
            weight: "700",
            maxSize: 22,
            minSize: 17,
            maxWidth: RIGHT_MAX_W,
            maxLines: 2,
          });
        }
      }

      // 2) Cargo / Departamento
      var roleFit = fitTextBlock(ctx, roleText, {
        weight: "500",
        maxSize: 21,
        minSize: 15,
        maxWidth: RIGHT_MAX_W,
        maxLines: 1,
      });
      if (roleText && roleFit.size === 15) {
        ctx.font = makeFont("500", "", 15);
        if (ctx.measureText(roleText).width > RIGHT_MAX_W) {
          roleFit = fitTextBlock(ctx, roleText, {
            weight: "500",
            maxSize: 17,
            minSize: 13.5,
            maxWidth: RIGHT_MAX_W,
            maxLines: 2,
          });
        }
      }

      // 3) Frase (itálico, quebra automática até 2 linhas)
      var quoteFit = wrappedQuote
        ? fitTextBlock(ctx, wrappedQuote, {
            weight: "400",
            style: "italic",
            maxSize: 18,
            minSize: 14,
            maxWidth: RIGHT_MAX_W,
            maxLines: 2,
          })
        : { size: 0, lines: [] };

      // 4) Altura dinâmica para nunca colidir o topo com os contatos
      var nameLineH = nameFit.size * 1.15;
      var roleLineH = roleFit.size * 1.18;
      var quoteLineH = quoteFit.size * 1.25;

      var headerHeight =
        nameFit.lines.length * nameLineH +
        (roleFit.lines.length ? 4 + roleFit.lines.length * roleLineH : 0) +
        (quoteFit.lines.length ? 8 + quoteFit.lines.length * quoteLineH : 0);

      var contactCount = contacts.length;
      var contactFontSize = contactCount >= 6 ? 14 : 15;
      var contactRowH = contactCount >= 6 ? 19.5 : 21.5;
      var contactsHeight = contactCount * contactRowH;

      // Garantir que nenhuma linha de contato estoure a largura direita
      var iconSize = 15;
      var iconGap = 9;
      var contactMaxW = RIGHT_MAX_W - (iconSize + iconGap);
      ctx.font = makeFont("400", "", contactFontSize);
      contacts.forEach(function (item) {
        while (contactFontSize > 11.5 && ctx.measureText(item.text).width > contactMaxW) {
          contactFontSize -= 0.5;
          ctx.font = makeFont("400", "", contactFontSize);
        }
      });

      var topY = 24;
      var minGap = 14;
      var desiredGap = 28;
      var availableForGap = BASE_HEIGHT - 22 - topY - headerHeight - contactsHeight;
      var gap = Math.max(minGap, Math.min(desiredGap, availableForGap));

      // Se ainda apertado (ex.: 2 linhas de nome + 2 de cargo + 2 de frase + 6 contatos), sobe levemente topY
      if (topY + headerHeight + gap + contactsHeight > BASE_HEIGHT - 14) {
        topY = Math.max(14, BASE_HEIGHT - 14 - headerHeight - minGap - contactsHeight);
        gap = minGap;
      }

      // Desenhar Nome
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      var cursorY = topY;

      ctx.fillStyle = colors.name || "#364395";
      ctx.font = makeFont("700", "", nameFit.size);
      nameFit.lines.forEach(function (line) {
        ctx.fillText(line, RIGHT_X, cursorY);
        cursorY += nameLineH;
      });

      // Desenhar Cargo
      if (roleFit.lines.length) {
        cursorY += 4;
        ctx.fillStyle = colors.role || "#36a9e1";
        ctx.font = makeFont("500", "", roleFit.size);
        roleFit.lines.forEach(function (line) {
          ctx.fillText(line, RIGHT_X, cursorY);
          cursorY += roleLineH;
        });
      }

      // Desenhar Frase
      if (quoteFit.lines.length) {
        cursorY += 8;
        ctx.fillStyle = colors.text || "#706f6f";
        ctx.font = makeFont("400", "italic", quoteFit.size);
        quoteFit.lines.forEach(function (line) {
          ctx.fillText(line, RIGHT_X, cursorY);
          cursorY += quoteLineH;
        });
      }

      // Desenhar bloco de contatos com ícones
      var contactY = Math.max(cursorY + gap, 138);
      if (contactY + contactsHeight > BASE_HEIGHT - 12) {
        contactY = Math.max(cursorY + 10, BASE_HEIGHT - 12 - contactsHeight);
      }

      ctx.fillStyle = colors.text || "#706f6f";
      ctx.font = makeFont("400", "", contactFontSize);
      ctx.textBaseline = "middle";

      contacts.forEach(function (item, idx) {
        var rowCenterY = contactY + idx * contactRowH + contactRowH / 2;
        ctx.drawImage(
          item.icon,
          RIGHT_X,
          rowCenterY - iconSize / 2,
          iconSize,
          iconSize
        );
        ctx.fillText(item.text, RIGHT_X + iconSize + iconGap, rowCenterY + 0.5);
      });

      ctx.restore();
      return canvas;
    });
  }

  /**
   * Exporta o canvas renderizado como Blob PNG.
   */
  function renderSignatureToBlob(data, config, scale) {
    var offscreen = document.createElement("canvas");
    return renderSignatureToCanvas(offscreen, data, config, scale || DEFAULT_SCALE).then(
      function (canvas) {
        return new Promise(function (resolve, reject) {
          try {
            canvas.toBlob(function (blob) {
              if (!blob) {
                reject(new Error("Não foi possível gerar o arquivo PNG."));
                return;
              }
              resolve(blob);
            }, "image/png");
          } catch (err) {
            reject(err);
          }
        });
      }
    );
  }

  async function renderWebmailImage(data, config) {
    var cfg = config || global.ATHOS_CONFIG || {};
    var whiteConfig = Object.assign({}, cfg, {
      colors: Object.assign({}, cfg.colors, { background: "#ffffff" }),
    });
    var canvas = document.createElement("canvas");
    if (document.fonts) await document.fonts.ready;
    await renderSignatureToCanvas(canvas, data, whiteConfig, 1);

    var limit = 65536;
    var qualities = [0.82, 0.75, 0.68, 0.60];
    var widths = [BASE_WIDTH, 900, 720];
    var blob;

    function encode(source, mime, quality) {
      return new Promise(function (resolve, reject) {
        source.toBlob(function (result) {
          if (result) resolve(result);
          else reject(new Error("Não foi possível codificar a imagem."));
        }, mime, quality);
      });
    }

    for (var width of widths) {
      var output = canvas;
      if (width !== BASE_WIDTH) {
        output = document.createElement("canvas");
        output.width = width;
        output.height = Math.round(BASE_HEIGHT * width / BASE_WIDTH);
        var ctx = output.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(canvas, 0, 0, output.width, output.height);
      }

      blob = await encode(output, "image/png");
      if (blob.size <= limit) {
        return { blob: blob, mime: blob.type, size: blob.size, withinLimit: true, width: width };
      }
      for (var quality of qualities) {
        blob = await encode(output, "image/jpeg", quality);
        if (blob.size <= limit) {
          return { blob: blob, mime: blob.type, size: blob.size, withinLimit: true, width: width };
        }
      }
    }
    return { blob: blob, mime: blob.type, size: blob.size, withinLimit: false, width: widths[widths.length - 1] };
  }

  global.AthosSignaturePng = {
    BASE_WIDTH: BASE_WIDTH,
    BASE_HEIGHT: BASE_HEIGHT,
    DEFAULT_SCALE: DEFAULT_SCALE,
    renderSignatureToCanvas: renderSignatureToCanvas,
    renderSignatureToBlob: renderSignatureToBlob,
    renderWebmailImage: renderWebmailImage,
  };
})(window);
