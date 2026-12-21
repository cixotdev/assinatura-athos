# Gerador de Assinatura — Sistema Athos

Aplicação web estática oficial para criação e atualização de assinaturas de e-mail dos colaboradores da **Sistema Athos**, sem dependências externas quebradas e pronta para publicação direta no **GitHub Pages**.

- **URL pública:** https://cixotdev.github.io/assinatura-athos/
- **Modo principal (HTML):** tabela (`<table>` de `720px`, sem divisória cinza por padrão, logo `330×129` + espaçador `32px` + coluna de dados `358px`) com CSS 100% inline, texto selecionável, links clicáveis (`mailto:`, `tel:` e `https://`) e imagens PNG hospedadas em HTTPS — ideal para colar no botão **`<>` (Código fonte)** do Webmail Locaweb (`webmail-seguro.com.br`), Outlook e Gmail.
- **Modo alternativo (PNG):** renderização nativa em Canvas 2D na proporção institucional `1100×289` exportada em alta nitidez (`2200×578 px`), com quebra automática de linhas para nomes, cargos e frases longas.
- **Imagem leve para Webmail:** na aba PNG, use **Baixar ≤ 64 KB** ou **Copiar ≤ 64 KB** para obter uma imagem de até 65.536 bytes. O gerador tenta PNG em `1100×289 px`, converte para JPEG e reduz a largura conforme necessário. A resolução menor reduz a nitidez em relação ao PNG de `2200×578 px`. Se o navegador recusar a cópia, a imagem é baixada.

---

## Como usar no Webmail Locaweb

1. Acesse [webmail-seguro.com.br](https://webmail-seguro.com.br) → **Configurações** → **Perfil** → **Assinatura de e-mail**.
2. Ative a assinatura e selecione **Adicionar assinatura: Sempre**.
3. **Para HTML (recomendado):** clique em **Copiar código HTML (`<>`)**. No editor do Webmail, clique em **`...`** → **`<>` (Código fonte)**, cole o código, confirme e clique em **Salvar**. A opção **Copiar visual formatado**, em **Outras opções de HTML**, depende do editor de destino, que pode remover as imagens ou colar só o texto.
4. **Para imagem única:** abra a aba **Imagem (PNG / ≤ 64 KB)** ou use o atalho **Ver imagem ≤ 64 KB**. Escolha **Baixar PNG em alta nitidez** ou **Baixar ≤ 64 KB** se houver limite de tamanho. No editor do Webmail, clique em **`...`** → **Inserir imagem**, envie o arquivo e clique em **Salvar**.
5. Envie um e-mail de teste para Gmail e/ou Outlook para validar a exibição.

---

## Como editar dados diretamente no GitHub (`js/config.js`)

Todas as informações institucionais ficam centralizadas em [`js/config.js`](js/config.js) (`window.ATHOS_CONFIG`). Você pode editá-las direto pelo navegador no GitHub sem precisar de build ou terminal:

1. Abra o arquivo [`js/config.js`](js/config.js) neste repositório e clique no ícone de lápis (**Edit this file**).
2. Altere o trecho desejado:
   - **`units`**: lista das unidades exibidas no seletor de endereço.
   - **`quotes`**: frases institucionais pré-prontas (além das opções *"Sem frase"* e *"Frase personalizada..."*).
   - **`defaultPhone`**: telefone fixo padrão preenchido automaticamente (`+55 012 3908 7777`).
   - **`social`**: rótulo, link e ativação (`enabled: true/false`) do Facebook.
   - **`publicBaseUrl`**: por padrão, aponta para o GitHub Pages, inclusive quando o gerador é aberto localmente. Ao migrar para outro domínio, informe a nova URL pública HTTPS terminando em `/`. Um valor vazio ativa a detecção automática quando a página é aberta em HTTPS.
3. Clique em **Commit changes...** na branch `main`. O GitHub Pages republica automaticamente em ~1 minuto.

---

## Como atualizar a logo (refletindo nas assinaturas HTML já instaladas)

As assinaturas HTML já configuradas nos e-mails dos colaboradores carregam a logo diretamente de:

```text
assets/athos-logo.png
```

Para trocar ou atualizar a identidade visual de **todas as assinaturas HTML já instaladas** sem precisar pedir que cada colaborador refaça a configuração:

1. Substitua o arquivo `assets/athos-logo.png` **mantendo exatamente o mesmo nome de arquivo** (`athos-logo.png`), preferencialmente com largura entre `900 px` e `1200 px` (fundo branco para contraste seguro em Dark Mode) e mesma proporção aproximada (`~2.57:1`).
2. Se desejar atualizar também o vetor mestre e a base PNG:
   - Atualize `assets/athos-logo.svg`.
   - Opcionalmente rode `python scripts/rasterize-assets.py` localmente para regerar `assets/athos-logo.png`, `assets/athos-base.png` e `assets/icons/*.png` a partir dos SVGs.
3. Faça commit na branch `main`. Após a publicação do GitHub Pages (e expiração do cache dos clientes de e-mail), a nova logo passa a ser exibida automaticamente nas assinaturas HTML.

---

## Estrutura do projeto

```text
/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── config.js          # window.ATHOS_CONFIG centralizado
│   ├── signature-html.js  # Gerador da <table> inline (Webmail / Outlook / Gmail)
│   ├── signature-png.js   # Renderização e exportação PNG 2x em Canvas 2D
│   └── app.js             # Formulário, validação, live preview, clipboard e downloads
├── assets/
│   ├── athos-logo.svg     # Vetor mestre (ATHOS + arqueiro + slogan + triângulos)
│   ├── athos-logo.png     # PNG 1200x467 rasterizado do SVG (usado no HTML e no Canvas)
│   ├── athos-base.png     # Base limpa 1100x289 gerada a partir do SVG
│   └── icons/             # Ícones minimalistas #706f6f (SVG + PNG 64x64 transparente)
│       ├── pin.svg / pin.png
│       ├── facebook.svg / facebook.png
│       ├── email.svg / email.png
│       ├── globe.svg / globe.png
│       └── phone.svg / phone.png
├── scripts/
│   └── rasterize-assets.py
└── README.md
```

## Autoria e manutenção

Desenvolvimento e manutenção por [João Cardoso](https://github.com/cixotdev).
