"""Redução de identificadores; não substitui revisão humana antes do envio."""
import re

PADROES = (
    r'https?://\S+|www\.\S+',
    r'\b[^\s@]+@[^\s@]+\.[^\s@]+',
    r'\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b',
    r'\b(?:\+?55[ .-]?)?\(?\d{2}\)?[ .-]?\d{4,5}[- .]?\d{4}\b',
    r'(?i:\b(?:nome|alun[oa]|paciente|responsável|professor[a]?)\s*[:=]\s*[^\n,;.!?]+)',
    r'(?i:\b(?:cpf|rg|matrícula|cep|número do documento)\s*[:=]?\s*[\w.-]+)',
    r'(?i:\b(?:rua|avenida|travessa|alameda)\s+[^\n,;.!?]+)',
)
# Lista fechada de palavras iniciais comuns; nomes em maiúsculas são substituídos
# conservadoramente. Nomes escritos em minúsculas e contexto podem escapar.
COMUNS = {'a','o','as','os','um','uma','sua','seu','traga','leve','chegue','envie',
          'não','sim','quando','como','hoje','amanhã','esta','este','você','olá',
          'segunda','terça','quarta','quinta','sexta','sábado','domingo'}

def reduzir_identificadores(texto):
    for p in PADROES:
        texto = re.sub(p, '[DADO REMOVIDO]', texto)
    return re.sub(r'\b[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ]+(?:\s+[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ]+)*\b',
                  lambda m: m[0] if m[0].casefold() in COMUNS else '[NOME REMOVIDO]', texto)
