# Visual Blueprint — projeto visual aprovado e handoff

**Versão 2.0 — vinculada à Factory Methodology 2.9**

## 1. Ativação e responsabilidades

Obrigatório em novos sites e redesigns relevantes. ChatGPT é o designer e diretor criativo; Codex é responsável pela produção dos assets individuais e pela programação. O usuário escolhe a direção e aprova o design completo antes do handoff. A aprovação do design não substitui a aprovação do site real nem autoriza Git ou publicação. Em manutenção pontual, preservar o design existente e aplicar o procedimento apenas ao escopo visual substancialmente alterado.

## 2. Propostas e escolha

Após consolidar briefing, objetivo, público, marca, estrutura, copy e pendências relevantes, ChatGPT apresenta duas ou três propostas visuais distintas, em imagens de alta qualidade geradas para o projeto, preferencialmente com header e hero em contexto. Cada proposta evidencia paleta, tipografia, composição, hierarquia, fotografia, linguagem gráfica e personalidade. Não substituir propostas por moodboards, listas de URLs ou descrições. Pesquisar referências quando útil, consultar Fábrica UI seletivamente e permitir criação autoral, respeitando licenças e identidade. O usuário escolhe uma direção; não desenvolver todas as alternativas como sites completos.

## 3. Protótipo visual e aprovação

Desenvolver a direção escolhida em um protótipo estático de alta fidelidade que represente todas as páginas e seções, incluindo header, footer e estados visuais relevantes. Produzir visão geral por página e imagens detalhadas por seção ou grupos de seções contíguas, com resolução suficiente para inspeção. Manter consistência de identidade, proporções, tipografia, ritmo, espaçamentos, hierarquia, relação texto/imagem, CTAs e continuidade. Materializar referências mobile para composições críticas ou mudanças relevantes de layout; especificar a adaptação de todas as seções. Para interações especiais, adicionar storyboard ou demonstração quando necessário. Não exigir protótipo funcional ou código nesta fase. O usuário avalia o conjunto, solicita ajustes e aprova antes do handoff; não exigir aprovação de cada asset individual. Preservar o design aprovado e registrar a aprovação efetiva, sem presumir aceite.

## 4. Especificação profissional de design

A imagem é referência normativa de composição, não substituto da especificação. ChatGPT entrega decisões concretas e implementáveis em Tailwind, compatíveis com a metodologia:

- Design system: cores HEX e funções semânticas, fontes e pesos, tamanhos e entrelinhas, escala de espaçamento, containers, grids, breakpoints, bordas, raios, sombras, gradientes, texturas, iconografia, componentes e estados.
- Por seção: referência correspondente, hierarquia, dimensões e proporções pretendidas, alinhamentos, paddings, gaps, distribuição, tratamento de fundos e sobreposições, comportamento desktop/tablet/mobile, componentes, interações e elementos a preservar.
- Motion: elemento, propósito, gatilho, estados inicial/final, sequência, duração, easing e alternativa reduced motion; evitar efeitos sem propósito.
- Plano de assets: cada slot, finalidade, conteúdo, direção artística, proporção, dimensões adequadas, crop, foco, área segura, tratamento, transparência quando necessária, comportamento responsivo e caminho pretendido; identificar originais do cliente que devem ser preservados.

Definir valores como decisões de design, não alegar que foram medidos precisamente de imagens geradas. Resolver inconsistências materiais entre mockups, copy e especificações antes do handoff. Textos, logos e fatos confirmados prevalecem sobre arte conceitual. Registrar adaptações técnicas permitidas sem descaracterizar o design; decisões materiais não delegadas exigem consulta. Não duplicar conteúdo entre documentos.

## 5. Assets de produção

Codex gera individualmente fundos, fotografias, imagens de cards, ilustrações, texturas, ícones e demais elementos necessários, seguindo a direção aprovada e o plano. Deriva favicon do logo, preserva originais, otimiza e aplica os arquivos no repositório. Não recortar mockups como substituto de assets finais, usar mockup achatado como interface, inventar produtos ou registros reais do cliente, nem substituir imagens originais arbitrariamente. Respeitar veracidade, licenças, performance e acessibilidade da metodologia. ChatGPT não gera assets individuais por padrão; pode fazê-lo excepcionalmente quando a fidelidade de elemento decisivo exigir ou quando o Codex não dispuser de geração adequada, declarando a exceção. Não exigir aprovação individual de imagens secundárias.

## 6. Handoff local

Após aprovação visual, entregar um único ZIP extraível diretamente na raiz local do projeto. Estrutura ilustrativa, adaptar sem arquivos redundantes:

```text
AGENTS.md
docs/
  project.md
  visual-blueprint/
    design-system.md
    sections.md
    assets-plan.md
    references/
      00-full-page.webp
      01-header-hero.webp
      02-services.webp
      ...
public/
  brand/   (originais disponíveis)
  images/  (originais disponíveis ou exceções)
```

Usar formatos de referência que preservem legibilidade, inclusive PNG/JPEG quando apropriado. Nomear por página, seção e viewport. Manter referências em docs, fora do diretório público. project.md registra aprovação, índice de referências, requisitos, copy final, funcionalidades, SEO, arquitetura, deploy, restrições e critérios de aceite; referencia as especificações sem duplicá-las. Incluir documentos técnicos aplicáveis de forma autossuficiente. Se materiais originais já estiverem na pasta local, indicar caminhos e não sobrescrever. AGENTS.md exige leitura integral dos documentos aplicáveis e inspeção das imagens antes de programar. Não incluir implementação de código, segredos ou arquivos alheios. Verificar integridade do ZIP e caminhos relativos. O usuário extrai localmente; não transferir o handoff pelo GitHub.

## 7. Implementação e validação

Codex verifica acesso e inspeção das referências, produz assets e implementa a V1 completa com as skills pertinentes, Fábrica UI seletiva, recursos externos licenciados ou código autoral. Preservar composição, hierarquia, identidade, tipografia, proporções, ritmo, imagens e movimento. Não reinterpretar design aprovado por preferência própria ou conveniência. Adaptar tecnicamente para responsividade, acessibilidade, performance e manutenção dentro das decisões aprovadas; consultar antes de divergência material. Tailwind diretamente nos componentes e demais regras de engenharia permanecem obrigatórios.

Antes da V1, executar o site, capturar desktop/mobile/tablet conforme metodologia e comparar lado a lado com referências e especificações. Inspecionar movimento e interações reais, inclusive reduced motion. Corrigir divergências relevantes antes da entrega. Registrar evidências, limitações e desvios autorizados; não usar diferença de pixels como critério estético universal nem build como prova de fidelidade. ChatGPT participa do QA visual. Seguir o fluxo existente de refinamento, aprovação real, QA técnico, Git e publicação.

## 8. Contingência e avaliação

Se não for possível materializar ou inspecionar o design completo, declarar a limitação e solicitar somente a intervenção indispensável ou autorização explícita para exceção; não afirmar que o Blueprint foi cumprido. Se Codex não conseguir produzir assets necessários, informar a lacuna e solicitar o recurso indispensável, sem substituir arbitrariamente o design. Se não houver navegador ou inspeção de movimento, registrar QA pendente. Não inventar evidências ou acesso. Não exigir dependências de produção para documentação.

Avaliar tempo até V1 útil, fidelidade, rodadas de refinamento, intervenções do usuário e consumo quando mensurável. Comparar projetos semelhantes sem atribuir causalidade automática. Não criar novas skills ou verificações redundantes apenas para cumprir o procedimento.
