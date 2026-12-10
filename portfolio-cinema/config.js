window.SITE = {
  nome: "Vinícius Oliveira",

  whatsapp: {
    numero: "5524999582526",
    mensagem: "Olá, Vinícius! Vim pelo seu portfólio.",
  },

  // Cada mundo tem o seu filme de entrada (corredor → porta → sala).
  // foco: posição horizontal (0 a 1) do assunto no último quadro, usada no recorte do celular.
  mundos: {
    ti: {
      foco: 0.36,
      frames: { total: 150, desktop: "assets/frames/ti/desktop/f_{n}.webp", mobile: "assets/frames/ti/mobile/f_{n}.webp" },
    },
    judo: {
      foco: 0.63, focoY: 0.08,
      frames: { total: 150, desktop: "assets/frames/judo/desktop/f_{n}.webp", mobile: "assets/frames/judo/mobile/f_{n}.webp" },
    },
  },
  // Travessias internas: carregam só quando chegam perto da tela.
  filmes: {
    rack:    { focoInicio: 0.28, foco: 0.6, frames: { total: 150, desktop: "assets/frames/rack/desktop/f_{n}.webp",    mobile: "assets/frames/rack/mobile/f_{n}.webp" } },
    arena:   { focoInicio: 0.6, foco: 0.5, focoY: 0.08, frames: { total: 150, desktop: "assets/frames/arena/desktop/f_{n}.webp",   mobile: "assets/frames/arena/mobile/f_{n}.webp" } },
    retorno: { foco: 0.5, frames: { total: 150, desktop: "assets/frames/retorno/desktop/f_{n}.webp", mobile: "assets/frames/retorno/mobile/f_{n}.webp" } },
  },
};
