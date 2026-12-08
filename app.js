const regrasMC = [
    { ini: 0, fim: 299, lim: 630 }, { ini: 300, fim: 359, lim: 630 },
    { ini: 360, fim: 419, lim: 660 }, { ini: 420, fim: 479, lim: 720 },
    { ini: 480, fim: 719, lim: 750 }, { ini: 720, fim: 839, lim: 735 },
    { ini: 840, fim: 959, lim: 690 }, { ini: 960, fim: 1079, lim: 660 },
    { ini: 1080, fim: 1439, lim: 630 }
];

const regrasLC = [
    { ini: 420, fim: 839, lim: [795, 795, 765, 735] },
    { ini: 840, fim: 959, lim: [720, 720, 705, 690] },
    { ini: 960, fim: 1139, lim: [705, 705, 660, null] },
    { ini: 1140, fim: 419, lim: [690, 675, 600, null] }
];

function horaParaMinutos(str) {
    const [h, m] = str.split(':').map(Number);
    return h * 60 + m;
}

function minutosParaHora(min) {
    min = ((min % 1440) + 1440) % 1440;
    return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(Math.round(min % 60)).padStart(2, '0')}`;
}

function formatarDuracao(min) {
    const h = Math.floor(min / 60);
    const m = Math.round(min % 60);
    return m > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`;
}

function mudarSeparador(tab, el) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    document.getElementById('sec-ftl').classList.toggle('hidden', tab !== 'ftl');
    document.getElementById('sec-rest').classList.toggle('hidden', tab !== 'rest');
}

function atualizarFormFTL() {
    const tipo = document.getElementById('ftl-tipo').value;
    document.getElementById('campo-aterragens').style.opacity = tipo === 'MC' ? '0.5' : '1';
    calcularFTL();
}

function calcularFTL() {
    const tipo = document.getElementById('ftl-tipo').value;
    const horaMin = horaParaMinutos(document.getElementById('ftl-hora').value);
    const aterragens = parseInt(document.getElementById('ftl-aterragens').value) - 1;
    let limiteMin = null;

    if (tipo === 'MC') {
        const faixa = regrasMC.find(r => horaMin >= r.ini && horaMin <= r.fim);
        if (faixa) limiteMin = faixa.lim;
    } else {
        const faixa = regrasLC.find(r => r.ini <= r.fim ? (horaMin >= r.ini && horaMin <= r.fim) : (horaMin >= r.ini || horaMin <= r.fim));
        if (faixa) limiteMin = faixa.lim[aterragens];
    }

    const resEl = document.getElementById('ftl-resultado');
    const fimEl = document.getElementById('ftl-fim-previsto');

    if (limiteMin === null) {
        resEl.textContent = "Não Permitido (-)";
        resEl.style.color = "var(--danger)";
        fimEl.textContent = "Operação fora dos limites regulamentares";
    } else {
        resEl.textContent = formatarDuracao(limiteMin);
        resEl.style.color = "var(--text)";
        fimEl.textContent = `Limite de serviço até às ${minutosParaHora(horaMin + limiteMin)}`;
    }
}

function iniciarServicos() {
    const select = document.getElementById('rest-servico');
    for (let m = 60; m <= 120; m += 5) select.innerHTML += `<option value="${m}">${minutosParaHora(m)}</option>`;
    select.innerHTML += `<option value="180">03:00</option><option value="240">04:00</option>`;
    select.value = "90";
}

function calcularCrewRest() {
    const tipo = document.getElementById('rest-tipo').value;
    const campoServico = document.getElementById('rest-servico').parentElement;
    const notaEl = document.querySelector('#sec-rest .note');

    // Esconde o campo de 2º serviço se for Médio Curso
    campoServico.style.display = (tipo === 'MC') ? 'none' : 'block';

    const ini = horaParaMinutos(document.getElementById('rest-inicio').value);
    let ater = horaParaMinutos(document.getElementById('rest-aterragem').value);
    const servico = parseInt(document.getElementById('rest-servico').value);

    if (ater <= ini) ater += 1440;

    // Médio Curso: apenas 30 min antes do pouso | Longo Curso: 2º serviço + 10 min de margem
    const tempoAntesAterragem = (tipo === 'LC') ? (servico + 10) : 30;
    const tempoLiquidoDescanso = (ater - ini) - tempoAntesAterragem;

    if (tempoLiquidoDescanso <= 20) {
        document.getElementById('rest-aviso').style.display = 'block';
        document.getElementById('rest-resultados').style.display = 'none';
        return;
    }

    document.getElementById('rest-aviso').style.display = 'none';
    document.getElementById('rest-resultados').style.display = 'grid';

    const duracaoTurno = Math.floor(tempoLiquidoDescanso / 2);
    const t2Fim = ater - tempoAntesAterragem;

    document.getElementById('t1-ini').textContent = minutosParaHora(ini);
    document.getElementById('t1-fim').textContent = minutosParaHora(ini + duracaoTurno);
    document.getElementById('t1-dur').textContent = formatarDuracao(duracaoTurno);

    document.getElementById('t2-ini').textContent = minutosParaHora(t2Fim - duracaoTurno);
    document.getElementById('t2-fim').textContent = minutosParaHora(t2Fim);
    document.getElementById('t2-dur').textContent = formatarDuracao(duracaoTurno);

    // Atualiza a nota informativa no fundo consoante a operação
    if (tipo === 'MC') {
        notaEl.textContent = '* Médio Curso: termina o 2º turno 30 min antes da aterragem.';
    } else {
        const hora2Servico = minutosParaHora(ater - servico);
        notaEl.textContent = `* Início do 2º serviço de bordo às ${hora2Servico} (10 min após o fim do 2º turno).`;
    }
}

iniciarServicos();
calcularFTL();
calcularCrewRest();
