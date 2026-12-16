# Diretriz de Arquitetura — Consumo Eficiente de APIs Públicas

**Aplicação:** Fábrica de Sites — Todos os projetos
**Categoria:** Arquitetura, desempenho e otimização de infraestrutura
**Prioridade:** Regra permanente de avaliação técnica

## 1. Princípio fundamental

Sempre que um projeto precisar consumir informações de uma API pública, a Fábrica de Sites deverá avaliar prioritariamente a possibilidade de realizar as consultas diretamente pelo navegador.

**Fluxo preferencial, quando tecnicamente viável:**

`Navegador → API pública`

Antes de implementar:

`Navegador → Servidor próprio → API pública`

O objetivo é evitar que servidores intermediários executem operações desnecessárias, especialmente em ambientes serverless com limites de requisições, como Cloudflare Workers Free.

Essa diretriz não determina que toda API seja acessada diretamente. Ela estabelece que essa possibilidade deve ser investigada antes da escolha da arquitetura.

## 2. Critérios para utilização

A consulta direta deve ser priorizada quando:

- A API disponibilizar informações públicas.
- Não houver necessidade de expor credenciais privadas, tokens secretos ou chaves de autenticação.
- A API permitir requisições entre origens diferentes (CORS).
- A comunicação funcionar corretamente por HTTPS.
- O formato dos dados puder ser processado com segurança no navegador.
- Os limites de uso e as condições do provedor permitirem esse modelo de acesso.
- Não houver necessidade real de processamento, agregação ou controle centralizado no servidor.

A presença de `Access-Control-Allow-Origin: *` pode indicar compatibilidade com consultas diretas, mas deve ser confirmada em um navegador real.

**Nunca expor segredos de servidor no frontend para viabilizar essa arquitetura.**

## 3. Benefícios esperados

### Redução do consumo de infraestrutura

Consultas realizadas diretamente pelo navegador não invocam o Worker ou a função serverless da aplicação.

Isso reduz o consumo de:

- Requisições contabilizadas pela infraestrutura própria.
- Tempo de CPU associado ao processamento intermediário.
- Operações internas de cache e transformação.
- Recursos necessários para manter proxies e serviços adicionais.

A economia deve ser avaliada considerando a arquitetura real de implantação.

### Menor complexidade

Evita criar endpoints, camadas de cache, serviços de sincronização e mecanismos de distribuição quando eles não agregam valor.

### Menor latência potencial

Remove uma etapa intermediária da comunicação.

Em alguns cenários, também elimina a defasagem causada pela combinação de cache no servidor e polling no navegador.

A redução efetiva de latência deve ser validada, não presumida.

## 4. Procedimento obrigatório de avaliação

Antes de implementar uma integração com API externa:

**Etapa 1 — Investigar a API**

Identificar endpoint, método HTTP, autenticação, formato da resposta, cabeçalhos CORS, política de cache, limites de uso e frequência necessária de atualização.

**Etapa 2 — Testar o acesso direto**

Executar a requisição a partir de um navegador real, na origem do projeto ou em ambiente equivalente.

Validar CORS, HTTPS, redirecionamentos, tratamento de erros e disponibilidade dos recursos associados, como imagens.

**Etapa 3 — Comparar arquiteturas**

Avaliar pelo menos:

- Consulta direta pelo navegador.
- Consulta intermediada pelo backend.
- Distribuição centralizada, quando houver justificativa técnica.

Comparar consumo de infraestrutura, latência, segurança, confiabilidade, escalabilidade e manutenção.

**Etapa 4 — Escolher a solução mais eficiente**

Priorizar a arquitetura que ofereça o melhor equilíbrio entre desempenho, simplicidade, segurança e consumo de recursos.

Não adotar uma solução mais complexa apenas por ser tecnicamente mais sofisticada.

## 5. Regras de implementação no frontend

Quando a consulta direta for aprovada:

- Centralizar a integração em um serviço ou hook reutilizável.
- Compartilhar os dados entre componentes que utilizam a mesma informação.
- Evitar consultas duplicadas.
- Utilizar cache e deduplicação no cliente quando apropriado.
- Definir intervalos de atualização compatíveis com a necessidade real.
- Suspender consultas desnecessárias quando a página estiver inativa, respeitando funcionalidades que precisam continuar operando.
- Implementar timeout, tratamento de falhas e retentativas controladas.
- Preservar o último resultado válido quando isso melhorar a experiência.
- Validar e normalizar os dados recebidos.
- Evitar polling excessivo e requisições sobrepostas.

Em projetos React, considerar TanStack Query quando já fizer parte da arquitetura.

Não adicionar bibliotecas apenas para resolver funcionalidades simples já disponíveis no projeto.

## 6. Atenção especial ao Cloudflare Workers Free

Em projetos hospedados na Cloudflare, distinguir obrigatoriamente:

