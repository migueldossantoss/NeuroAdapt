"""Testes das regras de texto e da história. Rode com:  python -m unittest discover -s testes"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import neuroadapt as na


class Regras(unittest.TestCase):
    def test_exemplo_da_tela(self):
        r = na.completar(na.adaptar_regras(na.EXEMPLO), na.EXEMPLO)
        self.assertEqual((r['g0'], r['g1'], r['preservado']), (65, 65, 100))

    def test_historia_guarda_todos_os_fatos(self):
        for texto in [na.EXEMPLO, *na.MODELOS.values()]:
            r = na.completar(na.adaptar_regras(texto), texto)
            for foco, personagem in (('Capitão América', True), ('dinossauros', False)):
                with self.subTest(texto=texto[:30], foco=foco):
                    h = na.historia_regras(r, foco, personagem, 'Léo')
                    self.assertEqual(na.faltando(texto, ' '.join(h['paginas'])), [])

    def test_conferir_acha_data_errada(self):
        falta, demais = na.conferir('A prova é em 20/01/2027.', ['A prova é em 21/01/2027.'])
        self.assertEqual((falta, demais), (['20/01/2027'], ['21/01/2027']))


if __name__ == '__main__':
    unittest.main()
