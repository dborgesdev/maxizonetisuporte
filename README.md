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

Na edição do material, use **+ Adicionar** ao lado da classificação desejada. O cadastro é imediato e mantém o restante do formulário preenchido. Escolha um fabricante antes de criar um modelo. A relação entre o material e as classificações selecionadas é aplicada ao salvar o material.

Na listagem de classificações, **Excluir** abre uma confirmação quando há vínculos. A tela mostra quantos materiais serão afetados e permite cancelar. Especialidades transferem seus materiais para **Outros**, que é protegida. Fabricantes são removidos dos materiais junto com seus modelos e esses modelos também são excluídos. Excluir só um modelo preserva o fabricante. A exclusão em massa apresenta uma única confirmação, inclusive quando os vínculos são com rascunhos, materiais agendados, privados ou na lixeira. Materiais, mídias e registros de download são preservados.

Em **Imagem destacada**, selecione uma imagem da mídia ou envie uma nova. Confira a miniatura e salve o material para aplicar a seleção, a substituição ou a remoção. A imagem pode ser usada em PDFs, imagens e vídeos e fica independente do arquivo principal. Cards sem imagem destacada disponível continuam usando a miniatura anterior ou o ícone do tipo de material.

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

### Atualização manual na Locaweb

1. Confira os SHA-256 dos ZIPs em relação ao manifesto. Guarde os pacotes da versão atualmente instalada e faça backup do banco, da raiz pública e da pasta `public_html/app/wp-content/plugins/maxizoneti-suporte/`. Preserve o `.htaccess` da raiz e o de `app` separadamente.
2. Em **Plugins → Adicionar plugin → Enviar plugin**, envie `wordpress.zip` e confirme a substituição da versão existente. Via SFTP, substitua o conteúdo de `public_html/app/wp-content/plugins/maxizoneti-suporte/` pelo conteúdo da pasta de mesmo nome no ZIP. Preserve as mídias em `app/wp-content/uploads/`. A atualização usa os campos existentes e o metadado nativo de imagem destacada, sem migração manual.
3. Extraia `frontend.zip` e envie o conteúdo direto a `public_html/`, incluindo os arquivos da raiz e as pastas de assets. Envie os novos assets antes de substituir `index.html`. Concilie o `.htaccess` da raiz com a configuração anterior e mantenha a regra que preserva `/app/`. Preserve a pasta `app` inteira.
4. Confira a versão do plugin e teste biblioteca, detalhe, miniaturas e cadastro rápido. Teste o download oficial com dados sintéticos e remova o registro de teste.
5. Para voltar à versão anterior, restaure o frontend e o `.htaccess` da raiz e reinstale a versão anterior do plugin. Classificações, vínculos de imagem e registros continuam no banco. Restaure o banco do backup somente se necessário, considerando os dados gravados desde a atualização.

Os artefatos marcados como **homologação local** são para conferência antes do versionamento. O pacote definitivo é gerado pelo comando `pnpm release` após a aprovação e o merge.

Antes de publicar, confirme os contatos, os direitos dos materiais, a política de privacidade, SSL, PHP, REST e permalinks com o responsável. O diagnóstico de edição de usuários no WordPress está em standby.
