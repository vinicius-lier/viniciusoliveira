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
      foco: 0.63,
      frames: { total: 150, desktop: "assets/frames/judo/desktop/f_{n}.webp", mobile: "assets/frames/judo/mobile/f_{n}.webp" },
    },
  },
};
