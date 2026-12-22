# NeuroAdapt

Adapta textos em português (editais, avisos, consultas, comunicados) para seis perfis: TEA, TDAH, dislexia, Libras, leitor de tela e deficiência intelectual. Feito em Python com [NiceGUI](https://nicegui.io).

![Tela da história com hiperfoco](docs/tela-historia.png)

## Como abrir

```bash
python3 neuroadapt.py
```

Na primeira vez, o programa instala a NiceGUI em `~/.neuroadapt/venv` e depois abre em <http://localhost:10001>. Se essa porta estiver ocupada, ele usa a próxima livre e mostra o endereço no terminal. No Ubuntu, pode ser preciso rodar antes `sudo apt install python3-venv`.

## Perfil TEA

- **Verbal ou não verbal:** perguntas para conversar, ou botões com figuras que falam ao toque.
- **Sabe ler:** resumo literal e passo a passo.
- **Não sabe ler:** a família escreve o hiperfoco, e o texto vira uma história em páginas, com figuras e voz.

## IA (opcional)

Clique no botão do cérebro.

- **Groq:** gratuito, com limite diário. A chave é colada na janela do programa.
- **Ollama:** roda no próprio computador.

Sem IA, o programa usa regras prontas. Com IA, as datas, os horários e os valores da história são comparados com o texto original.

## Privacidade

- Os dados e a chave ficam em `~/.neuroadapt/dados.json`, fora deste repositório.
- Com o Groq, o texto colado e o hiperfoco são enviados pela internet. O conteúdo do campo Nome não é.
- O programa atende uma pessoa por vez, só em `localhost`. Não publique na internet sem separar os dados por usuário.

## Limites

- A Câmera Libras não traduz sinais, e a glosa é aproximada.
- As histórias devem ser lidas por um adulto antes de serem mostradas.
- Não é um dispositivo médico e ainda não foi validado com usuários.

## Testes

```bash
pip install -r requirements.txt
python -m unittest discover -s testes
```

## Créditos

Ícones: [Lucide](https://lucide.dev), com a licença em `docs/LICENCA-ICONES-LUCIDE.txt`.
