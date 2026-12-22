// site público: rolagem, pintura em WebGL, serviços, comparação e orçamento pelo WhatsApp
import { criarPintura } from './pintura.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
gsap.registerPlugin(ScrollTrigger);
let rola; if (!calmo) { const l = rola = new Lenis({ anchors: true }); l.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => l.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }

// ---- pintura
const e = { r: .62, g: .012, b: .025, lx: 0, ly: 0, fita: 9, espuma: 0, enxague: 0, gotas: 0 };
const palco = $('.palco'), canvas = $('canvas'), etapas = $$('.etapa'), faixa = $('#fita');
let pintura = null; try { pintura = criarPintura(canvas); } catch (err) { console.warn(err); }
const pos = { p: 0, mx: 0, my: 0 }; let visivel = true, sujo = true, mexeu = false;
const vai = (a, b) => gsap.utils.clamp(0, 1, (pos.p - a) / (b - a)), suave = gsap.parseEase('power2.inOut');
function barra() { $('header').classList.toggle('s', scrollY > palco.offsetHeight - innerHeight - 10 || (pos.p > .05 && pos.p < .43)); }
function cena() {
  const p = pos.p;
  e.espuma = p < .015 ? 0 : vai(.03, .24); e.enxague = p < .25 ? 0 : vai(.25, .42);
  const alvo = faixa.value / 100;
  e.fita = p < .245 ? 9 : p < .64 ? gsap.utils.interpolate(-7, alvo, suave(vai(.42, .52))) : gsap.utils.interpolate(alvo, 3.4, suave(vai(.66, .76)));
  if (p > .77) e.fita = 9;
  e.gotas = vai(.78, .88);
  gsap.set('.abre', { autoAlpha: 1 - vai(.015, .055), y: -60 * vai(.015, .055) });
  const n = p > .08 && p < .4 ? 0 : p > .45 && p < .72 ? 1 : p > .78 ? 2 : -1;
  etapas.forEach((el, i) => el.classList.toggle('on', i === n));
  document.body.classList.toggle('pega', n === 1);
  barra();
  sujo = true;
}
ScrollTrigger.create({ trigger: palco, start: 'top top', end: 'bottom bottom', onUpdate: s => gsap.to(pos, { p: s.progress, duration: calmo ? 0 : .5, ease: 'power3', overwrite: 'auto', onUpdate: cena }) });
addEventListener('scroll', barra, { passive: true });
new IntersectionObserver(([x]) => { visivel = x.isIntersecting; sujo = true; }).observe(canvas);
new ResizeObserver(() => { pintura?.medir(); sujo = true; }).observe(canvas);
faixa.addEventListener('input', () => { faixa.style.setProperty('--v', (+faixa.value + 95) / 1.9 + '%'); cena(); });
let pega = false;
const arrasta = ev => { faixa.value = ((ev.clientX / innerWidth) - .5) * 250; faixa.dispatchEvent(new Event('input')); };
canvas.addEventListener('pointerdown', ev => { if (document.body.classList.contains('pega')) { pega = true; canvas.setPointerCapture(ev.pointerId); arrasta(ev); } });
canvas.addEventListener('pointermove', ev => pega && arrasta(ev));
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => pega = false);
addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') { mexeu = true; pos.mx = ev.clientX / innerWidth - .5; pos.my = ev.clientY / innerHeight - .5; } }, { passive: true });

const sobe = () => (innerWidth < 900 ? 1.5 : .55) * (1 - vai(.02, .12)); // na abertura o reflexo sobe para não brigar com o título
let ant = 0, lentos = 0;
function quadro(t) {
  if (!pintura || !visivel) return;
  const dt = t - ant; ant = t;
  if (dt > .034 && dt < .3) { if (++lentos > 25) { pintura.reduzir(); lentos = 0; } } else lentos = Math.max(0, lentos - 1);
  const ax = calmo ? 0 : -(mexeu ? pos.mx * 1.5 : Math.sin(t * .35) * .5) , ay = calmo ? 0 : -(mexeu ? pos.my * .8 : Math.cos(t * .27) * .25) - pos.p * 1.1;
  const k = 1 - Math.exp(-Math.min(dt, .1) * 3.5);
  e.lx += (ax - e.lx) * k; e.ly += (ay - e.ly) * k;
  if (!calmo || sujo) pintura.desenhar({ ...e, ly: e.ly + sobe() }, t); sujo = false;
}
gsap.ticker.add(quadro);

// ---- cor do carro
const CORES = [['Vermelho', '#b5121f', .62, .012, .025], ['Preto', '#17191c', .007, .008, .01], ['Azul', '#1238a0', .008, .045, .36], ['Verde', '#0d5a3a', .006, .1, .045], ['Prata', '#6d7377', .2, .215, .23]];
$('#cores').insertAdjacentHTML('beforeend', CORES.map((c, i) => `<label style="--c:${c[1]}" title="${c[0]}"><input type="radio" name="cor" id="cor${i}" aria-label="${c[0]}" ${i ? '' : 'checked'}><i></i></label>`).join(''));
$('#cores').addEventListener('change', ev => { const c = CORES[+ev.target.id.slice(3)]; gsap.to(e, { r: c[2], g: c[3], b: c[4], duration: calmo ? 0 : .8, onUpdate: () => sujo = true }); document.documentElement.style.setProperty('--tinta', c[1]); });

