// Categorias que já vêm prontas. O servidor (nucleo/muse_acoes.php) lê este mesmo arquivo:
// mantenha o conteúdo entre as marcas como JSON válido.
const CATEGORIAS = /*json*/[
  {"id":"mercado","nome":"Mercado","tipo":"out","icone":"mercado","pistas":"mercado,supermercado,feira,hortifruti,açougue,padaria,atacadão,assaí,carrefour,sacolão,compras"},
  {"id":"comida","nome":"Comer fora","tipo":"out","icone":"comida","pistas":"restaurante,almoço,jantar,lanche,pizza,ifood,hambúrguer,bar,café,delivery,sorvete,rappi"},
  {"id":"moradia","nome":"Casa","tipo":"out","icone":"casa","pistas":"aluguel,condomínio,iptu,financiamento da casa,reforma,móveis,diarista,faxina"},
  {"id":"contas","nome":"Contas da casa","tipo":"out","icone":"luz","pistas":"luz,energia,água,gás,internet,telefone,celular,enel,sabesp,vivo,claro,tim"},
  {"id":"transporte","nome":"Transporte","tipo":"out","icone":"carro","pistas":"uber,99,gasolina,combustível,posto,ônibus,metrô,estacionamento,pedágio,ipva,táxi"},
  {"id":"saude","nome":"Saúde","tipo":"out","icone":"saude","pistas":"farmácia,remédio,médico,dentista,plano de saúde,exame,consulta,drogaria,drogasil,academia"},
  {"id":"educacao","nome":"Educação","tipo":"out","icone":"escola","pistas":"escola,faculdade,curso,livro,material escolar,mensalidade"},
  {"id":"lazer","nome":"Lazer","tipo":"out","icone":"lazer","pistas":"cinema,netflix,spotify,show,jogo,streaming,passeio,festa,ingresso,disney"},
  {"id":"roupa","nome":"Roupas e beleza","tipo":"out","icone":"roupa","pistas":"roupa,sapato,tênis,camisa,salão,cabelo,barbeiro,renner,cosmético,perfume"},
  {"id":"filhos","nome":"Filhos","tipo":"out","icone":"bebe","pistas":"fralda,brinquedo,creche,babá,mesada"},
  {"id":"pets","nome":"Pets","tipo":"out","icone":"pet","pistas":"ração,veterinário,pet,petshop,banho e tosa"},
  {"id":"presentes","nome":"Presentes e doações","tipo":"out","icone":"presente","pistas":"presente,doação,dízimo,oferta,aniversário"},
  {"id":"viagem","nome":"Viagem","tipo":"out","icone":"viagem","pistas":"hotel,passagem,viagem,airbnb,hospedagem"},
  {"id":"manutencao","nome":"Manutenção","tipo":"out","icone":"ferramenta","pistas":"manutenção,conserto,reparo,imprevisto,encanador,eletricista,pedreiro,chaveiro,oficina,mecânico,pneu,borracheiro,revisão do carro,assistência técnica,serviço"},
  {"id":"dividas","nome":"Dívidas e taxas","tipo":"out","icone":"divida","pistas":"empréstimo,juros,tarifa,taxa,imposto,multa,anuidade"},
  {"id":"outros","nome":"Outros","tipo":"out","icone":"outros","pistas":""},
  {"id":"salario","nome":"Salário","tipo":"in","icone":"trabalho","pistas":"salário,pagamento,adiantamento,décimo terceiro,férias,pró-labore"},
  {"id":"extra","nome":"Renda extra","tipo":"in","icone":"bico","pistas":"freela,bico,venda,vendi,comissão,extra"},
  {"id":"vale","nome":"Voucher e vales","tipo":"in","icone":"comida","pistas":"voucher,vale refeição,vale alimentação,vr,va"},
  {"id":"rendimento","nome":"Rendimentos","tipo":"in","icone":"rende","pistas":"rendimento,juros,dividendo,aluguel recebido"},
  {"id":"ganhei","nome":"Presentes e reembolsos","tipo":"in","icone":"presente","pistas":"reembolso,ganhei,devolução,estorno,presente"},
  {"id":"outrosin","nome":"Outros recebimentos","tipo":"in","icone":"outros","pistas":""}
]/*fim*/;
