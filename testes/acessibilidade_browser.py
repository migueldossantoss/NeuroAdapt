"""Ensaio Chromium local, sem serviços externos. Após npm run build em web.
Requer Playwright e navegador previamente instalados. Não instala nada nem usa produção.
CHROMIUM_EXECUTABLE pode apontar para um Chromium local.
"""
import functools
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "web" / "dist"
HISTORIA = {"titulo": "História fictícia", "cenas": [
    {"narracao": "Primeiro passo.", "real": "Leia o livro.", "figs": []},
    {"narracao": "Segundo passo.", "real": "", "figs": []}
]}


class Local(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def json(self, value, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(value).encode())

    def do_GET(self):
        if self.path == "/api/eu":
            return self.json({"conta": None, "google": False})
        if self.path in ("/app", "/historia", "/privacidade"):
            self.path += ".html"
        super().do_GET()

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        if self.path == "/api/codigo":
            if body.get("codigo") == "AZUL-LIVRO-1234":
                return self.json(HISTORIA)
            return self.json({"erro": "Código fictício inválido."}, 404)
        return self.json({"erro": "Operação não simulada."}, 404)


def testar():
    assert ROOT.is_dir(), "Compile web/dist primeiro."
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Local, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            args = {"args": ["--no-sandbox"]}
            if os.getenv("CHROMIUM_EXECUTABLE"):
                args["executable_path"] = os.environ["CHROMIUM_EXECUTABLE"]
            browser = p.chromium.launch(**args)
            for largura in (320, 768, 1440):
                page = browser.new_page(viewport={"width": largura, "height": 900}, reduced_motion="reduce")
                # Fail closed: navegador não pode contactar Google, Groq ou ARASAAC.
                page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
                erros = []
                page.on("pageerror", lambda err: erros.append(str(err)))
                page.goto(origin + "/app#adaptar")
                page.locator("#texto").wait_for()
                page.keyboard.press("Tab")
                assert page.locator(".atalho").evaluate("(el)=>document.activeElement===el")
                page.keyboard.press("Enter")
                assert page.locator("#tela").evaluate("(el)=>document.activeElement===el")
                if largura < 992:
                    page.locator("#abrirMenu").click()
                page.locator("[data-p=tdah]").focus()
                page.keyboard.press("Enter")
                assert page.locator("[data-p=tdah]").get_attribute("aria-pressed") == "true"
                if largura < 992:
                    page.locator("#abrirMenu").click()
                page.locator("#aAc").click()
                page.locator("#xfs").select_option("2rem")
                page.locator("#xcalmo").check()
                page.locator("#janela .btn-close").click()
                page.wait_for_function("!document.querySelector('#janela').classList.contains('show')")
                assert page.evaluate("document.documentElement.hasAttribute('data-calmo')")
                assert page.evaluate("parseFloat(getComputedStyle(document.documentElement).fontSize)") >= 32
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), f"Overflow em {largura}px, 200%"
                page.goto(origin + "/historia#AZUL-LIVRO-1234")
                page.locator("#ver").click()
                assert page.locator(".cine").get_by_text("Cena 1 de 2").count() == 1
                page.keyboard.press("ArrowRight")
                assert page.locator(".cine").get_by_text("Cena 2 de 2").count() == 1
                page.keyboard.press("Escape")
                assert page.locator("#ver").evaluate("(el)=>document.activeElement===el")
                page.goto(origin + "/")
                page.locator("#codigo").fill("INVALIDO")
                page.locator("#fCodigo button").click()
                page.locator("#codigo[aria-invalid=true]").wait_for()
                assert not erros, erros
                print(f"Chromium {largura}px: roteiro concluído")
                page.close()
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    testar()