// ---- serviços
const SERV = [
 ['Lavagem simples', 'R$ 60', 'Lavagem externa completa. Remoção de sujeiras leves.', 'moto', 'Moto coberta de espuma na oficina'],
 ['Lavagem detalhada', 'R$ 150', 'Lavagem completa com produtos premium, limpeza de rodas e pneus.', 'carro-1', 'Chevrolet Onix na espuma'],
 ['Polimento comercial', 'R$ 600', 'Realce de brilho e remoção de micro riscos.', 'reflexo', 'Lataria azul com fita e hexágonos refletidos'],
 ['Polimento técnico', 'R$ 1.500', 'Correção de verniz, remoção de riscos e marcas de uso.', 'polimento', 'Profissional da Nippon polindo um carro preto com politriz'],
 ['Vitrificação', 'R$ 800', 'Proteção de pintura com alta durabilidade e efeito hidrofóbico.', 'carro-5', 'Chevrolet Onix azul com a luminária refletida'],
 ['Higienização interna', 'R$ 200', 'Bancos, carpetes, forro de teto e painéis.', 'banco', 'Banco sendo higienizado'],
 ['Revitalização de faróis', 'R$ 150', 'Transparência e brilho de volta.', 'farol', 'Farol e capô preto vistos de cima'],
 ['Lavagem de motor', 'R$ 150', 'Limpeza completa com produtos específicos.', 'motor', 'Motor limpo com o capô aberto'],
 ['Insulfilm', 'Consulte', 'Películas de alta qualidade, proteção e privacidade.', 'interior', 'Interior de carro limpo'],
 ['Customizações', 'Consulte', 'Envelopamento, blackout e detalhes.', 'eclipse', 'Eclipse vermelho na oficina']];
const lista = $('#lista');
lista.innerHTML = SERV.map((s, i) => `<li class="${i === 3 ? 'on' : ''}"><button aria-expanded="${i === 3}"><b>${s[0]}</b><em>${s[1][0] === 'R' ? 'desde ' + s[1] : s[1]}</em><span class="d"><span>${s[2]}</span></span></button><img src="img/site/${s[3]}.webp" alt="${s[4]}"></li>`).join('');
const abre = li => { [...lista.children].forEach(x => { x.classList.toggle('on', x === li); x.firstElementChild.setAttribute('aria-expanded', x === li); }); };
lista.addEventListener('pointerover', ev => { if (ev.pointerType === 'mouse' && innerWidth > 900 && ev.target.closest('button')) abre(ev.target.closest('li')); });
lista.addEventListener('focusin', ev => innerWidth > 900 && abre(ev.target.closest('li')));
lista.addEventListener('click', ev => { const li = ev.target.closest('li'); if (li) abre(li); });

// ---- espuma e pronto
const PAR = [['Peugeot 206', 4, 3], ['Chevrolet Onix', 1, 5], ['Volkswagen Gol', 2, 6]], ad = $('#ad');
$('#par').innerHTML = PAR.map((x, i) => `<button data-i="${i}"><i>${x[0].split(' ')[0]} </i>${x[0].split(' ')[1]}</button>`).join('');
const par = i => { ad.style.setProperty('--y', i === 2 ? '32%' : '50%'); ad.querySelector('.a').src = `img/site/carro-${PAR[i][1]}.webp`; ad.querySelector('.a').alt = `${PAR[i][0]} na espuma`; ad.querySelector('.b2').src = `img/site/carro-${PAR[i][2]}.webp`; ad.querySelector('.b2').alt = `${PAR[i][0]} pronto`; $$('#par button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
$('#par').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) par(+b.dataset.i); }); par(0);
const corte = $('#corte'); corte.addEventListener('input', () => ad.style.setProperty('--x', corte.value + '%'));
if (!calmo) gsap.fromTo(corte, { value: 96 }, { value: 42, ease: 'power1.inOut', onUpdate: () => ad.style.setProperty('--x', corte.value + '%'), scrollTrigger: { trigger: ad, start: 'top 85%', end: 'top 15%', scrub: .4 } });
corte.addEventListener('pointerdown', () => ScrollTrigger.getAll().forEach(t => t.trigger === ad && t.kill()), { once: true });


