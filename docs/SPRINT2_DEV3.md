# Sprint 2 — Dev 3 (Tgardelli)

## Entrega

- **#32:** cards com nome, data de atualização e link do projeto; modal para salvar com nome validado, estado de envio e recuperação de erros.
- **#33:** `/projects`, com sessão verificada no servidor, busca por nome, ordenação por atualização ou nome, criação pelo Workspace e exclusão com confirmação.
- **#34:** barra de ferramentas em `/workspace` e abertura em `/workspace/[id]`; criar, atualizar e renomear projetos, serializando o Workspace completo do Blockly e gerando novamente o código Arduino no momento do envio.

As alterações feitas enquanto um salvamento aguarda resposta permanecem no canvas e continuam marcadas como não salvas. Falhas de restauração bloqueiam o salvamento para preservar o projeto existente. Uma sessão expirada oferece login em outra aba, preservando o canvas atual. Os diálogos mantêm o foco por teclado e impedem envios duplicados.

## Contratos e dependências da equipe

A interface consome o contrato existente em `specs/001-code-blocks-arduino/contracts/projects.contract.md`, sem acesso direto à tabela de projetos:

| Operação          | Endpoint                   | Resposta necessária                                     |
| ----------------- | -------------------------- | ------------------------------------------------------- |
| Listar            | `GET /api/projects`        | `{ projects: [{ id, title, created_at, updated_at }] }` |
| Carregar          | `GET /api/projects/:id`    | Metadados, `workspace_state` e `generated_code`         |
| Criar             | `POST /api/projects`       | `{ id, title, created_at }`                             |
| Salvar / renomear | `PUT /api/projects/:id`    | `{ id, updated_at }`                                    |
| Excluir           | `DELETE /api/projects/:id` | `{ success: true }`                                     |

Entradas e respostas são validadas. Cookies permanecem na mesma origem; a interface não envia `owner_id`. A autenticação das novas páginas usa `auth.getUser()` no servidor. A API deverá verificar propriedade e autenticação, mantendo o isolamento via RLS já previsto no projeto.

**Dependências ainda ausentes na `main` de base `623bb7c`:**

- **Dev 1 — #25 e #29:** login Google, callback e sessão. O destino esperado pela interface é `/login?next=<rota interna>`; o login/callback precisa preservar e validar esse retorno.
- **Dev 2 — #26, #27, #28, #30 e #31:** repositório e APIs de projetos com controle de propriedade e RLS.

Até essas entregas serem integradas, a chamada real de salvamento retorna erro de serviço indisponível e o acesso sem sessão redireciona para a tela de login ainda pendente. O PR do Dev 3 fica em rascunho para integração; isso não comprova a persistência real no Supabase.

## Validação reproduzível

```powershell
npm run lint
npm run typecheck
npm run test:coverage
npm run build
```

O build precisa das variáveis públicas do Supabase conforme `.env.example`. A validação de compilação pode usar valores fictícios, como o CI; isso não valida autenticação nem acesso ao banco.

Os testes de componentes usam respostas HTTP simuladas; os testes de serialização/restauração usam Workspaces reais do Blockly. Cobrem sessão verificada no servidor, listagem e filtros, confirmação e falhas de exclusão, contratos REST, renomeação, restauração exata de IDs/conexões/variáveis, recuperação de erros e alterações durante um salvamento.

Resultado local: **210 testes aprovados**, sendo **50 novos**, além de lint, TypeScript e build de produção aprovados. A comparação com os 160 testes da `main` de base foi executada em cópia temporária isolada. Considerando somente os arquivos de `src/`, a cobertura de linhas aumentou de **83,06% para 93,23%**. O relatório geral do Vitest também inclui testes e configurações; seu percentual não é usado nessa comparação de código da aplicação.

Conferência visual local: modal no Workspace em desktop e tela de 390 px, validação de nome, manutenção do formulário quando a API não está disponível e redirecionamento de `/projects` sem sessão. O painel autenticado com dados reais e a persistência em nuvem exigem as dependências acima.

## Integração final antes do merge

1. Integrar login e APIs dos responsáveis e atualizar esta branch com a `main`.
2. Entrar com Google e abrir `/projects` sem acesso a projetos de outros alunos.
3. Criar blocos em `/workspace`, salvar e conferir a URL `/workspace/<id>`.
4. Recarregar essa URL e comparar blocos, conexões, variáveis e código gerado.
5. Renomear, salvar alterações e conferir a data no painel.
6. Confirmar e cancelar exclusões; validar sessão expirada e tentativas de acessar outro proprietário.
7. Executar os checks, revisar o PR e integrar à `main` somente por pull request.
