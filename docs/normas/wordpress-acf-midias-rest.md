# Fábrica de Sites — WordPress Headless: mídias resolvidas no ACF

## Objetivo

Reduzir requisições REST eliminando consultas individuais a `/wp/v2/media/{id}` para cada imagem de campos ACF. Padrão aplicado à arquitetura da Kompetens, a adaptar a cada projeto.

## Regra

A resposta do endpoint que fornece o conteúdo deve incluir as URLs e os metadados de mídia necessários para renderizá-lo. Não entregar somente attachment IDs e obrigar o React a fazer N consultas adicionais.

## Implementação

1. Inventariar CPTs, campos ACF, galerias, repetidores e chamadas REST do frontend.
2. Verificar primeiro o formato de retorno do ACF (ID, URL ou array). Se o array já fornecer tudo que o frontend precisa, não adicionar código PHP.
3. Caso necessário, enriquecer a resposta no WordPress com `register_rest_field` ou filtro apropriado ao endpoint. Usar `wp_get_attachment_image_src`, `wp_get_attachment_image_url`, `wp_get_attachment_image_srcset` e `_wp_attachment_image_alt` para resolver os dados localmente, sem chamadas HTTP do WordPress para ele mesmo.
4. Para cada imagem, fornecer apenas `id`, `url`, `alt`, `width`, `height` e tamanhos responsivos realmente utilizados. Preservar o ID original quando útil ao painel.
5. Resolver galerias e repetidores na mesma resposta; evitar trabalho duplicado para IDs repetidos.
6. Consumir as URLs diretamente no frontend e remover hidratação de mídia por requisições separadas. Usar miniaturas nos cards, `loading="lazy"` fora da dobra e dimensões para evitar layout shift.
7. Preservar cache editorial existente e fallbacks para mídia ausente, campos vazios e conteúdo parcial.

### Exemplo ilustrativo de resposta

```json
{
  "id": 123,
  "acf": {
    "imagem": 456,
    "imagem_resolvida": {
      "id": 456,
      "url": "https://cms.exemplo.com/wp-content/uploads/imagem.webp",
      "alt": "Descrição",
      "width": 1200,
      "height": 800,
      "sizes": {
        "card": "https://cms.exemplo.com/wp-content/uploads/imagem-600x400.webp"
      }
    }
  }
}
```

O nome `imagem_resolvida` é ilustrativo: adaptar ao contrato existente, sem duplicar dados desnecessariamente.

## Critérios de aceitação

- Nenhuma consulta individual de mídia para campos já cobertos pela resposta ACF.
- Imagens, alt, dimensões, responsividade e páginas preservados.
- Medir número de requisições antes/depois; não presumir ganho sem medir.
- Testar galerias, repetidores, campos vazios e mídia removida.
- TypeScript, lint, build e revisão visual aprovados.

## Cuidados

Não expor campos privados do ACF nem URLs protegidas. Não criar proxies, bancos ou Durable Objects para compensar respostas REST mal estruturadas. Não retirar cache do WordPress sem motivo. Não consultar WordPress durante o envio de formulários apenas para recuperar conteúdo editorial já carregado.

### Regra obrigatória — Otimização de mídias WordPress/ACF

Antes de propor qualquer plugin, script PHP, endpoint personalizado ou alteração no WordPress, investigue e teste os recursos nativos da API REST.

**Prioridade 1 — Recursos nativos**

Verifique se os endpoints existentes podem fornecer os dados necessários utilizando:

- `_embed=wp:featuredmedia` para imagens destacadas.
- `acf_format=standard` para obter a formatação padrão dos campos ACF.
- Configurações nativas de formato de retorno dos campos ACF (ID, URL ou array).

Teste as respostas reais e confirme se contêm URLs, dimensões e demais informações necessárias para renderizar as imagens sem requisições adicionais.

**Prioridade 2 — Ajustes no frontend**

Se os dados já estiverem disponíveis nas respostas REST, adapte o frontend para consumi-los diretamente, eliminando consultas redundantes aos endpoints de mídia.

**Prioridade 3 — PHP personalizado, somente se necessário**

Proponha um plugin, snippet PHP ou endpoint personalizado apenas quando os recursos nativos forem comprovadamente insuficientes.

Nesse caso, explique exatamente quais campos não são resolvidos, por que a API nativa não atende e qual seria o benefício da implementação personalizada.

**Regra principal:** não criar soluções PHP personalizadas para resolver algo que os parâmetros e configurações nativos do WordPress e ACF já oferecem.

Compare o número de requisições antes e depois e preserve o comportamento visual e funcional do projeto.

Nesta etapa, apenas investigue e apresente a recomendação. Não altere arquivos ou serviços sem autorização.