// ---- orçamento
$('#servico').innerHTML = SERV.map((s, i) => `<option ${i === 3 ? 'selected' : ''}>${s[0]}</option>`).join('');
// Regra da Nippon: primeiro saber como o carro chega. Endereço só é obrigatório quando a equipe vai buscar.
let escolha = '';
const campo = id => $('#' + id), val = id => campo(id).value.trim(), modo = () => escolha;
const NOMES = { endereco: 'endereço', nome: 'nome', telefone: 'telefone', modelo: 'modelo do carro', placa: 'placa', quando: 'dia e horário' };
const valido = { telefone: v => v.replace(/\D/g, '').length >= 10, placa: v => /^[A-Z]{3}\d[A-Z\d]\d\d$/.test(v.toUpperCase().replace(/[^A-Z\d]/g, '')), quando: v => new Date(v) > new Date() };
const faltam = () => Object.keys(NOMES).filter(id => (id !== 'endereco' || modo() === 'buscar') && !(val(id) && (!valido[id] || valido[id](val(id)))));
const texto = () => [modo() === 'buscar' ? 'Olá! Gostaria de um orçamento e preciso que busquem meu carro.' : 'Olá! Gostaria de um orçamento na Nippon Detail. Vou levar meu carro até a loja.', '',
  `*Nome:* ${val('nome')}`, `*Telefone:* ${val('telefone')}`, ...(modo() === 'buscar' ? [`*Endereço:* ${val('endereco')}`] : []), '',
  `*Veículo:* ${val('modelo')}, placa ${val('placa').toUpperCase()}`, `*Serviço desejado:* ${val('servico')}`, `*Data e horário:* ${new Date(val('quando')).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`].join('\n');
let tentou = false;
function confere() {
  const f = faltam(); for (const id in NOMES) campo(id).setAttribute('aria-invalid', tentou && f.includes(id));
  const vazio = f.filter(id => !val(id));
  $('#erro').textContent = !tentou || !f.length ? '' : vazio.length ? `Falta preencher: ${vazio.map(id => NOMES[id]).join(', ')}.` : { telefone: 'Confira o telefone, com DDD.', placa: 'Confira a placa. Exemplo: ABC1D23 ou ABC-1234.', quando: 'Escolha um dia e horário que ainda não passou.' }[f[0]];
  return f;
}
// A janela abre em qualquer "Pedir orçamento" até a escolha ser feita; depois disso o botão leva direto ao formulário.
const janela = $('#janela'), ateForm = () => { const alvo = innerWidth < 900 ? '#form' : '#orcamento'; if (rola) { rola.start(); rola.resize(); rola.scrollTo(alvo); } else $(alvo).scrollIntoView(); };
document.addEventListener('click', ev => {
  const a = ev.target.closest('[href="#orcamento"],[data-janela]'); if (!a || (escolha && a.matches('a')) || ev.ctrlKey || ev.metaKey) return;
  ev.preventDefault(); ev.stopPropagation(); rola?.stop(); janela.showModal();
}, true);
janela.addEventListener('close', () => rola?.start());
janela.addEventListener('click', ev => {
  const b = ev.target.closest('[data-modo]');
  if (!b) { if (ev.target === janela || ev.target.closest('.jx')) janela.close(); return; }
  escolha = b.dataset.modo; $$('[data-modo]').forEach(x => x.setAttribute('aria-pressed', x === b));
  $('#chama').hidden = true; $('#como').hidden = $('#resto').hidden = false; $('#cend').hidden = escolha !== 'buscar';
  $('#como b').textContent = escolha === 'buscar' ? 'A equipe busca meu carro' : 'Eu levo o carro até a loja';
  confere(); janela.close();
  ScrollTrigger.refresh(); $('#como').focus({ preventScroll: true }); ateForm();
});
$('#telefone').addEventListener('input', ev => { const d = ev.target.value.replace(/\D/g, '').slice(0, 11), n = d.length > 10 ? 7 : 6; ev.target.value = d.length < 3 ? d : `(${d.slice(0, 2)}) ${d.slice(2, n)}${d.length > n ? '-' + d.slice(n) : ''}`; });
$('#form').addEventListener('input', confere); $('#form').addEventListener('submit', ev => ev.preventDefault());
$('#form').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('.resto input')) { ev.preventDefault(); $('#zap').click(); } });
$('#zap').addEventListener('click', ev => { tentou = true; const f = confere(); if (f.length) { ev.preventDefault(); campo(f[0]).focus(); return; } ev.currentTarget.href = 'https://wa.me/5511996968893?text=' + encodeURIComponent(texto()); });
faixa.dispatchEvent(new Event('input')); cena();

// ---- acesso da equipe: a autenticação fica no script.js
const login = $('#modal-login');
const abreLogin = () => { if (localStorage.getItem('nippon_token')) return irParaCentral(); rola?.stop(); abrirModalLogin(); };
$('#equipe').addEventListener('click', abreLogin);
login.addEventListener('close', () => rola?.start());
login.addEventListener('click', ev => { if (ev.target.closest('.jx')) fecharModalLogin(); });
$('#login').addEventListener('submit', async ev => { ev.preventDefault(); const b = $('#login .b'); b.disabled = true; await fazerLogin(); b.disabled = false; });
// o painel manda para index.html#entrar quando a sessão acaba
if (location.hash === '#entrar') { history.replaceState(null, '', location.pathname); abreLogin(); }