1. Requisições recebidas pelo Worker.
2. Subrequisições realizadas pelo Worker.
3. Consultas externas executadas diretamente pelo navegador.
4. Operações de cache e armazenamento.
5. Recursos consumidos por serviços adicionais.

**Um cache dentro do Worker pode reduzir consultas à API externa sem reduzir o número de invocações do próprio Worker.**

Portanto, utilizar `caches.default` não significa que as consultas dos visitantes deixaram de consumir a cota de requisições do Workers Free.

Antes de implementar um proxy, verificar se ele realmente oferece uma vantagem que justifique esse consumo.

Não utilizar Durable Objects, Workers KV, R2 ou WebSockets como solução padrão para distribuição de dados públicos que possam ser consultados diretamente.

Esses serviços devem ser adotados quando houver uma necessidade comprovada de centralização, sincronização, persistência, segurança ou distribuição em tempo real.

Consultar os limites e preços oficiais vigentes antes de tomar decisões dependentes das cotas gratuitas.

## 7. Quando manter a integração no servidor

A comunicação intermediada continua sendo necessária ou preferível quando:

- A API exige credenciais secretas.
- A API não permite acesso direto por CORS.
- Existem restrições contratuais ou limites incompatíveis com consultas individuais.
- É necessário proteger dados sensíveis.
- A aplicação precisa validar permissões ou controlar acesso.
- A resposta exige processamento confidencial.
- É necessário combinar múltiplas fontes com lógica de servidor.
- Existe necessidade comprovada de cache centralizado ou distribuição coordenada.
- A disponibilidade ou segurança exige isolamento da API externa.

Nesses casos, documentar por que a consulta direta foi descartada.

## 8. Migração de integrações existentes

Ao identificar um projeto que utiliza proxy para acessar dados públicos:

1. Auditar a implementação atual.
2. Verificar se a API permite acesso direto.
3. Comparar o consumo antes e depois.
4. Preservar os contratos de dados utilizados pelos componentes.
5. Reutilizar a normalização existente, quando compatível com o navegador.
6. Evitar introduzir duplicações de estado ou consultas.
7. Manter um mecanismo de reversão durante a migração.
8. Validar a integração em navegador real.
9. Confirmar que as requisições deixaram de passar pelo backend.
10. Remover código obsoleto somente após a validação.

Não ativar automaticamente um fallback para o Worker em toda falha da API, pois isso pode restabelecer o consumo que a migração pretendia eliminar.

## 9. Caso de referência — Rádio Sinta

**Projeto:** Rádio Sinta
**API:** `https://play.radiosinta.com.br/api/nowplaying?sid=1`

### Arquitetura original

`Navegador → Cloudflare Worker → Cache → Hostplay`

O navegador consultava os metadados a cada 15 segundos.

Embora o cache reduzisse as consultas externas à Hostplay, cada solicitação do navegador continuava invocando o Worker.

### Alternativa identificada

`Navegador → Hostplay`

A investigação identificou uma API pública com CORS permissivo, permitindo considerar consultas diretas.

Com essa arquitetura, as atualizações de música, artista, capa e histórico podem deixar de consumir invocações do Worker da Rádio Sinta.

O frontend continua responsável por compartilhar os dados entre componentes, controlar a frequência das consultas e tratar falhas.

**Status do caso:** alternativa recomendada após auditoria. A validação final depende dos testes da implementação no navegador.

### Aprendizado

Antes de projetar uma infraestrutura de distribuição em tempo real, como Durable Objects com WebSocket, verificar se a consulta direta à API já atende aos requisitos com menor complexidade e consumo da infraestrutura própria.

## 10. Regra de decisão para a Fábrica de Sites

A Fábrica deverá seguir esta ordem:

**Primeiro:** investigar a viabilidade da consulta direta.

**Segundo:** avaliar cache, compartilhamento de dados e otimizações no frontend.

**Terceiro:** utilizar backend intermediário somente quando existir justificativa técnica.

**Quarto:** considerar infraestrutura avançada de distribuição apenas quando as alternativas anteriores forem insuficientes.

Essa ordem é uma prioridade de avaliação, não uma autorização para ignorar requisitos de segurança, privacidade, disponibilidade ou contratos de terceiros.

## 11. Critério de qualidade

Uma integração não deve ser considerada otimizada apenas porque utiliza cache.

A avaliação deve considerar o consumo real de recursos, a quantidade de requisições, a latência, a confiabilidade e a complexidade da solução.

**Princípio permanente: não utilizar infraestrutura própria para intermediar uma consulta pública quando o navegador puder executá-la diretamente, com segurança e sem prejuízo funcional.**

A arquitetura mais eficiente não é necessariamente a mais complexa. É aquela que entrega o resultado necessário com o menor custo operacional justificável.