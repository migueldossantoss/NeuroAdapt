# NeuroAdapt 8.0 — experiência de uso
## Revisão da base
Base fullstack: 440def5d4a97e6149d9fbc959823f6feb3ec67b0.
O menu já era responsivo; o perfil e Privacidade já estavam fixos. O Studio já
continha catálogo, RAG, dataset fictício, plano LoRA e experimentos sintéticos.
Faltavam um início dedicado, uma central de conta estruturada e um fluxo de
conversa com estado isolado por texto/perfil.

## Implementação
- Início com atalhos e números de sessão reais, sem persistir texto ou tarefas.
- Menu à esquerda mantém os seis perfis, autorização de adulto, Studio reservado
  ao proprietário autorizado, tema, acessibilidade, Privacidade e conta.
- Central de conta com avatar Google ou iniciais, preferências, exportação e
  exclusão existentes.
- Conversa com contexto explícito, contador, perguntas sugeridas, narração,
  nova conversa e proteção contra duplicação enquanto aguarda. Mudança de texto
  ou perfil descarta o histórico anterior. Confirmação de privacidade mantida.
- Studio com atalhos navegáveis aos módulos existentes, sem prometer treino real
  nem habilitar geração de imagens paga.

## Escopo e testes
Nenhuma modificação no servidor, banco, OAuth, cota de IA, dependências ou
infraestrutura. Testes usam dados fictícios e serviços simulados.
- `cd web && npm run build`
- `cd servidor && TEST_DATABASE_URL=postgresql://localhost/... npm test`
  (banco descartável; o teste apaga o schema public).
- `python testes/v8_browser.py` após build, com Playwright e Chromium presentes;
  usa HTTP local e bloqueia todas as origens externas.
- `python testes/acessibilidade_browser.py` mantém o ensaio de reflow e cinema.
