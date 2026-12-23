"""Testes do fluxo multiagente sem rede nem credenciais."""
import unittest
from unittest.mock import patch
# Importação somente após a coleta, para não antecipar a inicialização
# da configuração fictícia dos testes de API.
def setUpModule():
    global agentes, n, studio
    import agentes
    import nucleo as n
    import studio


class MultiAgentes(unittest.TestCase):
    def test_rotas_e_contexto(self):
        for perfil in agentes.ESPECIALISTAS:
            for tarefa in agentes.TAREFAS:
                with self.subTest(perfil=perfil, tarefa=tarefa):
                    p = agentes.planejar(tarefa, perfil, 'Leve livros. teste@example.invalid', True)
                    self.assertNotIn('teste@example.invalid', p.texto)
                    self.assertNotIn(p.texto, p.contexto())
                    self.assertIn(agentes.ESPECIALISTAS[perfil][1], p.contexto())
                    self.assertEqual(len(p.documentos), 3)
                    self.assertEqual('Story:' in p.contexto(), tarefa == 'historia')
                    for f in p.fontes():
                        self.assertIn(f"[{f['id']}] {f['regra']}", p.contexto())
                    self.assertNotIn('teste@example.invalid', str(p.trilha('nuvem')))

    def test_offline_sem_rede_e_sem_rag(self):
        with patch.object(n, 'pedir', side_effect=AssertionError('rede')), patch.object(agentes.rag, 'recuperar', side_effect=AssertionError('RAG')):
            p = agentes.planejar('adaptar', 'tea', 'Traga 12 livros.')
            r = n.completar(n.adaptar_regras(p.texto), p.texto)
            self.assertEqual(agentes.revisar_adaptacao(p,r), ([], []))
            self.assertEqual(p.fontes(), [])

    def test_guardian_identifica_divergencia(self):
        p = agentes.planejar('adaptar', 'tea', 'Traga 12 livros.', True)
        r = n.completar(n.adaptar_regras('Traga 99 livros.'), 'Traga 99 livros.')
        falta, demais = agentes.revisar_adaptacao(p,r)
        self.assertEqual((falta,demais), (['12'], ['99']))
        self.assertEqual(p.trilha('local',falta,demais)['passos'][-1]['estado'], 'marcadores-divergentes')

    def test_rejeita_rota_desconhecida(self):
        for tarefa, perfil in [('shell','tea'),('adaptar','admin')]:
            with self.assertRaises(ValueError):
                agentes.planejar(tarefa,perfil,'teste')

    def test_studio_18_combinacoes_sem_provedor(self):
        with patch.object(n,'pedir',side_effect=AssertionError('rede')), patch.object(n,'baixar',side_effect=AssertionError('rede')):
            for perfil in studio.PERFIS:
                for cenario in studio.CENARIOS:
                    with self.subTest(perfil=perfil, cenario=cenario):
                        r = studio.executar('seguranca',cenario,perfil)
                        self.assertTrue(all(x['ok'] for x in r['checks']), r)


if __name__ == '__main__':
    unittest.main()
