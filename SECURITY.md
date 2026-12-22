# Segurança

Achou uma falha? Não abra uma issue pública. Use **Security > Report a vulnerability** neste repositório.

## O que já existe

- **Dados cifrados:** nome, e-mail, perfis, histórias e sinais ficam no banco com AES-256-GCM. A chave fica fora do banco.
- **Login:** Google com PKCE, `state` e `nonce`. Sessão de 12 horas em cookie HttpOnly; o banco guarda só o resumo dela.
- **Cada um vê só o seu:** toda consulta confere o dono, e há testes para isso.
- **Navegador:** política de conteúdo restrita, sem scripts de fora, e proteção contra pedidos de outros sites.
- **Limites** de uso para a IA, os códigos e o site.
- **Correções:** o Dependabot propõe atualizações toda semana, e os testes procuram falhas conhecidas nas dependências.

## O que falta antes de usar com alunos reais

- Avaliação da LGPD e do ECA Digital pela escola ou secretaria.
- Teste de invasão feito por outra pessoa.
- Backup do banco e plano pago de hospedagem.
