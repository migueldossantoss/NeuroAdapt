"""Verificação real em Chromium local, respostas fictícias e bloqueio de rede externa."""
import functools
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "web" / "dist"
SENT = []
CAT = {"modelos":[{"id":"Modelo fictício","tipo":"texto","descricao":"Exemplo","estado":"local"}],
       "rag":{"versao":"teste","metodo":"lexical","documentos":[]},
       "dataset":{"versao":"teste","sha256":"abc","splits":{"train":1},"exemplos":{"train":[]}},
       "multiagente":{"versao":"multi-agent-1","agentes":[{"id":"core","nome":"Core","descricao":"Roteamento local"}]},
       "cenarios":[]}
class Local(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def json(self,v):
        self.send_response(200); self.send_header("Content-Type","application/json"); self.end_headers()
        self.wfile.write(json.dumps(v).encode())
    def do_GET(self):
        if self.path=="/api/eu": return self.json({"conta":{"nome":"Pessoa Fictícia","email":"pessoa@example.invalid","papel":"apoio"},"studio":True})
        if self.path in ("/api/perfis","/api/studio/experimentos"): return self.json([])
        if self.path=="/api/studio/resumo": return self.json(CAT)
        if self.path=="/app": self.path="/app.html"
        super().do_GET()
    def do_POST(self):
        payload=json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if self.path=="/api/adaptar":
            return self.json({"titulo":"Livros","frases":["Traga 12 livros."],"resumo":"Traga 12 livros.","oque":"Traga 12 livros.","passos":["Traga 12 livros."],"quando":"Sem data.","cons":"Sem consequência.","acoes":True,"outras":[],"motor":"regras","original":payload["texto"],"g0":60,"g1":80,"falta":[],"totalMarcadores":1,"preservado":100,"expr":[],"glosas":["TRAGA LIVROS"],"diff":[]})
        if self.path=="/api/imagens":
            return self.json({"cenas":[],"falhou":False})
        assert self.path=="/api/conversar", self.path
        SENT.append(payload)
        self.json({"texto":"Resposta fictícia segura.","agentes":{"passos":[{"id":"core","estado":"roteado"}]}})

def run():
    server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Local,directory=ROOT))
    Thread(target=server.serve_forever,daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            args={"args":["--no-sandbox"]}
            if os.getenv("CHROMIUM_EXECUTABLE"): args["executable_path"]=os.environ["CHROMIUM_EXECUTABLE"]
            browser=p.chromium.launch(**args)
            for width in (320,768,1440):
                page=browser.new_page(viewport={"width":width,"height":900},reduced_motion="reduce")
                errors=[]
                page.on("pageerror",lambda err:errors.append(str(err)))
                page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
                page.on("dialog",lambda d:d.accept())
                def nav(k):
                    if width<992:
                        page.locator("#abrirMenu").click()
                        page.locator("#menu.show").wait_for()
                    page.locator(f"[data-a={k}]").click()
                    if width<992: page.locator("#menu.show").wait_for(state="hidden")
                page.goto(origin+"/app")
                page.get_by_role("heading",name="Olá, Pessoa").wait_for()
                assert page.locator("[data-a=inicio]").get_attribute("aria-current")=="page"
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "dashboard overflow"
                if width==1440 and os.getenv("V8_SCREENSHOTS"): page.screenshot(path="/tmp/v8-dashboard.png")
                # profile, preferences and privacy ordering
                if width<992: page.locator("#abrirMenu").click()
                page.locator("#aConta").click()
                page.get_by_role("heading",name="Minha conta").wait_for()
                assert page.locator(".v8-profile-avatar").inner_text()=="PF"
                page.locator("#kAcess").click()
                page.locator("#xcalmo").check()
                page.locator("#xfs").select_option("2rem")
                page.locator("#janela .btn-close").click()
                page.locator("#janela.show").wait_for(state="hidden")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), page.evaluate("""() => ({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('body *')].map(e=>[e.tagName,e.id,e.className?.baseVal??e.className,e.getBoundingClientRect().right]).filter(e=>e[3]>innerWidth+1).slice(0,12)})""")
                # reset text scaling for the rest of the functional flow
                if width<992: page.locator("#abrirMenu").click()
                page.locator("#aAc").click()
                page.locator("#xreset").click()
                page.locator("#janela .btn-close").click()
                page.locator("#janela.show").wait_for(state="hidden")
                page.locator(".v8-hero [data-destino=adaptar]").click()
                page.locator("#texto").fill("Primeiro texto fictício.")
                nav("conversar")
                page.locator("#msg").fill("Primeira pergunta")
                page.locator("#bMsg").click()
                page.get_by_text("Resposta fictícia segura.",exact=True).wait_for()
                page.get_by_text("Agentes envolvidos",exact=True).click()
                page.get_by_text("Core: Tarefa selecionada",exact=True).wait_for()
                assert SENT[-1]["revisaoPrivacidade"] is True
                assert SENT[-1]["texto"]=="Primeiro texto fictício."
                if width==1440 and os.getenv("V8_SCREENSHOTS"): page.screenshot(path="/tmp/v8-chat.png")
                page.locator("#chatFonte").click()
                page.locator("#texto").fill("Segundo texto fictício.")
                nav("conversar")
                assert page.get_by_text("Primeira pergunta",exact=True).count()==0
                page.locator("#msg").fill("Segunda pergunta")
                page.locator("#bMsg").click()
                page.get_by_text("Resposta fictícia segura.",exact=True).wait_for()
                assert len(SENT[-1]["falas"])==1
                page.locator("#chatNovo").click()
                assert page.get_by_text("Segunda pergunta",exact=True).count()==0
                nav("aprendizagem")
                page.get_by_role("heading",name="Minha aprendizagem").wait_for()
                assert not page.locator("#memoria-ativa").is_checked()
                page.locator("#memoria-ativa").check()
                page.locator("#memoria-formato").select_option("uma")
                page.locator("#memoria-adaptar").click()
                for _ in range(2):
                    page.locator("#bAdaptar").click()
                    page.locator("#bAdaptar:not([disabled])").wait_for()
                    page.get_by_role("heading",name="Texto adaptado").wait_for()
                    page.locator("[data-feedback=sim]").wait_for()
                    assert page.locator("[data-v=uma]").get_attribute("aria-pressed")=="true"
                    page.locator("[data-feedback=sim]").click()
                    assert page.locator("[data-feedback=sim]").get_attribute("aria-pressed")=="true"
                nav("aprendizagem")
                page.get_by_role("button",name="Usar formato sugerido").wait_for()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "learning overflow"
                page.locator("#memoria-apagar").click()
                assert not page.locator("#memoria-ativa").is_checked()
                nav("studio")
                page.get_by_role("heading",name="Visão geral").wait_for()
                if width==1440 and os.getenv("V8_SCREENSHOTS"): page.screenshot(path="/tmp/v8-studio.png")
                page.locator(".studio-workflows [data-ir=agentes]").click()
                page.get_by_role("heading",name="Agent Studio").wait_for()
                page.get_by_role("heading",name="Core",exact=True).wait_for()
                page.get_by_role("button",name="Testar fluxo com dados fictícios").click()
                assert page.locator("#studio-tipo").input_value()=="seguranca"
                page.locator(".studio-nav [data-modulo=dataset]").click()
                page.get_by_role("heading",name="Dataset Studio").wait_for()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "studio overflow"
                assert not errors, errors
                page.close()
                print(f"V8 Chromium {width}px: painel, perfil, conversa e Studio aprovados")
            browser.close()
    finally: server.shutdown()

if __name__=="__main__": run()
