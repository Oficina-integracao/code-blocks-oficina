# Auditoria de qualidade — T045 (primeira rodada)

**Data:** 07/11/2026 | **Base:** `623bb7c` (`main`) | **Refs:** #45

**Situação: T045 aberta.** Esta rodada mede a versão disponível. Autenticação, persistência e administração (T025–T040) ainda não existem na `main`, portanto a conformidade final só pode ser atestada depois da integração delas.

## Resumo

| Item do DoD                | Situação             | Evidência                                                                                                               |
| -------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Lint                       | Passa                | `npm run lint`: sem erros ou avisos                                                                                     |
| TypeScript estrito         | Passa                | `npm run typecheck` sem erros; `strict: true`; nenhum `any` em `src/`                                                   |
| Testes                     | Passam               | 160 testes em 15 arquivos                                                                                               |
| Build                      | Passa                | `npm run build`                                                                                                         |
| CI da `main`               | Passa                | [Execução 38947070109](https://github.com/Oficina-integracao/code-blocks-oficina/actions/runs/38947070109) em `623bb7c` |
| Debug, `TODO` e secrets    | Nada encontrado      | Busca em `src/` e por padrões conhecidos nos arquivos versionados                                                       |
| Cobertura não regride      | **Não atende**       | A CI gera o relatório, mas não bloqueia queda de cobertura                                                              |
| Limite de funções          | **Decisão pendente** | 19 de 160 funções acima de ~20 linhas                                                                                   |
| Limite por arquivo         | **Decisão pendente** | 1 arquivo acima de ~150 linhas                                                                                          |
| PR revisado                | **Não atende**       | 1 de 12 PRs com aprovação registrada                                                                                    |
| Testes de integração e E2E | **Pendente**         | Nenhum arquivo em `tests/integration` ou `tests/e2e`                                                                    |
| Segurança e RLS            | **Não comprovado**   | Nenhum teste exercita as políticas                                                                                      |

## Cobertura

Medida apenas sobre `src/`, sem alterar a configuração do projeto:

```powershell
npx.cmd vitest run --coverage --coverage.include='src/**'
```

| Instruções | Branches | Funções | Linhas |
| ---------: | -------: | ------: | -----: |
|     83,06% |   87,22% |  89,68% | 83,06% |

- Estes valores são a primeira referência comparável; o relatório padrão inclui testes e configuração.
- Sem cobertura: componentes de `src/components/ui/`, `src/lib/supabase/` e `src/middleware.ts`, além de `layout.tsx`, `footer.tsx` e `blockly-workspace.tsx`.
- Cobertura unitária não comprova arraste real de blocos nem atualização do código em menos de 1 segundo; isso cabe à T044.

## Limites da Constituição

Contagem com a API AST do TypeScript em 42 arquivos de `src/`, em linhas físicas, incluindo JSX, comentários e linhas vazias. Funções aninhadas também são contadas.

| Artefato              | Limite indicativo | Resultado                                                |
| --------------------- | ----------------- | -------------------------------------------------------- |
| Componente React      | ~100 linhas       | 22 arquivos; maior com 84; nenhum acima                  |
| Route Handler         | ~60 linhas        | Nenhum implementado                                      |
| Service / caso de uso | ~150 linhas       | Sem camada de serviço; ver `arduino-generator.ts` abaixo |
| Função                | ~20 linhas        | 19 acima                                                 |

**Arquivo acima do limite:** `src/core/generator/arduino-generator.ts` tem 161 linhas físicas. O lint não o acusa porque a regra `max-lines` ignora linhas vazias e comentários.

**Funções sem JSX, candidatas naturais a extração:**

| Arquivo                                       | Função                   | Linhas |
| --------------------------------------------- | ------------------------ | -----: |
| `src/lib/supabase/middleware.ts`              | `updateSession`          |     44 |
| `src/core/generator/blocks/variables.ts`      | `registerVariableBlocks` |     43 |
| `src/core/generator/blocks/variables.ts`      | `defineVariableBlocks`   |     36 |
| `src/lib/supabase/server.ts`                  | `createClient`           |     36 |
| `src/components/workspace/blockly-canvas.tsx` | callback de `useEffect`  |     34 |

**Componentes em que a contagem vem principalmente do JSX:**

| Arquivo                                               | Função                   | Linhas |
| ----------------------------------------------------- | ------------------------ | -----: |
| `src/components/workspace/code-viewer.tsx`            | `CodeViewer`             |     78 |
| `src/components/layout/header.tsx`                    | `Header`                 |     70 |
| `src/components/ui/modal.tsx`                         | `Modal`                  |     59 |
| `src/components/workspace/blockly-canvas.tsx`         | `BlocklyCanvas`          |     49 |
| `src/components/workspace/workspace-mascot.tsx`       | `WorkspaceMascot`        |     48 |
| `src/components/ui/button.tsx`                        | callback de `forwardRef` |     45 |
| `src/components/workspace/workspace-editor.tsx`       | `WorkspaceEditor`        |     44 |
| `src/components/workspace/workspace-intro.tsx`        | `WorkspaceIntro`         |     44 |
| `src/components/workspace/workspace-canvas-panel.tsx` | `WorkspaceCanvasPanel`   |     43 |
| `src/components/home/algorithm-preview.tsx`           | `AlgorithmPreview`       |     42 |
| `src/components/home/learning-path.tsx`               | `LearningPath`           |     38 |
| `src/components/home/hero.tsx`                        | `Hero`                   |     36 |
| `src/components/home/about-project.tsx`               | `AboutProject`           |     31 |
| `src/components/ui/input.tsx`                         | callback de `forwardRef` |     26 |

Os limites são indicativos: a Constituição pede que os excessos sejam explicados e que a decisão de refatorar seja humana. Nada foi refatorado nesta auditoria.

## Arquitetura

- `src/components/` não importa Supabase nem faz chamadas `fetch`.
- `src/core/` não importa React, Next.js, Supabase nem `src/lib/`.
- `src/core/domain/entities/generator.ts` importa tipos do Blockly (`import type`). Sem efeito em execução, mas o domínio deveria ter zero dependência de bibliotecas externas: decidir se a interface fica em `src/core/generator/`.

## Lacunas de processo

- **Cobertura:** não há limite mínimo nem comparação com a base. O princípio II exige que queda de cobertura impeça o merge.
- **Revisão:** somente o PR #50 tem aprovação registrada. Os PRs #46 e #56–#58 foram integrados pelos próprios autores, e a `main` não tem proteção de branch nem rulesets.
- **Lint:** não há regra que proíba `any`; o resultado atual vem da busca e do `strict`, sem bloqueio específico para `any` explícito.
- **RLS:** os testes pgTAP cobrem apenas o seed e não rodam na CI. As políticas de `profiles` e `projects` precisam ser testadas com usuários distintos antes de serem consideradas conformes.

## Decisões necessárias da equipe

1. Refatorar as funções acima do limite ou registrar exceções, começando pelas sem JSX.
2. Como bloquear queda de cobertura na CI e a partir de qual referência.
3. Ativar proteção da `main`, exigindo revisão e CI verde.
4. Como tratar os PRs já integrados sem aprovação registrada.

## Para concluir a T045

1. Integrar T025–T040 e concluir a T044.
2. Repetir todas as verificações desta auditoria na versão final.
3. Registrar as decisões acima e confirmar os testes de RLS.
4. Só então fechar a #45.
