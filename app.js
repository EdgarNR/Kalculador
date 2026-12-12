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
    const horaVal = document.getElementById('ftl-hora').value;
    const resEl = document.getElementById('ftl-resultado');
    const fimEl = document.getElementById('ftl-fim-previsto');

    if (!horaVal) {
        resEl.textContent = "--h --m";
        resEl.style.color = "var(--muted)";
        fimEl.textContent = "Introduz a hora de apresentação";
        return;
    }

    const tipo = document.getElementById('ftl-tipo').value;
    const horaMin = horaParaMinutos(horaVal);
    const aterragens = parseInt(document.getElementById('ftl-aterragens').value) - 1;
    let limiteMin = null;

    if (tipo === 'MC') {
        const faixa = regrasMC.find(r => horaMin >= r.ini && horaMin <= r.fim);
        if (faixa) limiteMin = faixa.lim;
    } else {
        const faixa = regrasLC.find(r => r.ini <= r.fim ? (horaMin >= r.ini && horaMin <= r.fim) : (horaMin >= r.ini || horaMin <= r.fim));
        if (faixa) limiteMin = faixa.lim[aterragens];
    }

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
    select.innerHTML = "";
    for (let m = 60; m <= 120; m += 5) select.innerHTML += `<option value="${m}">${minutosParaHora(m)}</option>`;
    select.innerHTML += `<option value="180">03:00</option><option value="240">04:00</option>`;
    select.value = "90";
}

function calcularCrewRest() {
    const tipo = document.getElementById('rest-tipo').value;
    const campoServico = document.getElementById('rest-servico').parentElement;
    const notaEl = document.querySelector('#sec-rest .note');
    campoServico.style.display = (tipo === 'MC') ? 'none' : 'block';

    const iniVal = document.getElementById('rest-inicio').value;
    const aterVal = document.getElementById('rest-aterragem').value;

    if (!iniVal || !aterVal) {
        document.getElementById('rest-aviso').style.display = 'none';
        document.getElementById('rest-resultados').style.display = 'grid';
        ['t1-ini', 't1-fim', 't2-ini', 't2-fim'].forEach(id => document.getElementById(id).textContent = '--:--');
        ['t1-dur', 't2-dur'].forEach(id => document.getElementById(id).textContent = '--');
        notaEl.textContent = '* Preenche as horas para calcular os turnos.';
        return;
    }

    const ini = horaParaMinutos(iniVal); // J3 / J10
    let ater = horaParaMinutos(aterVal);  // J7 / J16
    const servico = parseInt(document.getElementById('rest-servico').value); // K15

    if (ater <= ini) ater += 1440;

    let t1Ini = ini, t1Fim, t2Ini, t2Fim;

    if (tipo === 'MC') {
        // Fórmulas exatas Médio Curso (linhas 3 a 7)
        t2Fim = ater - 30;                     // K6 = J7 - 30m
        const metade = (t2Fim - ini - 10) / 2; // M5 = ((J6 - J3) - 10m) / 2
        t1Fim = ini + metade;                  // K4 = K3 + M5
        t2Ini = ini + metade + 10;             // K5 = J3 + M5 + 10m

        if (metade <= 10) {
            document.getElementById('rest-aviso').style.display = 'block';
            document.getElementById('rest-resultados').style.display = 'none';
            return;
        }
        notaEl.textContent = '* Inclui 10 min de transição entre turnos e 30 min antes da aterragem.';
    } else {
        // Fórmulas exatas Longo Curso (linhas 10 a 16)
        const hora2Servico = ater - servico;   // K14 = J16 - K15
        const metade = (hora2Servico - ini) / 2; // M12 = (J14 - J10) / 2
        t2Ini = ini + metade;                  // K12 = J10 + M12
        t1Fim = t2Ini - 10;                    // K11 = K12 - 10m
        t2Fim = hora2Servico - 10;             // K13 = K14 - 10m

        if ((t1Fim - ini) <= 10) {
            document.getElementById('rest-aviso').style.display = 'block';
            document.getElementById('rest-resultados').style.display = 'none';
            return;
        }
        notaEl.textContent = `* Início do 2º serviço de bordo às ${minutosParaHora(hora2Servico)} (10 min após fim do 2º turno).`;
    }

    document.getElementById('rest-aviso').style.display = 'none';
    document.getElementById('rest-resultados').style.display = 'grid';

    document.getElementById('t1-ini').textContent = minutosParaHora(t1Ini);
    document.getElementById('t1-fim').textContent = minutosParaHora(t1Fim);
    document.getElementById('t1-dur').textContent = formatarDuracao(t1Fim - t1Ini);

    document.getElementById('t2-ini').textContent = minutosParaHora(t2Ini);
    document.getElementById('t2-fim').textContent = minutosParaHora(t2Fim);
    document.getElementById('t2-dur').textContent = formatarDuracao(t2Fim - t2Ini);
}

function resetApp() {
    document.getElementById('ftl-hora').value = "";
    document.getElementById('rest-inicio').value = "";
    document.getElementById('rest-aterragem').value = "";
    calcularFTL();
    calcularCrewRest();
}

iniciarServicos();
resetApp();
