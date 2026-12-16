# Plano de assets de produção

Codex produz individualmente conforme referências, com `factory-image-assets` e imagegen quando disponível. Não extrair partes de mockup como arquivos finais. Não inventar produtos reais, equipe, marca de fabricante, esquemas ou capas de documentos. Arte conceitual deve representar categorias, não alegar registro real. Reusar assets institucionais somente quando correspondentes e autorizados; preservar originais.

| Slot / caminho proposto | Direção / proporção / tratamento |
|---|---|
| `public/brand/logo-maxizoneti.webp` | Copiar exatamente de `D:\_dev-projects\maxizoneti\src\assets\logo-maxizoneti.webp`; original, fundo/proporção preservados; variante de contraste apenas se útil. |
| `public/favicon.svg` ou PNG/ICO | Derivar símbolo original reconhecível, sem criar marca nova. |
| `public/images/hero-workbench.webp` | Fotografia publicitária conceitual realista, bancada de segurança eletrônica: câmera bullet branca, placa de controle aberta, ferramentas azul/preto, esquema genérico não legível, luz fria; sem marcas inventadas. 1600x1000 ou 1920x1200; objetos à direita/centro, crop com câmera e placa legíveis. Diagonal e glow em CSS; texto fora da fotografia. Mobile crop central/direita. |
| `public/images/about-workbench.webp` | Detalhe de placa eletrônica em caixa, terminais e ferramentas, luz fria; 1200x800, foco direita, crop mobile central; evitar duplicar exatamente hero. |
| `public/images/categories/alarmes-perimetral.webp` | Central de alarme genérica e teclado; fundo claro gelo, 4:3, 640x480, produto central, margem segura 12%, sombra suave. |
| `.../cftv-cameras-ip.webp` | Câmera dome genérica, mesmos padrões. |
| `.../controle-acesso.webp` | Leitor biométrico/teclado genérico, mesmos padrões. |
| `.../carregadores-veiculares.webp` | Wallbox e conector, mesmos padrões. |
| `.../automatizacao-portas.webp` | Motor de portão e pequeno trecho de portão, mesmos padrões. |
| `.../interfonia-telefonia.webp` | Interfone/videoporteiro genérico, mesmos padrões. |
| `.../outros.webp` | Engrenagem metálica ou equipamento técnico neutro, mesmos padrões. |
| `public/images/og-maxizoneti.webp` (ou PNG/JPEG) | 1200x630, logo real, título Maxizoneti Suporte Técnico, bancada e grafite/azul; sem texto minúsculo. |

Hero interno reutiliza crop da bancada, sem gerar arquivo por rota. Textura metálica via CSS, linhas diagonais CSS, ícones Lucide. Cards dinâmicos usam thumbnails reais de mídia quando disponíveis; PDF com ícone de arquivo e superfície escura se não houver miniatura; vídeo com ícone play e thumbnail real quando disponível (sem API paga), fallback neutro; imagem usa mídia otimizada. Novas especialidades usam ícone genérico até admin escolher imagem. Não gerar capa falsa nem renderizar esquema elétrico inventado como documento real. PDFs locais já existentes em `pdfs/`, fora do Git e sem sobrescrever. Usar imagens responsivas, dimensões explícitas, compressão WebP/AVIF adequada, preload apenas hero LCP; lazy-load demais. Fontes Inter e Space Grotesk licenciadas, auto-hospedagem WOFF2 quando viável. Nenhum asset final gerado neste pacote; originais locais referenciados, não duplicados.
