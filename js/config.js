/**
 * Configuração centralizada do Gerador de Assinatura - Sistema Athos
 *
 * Este arquivo usa `window.ATHOS_CONFIG` para funcionar tanto no GitHub Pages
 * quanto localmente via `file://` (sem depender de fetch/CORS).
 *
 * Para atualizar unidades, frases, telefone ou URL base, edite este arquivo
 * diretamente no GitHub e faça commit na branch `main`.
 */
window.ATHOS_CONFIG = {
  companyName: "Sistema Athos",
  slogan: "Tecnologia para gestão eficiente.",
  emailDomain: "sistemaathos.com.br",
  website: "sistemaathos.com.br",
  websiteUrl: "https://sistemaathos.com.br",

  social: {
    enabled: true,
    label: "facebook.com/sistemaathos",
    url: "https://facebook.com/sistemaathos",
  },

  defaultPhone: "+55 012 3908 7777",

  /**
   * URL HTTPS pública onde os assets (`assets/athos-logo.png`, `assets/icons/*.png`)
   * ficam hospedados para carregamento externo nos clientes de e-mail.
   *
   * - Deixe vazio ("") para detectar automaticamente `window.location.href`
   *   quando publicado em HTTPS (ex.: GitHub Pages).
   * - Preencha manualmente se quiser apontar para um domínio próprio no futuro
   *   (ex.: "https://assinatura.sistemaathos.com.br/").
   */
  publicBaseUrl: "https://cixotdev.github.io/assinatura-athos/",

  colors: {
    name: "#364395",
    role: "#36a9e1",
    text: "#706f6f",
    divider: "#e5e7eb",
    background: "#ffffff",
  },

  // Divisória vertical cinza no modo HTML desativada por padrão para manter fidelidade ao gabarito PNG
  showDivider: false,

  quoteMaxRecommendedLength: 110,

  units: [
    "Matriz - São José dos Campos / SP",
    "Unidade - Ubatuba / SP",
    "Unidade - Caraguatatuba / SP",
    "Unidade - São Sebastião / SP",
    "Unidade - Santos / SP",
    "Unidade - São Paulo / SP",
    "Unidade - Taubaté / SP",
    "Unidade - Pindamonhangaba / SP",
    "Unidade - Guaratinguetá / SP",
    "Unidade - Belém / PA",
    "Unidade - Campos do Jordão / SP",
  ],

  quotes: [
    "Nosso trabalho é facilitar o seu",
    "Seu foco determina sua realidade",
    "Coragem é nunca desistir",
    "Só quem arrisca merece viver o extraordinário",
    "Eu nunca perco, ou eu ganho ou eu aprendo",
    "Eu não tenho ídolos. Tenho admiração por trabalho, dedicação e competência",
    "Tecnologia a favor de quem faz acontecer",
    "Simplicidade é a chave para uma gestão eficiente",
    "Resultados extraordinários nascem da constância",
    "Atender bem é construir confiança todos os dias",
    "Grandes entregas começam com boas conversas",
    "Excelência é fazer o simples muito bem feito",
    "Inovar é transformar problemas complexos em soluções simples",
    "O sucesso do cliente é o nosso melhor indicador",
    "Disciplina supera a motivação",
    "Feito com cuidado para quem confia no nosso trabalho",
    "Juntos vamos mais longe",
    "A melhor forma de prever o futuro é construí-lo",
  ],
};
