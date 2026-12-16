# Maxizoneti Suporte Técnico

Portal público de materiais técnicos, com frontend React e administração em WordPress.

## Avaliação local

```powershell
pnpm install --frozen-lockfile
pnpm build
pnpm preview --mode demo --port 5174
```

Abra [http://127.0.0.1:5174/](http://127.0.0.1:5174/). O modo demo atende o catálogo no próprio loopback e usa os quatro PDFs existentes em `pdfs/`. Os vídeos usam os links de teste do handoff. A imagem ilustrativa e o formulário simulado permitem avaliar a interface sem gravar dados pessoais. Os PDFs e o simulador ficam fora de `dist`.

Para editar o frontend com recarregamento, use `pnpm dev --mode demo`. Para testar com WordPress local, instale o plugin em uma instância descartável e sirva o build na raiz da mesma origem. O WordPress deve responder em `/app`. Use `VITE_WP_QUERY_REST=1` antes do build se a instância só responder por `rest_route`.

## WordPress e API

O plugin em `wordpress/maxizoneti-suporte/` registra o catálogo, o menu de ordenação e o histórico de solicitações. O painel é restrito a usuários com `manage_options`. A ativação cria as especialidades iniciais uma vez e mantém a tabela de registros ao desativar o plugin.

- `GET /app/wp-json/maxizoneti/v1/catalog?page=1` retorna `categories`, `manufacturers`, `models`, `materials` e `pages`. Cada página inclui até 100 posts publicados. O cliente busca as páginas restantes, deduplica por ID e mantém cache de um minuto. Classificações vazias continuam disponíveis. Anexos e miniaturas são resolvidos no WordPress para evitar requisições individuais de mídia. Os campos e a ordem seguem [a arquitetura](docs/architecture.md).
- `POST /app/wp-json/maxizoneti/v1/downloads` recebe `materialId`, `name`, `email` e `requestId` UUID. Depois de persistir a solicitação, retorna `{ "url": "..." }` com a URL do arquivo e `Cache-Control: no-store, private`. Uma repetição com os mesmos dados e identificador reaproveita o registro. Os dados do histórico ficam na tabela administrativa. A limitação de frequência usa um identificador temporário derivado do endereço de conexão.
- A API REST nativa resolve mídias destacadas com `_embed`. O contrato do portal também precisa entregar referências tipadas aos arquivos e às taxonomias, ordenação, metadados do YouTube e somente os campos públicos. O endpoint compacto combina esses dados sem ACF nem chamadas HTTP por material. [WordPress REST API](https://developer.wordpress.org/rest-api/using-the-rest-api/linking-and-embedding/)

## Verificações

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Use o perfil completo da Fábrica QA com a URL do preview e `qa.config.json`. Acrescente a rota de um material do ambiente em teste. Para o exemplo local, use `/biblioteca/eve-0074b-0220b`.

O sitemap inicial contém as duas rotas estáveis indexáveis. Metadados e canonical de materiais são aplicados no navegador pela SPA. A política fica com `noindex` durante a validação. Rotas inexistentes exibem a página 404 da aplicação com o fallback HTTP 200 do Apache. A indexação de materiais depende de renderização JavaScript.

## Release e rollback

Após aprovação explícita, configure `FABRICA_QA_DIR` com o caminho da CLI, disponibilize o executável `php` e execute `pnpm release` na main limpa e sincronizada. O comando gera `frontend.zip`, `wordpress.zip` e `release.json` com SHA e hashes depois dos checks e da auditoria de release. A homologação deve repetir as verificações com um material publicado e dados sintéticos.

Antes de instalar, faça backup do banco, dos arquivos atuais e do `.htaccess`. Instale o plugin em `/app` e os arquivos do frontend na raiz do domínio, conciliando as regras com o `.htaccess` existente. Preserve a exclusão de `/app` no rewrite e teste recarga das rotas, REST, MIME, HTTPS e download. Em rollback, restaure os arquivos do frontend, o `.htaccess` e a versão anterior compatível do plugin. Preserve a tabela de registros para evitar perda de solicitações recebidas desde o backup.

Antes de publicar, confirme os contatos, os direitos dos materiais, a política de privacidade, SSL, PHP, REST e permalinks com o responsável. O diagnóstico de edição de usuários no WordPress está em standby.
