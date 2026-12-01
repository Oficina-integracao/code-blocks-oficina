# Auditoria de qualidade — T045 (segunda rodada)

**Data:** 30/11/2026 | **Base:** `e33dee3` (`main`) | **Refs:** #45
**Rodada anterior:** 07/11/2026, base `623bb7c`

## Resumo

| Verificação                 | 1ª rodada          | 2ª rodada          | Evidência                                                                                                               |
| --------------------------- | ------------------ | ------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Lint                        | Passa              | Passa              | `npm run lint`: sem erros ou avisos                                                                                     |
| TypeScript estrito          | Passa              | Passa              | `npm run typecheck` sem erros; `strict: true`; nenhum `any` em `src/`                                                   |
| Testes                      | 160 em 15 arquivos | 280 em 33 arquivos | `npm run test`: todos passam                                                                                            |
| Build                       | Passa              | Passa              | `npm run build`                                                                                                         |
| CI da `main`                | Passa              | Passa              | [Execução 46549134301](https://github.com/Oficina-integracao/code-blocks-oficina/actions/runs/46549134301) em `e33dee3` |
| Debug, `TODO` e secrets     | Nada encontrado    | Nada encontrado    | Busca em `src/` e por padrões de chaves nos arquivos versionados                                                        |
| Componentes ≤ ~100 linhas   | Atende             | Atende             | 38 arquivos; maior com 84                                                                                               |
| Route Handlers ≤ ~60 linhas | Sem rotas          | Atende             | 2 rotas, com 41 e 18 linhas                                                                                             |

## Cobertura

Medida apenas sobre `src/`, sem alterar a configuração do projeto:

```powershell
npx.cmd vitest run --coverage --coverage.include='src/**'
```

|               | Instruções |   Branches |    Funções |     Linhas |
| ------------- | ---------: | ---------: | ---------: | ---------: |
| 1ª rodada     |     83,06% |     87,22% |     89,68% |     83,06% |
| **2ª rodada** | **95,15%** | **91,37%** | **96,10%** | **95,15%** |

No Git Bash a ferramenta conta alguns arquivos duas vezes (`c:\` e `C:\`) e mostra um
total menor; use o PowerShell para comparar com estes números.

## Arquitetura

- `src/components/` não importa Supabase nem faz chamadas `fetch`; o acesso passa por
  `src/lib/`.
- `src/core/` não importa React, Next.js, Supabase nem `src/lib/`.
