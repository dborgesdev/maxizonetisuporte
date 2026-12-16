# Design system — Maxizoneti Suporte

Direção aprovada: primeira proposta, com faixa escura de benefícios da segunda. Referências 01–03 são composição normativa; tokens abaixo são decisões de implementação, não medições das imagens. Preservar identidade do site institucional e logo original. Visual tecnológico industrial premium, grafite/metal escovado, azul elétrico, contrastes claros; biblioteca funcional e legível, sem efeitos excessivos.

## Tokens
- Fundo claro #FAFBFE, superfícies #FFFFFF / #EEF1F6, texto #1E2229, texto secundário #5B6473, bordas #E3E7EF.
- Escuro #111418, grafite #1A1E24, bordas #2D343F, texto branco #FFFFFF, texto secundário #B7C3D3. Metal escovado de #1C232C a #0A0E13, textura fina sem ruído dominante.
- Primária #0066FF; hover #0055D6; acento #3B82F6; foco azul com halo; vermelho #E60026 apenas erro, PDF e pequeno detalhe de assinatura. Garantir contraste AA; em texto pequeno usar azul mais escuro quando necessário.
- Space Grotesk 500–700 headings, Inter 400–700 UI/corpo; fontes preferencialmente locais licenciadas (WOFF2, swap). H1 home desktop clamp 36–64px, lh 1.06, peso 700; internos 36–48; H2 28–36, lh 1.15; H3 18–22; corpo 16/1.55, descrição 14/1.5, metadata 12–13/1.4. Mobile H1 34–40, H2 26–30. Não usar fonte condensada fictícia de mockup.
- Container max 1440px, padding horizontal 48px >=1280, 32px tablet, 20px mobile; espaçamentos 4,8,12,16,24,32,40,48,64,80. Seções 48–64px desktop / 32–40 mobile. Grid 12 colunas, gap 16–24. Breakpoints 640/768/1024/1280.
- Cards 12px radius, borda 1px, sombra discreta 0 4px 12px rgba(15,23,42,.08), superfície branco gelo ou gradiente suave. Controles 10px radius; botões altura 44–52px, padding 16–24, peso 600. Primário azul/branco, secundário contorno; ícones Lucide 18–24px, benefícios 32px; preservar proporção do logo.
- Estado hover: borda azul e elevação 2px, foco visível 2px com offset, active sem deslocamento exagerado, disabled com contraste suficiente. Skeleton sem brilho agressivo, mensagens de erro contextualizadas, estado vazio com CTA pertinente. Tooltips apenas complementares. Modal fundo escuro 50%, painel branco gelo 440–520px, foco preso, Esc, retorno de foco, scroll interno se necessário. Mobile margem 16px; controles 44px mínimo.

## Motion
Header e controles: transição cor/borda 180ms ease-out; hero texto 240ms opacity/translateY 8px uma vez, sem atrasar busca; imagem estática (sem parallax); cards hover 180ms translateY(-2px) e sombra; filtros resultados atualização imediata e skeleton discreto, sem cascata; modal 180ms opacity/scale .98→1, overlay fade; menu mobile 180ms opacity/translateY(-6px). Scroll suave apenas navegação por âncoras. Reduced motion desativa deslocamentos, escala, scroll suave e entradas; conteúdo sempre disponível. Nada de animações contínuas no acervo.
