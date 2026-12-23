// Memória voluntária e limitada à aba. Não armazena texto, perfil, conta ou identificadores.
export const FORMATOS=Object.freeze({adaptado:'Texto adaptado',uma:'Um passo por vez',ouvir:'Ouvir e ler'});
const valido=v=>Object.hasOwn(FORMATOS,v);
export function criarAprendizagem(){
  let ativo=false, preferencia='', ciclos=0, votos=[], geracao=0;
  function apagar(){geracao++;ativo=false;preferencia='';ciclos=0;votos=[];}
  return {
    ativar(v){if(v===true){if(!ativo)geracao++;ativo=true;}else apagar();},
    apagar,
    ticket(){return ativo?geracao:null;},
    nova(ticket){if(ativo&&ticket===geracao){ciclos++;return true;}return false;},
    escolher(v){if(ativo && (v===''||valido(v)))preferencia=v;},
    avaliar(v,ajudou){
      if(!ativo||!ciclos||!valido(v)||typeof ajudou!=='boolean')return false;
      votos=votos.filter(x=>!(x.ciclo===ciclos&&x.vista===v));
      votos.push({ciclo:ciclos,vista:v,ajudou});votos=votos.slice(-20);return true;
    },
    atual(v){return votos.find(x=>x.ciclo===ciclos&&x.vista===v)?.ajudou;},
    resumo(){
      const formatos=Object.keys(FORMATOS).map(vista=>{
        const a=votos.filter(x=>x.vista===vista);return {vista,total:a.length,positivos:a.filter(x=>x.ajudou).length};
      });
      const positivos=formatos.filter(x=>x.positivos>=2&&x.positivos>x.total/2).sort((a,b)=>(b.positivos/b.total-a.positivos/a.total)||(b.positivos-a.positivos));
      const a=positivos[0], b=positivos[1];
      const sugestao=a&&(!b||a.positivos/a.total>b.positivos/b.total||a.positivos>b.positivos)?a.vista:'';
      return {ativo,preferencia,ciclos,total:votos.length,formatos,sugestao};
    }
  };
}
export const aprendizado=criarAprendizagem();
