/* Família inventada para passear pelo app. As datas acompanham o dia de hoje. */
function montarExemplo(h) {
  const D = Loja.vazia(), C = Calc, m0 = C.mesDe(h);
  let k = 0;
  const L = (o, id) => { D.lanc[id || 'e' + (++k)] = { por: o.quem || 'ana', em: k, ...o }; };
  D.pessoa = { ana: { nome: 'Ana', cor: 0, peso: 1, login: true }, davi: { nome: 'Davi', cor: 1, peso: 1, login: true }, bia: { nome: 'Bia', cor: 3, peso: 1 } };
  D.conta = {
    cc: { nome: 'Conta do dia a dia', tipo: 'corrente', ini: 184000, cor: 0 },
    pou: { nome: 'Poupança', tipo: 'poupanca', ini: 420000, cor: 2, fora: true },
    din: { nome: 'Carteira', tipo: 'dinheiro', ini: 12000, cor: 5 },
    inv: { nome: 'Tesouro Selic', tipo: 'invest', ini: 850000, cor: 4, fora: true },
  };
  D.cartao = { roxo: { nome: 'Cartão da Ana', limite: 600000, fecha: 3, vence: 10, cor: 1, acc: 'cc' }, azul: { nome: 'Cartão do Davi', limite: 450000, fecha: 20, vence: 28, cor: 0, acc: 'cc' } };
  const ini = C.somaMes(m0, -6);
  const fixa = (dia, o, id) => {
    const ex = {}; for (let i = 0; i < 8; i++) { const d = C.dataRep(C.diaDe(ini, dia), 'm', i); if (d <= h) ex[i] = { pago: true }; }
    L({ d: C.diaDe(ini, dia), pago: true, rep: { k: 'm', n: null }, ...(o.card ? { inv: C.faturaDe(D.cartao[o.card], C.diaDe(ini, dia)) } : { ex }), ...o }, id);
  };
  fixa(5, { t: 'in', v: 345000, desc: 'Salário Ana', cat: 'salario', acc: 'cc' });
  fixa(5, { t: 'in', v: 320000, desc: 'Salário Davi', cat: 'salario', acc: 'cc' });
  fixa(10, { t: 'out', v: 215000, desc: 'Aluguel', cat: 'moradia', acc: 'cc' }, 'aluguel');
  fixa(15, { t: 'out', v: 64000, desc: 'Escola da Bia', cat: 'educacao', acc: 'cc' });
  fixa(28, { t: 'out', v: 21840, desc: 'Luz', cat: 'contas', acc: 'cc' });
  fixa(27, { t: 'out', v: 11990, desc: 'Internet', cat: 'contas', acc: 'cc' });
  fixa(12, { t: 'out', v: 5590, desc: 'Streaming', cat: 'lazer', card: 'azul' });
  const semana = [[2, 'Mercado', 'mercado', 41230, 'roxo'], [4, 'Farmácia', 'saude', 6840, 'azul'], [7, 'Gasolina', 'transporte', 18000, 'azul'], [8, 'Pizza de sexta', 'comida', 9450, 'roxo'], [9, 'Feira', 'mercado', 7820, 0], [11, 'Cinema', 'lazer', 8600, 'azul'], [12, 'Almoço com as amigas', 'comida', 7200, 'roxo', 'ana'], [13, 'Mercado', 'mercado', 35680, 'roxo'], [16, 'Lanche da escola', 'filhos', 2500, 0, 'bia'], [18, 'Gasolina', 'transporte', 17500, 'azul'], [19, 'Presente da vovó', 'presentes', 12990, 'roxo'], [21, 'Mercado', 'mercado', 38840, 'roxo'], [22, 'Figurinhas', 'filhos', 1800, 0, 'bia'], [23, 'Restaurante', 'comida', 16700, 'azul'], [24, 'Uber', 'transporte', 2790, 'azul', 'davi'], [25, 'Corte de cabelo', 'roupa', 6000, 0, 'davi']];
  for (let q = -5; q <= 0; q++) for (const [dia, desc, cat, v, card, quem] of semana) {
    const m = C.somaMes(m0, q), d = C.diaDe(m, dia); if (d > h) continue;
    const x = Math.round(v * (1 + ((dia * 7 + q * 13) % 9) / 40)); // varia um pouco entre os meses, sempre igual
    L({ t: 'out', v: x, d, desc, cat, quem, mes: quem === 'bia' || undefined, ...(card ? { card, inv: C.faturaDe(D.cartao[card], d) } : { acc: desc === 'Feira' || quem === 'bia' ? 'din' : 'cc', pago: true }) });
  }
  for (let q = -5; q <= 0; q++) { const d = C.diaDe(C.somaMes(m0, q), 6); if (d <= h) { L({ t: 'tr', v: 15000, d, acc: 'cc', to: 'din', pago: true, desc: 'Saque' }); L({ t: 'tr', v: 40000, d, acc: 'cc', to: 'inv', pago: true, desc: 'Guardar todo mês' }); L({ t: 'aj', v: 7600 + q * 300, d, acc: 'inv', desc: 'Rendimento' }); } }
  const dCompra = C.somaDia(h, -40);
  L({ t: 'out', v: 24990, x0: 0, d: dCompra, desc: 'Geladeira', cat: 'moradia', card: 'azul', inv: C.faturaDe(D.cartao.azul, dCompra), rep: { k: 'p', n: 10, off: 0, tot: 10 } });
  // paga as faturas que já venceram
  const occ = C.abrir(D, C.somaMes(m0, 1)), F = C.faturas(D, occ);
  for (const x of C.faturasDevidas(D, F, h, h)) L({ t: 'pag', v: x.falta, d: x.vence, card: x.card, inv: x.inv, acc: 'cc', desc: 'Fatura ' + D.cartao[x.card].nome });
  const dv = C.somaMes(m0, -4);
  D.divida.carro = { nome: 'Financiamento do carro', dir: 'devo', total: 1248000, d: C.diaDe(C.somaMes(m0, -14), 1), quem: 'Banco' };
  const ex = {}; for (let i = 0; i < 24; i++) if (C.dataRep(C.diaDe(dv, 18), 'm', i) <= h) ex[i] = { pago: true };
  L({ t: 'out', v: 52000, x0: 0, d: C.diaDe(dv, 18), desc: 'Financiamento do carro', cat: 'dividas', acc: 'cc', pago: true, rep: { k: 'p', n: 24, off: 0, tot: 24 }, ex, divida: 'carro' });
  D.divida.irmao = { nome: 'Emprestei para o Caio', dir: 'receber', total: 60000, d: C.diaDe(C.somaMes(m0, -14), 1), quem: 'Caio' };
  L({ t: 'out', v: 4790, d: h, desc: 'Padaria', cat: 'mercado', acc: 'cc', pago: true, orig: 'muse', conf: true, em: 9e12 });
  D.orcamento = { mercado: { v: 140000 }, comida: { v: 45000 }, transporte: { v: 45000 }, lazer: { v: 20000 } };
  D.meta = { praia: { nome: 'Praia em julho', alvo: 450000, data: C.diaDe(C.somaMes(m0, 7), 1), icone: 'viagem', dep: [{ d: C.diaDe(C.somaMes(m0, -2), 6), v: 90000, p: 'ana' }, { d: C.diaDe(C.somaMes(m0, -1), 6), v: 70000, p: 'davi' }] } };
  D.mesada = { bia: { v: 8000 } };
  D.compra = { c1: { nome: 'Leite, 6 caixas', ok: false, em: 1, por: 'ana' }, c2: { nome: 'Café', ok: false, em: 2, por: 'davi' }, c3: { nome: 'Banana', ok: true, em: 3, por: 'ana' }, c4: { nome: 'Sabão em pó', ok: false, em: 4, por: 'davi' } };
  return { D, base: 'exemplo', aviso: 'Você está passeando com uma família de exemplo. Nada aqui é guardado.', eu: { id: 0, pessoa: 'ana', email: 'ana@exemplo.com', admin: true, casa: 'Casa da Ana' } };
}
