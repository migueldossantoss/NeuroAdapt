import { $, e, anunciar } from './base.js';
import { S } from './estado.js';
import { aprendizado, FORMATOS } from './aprendizagem.js';
export function telaAprendizagem(t){
  const d=aprendizado.resumo();
  t.innerHTML=`<div class="v8-dashboard"><header class="v8-intro"><div><h1>Minha aprendizagem</h1><p class="suave">Escolha como prefere estudar. Você controla suas preferências.</p></div></header>
    <section class="painel"><h2>Memória desta sessão</h2><p>Opcional, somente nesta aba. Não guarda textos, nomes, diagnósticos nem envia avaliações ao servidor. A memória é apagada ao recarregar, fechar a aba, trocar o perfil ou selecionar um aluno.</p>
    ${S.aluno?'<p>Desmarque o perfil do aluno em Adaptar para usar a memória pessoal. Ela não acompanha alunos cadastrados.</p>':''}
    <div class="form-check form-switch"><input type="checkbox" class="form-check-input" id="memoria-ativa" ${d.ativo?'checked':''} ${S.aluno?'disabled':''}><label class="form-check-label" for="memoria-ativa">Ativar memória nesta sessão</label></div>
    <button type="button" class="btn btn-linha tw:mt-3" id="memoria-apagar" ${d.ativo?'':'disabled'}>Apagar memória e desativar</button></section>
    ${d.ativo?`<section class="painel"><h2>Formato preferido</h2><label for="memoria-formato" class="form-label">Abrir as próximas adaptações em</label><select class="form-select" id="memoria-formato"><option value="">Sem preferência automática</option>${Object.entries(FORMATOS).map(([v,n])=>`<option value="${v}" ${d.preferencia===v?'selected':''}>${e(n)}</option>`).join('')}</select>
    <p class="suave tw:mt-2">Ao usar IA generativa, somente a preferência de apresentação orienta a escrita na mesma chamada já existente. Você pode alterar o formato a qualquer momento.</p>
    ${d.sugestao?`<p><strong>Sugestão:</strong> ${e(FORMATOS[d.sugestao])}, com base nas suas avaliações desta sessão.</p><button class="btn btn-verde" id="memoria-sugestao">Usar formato sugerido</button>`:'<p>Avalie pelo menos dois resultados úteis de um mesmo formato para obter uma sugestão.</p>'}</section>
    <section class="painel"><h2>Seu feedback</h2><p>${d.ciclos} adaptações nesta sessão · ${d.total} avaliações recentes (até 20).</p><ul>${d.formatos.map(x=>`<li>${e(FORMATOS[x.vista])}: ${x.positivos} de ${x.total} avaliações úteis</li>`).join('')}</ul><p class="suave">São registros da sua preferência, não medida de capacidade ou desempenho escolar.</p></section>`:''}
    <button class="btn btn-verde" id="memoria-adaptar">Voltar para Adaptar</button></div>`;
  $('memoria-ativa').onchange=ev=>{aprendizado.ativar(ev.target.checked);telaAprendizagem(t);$('memoria-ativa').focus();anunciar('Memória '+(aprendizado.resumo().ativo?'ativada':'apagada'));};
  $('memoria-apagar').onclick=()=>{aprendizado.apagar();telaAprendizagem(t);$('memoria-ativa').focus();anunciar('Memória apagada.');};
  if($('memoria-formato'))$('memoria-formato').onchange=ev=>{aprendizado.escolher(ev.target.value);anunciar('Preferência atualizada.');};
  if($('memoria-sugestao'))$('memoria-sugestao').onclick=()=>{aprendizado.escolher(d.sugestao);$('memoria-formato').value=d.sugestao;anunciar('Sugestão aplicada às próximas adaptações.');};
  $('memoria-adaptar').onclick=()=>dispatchEvent(new CustomEvent('ir',{detail:'adaptar'}));
}
