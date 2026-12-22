# Fase 4 — Quality Assurance & Accessibility

Base: 29587b1013a0df217ea2df151831cb21f4a4172b. Branch independente.
Objetivo: aproximar fluxos de WCAG 2.2 AA. Não é certificação de conformidade.
Referência: https://www.w3.org/TR/WCAG22/ e https://www.w3.org/WAI/WCAG22/Understanding/reflow.html

| ID | Entrega | Referência WCAG (amostra) |
|---|---|---|
| A11Y-01 | Atalho para conteúdo, região principal focável, navegação identificada, foco após mudança de área | 2.4.1, 2.4.3 |
| A11Y-02 | Estado de seleção de grupos de botões, preservação de foco e seleção em renderizações, retorno do modal | 2.1.1, 4.1.2 |
| A11Y-03 | Cinema manual por padrão, reprodução somente explícita, Escape, setas, foco contido e fundo inerte | 2.1.1, 2.1.2, 2.2.2 |
| A11Y-04 | Escala de texto até 200%, espaços entre linhas, letras e palavras; preferências validadas; modo sensorial tranquilo e contraste | 1.4.3, 1.4.4, 1.4.10, 1.4.11, 1.4.12 |
| A11Y-05 | Avisos persistentes em região live, identificação do erro ao digitar código, status de carregamento, identificação de falantes | 3.3.1, 4.1.3 |
| A11Y-06 | Reflow CSS, navegação não sticky, controles flexíveis, ajustes para 320 px e fontes maiores; ensaio visual pendente | 1.4.10, 2.4.11 |
| A11Y-07 | Validação de estrutura e preservação de marcadores de datas/números para seis perfis; indicador explícito de ausência de dados numéricos | QA pedagógica (não critério WCAG) |

Os botões de vistas e modos funcionam como grupos de botões pressionáveis; não anunciam um tablist ARIA incompleto. O modo tranquilo desativa animações/transições e reduz cores dos destaques. Os ajustes de leitura são locais e não contêm dados pedagógicos pessoais. Os testes de contraste calculam sete pares de cores definidos, não todos os estados renderizados.
O indicador de preservação é uma heurística de datas e números, não um verificador de sentido, fatos completos ou qualidade pedagógica. Regras locais ainda são o mesmo motor para os seis perfis; a apresentação é diferente. Revisão humana permanece necessária.

## Ensaios executados

- Node: 30 testes aprovados (6 novos de acessibilidade com DOM simulado; inclui regressões de câmera e PostgreSQL local fictício).
- Python: 15 testes aprovados (2 novos, um exercita os seis perfis).
- Build web aprovado, git diff --check.
- Script de Chromium local escrito e verificado sintaticamente: testes/acessibilidade_browser.py. Tentativa de iniciar Chromium do ambiente falhou por ausência do binário principal. Não há resultado de viewport real, leitor de tela, reconhecimento real de Libras, axe-core, contraste renderizado ou zoom real. Ensaio sintético de câmera não mede precisão do modelo.
- Nenhum teste fez requisições externas reais. Nenhuma alteração em produção.

## Antes da homologação

Executar com navegador previamente instalado, sem custos:
```bash
(cd web && npm run build)
CHROMIUM_EXECUTABLE=/caminho/para/chromium python3 testes/acessibilidade_browser.py
(cd servidor && TEST_DATABASE_URL=postgresql://postgres:teste@127.0.0.1:5432/neuroadapt_test npm test)
(cd ia && pytest -q)
```
A suíte Node apaga esquema public; utilizar exclusivamente instância descartável. Validar NVDA/VoiceOver/TalkBack, navegação por teclado e leitor de tela, zoom/reflow, contraste incluindo estados, leitura e navegação por usuários reais autorizados com dados fictícios. Avaliar Libras com intérprete e educadores, sem armazenar imagem ou dados biométricos. Não declarar conformidade AA até concluir auditoria completa de páginas e fluxos.
