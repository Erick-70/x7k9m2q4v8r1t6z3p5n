const JSONBIN_ID = "6af488c3ac6210605a7ffc4a";
const JSONBIN_URL = `https://api.jsonbin.io/v3/b/${JSONBIN_ID}`;

const CHAVE_PENDENCIA = "progressoPendenteJSONBin";
const CHAVE_ULTIMO_SALVO = "progressoSalvo";

const botoesAbas = document.querySelectorAll(".aba");
const conteudos = document.querySelectorAll(".conteudo-aba");


botoesAbas.forEach(botao => {
    botao.addEventListener("click", () => {

        // BOTÃO CARREGAR JSBIN
        if (botao.id === "carregarJsbin") {
            carregarDoJsbin();

            // Vai para a tela principal
            document.querySelector('[data-aba="principal"]').click();

            return;
        }

        // BOTÃO SALVAR
        if (botao.id === "botaoSalvar") {
            salvarDados();
            return;
        }

        const abaSelecionada = botao.dataset.aba;

        // Se não tiver data-aba, não troca de aba
        if (!abaSelecionada) {
            return;
        }

        // Remove a classe ativa de todas as abas
        botoesAbas.forEach(item => item.classList.remove("ativa"));
        conteudos.forEach(item => item.classList.remove("ativo"));

        // Ativa a aba selecionada
        botao.classList.add("ativa");
        document.getElementById(abaSelecionada).classList.add("ativo");

        // Executa a função correspondente
        switch (abaSelecionada) {

            case "principal":
                inicializarDashboard();
                break;

            case "fluxo-caixa":
                carregarAnosFluxo();
                console.log("Fluxo de Caixa");
                break;

            case "analises":
                renderizarAnalises();
                break;

            case "dre-balanco":
                renderizarDREBalanço();
                break;

            case "boletins":
                renderizarBoletins();
                break;

            case "rankings":
                renderizarRanking();
                break;

            case "projecao":
                renderizarProjecaoFinanceira();
                break;

            case "calendario-historico":
                inicializarCalendarioFinanceiro();
                break;

            case "categorias":
                renderizarCategorias();
                break;

            case "analiseCategorias":
                inicializarAnaliseCategorias();
                break;
        }
    });
});


////// ADICIONAR MOVIMENTACAO
document.getElementById("Orcamento-Pessoal").addEventListener("click", () => {
    window.open('orcamento.html', '_blank');
})




async function carregarDoJsbin() {

    // Preserva os dados atuais caso todas as tentativas falhem
    const movimentacoesAntes = movimentacoes;

    const categoriasAntes = JSON.parse(
        localStorage.getItem("dicionarioCategorias") || "{}"
    );

    const status = document.getElementById("statusMovimentacoes");

    try {

        // 1. Tenta carregar diretamente do JSONBin
        const response = await fetch(
            `${JSONBIN_URL}/latest`,
            {
                method: "GET",
                headers: {
                    "X-Master-Key": "$2a$10$R5vvSGzscaFNnn8f5KeA4.G1UwBcAw83JNCsaHJ/CMGCMgIVP2Oxe"
                }
            }
        );

        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }

        const resultado = await response.json();

        let dadosMovimentacoes;
        let dadosCategorias;

        // Compatibilidade com o formato antigo
        if (Array.isArray(resultado.record)) {

            dadosMovimentacoes = resultado.record;
            dadosCategorias = categoriasAntes;

        }
        // Novo formato
        else if (
            resultado.record &&
            Array.isArray(resultado.record.movimentacoes)
        ) {

            dadosMovimentacoes = resultado.record.movimentacoes;

            dadosCategorias =
                resultado.record.dicionarioCategorias || {};

            if (
                typeof dadosCategorias !== "object" ||
                Array.isArray(dadosCategorias)
            ) {
                throw new Error("Dicionário de categorias inválido.");
            }

        }
        else {

            throw new Error("Dados inválidos no JSONBin.");

        }

        // Atualiza os dados em memória
        movimentacoes = dadosMovimentacoes;

        dicionarioCategorias = dadosCategorias;

        // Atualiza as cópias locais
        localStorage.setItem(
            CHAVE_MOVIMENTACOES,
            JSON.stringify(movimentacoes)
        );

        localStorage.setItem(
            "dicionarioCategorias",
            JSON.stringify(dicionarioCategorias)
        );

        localStorage.setItem(
            CHAVE_ULTIMO_SALVO,
            JSON.stringify({
                movimentacoes: movimentacoes,
                dicionarioCategorias: dicionarioCategorias
            })
        );

        // Remove a indicação de alterações pendentes
        localStorage.removeItem(CHAVE_PENDENCIA);

        indicarSalvo();

        console.log("Dados carregados diretamente do JSONBin.");

        if (status) {
            status.textContent = "Dados carregados do JSONBin.";
        }

    } catch (erroJsbin) {

        console.error("Erro ao carregar JSONBin:", erroJsbin);

        // 2. Se falhar, tenta recuperar do LocalStorage
        try {

            const dadosLocais = JSON.parse(
                localStorage.getItem(CHAVE_MOVIMENTACOES)
            );

            if (!Array.isArray(dadosLocais)) {
                throw new Error("Cópia local inválida ou inexistente.");
            }

            movimentacoes = dadosLocais;

            dicionarioCategorias = JSON.parse(
                localStorage.getItem("dicionarioCategorias") || "{}"
            );

            console.log("Dados recuperados do LocalStorage.");

            if (status) {
                status.textContent =
                    "JSONBin indisponível. Dados carregados do LocalStorage.";
            }

        } catch (erroLocal) {

            // 3. Se tudo falhar, mantém os dados anteriores
            movimentacoes = movimentacoesAntes;

            dicionarioCategorias = categoriasAntes;

            console.error("Falha ao recuperar dados locais:", erroLocal);

            if (status) {
                status.textContent =
                    "Falha no carregamento. Dados atuais preservados.";
            }

            return false;
        }
    }

    // Atualiza a interface somente quando houve carregamento válido
    renderizarMovimentacoes();

    dadosFinanceiros = gerarDicionarioFinanceiro();

    inicializarDashboard();

    return true;
}



/* ==========================================
   CONFIGURAÇÕES
========================================== */

const CHAVE_MOVIMENTACOES = "movimentacoes_financeiras";

const TIPOS_MOVIMENTACAO = [
    "DESPESAS",
    "RECEITAS",
    "CARTÕES",
    "RECEITAS NÃO-OPER.",
    "INVESTIMENTOS",
    "SAÍDAS NÃO-OPER."
];

let movimentacoes = [];


/* ==========================================
   ARMAZENAMENTO
========================================== */


async function carregarMovimentacoes() {

    const pendencia = localStorage.getItem(CHAVE_PENDENCIA);

    // 1. Se existe alteração local pendente, utiliza o LocalStorage
    if (pendencia) {

        try {
            movimentacoes = JSON.parse(
                localStorage.getItem(CHAVE_MOVIMENTACOES)
            ) || [];

            dicionarioCategorias = JSON.parse(
                localStorage.getItem("dicionarioCategorias") || "{}"
            );

        } catch {
            movimentacoes = [];
            dicionarioCategorias = {};
        }

        indicarAlteracao();

        console.log("Carregando dados locais pendentes.");

    } else {

        // 2. Sem pendências, busca os dados mais recentes no JSONBin
        try {

            const response = await fetch(
                `${JSONBIN_URL}/latest`,
                {
                    method: "GET",
                    headers: {
                        "X-Master-Key": "$2a$10$R5vvSGzscaFNnn8f5KeA4.G1UwBcAw83JNCsaHJ/CMGCMgIVP2Oxe"
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Erro HTTP: ${response.status}`);
            }

            const resultado = await response.json();

            // Compatibilidade com o formato antigo e o novo
            if (Array.isArray(resultado.record)) {

                movimentacoes = resultado.record;

                // Preserva as categorias que já existem localmente
                dicionarioCategorias = JSON.parse(
                    localStorage.getItem("dicionarioCategorias") || "{}"
                );

            } else if (
                resultado.record &&
                Array.isArray(resultado.record.movimentacoes)
            ) {

                movimentacoes = resultado.record.movimentacoes;

                dicionarioCategorias =
                    resultado.record.dicionarioCategorias || {};

                if (
                    typeof dicionarioCategorias !== "object" ||
                    Array.isArray(dicionarioCategorias)
                ) {
                    throw new Error("Dicionário de categorias inválido.");
                }

            } else {

                throw new Error("Dados inválidos no JSONBin.");

            }

            // Atualiza as cópias locais
            localStorage.setItem(
                CHAVE_MOVIMENTACOES,
                JSON.stringify(movimentacoes)
            );

            localStorage.setItem(
                "dicionarioCategorias",
                JSON.stringify(dicionarioCategorias)
            );

            localStorage.setItem(
                CHAVE_ULTIMO_SALVO,
                JSON.stringify({
                    movimentacoes: movimentacoes,
                    dicionarioCategorias: dicionarioCategorias
                })
            );

            indicarSalvo();

            console.log("Dados carregados do JSONBin.");

        } catch (erro) {

            console.error("Erro ao carregar JSONBin:", erro);

            // Em caso de falha, utiliza a última cópia local disponível
            try {

                movimentacoes = JSON.parse(
                    localStorage.getItem(CHAVE_MOVIMENTACOES)
                ) || [];

                dicionarioCategorias = JSON.parse(
                    localStorage.getItem("dicionarioCategorias") || "{}"
                );

            } catch {

                movimentacoes = [];
                dicionarioCategorias = {};

            }

            document.getElementById("statusMovimentacoes").textContent =
                "Falha ao consultar JSONBin. Utilizando cópia local.";

        }
    }

    // 3. Atualiza a interface
    renderizarMovimentacoes();

    dadosFinanceiros = gerarDicionarioFinanceiro();

    inicializarDashboard();

}


function salvarMovimentacoes() {

    localStorage.setItem(
        CHAVE_MOVIMENTACOES,
        JSON.stringify(movimentacoes)
    );

    dadosFinanceiros = gerarDicionarioFinanceiro();

    indicarAlteracao();
}

function indicarAlteracao() {
    localStorage.setItem(CHAVE_PENDENCIA, Date.now().toString());

    const botao = document.getElementById("botaoSalvar");

    botao.textContent = "FALTA SALVAR";
    botao.classList.add("pendente");
}

function indicarSalvo() {
    const botao = document.getElementById("botaoSalvar");

    botao.textContent = "SALVAR";
    botao.classList.remove("pendente");

    document.getElementById("statusMovimentacoes").textContent =
        "Dados sincronizados com sucesso.";
}

function indicarErro() {
    const botao = document.getElementById("botaoSalvar");

    botao.textContent = "FALTA SALVAR";
    botao.classList.add("pendente");

    document.getElementById("statusMovimentacoes").textContent =
        "Erro ao sincronizar. Existem dados pendentes.";
}

async function salvarNoJSONBin(dados) {

    const pendenciaAtual = localStorage.getItem(CHAVE_PENDENCIA);

    try {

        const response = await fetch(JSONBIN_URL, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "X-Master-Key": "$2a$10$R5vvSGzscaFNnn8f5KeA4.G1UwBcAw83JNCsaHJ/CMGCMgIVP2Oxe"
            },
            body: JSON.stringify(dados)
        });

        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }

        if (
            localStorage.getItem(CHAVE_PENDENCIA) === pendenciaAtual
        ) {

            localStorage.removeItem(CHAVE_PENDENCIA);

            localStorage.setItem(
                CHAVE_ULTIMO_SALVO,
                JSON.stringify(dados)
            );

            localStorage.setItem(
                CHAVE_MOVIMENTACOES,
                JSON.stringify(dados.movimentacoes)
            );

            localStorage.setItem(
                "dicionarioCategorias",
                JSON.stringify(dados.dicionarioCategorias)
            );

            indicarSalvo();
        }

        console.log("Sincronização com JSONBin concluída.");

        return true;

    } catch (erro) {

        indicarErro();

        console.error("Falha ao salvar no JSONBin:", erro);

        return false;
    }
}

async function salvarDados() {

    const movimentacoes = JSON.parse(
        localStorage.getItem(CHAVE_MOVIMENTACOES) || "[]"
    );

    const categorias = JSON.parse(
        localStorage.getItem("dicionarioCategorias") || "{}"
    );

    const dados = {
        movimentacoes: movimentacoes,
        dicionarioCategorias: categorias
    };

    return await salvarNoJSONBin(dados);
}


/* ==========================================
   FORMATAÇÃO
========================================== */

function formatarValor(valor) {
    const numero = Number(valor) || 0;

    return (numero < 0 ? "-R$ " : "R$ ") +
        Math.abs(numero).toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
}

function converterValor(valor) {

    if (typeof valor === "number") {
        return valor;
    }

    if (!valor) return 0;

    let texto = String(valor)
        .replace(/R\$/gi, "")
        .replace(/\s/g, "")
        .trim();

    let negativo = texto.startsWith("-");

    texto = texto.replace(/-/g, "");

    if (texto.includes(",") && texto.includes(".")) {

        // Formato brasileiro: 1.250,15
        texto = texto.replace(/\./g, "").replace(",", ".");

    } else if (texto.includes(",")) {

        // Formato brasileiro: 30,50
        texto = texto.replace(",", ".");

    } else if (texto.includes(".")) {

        // Formato decimal: 30.50
        // Se houver três dígitos após o ponto, considera separador de milhar.
        const partes = texto.split(".");

        if (partes.length > 1 && partes[partes.length - 1].length === 3) {
            texto = texto.replace(/\./g, "");
        }
    }

    const numero = Number(texto);

    if (!Number.isFinite(numero)) return 0;

    return negativo ? -numero : numero;
}

function formatarDataExcel(data) {
    if (!data) return "";

    const partes = String(data).split("-");

    if (partes.length !== 3) return "";

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function dataAtual() {
    const hoje = new Date();

    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}


/* ==========================================
   RENDERIZAÇÃO DA TABELA
========================================== */


function renderizarMovimentacoes() {
    const tbody = document.getElementById("corpoMovimentacoes");
    const filtro = document.getElementById("filtroMovimentacoes");

    tbody.innerHTML = "";

    // Separa os termos por vírgula
    const termos = filtro
        ? filtro.value
            .split(",")
            .map(t => normalizarTextoMovimentacao(t.trim()))
            .filter(Boolean)
        : [];

    // Cria uma linha de pesquisa com todos os dados
    const movimentacoesFiltradas = movimentacoes
        .map((mov, index) => {

            // Formata a data para DD/MM/AAAA
            let dataFormatada = mov.data || "";

            if (/^\d{4}-\d{2}-\d{2}$/.test(dataFormatada)) {
                dataFormatada = dataFormatada.split("-").reverse().join("/");
            }

            const linhaPesquisa = normalizarTextoMovimentacao([
                mov.descricao,
                formatarValor(mov.valor),
                dataFormatada,
                mov.tipo
            ].join(" - "));

            return {
                mov,
                index,
                linhaPesquisa
            };
        })
        .filter(({ mov, linhaPesquisa }) => {

            return termos.length === 0 ||
                termos.every(termo => {

                    // Verifica se o termo corresponde exatamente a um tipo
                    const tipoEncontrado = TIPOS_MOVIMENTACAO.find(
                        tipo => normalizarTextoMovimentacao(tipo) === termo
                    );

                    if (tipoEncontrado) {
                        return normalizarTextoMovimentacao(mov.tipo) === termo;
                    }

                    // Pesquisa nas demais informações da movimentação
                    return linhaPesquisa.includes(termo);
                });
        });

    // Renderiza as movimentações encontradas
    movimentacoesFiltradas.forEach(({ mov, index }) => {

        const tr = document.createElement("tr");
		
		const classeTipo = obterClasseTipoMovimentacao(mov.tipo);

		if (classeTipo) {
			tr.classList.add(classeTipo);
		}

        const valor = Number(mov.valor) || 0;

        const classeValor = valor < 0
            ? "valor-negativo"
            : "valor-positivo";

        tr.innerHTML = `
            <td>
                <input
                    type="text"
                    value="${escaparHTML(mov.descricao)}"
                    placeholder="Descrição da movimentação"
                    data-index="${index}"
                    data-campo="descricao"
                >
            </td>

            <td>
                <input
                    type="text"
                    value="${formatarValor(mov.valor)}"
                    class="${classeValor}"
                    data-index="${index}"
                    data-campo="valor"
                    inputmode="decimal"
                >
            </td>

            <td>
                <input
                    type="date"
                    value="${escaparHTML(mov.data)}"
                    data-index="${index}"
                    data-campo="data"
                >
            </td>

            <td>
                <select
                    data-index="${index}"
                    data-campo="tipo"
                >
                    ${TIPOS_MOVIMENTACAO.map(tipo => `
                        <option
                            value="${escaparHTML(tipo)}"
                            ${mov.tipo === tipo ? "selected" : ""}
                        >
                            ${tipo}
                        </option>
                    `).join("")}
                </select>
            </td>

            <td>
                <button
                    class="btn-excluir-mov"
                    title="Excluir movimentação"
                    onclick="excluirMovimentacao(${index})"
                >
                    ×
                </button>
            </td>
        `;

        tbody.appendChild(tr);
		
		const selectTipo = tr.querySelector('select[data-campo="tipo"]');

		selectTipo.addEventListener("change", function () {

			// Atualiza o tipo da movimentação.
			movimentacoes[index].tipo = this.value;

			// Remove todas as classes de cores anteriores.
			tr.classList.remove(
				"tipo-receitas",
				"tipo-despesas",
				"tipo-cartoes",
				"tipo-investimentos",
				"tipo-receitas-nao-oper",
				"tipo-saidas-nao-oper"
			);

			// Aplica a nova cor imediatamente.
			const novaClasse = obterClasseTipoMovimentacao(this.value);

			if (novaClasse) {
				tr.classList.add(novaClasse);
			}

		});
    });

    // Atualiza o total de movimentações cadastradas
    document.getElementById("totalMovimentacoes").textContent =
        movimentacoes.length;

    // Atualiza o contador do filtro
    const contador = document.getElementById(
        "contadorFiltroMovimentacoes"
    );

    if (contador) {
        contador.textContent = termos.length > 0
            ? `${movimentacoesFiltradas.length} de ${movimentacoes.length} movimentações encontradas`
            : `${movimentacoes.length} movimentações`;
    }

    // Atualiza o painel de resultados, caso exista
    const resultado = document.getElementById(
        "resultadoFiltroMovimentacoes"
    );

    const soma = document.getElementById(
        "somaFiltroMovimentacoes"
    );

    if (resultado) {
        resultado.hidden = termos.length === 0;
    }

    if (soma) {
        const totalFiltrado = movimentacoesFiltradas.reduce(
            (total, item) => total + (Number(item.mov.valor) || 0),
            0
        );

        soma.textContent = `Total: ${formatarValor(totalFiltrado)}`;
    }

    // Mensagem quando não houver resultados
    if (movimentacoesFiltradas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center; padding:25px; color:var(--texto-secundario);">
                    Nenhuma movimentação encontrada.
                </td>
            </tr>
        `;
    }
}


function obterClasseTipoMovimentacao(tipo) {

    const tipoClasse = {
        "RECEITAS": "tipo-receitas",
        "DESPESAS": "tipo-despesas",
        "CARTÕES": "tipo-cartoes",
        "CARTOES": "tipo-cartoes",
        "INVESTIMENTOS": "tipo-investimentos",
        "RECEITAS NÃO-OPER.": "tipo-receitas-nao-oper",
        "RECEITAS NAO-OPER.": "tipo-receitas-nao-oper",
        "SAÍDAS NÃO-OPER.": "tipo-saidas-nao-oper",
        "SAIDAS NAO-OPER.": "tipo-saidas-nao-oper"
    };

    const tipoNormalizado = String(tipo || "")
        .trim()
        .toUpperCase();

    return tipoClasse[tipoNormalizado] || "";
}


function normalizarTextoMovimentacao(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function limparFiltroMovimentacoes() {
    document.getElementById("filtroMovimentacoes").value = "";
    renderizarMovimentacoes();
}


/* ==========================================
   EDIÇÃO DOS REGISTROS
========================================== */

document.getElementById("corpoMovimentacoes")
    .addEventListener("change", evento => {

        const campo = evento.target;

        if (!campo.dataset.campo) return;

        const index = Number(campo.dataset.index);
        const propriedade = campo.dataset.campo;

        if (!movimentacoes[index]) return;

        if (propriedade === "valor") {

            movimentacoes[index].valor = ajustarSinalMovimentacao(
                converterValor(campo.value),
                movimentacoes[index].tipo
            );

        } else {

            movimentacoes[index][propriedade] = campo.value;

            if (propriedade === "tipo") {
                movimentacoes[index].valor = ajustarSinalMovimentacao(
                    movimentacoes[index].valor,
                    campo.value
                );
            }
        }

        salvarMovimentacoes();
        renderizarMovimentacoes();
    });

document.getElementById("corpoMovimentacoes")
    .addEventListener("change", evento => {

        const campo = evento.target;

        if (!campo.dataset.campo) return;

        const index = Number(campo.dataset.index);
        const propriedade = campo.dataset.campo;

        if (!movimentacoes[index]) return;

        movimentacoes[index][propriedade] =
            propriedade === "valor"
                ? converterValor(campo.value)
                : campo.value;

        salvarMovimentacoes();
    });


/* ==========================================
   ADICIONAR MOVIMENTAÇÃO
========================================== */

function adicionarMovimentacao() {

    movimentacoes.push({
        descricao: "",
        valor: 0,
        data: dataAtual(),
        tipo: "DESPESAS"
    });

    salvarMovimentacoes();
    renderizarMovimentacoes();

    const campos = document.querySelectorAll(
        '#corpoMovimentacoes input[data-campo="descricao"]'
    );

    campos[campos.length - 1]?.focus();
}


/* ==========================================
   EXCLUIR MOVIMENTAÇÃO
========================================== */

function excluirMovimentacao(index) {

    if (!movimentacoes[index]) return;

    movimentacoes.splice(index, 1);

    salvarMovimentacoes();
    renderizarMovimentacoes();
}


/* ==========================================
   EXPORTAR PARA EXCEL
========================================== */

function exportarMovimentacoes() {

    if (!movimentacoes.length) {
        alert("Não existem movimentações para exportar.");
        return;
    }

    const cabecalho = [
        "Descrição",
        "Valor",
        "Data",
        "Tipo"
    ];

    const linhas = movimentacoes.map(mov => {

        let data = "";

        if (mov.data) {
            const [ano, mes, dia] = mov.data.split("-");

            data = new Date(
                Number(ano),
                Number(mes) - 1,
                Number(dia)
            );
        }

        return [
            mov.descricao,
            Number(mov.valor) || 0,
            data,
            mov.tipo
        ];
    });

    const planilha = XLSX.utils.aoa_to_sheet([
        cabecalho,
        ...linhas
    ]);

    planilha["!cols"] = [
        { wch: 45 },
        { wch: 16 },
        { wch: 16 },
        { wch: 25 }
    ];

    for (let i = 2; i <= linhas.length + 1; i++) {

        const celulaValor = planilha[`B${i}`];
        const celulaData = planilha[`C${i}`];

        if (celulaValor) {
            celulaValor.z = 'R$ #,##0.00;[Red]-R$ #,##0.00';
        }

        if (celulaData) {
            celulaData.z = "dd/mm/yyyy";
        }
    }

    const arquivo = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
        arquivo,
        planilha,
        "Movimentações"
    );

    XLSX.writeFile(
        arquivo,
        "movimentacoes_financeiras.xlsx"
    );
}


/* ==========================================
   CONVERTER DATA DA PLANILHA
========================================== */

function converterDataExcel(valor) {

    if (!valor) return "";

    // Data reconhecida pelo Excel
    if (valor instanceof Date && !isNaN(valor)) {
        const ano = valor.getFullYear();
        const mes = String(valor.getMonth() + 1).padStart(2, "0");
        const dia = String(valor.getDate()).padStart(2, "0");

        return `${ano}-${mes}-${dia}`;
    }

    // Número serial do Excel
    if (typeof valor === "number") {
        const data = XLSX.SSF.parse_date_code(valor);

        if (!data) return "";

        return [
            data.y,
            String(data.m).padStart(2, "0"),
            String(data.d).padStart(2, "0")
        ].join("-");
    }

    // Data no formato DD/MM/AAAA
    const texto = String(valor).trim();

    const brasileira = texto.match(
        /^(\d{2})\/(\d{2})\/(\d{4})$/
    );

    if (brasileira) {
        return `${brasileira[3]}-${brasileira[2]}-${brasileira[1]}`;
    }

    // Data no formato AAAA-MM-DD
    const iso = texto.match(
        /^(\d{4})-(\d{2})-(\d{2})$/
    );

    if (iso) return texto;

    return "";
}


/* ==========================================
   IMPORTAR EXCEL
========================================== */

async function importarMovimentacoes(evento) {

    const arquivo = evento.target.files[0];

    if (!arquivo) return;

    try {

        const dados = await arquivo.arrayBuffer();

        const workbook = XLSX.read(dados, {
            type: "array",
            cellDates: true
        });

        const primeiraAba = workbook.Sheets[
            workbook.SheetNames[0]
        ];

        const linhas = XLSX.utils.sheet_to_json(
            primeiraAba,
            {
                header: 1,
                defval: "",
                raw: true
            }
        );

        if (linhas.length < 2) {
            alert("A planilha não possui registros.");
            return;
        }

        const cabecalho = linhas[0].map(item =>
            String(item).trim().toLowerCase()
        );

        const colunas = {
            descricao: cabecalho.indexOf("descrição") !== -1
                ? cabecalho.indexOf("descrição")
                : cabecalho.indexOf("descricao"),

            valor: cabecalho.indexOf("valor"),

            data: cabecalho.indexOf("data"),

            tipo: cabecalho.indexOf("tipo")
        };

        if (Object.values(colunas).some(indice => indice === -1)) {
            alert(
                "A planilha precisa conter as quatro colunas: Descrição, Valor, Data e Tipo."
            );
            return;
        }

        const novosRegistros = [];

        linhas.slice(1).forEach(linha => {

            const descricao = String(
                linha[colunas.descricao] ?? ""
            ).trim();

            const valor = converterValor(
                linha[colunas.valor]
            );

            const data = converterDataExcel(
                linha[colunas.data]
            );

            const tipo = String(
                linha[colunas.tipo] ?? ""
            ).trim().toUpperCase();

            if (
                !descricao ||
                !data ||
                !TIPOS_MOVIMENTACAO.includes(tipo)
            ) {
                return;
            }

            novosRegistros.push({
                descricao,
                valor,
                data,
                tipo
            });
        });

        if (!novosRegistros.length) {
            alert("Nenhuma movimentação válida foi encontrada.");
            return;
        }

        movimentacoes = novosRegistros;

        salvarMovimentacoes();
        renderizarMovimentacoes();

        alert(
            `${novosRegistros.length} movimentação(ões) importada(s) com sucesso!`
        );

    } catch (erro) {

        console.error("Erro ao importar Excel:", erro);

        alert("Não foi possível importar a planilha.");

    } finally {

        evento.target.value = "";

    }
}

function ajustarSinalMovimentacao(valor, tipo) {

    const tiposPositivos = [
        "RECEITAS",
        "RECEITAS NÃO-OPER."
    ];

    const numero = Math.abs(Number(valor) || 0);

    return tiposPositivos.includes(tipo)
        ? numero
        : -numero;
}


/* ==========================================
   Dados
========================================== */
var dadosFinanceiros = gerarDicionarioFinanceiro();

function gerarDicionarioFinanceiro() {

    const resultado = {};

    movimentacoes.forEach(mov => {

        if (!mov.data) return;

        const [ano, mes, dia] = mov.data.split("-");

        const nomesMeses = [
            "Janeiro", "Fevereiro", "Março",
            "Abril", "Maio", "Junho",
            "Julho", "Agosto", "Setembro",
            "Outubro", "Novembro", "Dezembro"
        ];

        const nomeMes = nomesMeses[Number(mes) - 1];

        const chave = `${nomeMes}-${ano}`;

        // Cria o mês caso ainda não exista
        if (!resultado[chave]) {

            resultado[chave] = {
                "Totais": {
                    "DESPESAS": 0,
                    "RECEITAS": 0,
                    "CARTÕES": 0,
                    "RECEITAS NÃO-OPER.": 0,
                    "INVESTIMENTOS": 0,
                    "SAÍDAS NÃO-OPER.": 0
                },

                "movimentações": {}
            };
        }

        const grupo = resultado[chave];

        const valor = Number(mov.valor) || 0;

        // Soma o valor ao tipo correspondente
        grupo.Totais[mov.tipo] += valor;

        // Adiciona a movimentação
        const numero = Object.keys(
            grupo["movimentações"]
        ).length + 1;

        grupo["movimentações"][numero] = {
            "Descrição": mov.descricao,
            "Valor": valor,
            "Data": `${dia}/${mes}/${ano}`,
            "Tipo": mov.tipo
        };

    });

    return resultado;
}


/* ==========================================
   INICIALIZAÇÃO
========================================== */

carregarMovimentacoes();



/* ==========================================
   FLUXO DE CAIXA
========================================== */

const fluxoMeses = [
    "Janeiro", "Fevereiro", "Março",
    "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro",
    "Outubro", "Novembro", "Dezembro"
];

const fluxoTipos = [
    "DESPESAS",
    "RECEITAS",
    "CARTÕES",
    "RECEITAS NÃO-OPER.",
    "INVESTIMENTOS",
    "SAÍDAS NÃO-OPER."
];

let fluxoMostrarDetalhes = true;


/* ==========================================
   ACESSO AOS DADOS
========================================== */

function obterDadosFluxo() {

    if (typeof movimentacoes === "undefined") {
        return [];
    }

    return movimentacoes;
}


/* ==========================================
   FORMATAÇÃO
========================================== */

function formatarValorFluxo(valor) {

    const numero = Number(valor) || 0;

    if (numero === 0) return "R$ –";

    const formatado = Math.abs(numero).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    return numero < 0
        ? `-R$ ${formatado}`
        : `R$ ${formatado}`;
}


function formatarPercentualFluxo(valor) {

    return (Number(valor) || 0).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + "%";
}


function escaparFluxo(texto) {

    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}


function somarFluxo(valores) {

    const total = valores.reduce(
        (soma, valor) => soma + (Number(valor) || 0),
        0
    );

    return Math.round((total + Number.EPSILON) * 100) / 100;
}


/* ==========================================
   CONVERTER DATA
========================================== */

function obterMesAnoFluxo(data) {

    if (!data) return null;

    const partes = String(data).split("-");

    if (partes.length !== 3) return null;

    return {
        ano: Number(partes[0]),
        mes: Number(partes[1]),
        dia: Number(partes[2])
    };
}


/* ==========================================
   ORGANIZAR MOVIMENTAÇÕES POR MÊS
========================================== */

function organizarDadosFluxo(anoSelecionado) {

    const dados = obterDadosFluxo();

    const resultado = {};

    fluxoMeses.forEach((mes, indice) => {

        resultado[indice + 1] = {
            categorias: {},
            detalhes: {}
        };

        fluxoTipos.forEach(tipo => {

            resultado[indice + 1].categorias[tipo] = 0;
            resultado[indice + 1].detalhes[tipo] = {};

        });

    });

    dados.forEach(mov => {

        const data = obterMesAnoFluxo(mov.data);

        if (!data || data.ano !== Number(anoSelecionado)) {
            return;
        }

        const tipo = mov.tipo;

        if (!fluxoTipos.includes(tipo)) return;

        const mes = data.mes;

        const valor = Number(mov.valor) || 0;

        const descricao = String(mov.descricao || "").trim();

        if (!descricao || mes < 1 || mes > 12) return;

        const grupo = resultado[mes];

        grupo.categorias[tipo] += valor;

        if (!grupo.detalhes[tipo][descricao]) {
            grupo.detalhes[tipo][descricao] = 0;
        }

        grupo.detalhes[tipo][descricao] += valor;

    });

    return resultado;
}


/* ==========================================
   CALCULAR RESULTADOS MENSAIS
========================================== */

function calcularResultadosFluxo(categorias) {

    const receitas = categorias["RECEITAS"];

    const despesas = categorias["DESPESAS"];

    const cartoes = categorias["CARTÕES"];

    const investimentos = categorias["INVESTIMENTOS"];

    const gastosNaoOperacionais =
        categorias["SAÍDAS NÃO-OPER."];

    const receitasNaoOperacionais =
        categorias["RECEITAS NÃO-OPER."];

    const margemContribuicao = receitas + despesas;

    const lucroAntesInvestimentos =
        margemContribuicao + cartoes;

    const lucroAposInvestimentos =
        lucroAntesInvestimentos + investimentos;

    const lucroLiquido =
        lucroAposInvestimentos +
        gastosNaoOperacionais +
        receitasNaoOperacionais;

    return {
        "RECEITAS": receitas,

        "DESPESAS": despesas,

        "MARGEM DE CONTRIBUIÇÃO":
            margemContribuicao,

        "CARTÕES": cartoes,

        "LUCRO OPERAC. (antes dos inv.)":
            lucroAntesInvestimentos,

        "INVESTIMENTOS": investimentos,

        "LUCRO OPERAC. (pós inv.)":
            lucroAposInvestimentos,

        "GASTOS NÃO-OPERACIONAIS":
            gastosNaoOperacionais,

        "RECEITAS NÃO-OPERACIONAIS":
            receitasNaoOperacionais,

        "LUCRO LÍQUIDO":
            lucroLiquido
    };
}


/* ==========================================
   DEFINIÇÃO DAS LINHAS
========================================== */

const estruturaFluxo = [

    {
        titulo: "RECEITAS",
        sinal: "+",
        tipo: "RECEITAS",
        categoria: true
    },

    {
        titulo: "DESPESAS",
        sinal: "-",
        tipo: "DESPESAS",
        categoria: true
    },

    {
        titulo: "MARGEM DE CONTRIBUIÇÃO",
        sinal: "=",
        resultado: true
    },

    {
        titulo: "CARTÕES",
        sinal: "-",
        tipo: "CARTÕES",
        categoria: true
    },

    {
        titulo: "LUCRO OPERAC. (antes dos inv.)",
        sinal: "=",
        resultado: true
    },

    {
        titulo: "INVESTIMENTOS",
        sinal: "-",
        tipo: "INVESTIMENTOS",
        categoria: true
    },

    {
        titulo: "LUCRO OPERAC. (pós inv.)",
        sinal: "=",
        resultado: true
    },

    {
        titulo: "GASTOS NÃO-OPERACIONAIS",
        sinal: "-",
        tipo: "SAÍDAS NÃO-OPER.",
        categoria: true
    },

    {
        titulo: "RECEITAS NÃO-OPERACIONAIS",
        sinal: "+",
        tipo: "RECEITAS NÃO-OPER.",
        categoria: true
    },

    {
        titulo: "LUCRO LÍQUIDO",
        sinal: "=",
        resultado: true,
        final: true
    }

];


/* ==========================================
   CÁLCULO DOS PERCENTUAIS
========================================== */

function percentualFluxo(valor, base) {

    if (!base) return 0;

    return (valor / base) * 100;
}


/* ==========================================
   CRIAR CÉLULAS
========================================== */

function criarCelulasFluxo(valores, percentuais, negativo = false) {

    let html = "";

    valores.forEach((valor, indice) => {

        const numeroMes = indice + 1;

        html += `
            <td data-mes="${numeroMes}">
                ${formatarValorFluxo(valor)}
            </td>

            <td data-mes="${numeroMes}">
                ${formatarPercentualFluxo(percentuais[indice])}
            </td>
        `;

        if (indice !== 11) {
            html += `
                <td class="fluxo-espacador"
                    data-mes="${numeroMes}"></td>
            `;
        }

    });

    return html;
}


/* ==========================================
   CABEÇALHO DA TABELA
========================================== */


function renderizarCabecalhoFluxo() {

    const cabecalho = document.getElementById("fluxoCabecalhoTabela");

    const trimestres = [
        "1º TRIMESTRE",
        "2º TRIMESTRE",
        "3º TRIMESTRE",
        "4º TRIMESTRE"
    ];

    let linhaTrimestres = `<tr>
        <th rowspan="2">DESCRIÇÃO</th>`;

    trimestres.forEach((nome, indice) => {

        const trimestre = indice + 1;

        linhaTrimestres += `
            <th colspan="8" data-trimestre="${trimestre}">
                ${nome}
            </th>`;

        if (indice !== 3) {
            linhaTrimestres += `
                <th class="fluxo-espacador"
                    data-separador-trimestre="true"></th>`;
        }

    });

    linhaTrimestres += `
        <th colspan="2" rowspan="2" class="fluxo-coluna-anual">
            TOTAL ANUAL
        </th>
    </tr>`;

    let linhaMeses = "<tr>";

    fluxoMeses.forEach((mes, indice) => {

        const numeroMes = indice + 1;

        linhaMeses += `
            <th colspan="2" data-mes="${numeroMes}">
                ${mes.toUpperCase()}
            </th>`;

        if (indice !== 11) {
            linhaMeses += `
                <th class="fluxo-espacador"
                    data-mes="${numeroMes}"></th>`;
        }

    });

    linhaMeses += "</tr>";

    cabecalho.innerHTML = linhaTrimestres + linhaMeses;
}


/* ==========================================
   GERAR LINHA DA TABELA
========================================== */

function gerarLinhaFluxo(
    titulo,
    valores,
    percentuais,
    classe = "",
    sinal = "",
    detalhes = false
) {

    const total = somarFluxo(valores);

    const totalPercentual = percentuais.length
        ? percentuais[12] || 0
        : 0;

    const identificacao = detalhes
        ? escaparFluxo(titulo)
        : `${sinal ? `(${sinal}) ` : ""}${escaparFluxo(titulo)}`;

    const classeValor = total < 0
        ? "fluxo-negativo"
        : "";

    let html = `
        <tr class="${classe}">

            <td title="${escaparFluxo(titulo)}">
                ${identificacao}
            </td>

            ${criarCelulasFluxo(valores, percentuais)}

            <td class="${classeValor} fluxo-coluna-anual">
                ${formatarValorFluxo(total)}
            </td>

            <td class="fluxo-percentual fluxo-coluna-anual">
                ${formatarPercentualFluxo(totalPercentual)}
            </td>

        </tr>
    `;

    return html;
}


/* ==========================================
   GERAR LINHA DE DETALHAMENTO
========================================== */

function gerarLinhaDetalheFluxo(
    descricao,
    valores,
    percentuais
) {

    return gerarLinhaFluxo(
        descricao,
        valores,
        percentuais,
        "fluxo-linha-detalhe",
        "",
        true
    );

}


/* ==========================================
   RENDERIZAR FLUXO DE CAIXA
========================================== */

function renderizarFluxoCaixa() {
    filtrarTrimestreFluxo(0);

    const seletorAno = document.getElementById("fluxoAno");

    const corpo = document.getElementById("fluxoCorpoTabela");

    if (!seletorAno || !corpo) return;

    // Monta os títulos dos trimestres e meses
    renderizarCabecalhoFluxo();

    const ano = Number(seletorAno.value);

    const dados = organizarDadosFluxo(ano);

    const categoriasMensais = {};

    const resultadosMensais = {};

    // Calcula os totais de cada mês
    fluxoMeses.forEach((mes, indice) => {

        const numeroMes = indice + 1;

        const categorias = dados[numeroMes].categorias;

        categoriasMensais[numeroMes] = categorias;

        resultadosMensais[numeroMes] =
            calcularResultadosFluxo(categorias);

    });

    let html = "";

    // Percorre a estrutura do fluxo
    estruturaFluxo.forEach(linha => {

        const valores = [];

        const percentuais = [];

        // Valores de janeiro a dezembro
        for (let mes = 1; mes <= 12; mes++) {

            const categorias = categoriasMensais[mes];

            const resultados = resultadosMensais[mes];

            let valor = 0;

            let base = categorias["RECEITAS"];

            if (linha.resultado) {

                valor = resultados[linha.titulo];

            } else {

                valor = categorias[linha.tipo];

                // Exibe as categorias sempre positivas
                valor = Math.abs(valor);

            }

            valores.push(valor);

            if (linha.resultado) {

                percentuais.push(
                    percentualFluxo(valor, base)
                );

            } else {

                percentuais.push(
                    percentualFluxo(valor, base)
                );

            }

        }

        // Total anual de receitas
        const totalReceitas = somarFluxo(
            Array.from({ length: 12 }, (_, i) =>
                categoriasMensais[i + 1]["RECEITAS"]
            )
        );

        const totalLinha = somarFluxo(valores);

        // Percentual anual
        let percentualAnual;

        if (linha.resultado) {

            percentualAnual = percentualFluxo(
                totalLinha,
                totalReceitas
            );

        } else {

            percentualAnual = percentualFluxo(
                totalLinha,
                totalReceitas
            );

        }

        percentuais.push(percentualAnual);

        let classe = "";

        if (linha.final) {

            classe = "fluxo-linha-final";

        } else if (linha.resultado) {

            classe = "fluxo-linha-resultado";

            if (
                linha.titulo.includes("LUCRO OPERAC.")
            ) {
                classe += " fluxo-linha-resultado-operacional";
            }

        } else {

            const classesCategorias = {
                "RECEITAS": "fluxo-grupo-receitas",
                "DESPESAS": "fluxo-grupo-despesas",
                "CARTÕES": "fluxo-grupo-cartoes",
                "INVESTIMENTOS": "fluxo-grupo-investimentos",
                "SAÍDAS NÃO-OPER.": "fluxo-grupo-saidas",
                "RECEITAS NÃO-OPER.": "fluxo-grupo-receitas-extra"
            };

            classe = "fluxo-linha-grupo " +
                (classesCategorias[linha.tipo] || "");
        }

        html += gerarLinhaFluxo(
            linha.titulo,
            valores,
            percentuais,
            classe,
            linha.sinal
        );

        // Detalhamento dos itens
        if (
            linha.categoria &&
            fluxoMostrarDetalhes
        ) {

            // Identifica todas as descrições do tipo no ano
            const descricoes = new Set();

            for (let mes = 1; mes <= 12; mes++) {

                Object.keys(
                    dados[mes].detalhes[linha.tipo]
                ).forEach(descricao => {
                    descricoes.add(descricao);
                });

            }

            descricoes.forEach(descricao => {

                const valoresDetalhe = [];

                const percentuaisDetalhe = [];

                for (let mes = 1; mes <= 12; mes++) {

                    const valor = Math.abs(
                        dados[mes].detalhes[linha.tipo][descricao] || 0
                    );

                    const totalCategoria = Math.abs(
                        categoriasMensais[mes][linha.tipo]
                    );

                    valoresDetalhe.push(valor);

                    percentuaisDetalhe.push(
                        percentualFluxo(valor, totalCategoria)
                    );

                }

                const totalDetalhe = somarFluxo(
                    valoresDetalhe
                );

                const totalCategoriaAnual = Math.abs(
                    somarFluxo(
                        Array.from({ length: 12 }, (_, i) =>
                            categoriasMensais[i + 1][linha.tipo]
                        )
                    )
                );

                percentuaisDetalhe.push(
                    percentualFluxo(
                        totalDetalhe,
                        totalCategoriaAnual
                    )
                );

                html += gerarLinhaDetalheFluxo(
                    descricao,
                    valoresDetalhe,
                    percentuaisDetalhe
                );

            });

        }

    });

    corpo.innerHTML = html;

    document.getElementById("fluxoStatus").textContent =
        `Fluxo de caixa de ${ano} atualizado.`;
}


/* ==========================================
   ALTERNAR DETALHES
========================================== */

function alternarDetalhesFluxo() {
    let __ = trimestreFluxo;

    fluxoMostrarDetalhes = !fluxoMostrarDetalhes;

    const botao = document.getElementById(
        "fluxoAlternarDetalhes"
    );

    botao.textContent = fluxoMostrarDetalhes
        ? "Ocultar detalhes"
        : "Mostrar detalhes";

    renderizarFluxoCaixa();
    filtrarTrimestreFluxo(__);
}


/* ==========================================
   CARREGAR ANOS DISPONÍVEIS
========================================== */

function carregarAnosFluxo() {

    const seletor = document.getElementById("fluxoAno");

    if (!seletor) return;

    const dados = obterDadosFluxo();

    const anos = new Set();

    dados.forEach(mov => {

        const data = obterMesAnoFluxo(mov.data);

        if (data && data.ano) {
            anos.add(data.ano);
        }

    });

    // Inclui o ano atual mesmo sem movimentações
    anos.add(new Date().getFullYear());

    const anoAnterior = Number(seletor.value);

    const listaAnos = Array.from(anos).sort(
        (a, b) => b - a
    );

    seletor.innerHTML = listaAnos.map(ano => `
        <option value="${ano}">${ano}</option>
    `).join("");

    // Mantém o ano selecionado quando atualizar
    if (anos.has(anoAnterior)) {

        seletor.value = anoAnterior;

    } else {

        seletor.value = new Date().getFullYear();

    }

    renderizarFluxoCaixa();
}

let trimestreFluxo = 0;
function filtrarTrimestreFluxo(trimestre) {

    trimestreFluxo = trimestre;

    const tabela = document.getElementById("fluxoTabela");

    if (!tabela) return;

    // Atualiza os botões
    document.querySelectorAll(".fluxo-btn-trimestre").forEach(botao => {

        botao.classList.remove("ativo");

        if (
            (trimestre === 0 && botao.textContent.trim() === "Anual") ||
            botao.textContent.trim() === `${trimestre}º Trimestre`
        ) {
            botao.classList.add("ativo");
        }

    });

    // Define os meses que devem permanecer visíveis
    const primeiroMes = trimestre === 0
        ? 1
        : (trimestre - 1) * 3 + 1;

    const ultimoMes = trimestre === 0
        ? 12
        : primeiroMes + 2;

    // Oculta ou mostra as colunas dos meses
    tabela.querySelectorAll("[data-mes]").forEach(elemento => {

        const mes = Number(elemento.dataset.mes);

        elemento.hidden = mes < primeiroMes || mes > ultimoMes;

    });

    // Oculta ou mostra o TOTAL ANUAL
    tabela.querySelectorAll(".fluxo-coluna-anual").forEach(elemento => {

        elemento.hidden = trimestre !== 0;

    });

    // Oculta ou mostra os títulos dos trimestres
    tabela.querySelectorAll("[data-trimestre]").forEach(elemento => {

        const numero = Number(elemento.dataset.trimestre);

        elemento.hidden = trimestre !== 0 && numero !== trimestre;

    });

    // Oculta os separadores entre trimestres no modo individual
    tabela.querySelectorAll("[data-separador-trimestre]").forEach(elemento => {

        elemento.hidden = trimestre !== 0;

    });

}

/* ==========================================
   EVENTOS
========================================== */

document.getElementById("fluxoAno").addEventListener("change", renderizarFluxoCaixa);



// ==========================================
// ANÁLISES ESTRATÉGICAS
// ==========================================

let analisesGraficos = {};

const analisesMeses = [
    "JANEIRO",
    "FEVEREIRO",
    "MARÇO",
    "ABRIL",
    "MAIO",
    "JUNHO",
    "JULHO",
    "AGOSTO",
    "SETEMBRO",
    "OUTUBRO",
    "NOVEMBRO",
    "DEZEMBRO"
];

const analisesMoeda = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
});

const analisesPercentual = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});


// ==========================================
// FORMATAÇÃO
// ==========================================

function formatarValorAnalises(valor) {

    return analisesMoeda.format(valor || 0);
}


function formatarPercentualAnalises(valor, base) {

    if (!base) return "—";

    return analisesPercentual.format((valor / base) * 100) + "%";
}


function escaparAnalises(texto) {

    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}


function converterValorAnalises(valor) {

    if (typeof valor === "number") {
        return Number.isFinite(valor) ? valor : 0;
    }

    let texto = String(valor ?? "").trim();

    if (!texto) return 0;

    texto = texto
        .replace(/\s/g, "")
        .replace(/R\$/gi, "");

    const negativo = texto.includes("-");

    texto = texto.replace(/[^\d.,]/g, "");

    if (texto.includes(",")) {
        texto = texto.replace(/\./g, "").replace(",", ".");
    }

    const numero = Number(texto);

    if (!Number.isFinite(numero)) return 0;

    return negativo ? -Math.abs(numero) : numero;
}


// ==========================================
// IDENTIFICAÇÃO DA DATA
// ==========================================

function obterDataAnalises(data) {

    if (!data) return null;

    // Formato DD/MM/AAAA
    const brasileira = String(data).match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
    );

    if (brasileira) {

        const dia = Number(brasileira[1]);
        const mes = Number(brasileira[2]);
        const ano = Number(brasileira[3]);

        if (
            mes < 1 || mes > 12 ||
            dia < 1 || dia > 31
        ) {
            return null;
        }

        return {
            ano,
            mes
        };
    }

    // Formato AAAA-MM-DD
    const iso = String(data).match(
        /^(\d{4})-(\d{1,2})-(\d{1,2})/
    );

    if (iso) {

        const ano = Number(iso[1]);
        const mes = Number(iso[2]);

        if (mes < 1 || mes > 12) return null;

        return {
            ano,
            mes
        };
    }

    // Outros formatos de data reconhecidos pelo JavaScript
    const dataConvertida = new Date(data);

    if (Number.isNaN(dataConvertida.getTime())) {
        return null;
    }

    return {
        ano: dataConvertida.getFullYear(),
        mes: dataConvertida.getMonth() + 1
    };
}


// ==========================================
// IDENTIFICAÇÃO DOS TIPOS
// ==========================================

function normalizarTipoAnalises(tipo) {

    return String(tipo ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toUpperCase()
        .replace(/\s+/g, " ");
}


function identificarTipoAnalises(tipo) {

    const normalizado = normalizarTipoAnalises(tipo);

    if (normalizado === "RECEITAS") {
        return "receitas";
    }

    if (normalizado === "DESPESAS") {
        return "despesas";
    }

    if (normalizado === "CARTOES") {
        return "cartoes";
    }

    if (normalizado === "INVESTIMENTOS") {
        return "investimentos";
    }

    if (
        normalizado === "RECEITAS NAO-OPER." ||
        normalizado === "RECEITAS NAO OPER." ||
        normalizado === "RECEITAS NAO OPERACIONAIS"
    ) {
        return "receitasNaoOperacionais";
    }

    if (
        normalizado === "SAIDAS NAO-OPER." ||
        normalizado === "SAIDAS NAO OPER." ||
        normalizado === "SAIDAS NAO OPERACIONAIS" ||
        normalizado === "GASTOS NAO-OPERACIONAIS"
    ) {
        return "gastosNaoOperacionais";
    }

    return null;
}


// ==========================================
// ORGANIZAÇÃO DOS DADOS
// ==========================================

function organizarDadosAnalises() {

    const dados = typeof movimentacoes !== "undefined"
        ? movimentacoes
        : [];

    const anos = {};

    dados.forEach(movimentacao => {

        const data = obterDataAnalises(movimentacao.data);

        if (!data) return;

        const tipo = identificarTipoAnalises(movimentacao.tipo);

        if (!tipo) return;

        const valor = Math.abs(
            converterValorAnalises(movimentacao.valor)
        );

        if (!anos[data.ano]) {

            anos[data.ano] = Array.from(
                { length: 12 },
                () => ({
                    receitas: 0,
                    despesas: 0,
                    cartoes: 0,
                    investimentos: 0,
                    receitasNaoOperacionais: 0,
                    gastosNaoOperacionais: 0
                })
            );
        }

        anos[data.ano][data.mes - 1][tipo] += valor;
    });

    return anos;
}


// ==========================================
// CÁLCULO DOS RESULTADOS
// ==========================================

function calcularResultadosAnalises(meses) {

    const resultados = meses.map(mes => {

        const margem =
            mes.receitas - mes.despesas;

        const lucroAntesInvestimentos =
            margem - mes.cartoes;

        const lucroAposInvestimentos =
            lucroAntesInvestimentos - mes.investimentos;

        const lucroLiquido =
            lucroAposInvestimentos +
            mes.receitasNaoOperacionais -
            mes.gastosNaoOperacionais;

        return {
            ...mes,
            margem,
            lucroAntesInvestimentos,
            lucroAposInvestimentos,
            lucroLiquido
        };
    });

    const total = {};

    const campos = [
        "receitas",
        "despesas",
        "cartoes",
        "investimentos",
        "receitasNaoOperacionais",
        "gastosNaoOperacionais",
        "margem",
        "lucroAntesInvestimentos",
        "lucroAposInvestimentos",
        "lucroLiquido"
    ];

    campos.forEach(campo => {
        total[campo] = resultados.reduce(
            (soma, mes) => soma + mes[campo],
            0
        );
    });

    return {
        meses: resultados,
        total
    };
}


// ==========================================
// CÉLULAS DA TABELA
// ==========================================

function criarCelulaAnalises(valor, classe = "") {

    return `
        <td class="${classe}">
            ${formatarValorAnalises(valor)}
        </td>
    `;
}


function criarCelulaPercentualAnalises(valor, receita) {

    return `
        <td class="analises-percentual">
            ${formatarPercentualAnalises(valor, receita)}
        </td>
    `;
}


function classeResultadoAnalises(valor) {

    if (valor > 0) return "analises-positivo";

    if (valor < 0) return "analises-negativo";

    return "analises-neutro";
}


// ==========================================
// CABEÇALHO DA TABELA
// ==========================================

function gerarCabecalhoAnalises() {

    return `
        <thead>

            <tr>

                <th rowspan="2">MÊS</th>

                <th rowspan="2" class="analises-grupo-receitas">
                    (+) RECEITAS
                </th>

                <th rowspan="2" class="analises-grupo-despesas">
                    (-) DESPESAS
                </th>

                <th colspan="2" class="analises-grupo-margem">
                    (=) MARGEM DE CONTRIBUIÇÃO
                </th>

                <th rowspan="2" class="analises-grupo-cartoes">
                    (-) CARTÕES
                </th>

                <th colspan="2" class="analises-grupo-lucro">
                    (=) LUCRO OPERAC. (antes dos inv.)
                </th>

                <th rowspan="2" class="analises-grupo-investimentos">
                    (-) INVESTIMENTOS
                </th>

                <th colspan="2" class="analises-grupo-lucro">
                    (=) LUCRO OPERAC. (pós inv.)
                </th>

                <th rowspan="2" class="analises-grupo-nao-operacional">
                    (+) RECEITAS NÃO-OPER.
                </th>

                <th rowspan="2" class="analises-grupo-nao-operacional">
                    (-) GASTOS NÃO-OPER.
                </th>

                <th colspan="2" class="analises-grupo-lucro">
                    (=) LUCRO LÍQUIDO
                </th>

            </tr>

            <tr>

                <th>R$</th>
                <th>%</th>

                <th>R$</th>
                <th>%</th>

                <th>R$</th>
                <th>%</th>

                <th>R$</th>
                <th>%</th>

            </tr>

        </thead>
    `;
}


// ==========================================
// GERAÇÃO DAS LINHAS
// ==========================================

function gerarLinhaAnalises(mes, nome, total = false) {

    const classeLinha = total
        ? "analises-total"
        : "";

    const classeResultado = valor =>
        `analises-resultado ${classeResultadoAnalises(valor)}`;

    return `
        <tr class="${classeLinha}">

            <td>${nome}</td>

            ${criarCelulaAnalises(mes.receitas, "analises-grupo-receitas")}

            ${criarCelulaAnalises(mes.despesas, "analises-grupo-despesas")}

            ${criarCelulaAnalises(mes.margem, classeResultado(mes.margem))}
            ${criarCelulaPercentualAnalises(mes.margem, mes.receitas)}

            ${criarCelulaAnalises(mes.cartoes, "analises-grupo-cartoes")}

            ${criarCelulaAnalises(
                mes.lucroAntesInvestimentos,
                classeResultado(mes.lucroAntesInvestimentos)
            )}

            ${criarCelulaPercentualAnalises(
                mes.lucroAntesInvestimentos,
                mes.receitas
            )}

            ${criarCelulaAnalises(
                mes.investimentos,
                "analises-grupo-investimentos"
            )}

            ${criarCelulaAnalises(
                mes.lucroAposInvestimentos,
                classeResultado(mes.lucroAposInvestimentos)
            )}

            ${criarCelulaPercentualAnalises(
                mes.lucroAposInvestimentos,
                mes.receitas
            )}

            ${criarCelulaAnalises(
                mes.receitasNaoOperacionais,
                "analises-grupo-nao-operacional"
            )}

            ${criarCelulaAnalises(
                mes.gastosNaoOperacionais,
                "analises-grupo-nao-operacional"
            )}

            ${criarCelulaAnalises(
                mes.lucroLiquido,
                classeResultado(mes.lucroLiquido)
            )}

            ${criarCelulaPercentualAnalises(
                mes.lucroLiquido,
                mes.receitas
            )}

        </tr>
    `;
}


// ==========================================
// TABELA ANUAL
// ==========================================


function gerarTabelaAnalises(ano, meses) {

    const calculo = calcularResultadosAnalises(meses);

    const linhas = calculo.meses.map((mes, indice) => {

        return gerarLinhaAnalises(
            mes,
            analisesMeses[indice]
        );

    }).join("");

    const linhaTotal = gerarLinhaAnalises(
        calculo.total,
        "ANO =",
        true
    );

    return `
        <div class="analises-ano">

            ${gerarIndicadoresAnuaisAnalises(calculo)}

            <div class="analises-secao">

                <div class="analises-ano-titulo">
                    <h3>Demonstrativo financeiro de ${ano}</h3>

                    <span>
                        Resultado anual:
                        ${formatarValorAnalises(calculo.total.lucroLiquido)}
                    </span>
                </div>

                <div class="analises-tabela-container">

                    <table class="analises-tabela">

                        ${gerarCabecalhoAnalises()}

                        <tbody>
                            ${linhas}
                            ${linhaTotal}
                        </tbody>

                    </table>

                </div>

            </div>

            ${gerarComparativoTrimestralAnalises(meses, calculo)}

            <div class="analises-secao">

                <div class="analises-ano-titulo">
                    <h3>Gráficos financeiros</h3>
                    <span>Comportamento mensal e trimestral</span>
                </div>

                <div class="analises-graficos">

                    <div class="analises-grafico-card">
                        <h4>Receitas x Despesas por mês</h4>
                        <canvas id="analisesReceitasDespesas${ano}"></canvas>
                    </div>

                    <div class="analises-grafico-card">
                        <h4>Evolução dos resultados</h4>
                        <canvas id="analisesResultados${ano}"></canvas>
                    </div>

                    <div class="analises-grafico-card analises-grafico-composicao">
                        <h4>Composição financeira do ano</h4>
                        <canvas id="analisesComposicao${ano}"></canvas>
                    </div>

                    <div class="analises-grafico-card">
                        <h4>Classes de movimentação por trimestre</h4>
                        <canvas id="analisesTrimestralClasses${ano}"></canvas>
                    </div>

                    <div class="analises-grafico-card">
                        <h4>Evolução do lucro líquido trimestral</h4>
                        <canvas id="analisesTrimestralResultado${ano}"></canvas>
                    </div>

                </div>

            </div>

        </div>
    `;
}


function gerarIndicadoresAnuaisAnalises(calculo) {

    const total = calculo.total;
    const meses = calculo.meses;

    const receitas = total.receitas || 0;
    const lucro = total.lucroLiquido || 0;

    const margemLiquida = receitas > 0
        ? (lucro / receitas) * 100
        : 0;

    const mediaReceitas = receitas / 12;
    const mediaDespesas = (total.despesas || 0) / 12;

    const mesesComMovimentacao = meses
        .map((mes, indice) => ({ ...mes, indice }))
        .filter(mes =>
            (mes.receitas || 0) +
            (mes.despesas || 0) +
            (mes.cartoes || 0) +
            (mes.investimentos || 0) +
            (mes.receitasNaoOperacionais || 0) +
            (mes.gastosNaoOperacionais || 0) > 0
        );

    const mesMaiorLucro = mesesComMovimentacao.length
        ? mesesComMovimentacao.reduce((melhor, atual) =>
            atual.lucroLiquido > melhor.lucroLiquido ? atual : melhor
        )
        : { lucroLiquido: 0, indice: 0 };

    const mesMenorLucro = mesesComMovimentacao.length
        ? mesesComMovimentacao.reduce((pior, atual) =>
            atual.lucroLiquido < pior.lucroLiquido ? atual : pior
        )
        : { lucroLiquido: 0, indice: 0 };

    const indiceMaior = mesMaiorLucro.indice;
    const indiceMenor = mesMenorLucro.indice;

    function indicador(titulo, valor, detalhe, classe = "") {

        return `
            <div class="analises-indicador-card">

                <span>${titulo}</span>

                <strong class="${classe}">
                    ${valor}
                </strong>

                <small>${detalhe}</small>

            </div>
        `;
    }

    return `
        <div class="analises-indicadores">

            <div class="analises-ano-titulo">
                <h3>Indicadores anuais</h3>
                <span>Visão geral do desempenho financeiro</span>
            </div>

            <div class="analises-indicadores-grid">

                ${indicador(
                    "Receitas totais",
                    formatarValorAnalises(receitas),
                    "Total recebido no ano",
                    "analises-positivo"
                )}

                ${indicador(
                    "Despesas totais",
                    formatarValorAnalises(total.despesas),
                    "Total de despesas no ano",
                    "analises-negativo"
                )}

                ${indicador(
                    "Investimentos",
                    formatarValorAnalises(total.investimentos),
                    "Total investido no ano"
                )}

                ${indicador(
                    "Lucro líquido",
                    formatarValorAnalises(lucro),
                    "Resultado final do ano",
                    lucro >= 0 ? "analises-positivo" : "analises-negativo"
                )}

                ${indicador(
                    "Margem líquida",
                    margemLiquida.toLocaleString("pt-BR", {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 1
                    }) + "%",
                    "Lucro líquido sobre as receitas"
                )}

                ${indicador(
                    "Média mensal de receitas",
                    formatarValorAnalises(mediaReceitas),
                    "Receita média por mês"
                )}

                ${indicador(
                    "Média mensal de despesas",
                    formatarValorAnalises(mediaDespesas),
                    "Despesa média por mês"
                )}

                ${indicador(
                    "Melhor mês",
                    analisesMeses[indiceMaior],
                    formatarValorAnalises(mesMaiorLucro.lucroLiquido),
                    "analises-positivo"
                )}

                ${indicador(
                    "Pior mês",
                    analisesMeses[indiceMenor],
                    formatarValorAnalises(mesMenorLucro.lucroLiquido),
                    mesMenorLucro.lucroLiquido >= 0
                        ? "analises-positivo"
                        : "analises-negativo"
                )}

            </div>

        </div>
    `;
}



/* =========================================
   COMPARAÇÃO TRIMESTRAL
========================================= */


function gerarComparativoTrimestralAnalises(meses, calculoAnual) {

    const trimestres = [
        { nome: "1º Trimestre", periodo: "Janeiro a Março", meses: meses.slice(0, 3) },
        { nome: "2º Trimestre", periodo: "Abril a Junho", meses: meses.slice(3, 6) },
        { nome: "3º Trimestre", periodo: "Julho a Setembro", meses: meses.slice(6, 9) },
        { nome: "4º Trimestre", periodo: "Outubro a Dezembro", meses: meses.slice(9, 12) }
    ];

    const resultados = trimestres.map(trimestre => ({
        ...trimestre,
        calculo: calcularResultadosAnalises(trimestre.meses)
    }));

    const indicadores = [
        { nome: "Receitas", campo: "receitas", tipo: "favoravel" },
        { nome: "Despesas", campo: "despesas", tipo: "inverso" },
        { nome: "Cartões", campo: "cartoes", tipo: "neutro" },
        { nome: "Investimentos", campo: "investimentos", tipo: "neutro" },
        { nome: "Receitas não operacionais", campo: "receitasNaoOperacionais", tipo: "favoravel" },
        { nome: "Saídas não operacionais", campo: "gastosNaoOperacionais", tipo: "inverso" },
        { nome: "Lucro líquido", campo: "lucroLiquido", tipo: "favoravel" }
    ];

    function percentual(valor) {

        return valor.toLocaleString("pt-BR", {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1
        }) + "%";
    }

    function variacao(anterior, atual) {

        const diferenca = atual - anterior;

        return {
            diferenca,
            percentual: anterior > 0
                ? (diferenca / anterior) * 100
                : null
        };
    }

    function classeVariacao(indicador, diferenca) {

        if (diferenca === 0 || indicador.tipo === "neutro") {
            return "analises-neutro";
        }

        const positivo = indicador.tipo === "favoravel"
            ? diferenca > 0
            : diferenca < 0;

        return positivo
            ? "analises-positivo"
            : "analises-negativo";
    }

    function textoVariacao(indicador, anterior, atual) {

        const resultado = variacao(anterior, atual);

        const sinal = resultado.diferenca > 0 ? "+" : "";

        const percentualTexto = resultado.percentual !== null
            ? `(${sinal}${percentual(resultado.percentual)})`
            : "(sem base percentual)";

        const verbo = resultado.diferenca > 0
            ? "aumentou"
            : resultado.diferenca < 0
                ? "diminuiu"
                : "permaneceu estável";

        return `
            <li>
                <strong>${indicador.nome}:</strong>
                <span class="${classeVariacao(indicador, resultado.diferenca)}">
                    ${verbo} ${resultado.diferenca !== 0 ? percentualTexto : ""}
                </span>.

                ${resultado.diferenca !== 0
                    ? `Passou de ${formatarValorAnalises(anterior)}
                       para ${formatarValorAnalises(atual)}.`
                    : `Permaneceu em ${formatarValorAnalises(atual)}.`
                }
            </li>
        `;
    }

    function gerarCards() {

        return resultados.map(trimestre => {

            const total = trimestre.calculo.total;

            return `
                <div class="analises-trimestre-card">

                    <div class="analises-trimestre-card-cabecalho">
                        <h4>${trimestre.nome}</h4>
                        <span>${trimestre.periodo}</span>
                    </div>

                    <div class="analises-trimestre-indicador">
                        <span>Receitas</span>
                        <strong class="analises-positivo">
                            ${formatarValorAnalises(total.receitas)}
                        </strong>
                    </div>

                    <div class="analises-trimestre-indicador">
                        <span>Despesas</span>
                        <strong class="analises-negativo">
                            ${formatarValorAnalises(total.despesas)}
                        </strong>
                    </div>

                    <div class="analises-trimestre-indicador">
                        <span>Cartões</span>
                        <strong>${formatarValorAnalises(total.cartoes)}</strong>
                    </div>

                    <div class="analises-trimestre-indicador">
                        <span>Investimentos</span>
                        <strong>${formatarValorAnalises(total.investimentos)}</strong>
                    </div>

                    <div class="analises-trimestre-indicador">
                        <span>Receitas não operacionais</span>
                        <strong>${formatarValorAnalises(total.receitasNaoOperacionais)}</strong>
                    </div>

                    <div class="analises-trimestre-indicador">
                        <span>Saídas não operacionais</span>
                        <strong>${formatarValorAnalises(total.gastosNaoOperacionais)}</strong>
                    </div>

                    <div class="analises-trimestre-resultado">
                        <span>Lucro líquido</span>
                        <strong class="${
                            total.lucroLiquido >= 0
                                ? "analises-positivo"
                                : "analises-negativo"
                        }">
                            ${formatarValorAnalises(total.lucroLiquido)}
                        </strong>
                    </div>

                </div>
            `;
        }).join("");
    }

    function gerarTabelaComparativa() {

        return `
            <div class="analises-tabela-container">

                <table class="analises-tabela analises-tabela-trimestral">

                    <thead>
                        <tr>
                            <th>Indicador</th>
                            <th>1º tri.</th>
                            <th>2º tri.</th>
                            <th>Variação</th>
                            <th>3º tri.</th>
                            <th>Variação</th>
                            <th>4º tri.</th>
                            <th>Variação</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${indicadores.map(indicador => {

                            const valores = resultados.map(
                                trimestre =>
                                    trimestre.calculo.total[indicador.campo] || 0
                            );

                            const v12 = variacao(valores[0], valores[1]);
                            const v23 = variacao(valores[1], valores[2]);
                            const v34 = variacao(valores[2], valores[3]);

                            function celulaVariacao(v) {

                                const sinal = v.diferenca > 0 ? "+" : "";

                                return `
                                    <td class="${classeVariacao(indicador, v.diferenca)}">
                                        <strong>
                                            ${v.percentual === null
                                                ? "—"
                                                : sinal + percentual(v.percentual)
                                            }
                                        </strong>
                                        <div class="analises-variacao-valor">
                                            ${sinal}${formatarValorAnalises(v.diferenca)}
                                        </div>
                                    </td>
                                `;
                            }

                            return `
                                <tr>
                                    <td>${indicador.nome}</td>
                                    <td>${formatarValorAnalises(valores[0])}</td>
                                    <td>${formatarValorAnalises(valores[1])}</td>
                                    ${celulaVariacao(v12)}
                                    <td>${formatarValorAnalises(valores[2])}</td>
                                    ${celulaVariacao(v23)}
                                    <td>${formatarValorAnalises(valores[3])}</td>
                                    ${celulaVariacao(v34)}
                                </tr>
                            `;

                        }).join("")}
                    </tbody>

                </table>

            </div>
        `;
    }

    function gerarParticipacaoAnual() {

        const classes = indicadores.filter(
            indicador => indicador.campo !== "lucroLiquido"
        );

        return `
            <div class="analises-tabela-container">

                <table class="analises-tabela analises-tabela-participacao">

                    <thead>
                        <tr>
                            <th>Classe</th>
                            <th>1º trimestre</th>
                            <th>2º trimestre</th>
                            <th>3º trimestre</th>
                            <th>4º trimestre</th>
                            <th>Total anual</th>
                        </tr>
                    </thead>

                    <tbody>

                        ${classes.map(indicador => {

                            const anual = calculoAnual.total[indicador.campo] || 0;

                            return `
                                <tr>
                                    <td>${indicador.nome}</td>

                                    ${resultados.map(trimestre => {

                                        const valor = trimestre.calculo.total[indicador.campo] || 0;

                                        const parte = anual > 0
                                            ? (valor / anual) * 100
                                            : null;

                                        return `
                                            <td>
                                                ${parte === null ? "—" : percentual(parte)}
                                            </td>
                                        `;

                                    }).join("")}

                                    <td>
                                        <strong>100%</strong>
                                        <div class="analises-variacao-valor">
                                            ${formatarValorAnalises(anual)}
                                        </div>
                                    </td>
                                </tr>
                            `;

                        }).join("")}

                    </tbody>

                </table>

            </div>
        `;
    }

    function gerarDiagnosticos() {

        return [1, 2, 3].map(indice => {

            const anterior = resultados[indice - 1];
            const atual = resultados[indice];

            const observacoes = indicadores.map(indicador => {

                const valorAnterior =
                    anterior.calculo.total[indicador.campo] || 0;

                const valorAtual =
                    atual.calculo.total[indicador.campo] || 0;

                return textoVariacao(
                    indicador,
                    valorAnterior,
                    valorAtual
                );

            }).join("");

            return `
                <div class="analises-comparacao-bloco">

                    <h4>
                        ${anterior.nome} para ${atual.nome}
                    </h4>

                    <ul>${observacoes}</ul>

                </div>
            `;

        }).join("");
    }

    return `
        <div class="analises-trimestral">

            <div class="analises-trimestres-cards">
                ${gerarCards()}
            </div>

            <div class="analises-secao">

                <div class="analises-ano-titulo">
                    <h3>Comparação trimestral</h3>
                    <span>Valores e variações entre os períodos</span>
                </div>

                ${gerarTabelaComparativa()}

            </div>

            <div class="analises-secao">

                <div class="analises-ano-titulo">
                    <h3>Participação no resultado anual</h3>
                    <span>Percentual de cada trimestre no total do ano</span>
                </div>

                ${gerarParticipacaoAnual()}

            </div>

            <div class="analises-secao">

                <div class="analises-ano-titulo">
                    <h3>Diagnóstico financeiro</h3>
                    <span>Interpretação automática da evolução trimestral</span>
                </div>

                <div class="analises-diagnosticos">
                    ${gerarDiagnosticos()}
                </div>

            </div>

        </div>
    `;
}

// ==========================================
// GRÁFICOS
// ==========================================

function destruirGraficosAnalises() {

    Object.values(analisesGraficos).forEach(grafico => {
        if (grafico) grafico.destroy();
    });

    analisesGraficos = {};
}


function opcoesGraficoAnalises() {

    return {
        responsive: true,
        maintainAspectRatio: true,

        plugins: {
            legend: {
                labels: {
                    color: "#bdbdbd",
                    usePointStyle: true,
                    padding: 18
                }
            },

            tooltip: {
                callbacks: {
                    label: contexto => {

                        return `${contexto.dataset.label}: ${
                            formatarValorAnalises(contexto.raw)
                        }`;

                    }
                }
            }
        },

        scales: {
            x: {
                ticks: {
                    color: "#999"
                },

                grid: {
                    color: "rgba(255,255,255,0.05)"
                }
            },

            y: {
                ticks: {
                    color: "#999",

                    callback: valor => {

                        return analisesMoeda.format(valor);

                    }
                },

                grid: {
                    color: "rgba(255,255,255,0.07)"
                }
            }
        }
    };
}



function criarGraficosAnalises(ano, meses) {

    if (typeof Chart === "undefined") {
        return;
    }

    const calculo = calcularResultadosAnalises(meses);

    const nomesMeses = analisesMeses.map(
        mes => mes.substring(0, 3)
    );

    const opcoes = opcoesGraficoAnalises();


    // GRÁFICO 1: TODOS OS TIPOS DE MOVIMENTAÇÃO

    const canvasReceitas = document.getElementById(
        `analisesReceitasDespesas${ano}`
    );

    analisesGraficos[`receitas${ano}`] = new Chart(
        canvasReceitas,
        {
            type: "bar",

            data: {
                labels: nomesMeses,

                datasets: [
                    {
                        label: "Receitas",
                        data: meses.map(m => m.receitas),
                        backgroundColor: "#35c98a",
                        borderRadius: 3
                    },
                    {
                        label: "Despesas",
                        data: meses.map(m => m.despesas),
                        backgroundColor: "#f16c6c",
                        borderRadius: 3
                    },
                    {
                        label: "Cartões",
                        data: meses.map(m => m.cartoes),
                        backgroundColor: "#e6b85c",
                        borderRadius: 3
                    },
                    {
                        label: "Investimentos",
                        data: meses.map(m => m.investimentos),
                        backgroundColor: "#bd91ed",
                        borderRadius: 3
                    },
                    {
                        label: "Receitas não operacionais",
                        data: meses.map(m => m.receitasNaoOperacionais),
                        backgroundColor: "#55b8e8",
                        borderRadius: 3
                    },
                    {
                        label: "Gastos não operacionais",
                        data: meses.map(m => m.gastosNaoOperacionais),
                        backgroundColor: "#e6a16a",
                        borderRadius: 3
                    }
                ]
            },

            options: opcoes
        }
    );


    // GRÁFICO 2: EVOLUÇÃO DOS RESULTADOS

    const canvasResultados = document.getElementById(
        `analisesResultados${ano}`
    );

    analisesGraficos[`resultados${ano}`] = new Chart(
        canvasResultados,
        {
            type: "line",

            data: {
                labels: nomesMeses,

                datasets: [
                    {
                        label: "(+) Receitas",
                        data: calculo.meses.map(m => m.receitas),
                        borderColor: "#35c98a",
                        backgroundColor: "#35c98a",
                        tension: 0.3
                    },
                    {
                        label: "(=) Margem de contribuição",
                        data: calculo.meses.map(m => m.margem),
                        borderColor: "#55b8e8",
                        backgroundColor: "#55b8e8",
                        tension: 0.3
                    },
                    {
                        label: "(=) Lucro operacional antes dos investimentos",
                        data: calculo.meses.map(
                            m => m.lucroAntesInvestimentos
                        ),
                        borderColor: "#e6b85c",
                        backgroundColor: "#e6b85c",
                        tension: 0.3
                    },
                    {
                        label: "(=) Lucro operacional após investimentos",
                        data: calculo.meses.map(
                            m => m.lucroAposInvestimentos
                        ),
                        borderColor: "#bd91ed",
                        backgroundColor: "#bd91ed",
                        tension: 0.3
                    },
                    {
                        label: "(=) Lucro líquido",
                        data: calculo.meses.map(m => m.lucroLiquido),
                        borderColor: "#f16c6c",
                        backgroundColor: "#f16c6c",
                        tension: 0.3
                    }
                ]
            },

            options: opcoes
        }
    );


    // GRÁFICO 3: COMPOSIÇÃO FINANCEIRA

    const canvasComposicao = document.getElementById(
        `analisesComposicao${ano}`
    );

    const total = calculo.total;

    analisesGraficos[`composicao${ano}`] = new Chart(
        canvasComposicao,
        {
            type: "doughnut",

            data: {
                labels: [
                    "Receitas",
                    "Despesas",
                    "Cartões",
                    "Investimentos",
                    "Receitas não operacionais",
                    "Gastos não operacionais"
                ],

                datasets: [
                    {
                        data: [
                            total.receitas,
                            total.despesas,
                            total.cartoes,
                            total.investimentos,
                            total.receitasNaoOperacionais,
                            total.gastosNaoOperacionais
                        ],

                        backgroundColor: [
                            "#35c98a",
                            "#f16c6c",
                            "#e6b85c",
                            "#bd91ed",
                            "#55b8e8",
                            "#e6a16a"
                        ],

                        borderWidth: 2,
                        borderColor: "#202020"
                    }
                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: true,

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            color: "#bdbdbd",
                            padding: 18,
                            usePointStyle: true
                        }
                    },

                    tooltip: {
                        callbacks: {
                            label: contexto => {

                                return `${contexto.label}: ${
                                    formatarValorAnalises(contexto.raw)
                                }`;

                            }
                        }
                    }
                }
            }
        }
    );
    
    // GRÁFICO 4: CLASSES POR TRIMESTRE

    const trimestres = [
        meses.slice(0, 3),
        meses.slice(3, 6),
        meses.slice(6, 9),
        meses.slice(9, 12)
    ];

    const nomesTrimestres = [
        "1º trimestre",
        "2º trimestre",
        "3º trimestre",
        "4º trimestre"
    ];

    const totaisTrimestrais = trimestres.map(
        trimestre => calcularResultadosAnalises(trimestre).total
    );

    const canvasTrimestral = document.getElementById(
        `analisesTrimestralClasses${ano}`
    );

    analisesGraficos[`trimestralClasses${ano}`] = new Chart(
        canvasTrimestral,
        {
            type: "bar",

            data: {
                labels: nomesTrimestres,

                datasets: [
                    {
                        label: "Receitas",
                        data: totaisTrimestrais.map(t => t.receitas),
                        backgroundColor: "#35c98a"
                    },
                    {
                        label: "Despesas",
                        data: totaisTrimestrais.map(t => t.despesas),
                        backgroundColor: "#f16c6c"
                    },
                    {
                        label: "Cartões",
                        data: totaisTrimestrais.map(t => t.cartoes),
                        backgroundColor: "#e6b85c"
                    },
                    {
                        label: "Investimentos",
                        data: totaisTrimestrais.map(t => t.investimentos),
                        backgroundColor: "#bd91ed"
                    },
                    {
                        label: "Receitas não operacionais",
                        data: totaisTrimestrais.map(t => t.receitasNaoOperacionais),
                        backgroundColor: "#55b8e8"
                    },
                    {
                        label: "Saídas não operacionais",
                        data: totaisTrimestrais.map(t => t.gastosNaoOperacionais),
                        backgroundColor: "#e6a16a"
                    }
                ]
            },

            options: {
                ...opcoes,
                scales: {
                    ...opcoes.scales,
                    x: {
                        ...opcoes.scales?.x,
                        stacked: false
                    },
                    y: {
                        ...opcoes.scales?.y,
                        beginAtZero: true
                    }
                }
            }
        }
    );


    // GRÁFICO 5: LUCRO LÍQUIDO TRIMESTRAL

    const canvasResultadoTrimestral = document.getElementById(
        `analisesTrimestralResultado${ano}`
    );

    analisesGraficos[`trimestralResultado${ano}`] = new Chart(
        canvasResultadoTrimestral,
        {
            type: "line",

            data: {
                labels: nomesTrimestres,

                datasets: [
                    {
                        label: "Lucro líquido",
                        data: totaisTrimestrais.map(t => t.lucroLiquido),
                        borderColor: "#35c98a",
                        backgroundColor: "rgba(53, 201, 138, 0.15)",
                        pointBackgroundColor: "#35c98a",
                        pointRadius: 5,
                        pointHoverRadius: 7,
                        tension: 0.3,
                        fill: true
                    }
                ]
            },

            options: {
                ...opcoes,
                scales: {
                    ...opcoes.scales,
                    y: {
                        ...opcoes.scales?.y,
                        beginAtZero: false
                    }
                }
            }
        }
    );

}



// ==========================================
// RENDERIZAÇÃO PRINCIPAL
// ==========================================

function renderizarAnalises() {

    const container = document.getElementById("analisesConteudo");
    const seletorAno = document.getElementById("analisesAno");

    if (!container || !seletorAno) return;

    destruirGraficosAnalises();

    const anos = organizarDadosAnalises();

    const listaAnos = Object.keys(anos)
        .sort((a, b) => Number(b) - Number(a));

    if (!listaAnos.length) {

        seletorAno.innerHTML = "";

        container.innerHTML = `
            <div class="analises-vazio">
                Nenhuma movimentação encontrada para gerar as análises.
            </div>
        `;

        return;
    }

    // Guarda o ano anteriormente selecionado
    const anoAnterior = seletorAno.value;

    // Atualiza as opções do seletor
    seletorAno.innerHTML = listaAnos.map(ano => `
        <option value="${ano}">${ano}</option>
    `).join("");

    // Mantém o ano selecionado, se ainda existir
    if (listaAnos.includes(anoAnterior)) {
        seletorAno.value = anoAnterior;
    } else {
        seletorAno.value = listaAnos[0];
    }

    // Obtém somente o ano selecionado
    const anoSelecionado = seletorAno.value;

    // Renderiza apenas a tabela daquele ano
    container.innerHTML = gerarTabelaAnalises(
        anoSelecionado,
        anos[anoSelecionado]
    );

    // Cria somente os gráficos daquele ano
    criarGraficosAnalises(
        anoSelecionado,
        anos[anoSelecionado]
    );

}


// ==========================================
// INICIALIZAÇÃO
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    renderizarAnalises();

});


/* =========================================
   DRE E BALANÇO FINANCEIRO PESSOAL
========================================= */

const dreMeses = [
    "Janeiro", "Fevereiro", "Março",
    "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro",
    "Outubro", "Novembro", "Dezembro"
];

const drePeriodos = [
    { nome: "Janeiro a Março", inicio: 0, fim: 2 },
    { nome: "Abril a Junho", inicio: 3, fim: 5 },
    { nome: "Julho a Setembro", inicio: 6, fim: 8 },
    { nome: "Outubro a Dezembro", inicio: 9, fim: 11 },
    { nome: "Janeiro a Junho", inicio: 0, fim: 5 },
    { nome: "Julho a Dezembro", inicio: 6, fim: 11 },
    { nome: "Janeiro a Dezembro", inicio: 0, fim: 11 }
];

const dreMoeda = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
});

const dreNumero = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3
});

function formatarValorDRE(valor) {
    return dreMoeda.format(valor || 0);
}

function formatarPercentualDRE(valor) {
    return (valor || 0).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + "%";
}

function escaparDRE(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}

function converterValorDRE(valor) {
    if (typeof valor === "number") {
        return Number.isFinite(valor) ? valor : 0;
    }

    let texto = String(valor ?? "")
        .replace(/R\$/gi, "")
        .replace(/\s/g, "")
        .trim();

    if (!texto) return 0;

    if (texto.includes(",")) {
        texto = texto.replace(/\./g, "").replace(",", ".");
    }

    const numero = Number(texto);
    return Number.isFinite(numero) ? numero : 0;
}

function obterDataDRE(data) {
    if (!data) return null;

    if (data instanceof Date && !isNaN(data)) {
        return {
            ano: data.getFullYear(),
            mes: data.getMonth()
        };
    }

    const texto = String(data).trim();

    let resultado = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

    if (resultado) {
        return {
            ano: Number(resultado[3]),
            mes: Number(resultado[2]) - 1
        };
    }

    resultado = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (resultado) {
        return {
            ano: Number(resultado[1]),
            mes: Number(resultado[2]) - 1
        };
    }

    const dataConvertida = new Date(texto);

    if (!isNaN(dataConvertida)) {
        return {
            ano: dataConvertida.getFullYear(),
            mes: dataConvertida.getMonth()
        };
    }

    return null;
}

function normalizarTipoDRE(tipo) {
    return String(tipo ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase()
        .trim();
}

function identificarTipoDRE(tipo) {
    const texto = normalizarTipoDRE(tipo);

    if (texto === "RECEITAS") return "receitas";
    if (texto === "DESPESAS") return "despesas";
    if (texto === "CARTOES") return "cartoes";
    if (texto === "INVESTIMENTOS") return "investimentos";

    if (
        texto.includes("RECEITAS NAO OPER") ||
        texto.includes("RECEITAS NAO-OPER")
    ) {
        return "receitasNaoOperacionais";
    }

    if (
        texto.includes("SAIDAS NAO OPER") ||
        texto.includes("SAIDAS NAO-OPER") ||
        texto.includes("GASTOS NAO OPER")
    ) {
        return "saidasNaoOperacionais";
    }

    return null;
}

function obterMovimentacoesDRE() {
    return Array.isArray(movimentacoes) ? movimentacoes : [];
}

function criarEstruturaDRE() {
    return {
        receitas: 0,
        despesas: 0,
        cartoes: 0,
        investimentos: 0,
        receitasNaoOperacionais: 0,
        saidasNaoOperacionais: 0
    };
}

function organizarDadosDRE(ano) {
    const dados = dreMeses.map(() => criarEstruturaDRE());

    obterMovimentacoesDRE().forEach(movimento => {
        const data = obterDataDRE(movimento.data);

        if (!data || data.ano !== ano) return;

        const tipo = identificarTipoDRE(movimento.tipo);

        if (!tipo || data.mes < 0 || data.mes > 11) return;

        dados[data.mes][tipo] += Math.abs(
            converterValorDRE(movimento.valor)
        );
    });

    return dados;
}

function calcularResultadoDRE(dados) {
    const resultado = { ...dados };

    resultado.margem =
        resultado.receitas - resultado.despesas;

    resultado.lucroAntesInvestimentos =
        resultado.margem - resultado.cartoes;

    resultado.lucroOperacional =
        resultado.lucroAntesInvestimentos - resultado.investimentos;

    resultado.resultadoLiquido =
        resultado.lucroOperacional +
        resultado.receitasNaoOperacionais -
        resultado.saidasNaoOperacionais;

    return resultado;
}

function somarPeriodoDRE(meses, inicio, fim) {
    const total = criarEstruturaDRE();

    for (let i = inicio; i <= fim; i++) {
        Object.keys(total).forEach(chave => {
            total[chave] += meses[i][chave];
        });
    }

    return calcularResultadoDRE(total);
}

function percentualDRE(valor, base) {
    if (!base) return 0;
    return (valor / base) * 100;
}

function classeValorDRE(valor) {
    return valor < 0 ? "dre-negativo" : "dre-positivo";
}

function criarLinhaDRE(nome, valor, base, classe = "") {
    return `
        <tr class="${classe}">
            <td>${nome}</td>
            <td class="${classeValorDRE(valor)}">
                ${formatarValorDRE(valor)}
            </td>
            <td class="dre-percentual ${classeValorDRE(percentualDRE(valor, base))}">
                ${formatarPercentualDRE(percentualDRE(valor, base))}
            </td>
        </tr>
    `;
}

function gerarTabelaDRE(resultado) {
    const base = resultado.receitas;

    return `
        <div class="dre-tabela-container">
            <table class="dre-tabela">
                <thead>
                    <tr>
                        <th>Descrição</th>
                        <th>Valor</th>
                        <th>Percentual</th>
                    </tr>
                </thead>

                <tbody>
                    ${criarLinhaDRE("(+) Receitas", resultado.receitas, base, "dre-linha-receita")}

                    ${criarLinhaDRE("(-) Despesas", resultado.despesas, base, "dre-linha-despesa")}

                    ${criarLinhaDRE("(=) Margem de Contribuição / Lucro Bruto", resultado.margem, base, "dre-linha-margem")}

                    ${criarLinhaDRE("(-) Cartões", resultado.cartoes, base, "dre-linha-cartao")}

                    ${criarLinhaDRE("(=) Lucro Operacional antes dos Investimentos", resultado.lucroAntesInvestimentos, base, "dre-linha-operacional")}

                    ${criarLinhaDRE("(-) Investimentos", resultado.investimentos, base, "dre-linha-investimento")}

                    ${criarLinhaDRE("(=) Lucro Operacional", resultado.lucroOperacional, base, "dre-linha-operacional")}

                    ${criarLinhaDRE("(+) Entradas não operacionais", resultado.receitasNaoOperacionais, base, "dre-linha-receita")}

                    ${criarLinhaDRE("(-) Saídas não operacionais", resultado.saidasNaoOperacionais, base, "dre-linha-despesa")}

                    ${criarLinhaDRE("(=) Resultado Líquido", resultado.resultadoLiquido, base, "dre-linha-resultado")}
                </tbody>
            </table>
        </div>
    `;
}

function gerarDREsAno(ano, meses) {
    return drePeriodos.map(periodo => {
        const resultado = somarPeriodoDRE(
            meses,
            periodo.inicio,
            periodo.fim
        );

        return `
            <div class="dre-bloco">
                <div class="dre-titulo">
                    <h3>${periodo.nome}</h3>
                    <span>${ano}</span>
                </div>

                ${gerarTabelaDRE(resultado)}
            </div>
        `;
    }).join("");
}

/* =========================================
   ÍNDICES FINANCEIROS
========================================= */

function criarIndiceDRE(nome, sigla, formula, valor, descricao, status) {
    const classe =
        status === "POSITIVO" ? "dre-status-positivo" :
        status === "ATENÇÃO" ? "dre-status-atencao" :
        "dre-status-negativo";

    return `
        <div class="dre-indice">
            <div class="dre-indice-topo">
                <h4>${nome} (${sigla})</h4>
                <div class="dre-indice-valor ${valor < 0 ? "dre-negativo" : "dre-positivo"}">
                    ${dreNumero.format(valor)}
                </div>
            </div>

            <div class="dre-indice-formula">${formula}</div>

            <div class="dre-indice-descricao">${descricao}</div>

            <span class="dre-status ${classe}">${status}</span>
        </div>
    `;
}

function calcularIndicesDRE(resultado, saldoInicial = 0) {
    const entradasOperacionais = resultado.receitas;
    const entradasNaoOperacionais = resultado.receitasNaoOperacionais;

    const saidasOperacionais =
        resultado.despesas + resultado.cartoes;

    const investimentos = resultado.investimentos;

    const saidasNaoOperacionais =
        investimentos + resultado.saidasNaoOperacionais;

    const entradasTotais =
        entradasOperacionais + entradasNaoOperacionais;

    const saidasTotais =
        saidasOperacionais + saidasNaoOperacionais;

    const resultadoLiquido =
        entradasTotais - saidasTotais;

    const indices = [];

    const lg = saidasTotais
        ? entradasTotais / saidasTotais
        : 0;

    let statusLG = lg >= 1 ? "POSITIVO" : "NEGATIVO";

    let descricaoLG = saidasTotais
        ? `Para cada R$ 1,00 em saídas, houve ${formatarValorDRE(lg)} em entradas. ${lg >= 1 ? "As entradas foram suficientes para cobrir todas as saídas." : "As entradas não foram suficientes para cobrir todas as saídas."}`
        : "Não houve saídas registradas no período.";

    indices.push(criarIndiceDRE(
        "Liquidez Geral", "LG",
        "(Entradas Operacionais + Entradas Não Operacionais) ÷ (Saídas Operacionais + Saídas Não Operacionais)",
        lg, descricaoLG, statusLG
    ));

    const lo = saidasOperacionais
        ? entradasOperacionais / saidasOperacionais
        : 0;

    const statusLO = lo >= 1 ? "POSITIVO" : "NEGATIVO";

    const descricaoLO = saidasOperacionais
        ? `Existem ${formatarValorDRE(lo)} em receitas operacionais para cada R$ 1,00 gasto na operação. ${lo >= 1 ? "As receitas operacionais cobrem as despesas operacionais." : "As receitas operacionais não cobrem as despesas operacionais."}`
        : "Não houve saídas operacionais registradas.";

    indices.push(criarIndiceDRE(
        "Liquidez Operacional", "LO",
        "Entradas Operacionais ÷ Saídas Operacionais",
        lo, descricaoLO, statusLO
    ));

    const ic = saidasTotais
        ? (saldoInicial + entradasTotais) / saidasTotais
        : 0;

    const statusIC = ic >= 1 ? "POSITIVO" : "NEGATIVO";

    const descricaoIC = saidasTotais
        ? `Considerando o saldo inicial de ${formatarValorDRE(saldoInicial)}, havia ${formatarValorDRE(saldoInicial + entradasTotais)} disponíveis para cada R$ ${formatarValorDRE(saidasTotais)} em saídas. ${ic >= 1 ? "O caixa foi suficiente para cobrir as saídas." : "O caixa não foi suficiente para cobrir as saídas."}`
        : "Não houve saídas registradas no período.";

    indices.push(criarIndiceDRE(
        "Índice de Cobertura", "IC",
        "(Saldo Inicial + Entradas Totais) ÷ Saídas Totais",
        ic, descricaoIC, statusIC
    ));

    const rl = entradasTotais
        ? resultadoLiquido / entradasTotais
        : 0;

    const statusRL =
        resultadoLiquido > 0 ? "POSITIVO" :
        resultadoLiquido === 0 ? "ATENÇÃO" : "NEGATIVO";

    const descricaoRL =
        `O resultado líquido corresponde a ${formatarPercentualDRE(rl * 100)} das entradas totais. ` +
        (rl > 0 ? "Houve geração de resultado positivo." :
        rl === 0 ? "O período terminou sem lucro ou prejuízo." :
        "O período apresentou resultado negativo.");

    indices.push(criarIndiceDRE(
        "Resultado Líquido", "RL",
        "Resultado Líquido ÷ Entradas Totais",
        rl, descricaoRL, statusRL
    ));

    const mo = entradasOperacionais
        ? (entradasOperacionais - saidasOperacionais) / entradasOperacionais
        : 0;

    const statusMO =
        mo >= 0.30 ? "POSITIVO" :
        mo >= 0.10 ? "ATENÇÃO" : "NEGATIVO";

    const descricaoMO =
        `A margem operacional foi de ${formatarPercentualDRE(mo * 100)}. ` +
        (mo >= 0.30 ? "Margem excelente." :
        mo >= 0.10 ? "Margem positiva, mas merece acompanhamento." :
        mo >= 0 ? "Margem operacional reduzida." :
        "As despesas operacionais superaram as receitas operacionais.");

    indices.push(criarIndiceDRE(
        "Margem Operacional", "MO",
        "(Entradas Operacionais − Saídas Operacionais) ÷ Entradas Operacionais",
        mo, descricaoMO, statusMO
    ));

    const pd = entradasTotais
        ? saidasOperacionais / entradasTotais
        : 0;

    const statusPD =
        pd <= 0.60 ? "POSITIVO" :
        pd <= 0.80 ? "ATENÇÃO" : "NEGATIVO";

    const descricaoPD =
        `${formatarPercentualDRE(pd * 100)} das entradas totais foram destinadas às despesas operacionais. ` +
        (pd <= 0.60 ? "Controle adequado." :
        pd <= 0.80 ? "As despesas merecem acompanhamento." :
        "As despesas operacionais representam uma parcela elevada das entradas.");

    indices.push(criarIndiceDRE(
        "Peso das Despesas", "PD",
        "Saídas Operacionais ÷ Entradas Totais",
        pd, descricaoPD, statusPD
    ));

    const ti = entradasTotais
        ? investimentos / entradasTotais
        : 0;

    const statusTI =
        ti >= 0.20 ? "POSITIVO" :
        ti >= 0.10 ? "ATENÇÃO" : "NEGATIVO";

    const descricaoTI =
        `${formatarPercentualDRE(ti * 100)} das entradas totais foram destinadas a investimentos. ` +
        (ti >= 0.20 ? "Excelente capacidade de investimento." :
        ti >= 0.10 ? "Há destinação de recursos para investimentos." :
        "A taxa de investimento está reduzida.");

    indices.push(criarIndiceDRE(
        "Taxa de Investimento", "TI",
        "Investimentos ÷ Entradas Totais",
        ti, descricaoTI, statusTI
    ));

    const drno = entradasTotais
        ? entradasNaoOperacionais / entradasTotais
        : 0;

    const statusDRNO =
        drno <= 0.15 ? "POSITIVO" :
        drno <= 0.30 ? "ATENÇÃO" : "NEGATIVO";

    const descricaoDRNO =
        `${formatarPercentualDRE(drno * 100)} das entradas são provenientes de receitas não operacionais. ` +
        (drno <= 0.15 ? "Dependência controlada." :
        drno <= 0.30 ? "Dependência moderada de receitas extraordinárias." :
        "Alta dependência de receitas não operacionais.");

    indices.push(criarIndiceDRE(
        "Dependência de Receitas Não Operacionais", "DRNO",
        "Entradas Não Operacionais ÷ Entradas Totais",
        drno, descricaoDRNO, statusDRNO
    ));

    const ief = saidasTotais
        ? resultadoLiquido / saidasTotais
        : 0;

    const statusIEF =
        ief > 0.10 ? "POSITIVO" :
        ief >= 0 ? "ATENÇÃO" : "NEGATIVO";

    const descricaoIEF =
        `O índice foi de ${dreNumero.format(ief)} para cada R$ 1,00 em saídas. ` +
        (ief > 0.10 ? "Boa eficiência financeira." :
        ief >= 0 ? "Eficiência financeira equilibrada, com margem reduzida." :
        "As saídas superaram as entradas, gerando resultado negativo.");

    indices.push(criarIndiceDRE(
        "Índice de Eficiência Financeira", "IEF",
        "Resultado Líquido ÷ Saídas Totais",
        ief, descricaoIEF, statusIEF
    ));

    return `
        <div class="dre-indices-grid">
            ${indices.join("")}
        </div>
    `;
}

/* =========================================
   BALANÇO FINANCEIRO ANUAL
========================================= */

function agruparMovimentosDRE(ano, tipos) {
    const grupos = {};

    obterMovimentacoesDRE().forEach(movimento => {
        const data = obterDataDRE(movimento.data);

        if (!data || data.ano !== ano) return;

        const tipo = identificarTipoDRE(movimento.tipo);

        if (!tipos.includes(tipo)) return;

        const descricao = String(
            movimento.descricao || "Sem descrição"
        ).trim();

        if (!grupos[descricao]) {
            grupos[descricao] = 0;
        }

        grupos[descricao] += Math.abs(
            converterValorDRE(movimento.valor)
        );
    });

    return Object.entries(grupos)
        .map(([descricao, valor]) => ({ descricao, valor }))
        .sort((a, b) => b.valor - a.valor);
}

function gerarLinhasBalancoDRE(itens, totalGrupo) {
    return itens.map((item, indice) => `
        <tr class="balanco-detalhe">
            <td>${indice + 1} , ${escaparDRE(item.descricao)}</td>
            <td>${formatarValorDRE(item.valor)}</td>
            <td>${formatarPercentualDRE(percentualDRE(item.valor, totalGrupo))}</td>
        </tr>
    `).join("");
}

function gerarTabelaBalancoDRE(titulo, itens, totalGrupo, classe) {
    return `
        <div class="balanco-card ${classe}">
            <div class="balanco-card-titulo">${titulo}</div>

            <div class="dre-tabela-container">
                <table class="balanco-tabela">
                    <tbody>
                        <tr class="balanco-total">
                            <td>${titulo}</td>
                            <td>${formatarValorDRE(totalGrupo)}</td>
                            <td>100,00%</td>
                        </tr>

                        ${gerarLinhasBalancoDRE(itens, totalGrupo)}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}



function gerarBalancoAnualDRE(ano) {

    const dados = movimentacoes.filter(m => {
        if (!m.data) return false;

        let anoMovimento;

        if (/^\d{4}-\d{2}-\d{2}/.test(m.data)) {
            anoMovimento = Number(m.data.substring(0, 4));
        } else {
            const partes = m.data.split("/");
            anoMovimento = Number(partes[2]);
        }

        return anoMovimento === Number(ano);
    });

    const normalizar = texto => String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toUpperCase();

    const grupos = {
        entradasOperacionais: {},
        entradasNaoOperacionais: {},
        saidasOperacionais: {},
        saidasNaoOperacionais: {}
    };

    function adicionarAoGrupo(grupo, tipo, descricao, valor) {
        const chave = `${tipo}|||${descricao}`;

        if (!grupo[chave]) {
            grupo[chave] = {
                descricao,
                valor: 0,
                tipo
            };
        }

        grupo[chave].valor += valor;
    }

    dados.forEach(m => {

        const tipo = normalizar(m.tipo);
        const descricao = String(m.descricao || "Sem descrição").trim();
        const valor = Math.abs(Number(m.valor) || 0);

        if (tipo === "RECEITAS") {

            adicionarAoGrupo(grupos.entradasOperacionais, tipo, descricao, valor);

        } else if (
            tipo === "RECEITAS NAO-OPER." ||
            tipo === "RECEITAS NAO OPER."
        ) {

            adicionarAoGrupo(grupos.entradasNaoOperacionais, tipo, descricao, valor);

        } else if (tipo === "DESPESAS" || tipo === "CARTOES") {

            adicionarAoGrupo(grupos.saidasOperacionais, tipo, descricao, valor);

        } else if (
            tipo === "INVESTIMENTOS" ||
            tipo === "SAIDAS NAO-OPER." ||
            tipo === "SAIDAS NAO OPER."
        ) {

            adicionarAoGrupo(grupos.saidasNaoOperacionais, tipo, descricao, valor);

        }

    });

    /* ==========================================
       TOTAIS
    ========================================== */

    const somarGrupo = grupo => Object.values(grupo).reduce((total, item) => total + item.valor, 0);

    const totalEntradasOperacionais =
        somarGrupo(grupos.entradasOperacionais);

    const totalEntradasNaoOperacionais =
        somarGrupo(grupos.entradasNaoOperacionais);

    const totalSaidasOperacionais =
        somarGrupo(grupos.saidasOperacionais);

    const totalSaidasNaoOperacionais =
        somarGrupo(grupos.saidasNaoOperacionais);

    const totalEntradas =
        totalEntradasOperacionais + totalEntradasNaoOperacionais;

    const totalSaidas =
        totalSaidasOperacionais + totalSaidasNaoOperacionais;

    const patrimonioLiquido = Math.abs(totalEntradas - totalSaidas);

    /* Maior total utilizado para equilibrar os dois lados */

    const totalReferencia = Math.max(totalEntradas, totalSaidas);

    /* ==========================================
       PERCENTUAIS
    ========================================== */

    const percentual = (valor, base) => {

        if (!base || base <= 0) return "0,00%";

        return (valor / base * 100).toLocaleString("pt-BR", {
            minimumFractionDigits: 3,
            maximumFractionDigits: 3
        }) + "%";

    };

    const escapar = texto => String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

    function organizarItens(grupo) {

        return Object.values(grupo)
            .sort((a, b) => b.valor - a.valor)
            .map(item => [
                item.descricao,
                item.valor,
                item.tipo
            ]);

    }

    /* ==========================================
       CÉLULAS DOS DETALHAMENTOS
    ========================================== */

    function obterClasseTipoBalanco(tipo) {

        const classes = {
            "RECEITAS": "tipo-receitas",
            "DESPESAS": "tipo-despesas",
            "CARTOES": "tipo-cartoes",
            "INVESTIMENTOS": "tipo-investimentos",
            "RECEITAS NAO-OPER.": "tipo-receitas-nao-oper",
            "RECEITAS NAO OPER.": "tipo-receitas-nao-oper",
            "SAIDAS NAO-OPER.": "tipo-saidas-nao-oper",
            "SAIDAS NAO OPER.": "tipo-saidas-nao-oper"
        };

        return classes[tipo] || "";

    }

    function gerarCelulasDetalhe(item, totalGrupo, indice) {

        if (!item) {
            return `
                <td></td>
                <td></td>
                <td></td>
            `;
        }

        const [descricao, valor, tipo] = item;
        const classe = obterClasseTipoBalanco(tipo);

        return `
            <td class="${classe}">
                ${indice + 1} - ${escapar(descricao)}
            </td>
            <td class="${classe}">${formatarValorDRE(valor)}</td>
            <td class="${classe}">${percentual(valor, totalGrupo)}</td>
        `;
    }

    function gerarLinhaPareada(
        entrada,
        saida,
        totalGrupoEntrada,
        totalGrupoSaida,
        classeEntrada,
        classeSaida,
        indice
    ) {

        return `
            <tr class="balanco-detalhe">

                ${gerarCelulasDetalhe(
                    entrada,
                    totalGrupoEntrada,
                    indice
                )}

                ${gerarCelulasDetalhe(
                    saida,
                    totalGrupoSaida,
                    indice
                )}

            </tr>
        `;
    }

    /* ==========================================
       TÍTULOS DOS GRUPOS COM VALOR E PERCENTUAL
    ========================================== */

    function gerarLinhaTitulo(
        entrada,
        valorEntrada,
        saida,
        valorSaida
    ) {

        const classeEntrada = entrada.includes("NÃO OPERACIONAIS")
            ? "balanco-entrada-nao-operacional"
            : "balanco-entrada-operacional";

        const classeSaida = saida.includes("NÃO OPERACIONAIS")
            ? "balanco-saida-nao-operacional"
            : "balanco-saida-operacional";

        return `
            <tr class="balanco-subtitulo ${classeEntrada} ${classeSaida}">

                <td>${entrada}</td>
                <td>${formatarValorDRE(valorEntrada)}</td>
                <td>${percentual(valorEntrada, totalReferencia)}</td>

                <td>${saida}</td>
                <td>${formatarValorDRE(valorSaida)}</td>
                <td>${percentual(valorSaida, totalReferencia)}</td>

            </tr>
        `;

    }

    /* ==========================================
       LINHA DOS TOTAIS GERAIS
    ========================================== */

    function gerarLinhaTotal() {

        return `
            <tr class="balanco-total">

                <td>Total das Entradas</td>
                <td>${formatarValorDRE(totalEntradas)}</td>
                <td>${percentual(totalEntradas, totalEntradas)}</td>

                <td>Total das Saídas</td>
                <td>${formatarValorDRE(totalSaidas)}</td>
                <td>${percentual(totalSaidas, totalSaidas)}</td>

            </tr>
        `;

    }

    /* ==========================================
       ORGANIZAR GRUPOS
    ========================================== */

    const entradasOp = organizarItens(grupos.entradasOperacionais);
    const saidasOp = organizarItens(grupos.saidasOperacionais);

    const entradasNaoOp = organizarItens(grupos.entradasNaoOperacionais);
    const saidasNaoOp = organizarItens(grupos.saidasNaoOperacionais);

    let html = `
        <div class="balanco-card">

            <div class="balanco-card-titulo">
                Balanço Financeiro Pessoal Anual
            </div>

            <div class="dre-tabela-container">

                <table class="balanco-tabela balanco-tabela-dupla">

                    <thead>
                        <tr>
                            <th colspan="3">ENTRADAS</th>
                            <th colspan="3">SAÍDAS</th>
                        </tr>
                    </thead>

                    <tbody>

                        ${gerarLinhaTotal()}

                        ${gerarLinhaTitulo(
                            "ENTRADAS OPERACIONAIS",
                            totalEntradasOperacionais,
                            "SAÍDAS OPERACIONAIS",
                            totalSaidasOperacionais
                        )}
    `;

    /* ==========================================
       ENTRADAS E SAÍDAS OPERACIONAIS
    ========================================== */

    const quantidadeOperacional = Math.max(
        entradasOp.length,
        saidasOp.length
    );

    for (let i = 0; i < quantidadeOperacional; i++) {

        html += gerarLinhaPareada(
            entradasOp[i],
            saidasOp[i],
            totalEntradasOperacionais,
            totalSaidasOperacionais,
            null,
            null,
            i
        );

    }

    html += `
                        ${gerarLinhaTitulo(
                            "ENTRADAS NÃO OPERACIONAIS",
                            totalEntradasNaoOperacionais,
                            "SAÍDAS NÃO OPERACIONAIS",
                            totalSaidasNaoOperacionais
                        )}
    `;

    /* ==========================================
       ENTRADAS E SAÍDAS NÃO OPERACIONAIS
    ========================================== */

    const quantidadeNaoOperacional = Math.max(
        entradasNaoOp.length,
        saidasNaoOp.length
    );

    for (let i = 0; i < quantidadeNaoOperacional; i++) {

        html += gerarLinhaPareada(
            entradasNaoOp[i],
            saidasNaoOp[i],
            totalEntradasNaoOperacionais,
            totalSaidasNaoOperacionais,
            null,
            null,
            i
        );

    }

    /* ==========================================
       PATRIMÔNIO LÍQUIDO
    ========================================== */

    if (patrimonioLiquido > 0) {

        const patrimonioNaEntrada = totalEntradas < totalSaidas;
        const classePatrimonio = "positivo";

        html += `
            <tr class="balanco-total balanco-patrimonio-linha">

                ${patrimonioNaEntrada ? `
                    <td colspan="1">Patrimônio Líquido</td>
                    <td>${formatarValorDRE(patrimonioLiquido)}</td>
                    <td class="${classePatrimonio}">
                        ${percentual(patrimonioLiquido, totalReferencia)}
                    </td>
                ` : `
                    <td colspan="3"></td>
                `}

                ${!patrimonioNaEntrada ? `
                    <td>Patrimônio Líquido</td>
                    <td>${formatarValorDRE(patrimonioLiquido)}</td>
                    <td class="${classePatrimonio}">
                        ${percentual(patrimonioLiquido, totalReferencia)}
                    </td>
                ` : `
                    <td colspan="3"></td>
                `}

            </tr>
        `;

    }

    html += `
                    </tbody>

                </table>

            </div>

        </div>
    `;

    return html;

}



/* =========================================
   RENDERIZAÇÃO E SELETOR DE ANO
========================================= */

function carregarAnosDRE() {
    const seletor = document.getElementById("dreAno");
    if (!seletor) return;

    const anos = obterMovimentacoesDRE()
        .map(movimento => obterDataDRE(movimento.data))
        .filter(Boolean)
        .map(data => data.ano);

    const anoAtual = new Date().getFullYear();

    if (!anos.length) anos.push(anoAtual);

    const anosUnicos = [...new Set(anos)].sort((a, b) => b - a);
    const anoAnterior = seletor.value;

    seletor.innerHTML = anosUnicos.map(ano => `
        <option value="${ano}">${ano}</option>
    `).join("");

    if (anosUnicos.includes(Number(anoAnterior))) {
        seletor.value = anoAnterior;
    } else {
        seletor.value = anosUnicos[0];
    }
}

function renderizarDREBalanço() {
    const conteudo = document.getElementById("dreConteudo");
    const seletor = document.getElementById("dreAno");

    if (!conteudo || !seletor) return;

    carregarAnosDRE();

    const ano = Number(seletor.value);
    const meses = organizarDadosDRE(ano);

    const resultadoAnual = somarPeriodoDRE(meses, 0, 11);

    conteudo.innerHTML = `
        <div class="dre-secao">
            <div class="dre-titulo">
                <h3>Demonstrativos de Resultados do Exercício</h3>
                <span>Ano ${ano}</span>
            </div>

            ${gerarDREsAno(ano, meses)}
        </div>

        <div class="dre-secao">
            <div class="dre-titulo">
                <p></p>
                <h3>Índices do Balanço Financeiro Pessoal</h3>
                <span>Referência anual, ${ano}</span>
            </div>

            <div class="dre-saldo-inicial">
                <label for="dreSaldoInicial">Saldo inicial do ano (R$)</label>
                <input
                    type="number"
                    id="dreSaldoInicial"
                    value="0"
                    step="0.01"
                    oninput="atualizarIndicesDRE()"
                >
            </div>

            <div id="dreIndices">
                ${calcularIndicesDRE(resultadoAnual).replace(
                    'class="dre-indices-grid"',
                    'class="dre-indices-grid"'
                )}
            </div>
        </div>

        <div class="dre-secao">
            <div class="dre-titulo">
                <h3>Balanço Financeiro Pessoal Anual</h3>
                <span>${ano}</span>
            </div>

            ${gerarBalancoAnualDRE(ano, resultadoAnual)}

            <p class="dre-observacao">
                Os percentuais dos grupos de entradas e saídas são calculados
                sobre o total de entradas. Os percentuais dos lançamentos
                individuais são calculados sobre o respectivo grupo.
            </p>
        </div>
    `;
}

function atualizarIndicesDRE() {
    const campo = document.getElementById("dreSaldoInicial");
    const destino = document.getElementById("dreIndices");
    const seletor = document.getElementById("dreAno");

    if (!campo || !destino || !seletor) return;

    const ano = Number(seletor.value);
    const meses = organizarDadosDRE(ano);
    const resultado = somarPeriodoDRE(meses, 0, 11);
    const saldoInicial = converterValorDRE(campo.value);

    destino.innerHTML = calcularIndicesDRE(resultado, saldoInicial);
}

document.addEventListener("DOMContentLoaded", () => {
    const seletor = document.getElementById("dreAno");

    if (seletor) {
        seletor.addEventListener("change", renderizarDREBalanço);
    }

    renderizarDREBalanço();
});



/* ==========================================
   BOLETINS MENSAIS
========================================== */

const boletinsMeses = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro"
];


/* ==========================================
   INICIALIZAR SELETOR DE ANO
========================================== */

function carregarAnosBoletins() {

    const seletor = document.getElementById("boletinsAno");

    if (!seletor) return;

    const anoAtual = new Date().getFullYear();

    const anos = new Set([anoAtual]);

    movimentacoes.forEach(m => {

        if (!m.data) return;

        let ano;

        if (/^\d{4}-\d{2}-\d{2}/.test(m.data)) {
            ano = Number(m.data.substring(0, 4));
        } else {
            const partes = m.data.split("/");
            ano = Number(partes[2]);
        }

        if (ano > 1900 && ano < 9999) {
            anos.add(ano);
        }

    });

    const anoSelecionado = seletor.value;

    seletor.innerHTML = [...anos]
        .sort((a, b) => b - a)
        .map(ano => `
            <option value="${ano}">${ano}</option>
        `)
        .join("");

    if (anos.has(Number(anoSelecionado))) {
        seletor.value = anoSelecionado;
    }

}


/* ==========================================
   CONVERTER DATA
========================================== */

function converterDataBoletim(data) {

    if (!data) return null;

    let ano, mes, dia;

    if (/^\d{4}-\d{2}-\d{2}/.test(data)) {

        [ano, mes, dia] = data.substring(0, 10).split("-");

    } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(data)) {

        [dia, mes, ano] = data.split("/");

    } else {

        return null;

    }

    ano = Number(ano);
    mes = Number(mes);
    dia = Number(dia);

    if (
        ano < 1900 ||
        mes < 1 || mes > 12 ||
        dia < 1 || dia > 31
    ) {
        return null;
    }

    return {
        ano,
        mes,
        dia
    };

}


/* ==========================================
   CONVERTER VALOR
========================================== */

function converterValorBoletim(valor) {

    if (typeof valor === "number") {
        return Number.isFinite(valor) ? valor : 0;
    }

    if (valor === null || valor === undefined) {
        return 0;
    }

    let texto = String(valor)
        .replace(/R\$/g, "")
        .replace(/\s/g, "")
        .trim();

    if (texto.includes(",")) {
        texto = texto
            .replace(/\./g, "")
            .replace(",", ".");
    }

    const numero = Number(texto);

    return Number.isFinite(numero) ? numero : 0;

}


/* ==========================================
   FORMATAR MOEDA
========================================== */

function formatarMoedaBoletim(valor) {

    return valor.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}


/* ==========================================
   ESCAPAR TEXTO HTML
========================================== */

function escaparTextoBoletim(texto) {

    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);

}


/* ==========================================
   CLASSE DA COR FINANCEIRA
========================================== */

function classeValorBoletim(valor) {

    if (valor > 0) return "boletim-positivo";

    if (valor < 0) return "boletim-negativo";

    return "boletim-neutro";

}


/* ==========================================
   CLASSIFICAR TIPO PARA O DRE
========================================== */

function classificarTipoDRE(tipo) {

    const texto = normalizarTextoBoletim(tipo)
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    if (texto.includes("receitas nao oper")) return "receitasNaoOper";
    if (texto.includes("saidas nao oper")) return "saidasNaoOper";
    if (texto.includes("receitas")) return "receitas";
    if (texto.includes("despesas")) return "despesas";
    if (texto.includes("cartoes")) return "cartoes";
    if (texto.includes("investimentos")) return "investimentos";

    return null;
}


/* ==========================================
   FORMATAR MOEDA DO DRE
========================================== */

function formatarMoedaDRE(valor) {

    const sinal = valor < 0 ? "-" : "";

    return `${sinal}R$ ${formatarMoedaBoletim(Math.abs(valor))}`;

}


/* ==========================================
   GERAR DRE MENSAL
========================================== */

function gerarDREMensal(dadosMes, nomeMes, ano) {

    const totais = {
        receitas: 0,
        despesas: 0,
        cartoes: 0,
        investimentos: 0,
        receitasNaoOper: 0,
        saidasNaoOper: 0
    };

    /* Somar movimentações por categoria */

    dadosMes.forEach(m => {

        const categoria = classificarTipoDRE(m.tipo);

        if (!categoria) return;

        const valor = Math.abs(converterValorBoletim(m.valor));

        totais[categoria] += valor;

    });

    /* Calcular resultados */

    const margemContribuicao =
        totais.receitas - totais.despesas;

    const lucroAntesInvestimentos =
        margemContribuicao - totais.cartoes;

    const lucroOperacional =
        lucroAntesInvestimentos - totais.investimentos;

    const resultadoLiquido =
        lucroOperacional +
        totais.receitasNaoOper -
        totais.saidasNaoOper;

    /* Calcular percentual sobre receitas */

    function percentual(valor) {

        if (totais.receitas === 0) return 0;

        return (valor / totais.receitas) * 100;

    }

    /* Gerar linha */

    function linhaDRE(
        descricao,
        valor,
        classeExtra = "",
        valorPercentual = valor,
        valorCor = valor
    ) {

        const classe = classeValorBoletim(valorCor);

        return `
            <tr class="${classeExtra}">

                <td>${descricao}</td>

                <td class="${classe}">
                    ${formatarMoedaDRE(valor)}
                </td>

                <td class="${classe}">
                    ${percentual(valorPercentual).toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })}%
                </td>

            </tr>
        `;

    }

    /* Montar tabela */

    return `

        <div class="boletim-dre">

            <div class="boletim-dre-titulo">

                <h4>DRE de ${nomeMes}</h4>

                <span>${ano}</span>

            </div>

            <div class="boletim-tabela-container">

                <table class="boletim-dre-tabela">

                    <thead>
                        <tr>
                            <th>Descrição</th>
                            <th>Valor</th>
                            <th>Percentual</th>
                        </tr>
                    </thead>

                    <tbody>

                        ${linhaDRE(
                            "(+) Receitas",
                            totais.receitas,
                            "dre-destaque"
                        )}

                        ${linhaDRE(
                            "(-) Despesas",
                            -totais.despesas
                        )}

                        ${linhaDRE(
                            "(=) Margem de Contribuição / Lucro Bruto",
                            margemContribuicao,
                            "dre-resultado"
                        )}

                        ${linhaDRE(
                            "(-) Cartões",
                            -totais.cartoes
                        )}

                        ${linhaDRE(
                            "(=) Lucro Operacional antes dos Investimentos",
                            lucroAntesInvestimentos,
                            "dre-resultado"
                        )}

                        ${linhaDRE(
                            "(-) Investimentos",
                            -totais.investimentos
                        )}

                        ${linhaDRE(
                            "(=) Lucro Operacional",
                            lucroOperacional,
                            "dre-resultado"
                        )}

                        ${linhaDRE(
                            "(+) Entradas não operacionais",
                            totais.receitasNaoOper
                        )}

                        ${linhaDRE(
                            "(-) Saídas não operacionais",
                            -totais.saidasNaoOper
                        )}

                        ${linhaDRE(
                            "(=) Resultado Líquido",
                            resultadoLiquido,
                            "dre-resultado"
                        )}

                    </tbody>

                </table>

            </div>

        </div>

    `;

}

/* ==========================================
   NORMALIZAR TEXTO
========================================== */

function normalizarTextoBoletim(texto) {

    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

}


/* ==========================================
   OBTER FILTROS
========================================== */

function obterFiltrosBoletins() {

    const campo = document.getElementById("boletinsFiltro");

    if (!campo) return [];

    return campo.value
        .split(/[,;\n]+/)
        .map(item => normalizarTextoBoletim(item))
        .filter(item => item.length > 0);

}


/* ==========================================
   VERIFICAR DESCRIÇÃO
========================================== */

function correspondeFiltroBoletim(descricao, filtros) {

    if (filtros.length === 0) return true;

    const texto = normalizarTextoBoletim(descricao);

    return filtros.some(filtro => texto.includes(filtro));

}


/* ==========================================
   RENDERIZAR BOLETINS
========================================== */

function inicializarFiltrosTiposBoletins() {

    const container = document.getElementById("boletinsFiltrosTipos");

    if (!container || container.dataset.inicializado === "true") return;

    const tipos = [
        "RECEITAS",
        "CARTÕES",
        "INVESTIMENTOS",
        "DESPESAS",
        "RECEITAS NÃO-OPER.",
        "SAÍDAS NÃO-OPER."
    ];

    container.innerHTML = `
        <label>
            <input type="checkbox" id="boletinsSelecionarTodos" checked>
            Todos os tipos
        </label>

        <hr>

        ${tipos.map((tipo, index) => `
            <label>
                <input
                    type="checkbox"
                    class="boletins-tipo-checkbox"
                    value="${tipo}"
                    checked
                    id="boletinsTipo${index}"
                >
                ${tipo}
            </label>
        `).join("")}
    `;

    container.dataset.inicializado = "true";

    container.addEventListener("change", function(e) {

        if (e.target.id === "boletinsSelecionarTodos") {

            container.querySelectorAll(".boletins-tipo-checkbox")
                .forEach(cb => cb.checked = e.target.checked);

        } else if (e.target.classList.contains("boletins-tipo-checkbox")) {

            const checkboxes = [
                ...container.querySelectorAll(".boletins-tipo-checkbox")
            ];

            document.getElementById("boletinsSelecionarTodos").checked =
                checkboxes.every(cb => cb.checked);

        }

        renderizarBoletins();

    });

}

function obterTiposSelecionadosBoletins() {

    return [
        ...document.querySelectorAll(".boletins-tipo-checkbox:checked")
    ].map(cb => cb.value);

}


function renderizarBoletins() {

    const seletorAno = document.getElementById("boletinsAno");
    const campoFiltro = document.getElementById("boletinsFiltro");
    const container = document.getElementById("boletinsPlanilhas");
    const resultado = document.getElementById("boletinsResultadoFiltro");

    if (!seletorAno || !campoFiltro || !container || !resultado) {
        return;
    }

    carregarAnosBoletins();

    const ano = Number(seletorAno.value);
    const filtros = obterFiltrosBoletins();
    const tiposSelecionados = obterTiposSelecionadosBoletins();

    const totalTipos = document.querySelectorAll(".boletins-tipo-checkbox").length;

    const filtroTiposAtivo = tiposSelecionados.length !== totalTipos;

    const emPesquisa = filtros.length > 0 || filtroTiposAtivo;

    container.classList.toggle("boletins-em-pesquisa", emPesquisa);

    /* Filtrar movimentações pelo ano */

    const dadosAno = movimentacoes
        .map((m, indice) => {

            const data = converterDataBoletim(m.data);

            return {
                ...m,
                dataConvertida: data,
                indiceOriginal: indice
            };

        })
        .filter(m => {

            return m.dataConvertida &&
                   m.dataConvertida.ano === ano;

        });

    let totalGeral = 0;
    let quantidadeGeral = 0;
    let html = "";

    /* Percorrer os 12 meses */

    boletinsMeses.forEach((nomeMes, indiceMes) => {

        const mes = indiceMes + 1;

        let dadosMes = dadosAno.filter(m => {

            return m.dataConvertida.mes === mes;

        });

        /* Aplicar pesquisa por descrição */

        if (filtros.length > 0) {

            dadosMes = dadosMes.filter(m =>
                correspondeFiltroBoletim(m.descricao, filtros)
            );

        }

        /* Aplicar pesquisa por tipo */

        if (filtroTiposAtivo) {

            dadosMes = dadosMes.filter(m =>
                tiposSelecionados.includes(m.tipo)
            );

        }

        /* Ordenar pelo dia */

        dadosMes.sort((a, b) => {

            const diferenca = a.dataConvertida.dia - b.dataConvertida.dia;

            return diferenca || a.indiceOriginal - b.indiceOriginal;

        });

        /* Ocultar meses sem resultados */

        if (emPesquisa && dadosMes.length === 0) {
            return;
        }

        let saldo = 0;
        let totalMes = 0;
        let totalEntradas = 0;
        let totalSaidas = 0;
        let linhas = "";

        /* Gerar movimentações */
		
		const tipoClasse = {
			"RECEITAS": "tipo-receitas",
			"DESPESAS": "tipo-despesas",
			"CARTÕES": "tipo-cartoes",
			"CARTOES": "tipo-cartoes",
			"INVESTIMENTOS": "tipo-investimentos",
			"RECEITAS NÃO-OPER.": "tipo-receitas-nao-oper",
			"RECEITAS NAO-OPER.": "tipo-receitas-nao-oper",
			"SAÍDAS NÃO-OPER.": "tipo-saidas-nao-oper",
			"SAIDAS NAO-OPER.": "tipo-saidas-nao-oper"
		};

        dadosMes.forEach(m => {

            const valor = converterValorBoletim(m.valor);

            totalMes += valor;
            saldo += valor;

            /* Calcular entradas e saídas */

            if (valor > 0) {
                totalEntradas += valor;
            } else if (valor < 0) {
                totalSaidas += Math.abs(valor);
            }

            totalGeral += valor;
            quantidadeGeral++;

            const descricao = escaparTextoBoletim(m.descricao);

            const dia = String(m.dataConvertida.dia).padStart(2, "0");

            const classeValor = classeValorBoletim(valor);
            const classeSaldo = classeValorBoletim(saldo);
			
			const tipo = String(m.tipo || "").trim().toUpperCase();
			const classeTipo = tipoClasse[tipo] || "";

            linhas += `
                <tr class="${classeTipo}">
                    <td>${descricao}</td>

                    <td class="${classeValor}">
                        ${formatarMoedaBoletim(valor)}
                    </td>

                    <td>${dia}</td>

                    ${!emPesquisa ? `
                        <td class="${classeSaldo}">
                            ${formatarMoedaBoletim(saldo)}
                        </td>
                    ` : ""}
                </tr>
            `;

        });

        /* Gerar planilha mensal */

        html += `
            <div class="boletim-mes">

                <div class="boletim-mes-titulo">

                    <div>
                        <h3>${nomeMes}</h3>

                        <div class="boletim-totais-mes">

                            <span class="boletim-entrada">
                                Entradas:
                                ${formatarMoedaBoletim(totalEntradas)}
                            </span>

                            <span class="boletim-saida">
                                Saídas:
                                ${formatarMoedaBoletim(totalSaidas)}
                            </span>

                        </div>
                    </div>

                    <span>
                        ${dadosMes.length} movimentações
                    </span>

                </div>

                ${emPesquisa ? `
                    <div class="boletim-total-pesquisa">

                        <span>Total encontrado no mês</span>

                        <span class="${classeValorBoletim(totalMes)}">
                            ${formatarMoedaBoletim(totalMes)}
                        </span>

                    </div>
                ` : ""}

                <div class="boletim-tabela-container">

                    <table class="boletim-tabela">

                        <thead>
                            <tr>
                                <th>Descrição</th>
                                <th>Valor</th>
                                <th>Dia</th>

                                ${!emPesquisa ? `
                                    <th>Saldo</th>
                                ` : ""}
                            </tr>
                        </thead>

                        <tbody>
                            ${linhas}
                        </tbody>

                    </table>

                </div>

                ${!emPesquisa ? `

                    <div class="boletim-total-pesquisa">

                        <span>Saldo final do mês</span>

                        <span class="${classeValorBoletim(saldo)}">
                            ${formatarMoedaBoletim(saldo)}
                        </span>

                    </div>

                    ${gerarDREMensal(dadosMes, nomeMes, ano)}

                ` : ""}

            </div>
        `;

    });

    /* Exibir planilhas */

    container.innerHTML = html || `
        <div class="boletim-vazio">
            Nenhuma movimentação encontrada para este ano.
        </div>
    `;

    /* Resultado geral da pesquisa */

    if (emPesquisa) {

        resultado.hidden = false;

        resultado.innerHTML = `

            <div class="boletins-resultado-info">

                <div>

                    <div style="font-size:12px; color:var(--texto-secundario,#999);">
                        Resultado da pesquisa
                    </div>

                    <div style="font-weight:600; margin-top:4px;">
                        ${quantidadeGeral} movimentações encontradas
                    </div>

                </div>

                <div style="text-align:right;">

                    <div style="font-size:12px; color:var(--texto-secundario,#999);">
                        Somatório total
                    </div>

                    <div class="boletins-resultado-total ${classeValorBoletim(totalGeral)}">
                        ${formatarMoedaBoletim(totalGeral)}
                    </div>

                </div>

            </div>

        `;

    } else {

        resultado.hidden = true;
        resultado.innerHTML = "";

    }

    /* Atualizar gráficos independentemente dos filtros por tipo */

    atualizarGraficosBoletins(dadosAno, filtros, ano);

}



/* ==========================================
   EVENTOS
========================================== */

function inicializarBoletins() {

    const seletorAno = document.getElementById("boletinsAno");
    const campoFiltro = document.getElementById("boletinsFiltro");
    const botaoLimpar = document.getElementById("boletinsLimparFiltro");

    if (!seletorAno || !campoFiltro || !botaoLimpar) {
        return;
    }

    inicializarFiltrosTiposBoletins();

    seletorAno.addEventListener("change", renderizarBoletins);

    campoFiltro.addEventListener("input", renderizarBoletins);

    botaoLimpar.addEventListener("click", () => {

        campoFiltro.value = "";

        // Selecionar todos os tipos
        document.querySelectorAll(".boletins-tipo-checkbox")
            .forEach(cb => cb.checked = true);

        // Marcar "Todos os tipos"
        const selecionarTodos = document.getElementById("boletinsSelecionarTodos");

        if (selecionarTodos) {
            selecionarTodos.checked = true;
        }

        renderizarBoletins();

        campoFiltro.focus();

    });

    renderizarBoletins();

}


/* ==========================================
   INICIALIZAÇÃO
========================================== */

if (document.readyState === "loading") {

    document.addEventListener("DOMContentLoaded", inicializarBoletins);

} else {

    inicializarBoletins();

}



/* ==========================================
   RANKING DAS MOVIMENTAÇÕES
========================================== */


/* ==========================================
   CONVERTER DATA
========================================== */

function converterDataRanking(data) {

    if (!data) return null;

    let ano, mes, dia;

    if (/^\d{4}-\d{2}-\d{2}/.test(data)) {

        [ano, mes, dia] = data.substring(0, 10).split("-");

    } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(data)) {

        [dia, mes, ano] = data.split("/");

    } else {

        return null;

    }

    ano = Number(ano);
    mes = Number(mes);
    dia = Number(dia);

    if (
        ano < 1900 ||
        mes < 1 || mes > 12 ||
        dia < 1 || dia > 31
    ) {
        return null;
    }

    return { ano, mes, dia };

}


/* ==========================================
   FORMATAR MOEDA
========================================== */

function formatarMoedaRanking(valor) {

    const sinal = valor < 0 ? "-" : "";

    return `${sinal}R$ ${Math.abs(valor).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;

}


/* ==========================================
   NORMALIZAR TEXTO
========================================== */

function normalizarTextoRanking(texto) {

    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

}


/* ==========================================
   ESCAPAR HTML
========================================== */

function escaparTextoRanking(texto) {

    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);

}


/* ==========================================
   CLASSE FINANCEIRA
========================================== */

function classeValorRanking(valor) {

    if (valor > 0) return "ranking-positivo";

    if (valor < 0) return "ranking-negativo";

    return "ranking-neutro";

}


/* ==========================================
   ABREVIAÇÃO DOS MESES
========================================== */

const rankingMeses = [
    "Jan", "Fev", "Mar", "Abr",
    "Mai", "Jun", "Jul", "Ago",
    "Set", "Out", "Nov", "Dez"
];


/* ==========================================
   AGRUPAR MOVIMENTAÇÕES
========================================== */


function agruparMovimentacoesRanking() {
    const agrupados = new Map();

    const totaisObrigatorios = [
        "RECEITAS",
        "CARTÕES",
        "INVESTIMENTOS",
        "DESPESAS",
        "RECEITAS NÃO-OPER.",
        "SAÍDAS NÃO-OPER."
    ];

    // Cria previamente as linhas de totais
    totaisObrigatorios.forEach(tipo => {
        const descricao = `${tipo} Valor Total`;
        const chave = JSON.stringify([
            normalizarTextoRanking(descricao),
            "0"
        ]);

        agrupados.set(chave, {
            descricao,
            tipo: "",
            total: 0,
            meses: new Set(),
            resumo: true
        });
    });

    movimentacoes.forEach(m => {
        if (!m.descricao || !m.data) return;

        const data = converterDataRanking(m.data);
        if (!data) return;

        const descricao = String(m.descricao).trim();
        const tipo = String(m.tipo || "").trim();

        const chave = JSON.stringify([
            normalizarTextoRanking(descricao),
            normalizarTextoRanking(tipo)
        ]);

        if (!agrupados.has(chave)) {
            agrupados.set(chave, {
                descricao,
                tipo,
                total: 0,
                meses: new Set(),
                resumo: false
            });
        }

        const item = agrupados.get(chave);

        // Todos os valores são acumulados como positivos
        item.total += Math.abs(converterValorBoletim(m.valor));

        const chaveMes = `${data.ano}-${String(data.mes).padStart(2, "0")}`;
        item.meses.add(chaveMes);

        // Alimenta automaticamente as linhas de totais
        const tipoNormalizado = normalizarTextoRanking(tipo);

        const tipoTotal = totaisObrigatorios.find(t =>
            normalizarTextoRanking(t) === tipoNormalizado
        );

        if (tipoTotal) {
            const descricaoTotal = `${tipoTotal} Valor Total`;
            const chaveTotal = JSON.stringify([
                normalizarTextoRanking(descricaoTotal),
                "0"
            ]);

            const total = agrupados.get(chaveTotal);

            total.total += Math.abs(converterValorBoletim(m.valor));
            total.meses.add(chaveMes);
        }
    });

    return Array.from(agrupados.values());
}



/* ==========================================
   RENDERIZAR RANKING
========================================== */


function obterTipoRanking(item) {
    if (item.resumo) {
        return item.descricao.replace(/\s+Valor Total$/i, "").trim();
    }

    return item.tipo;
}

function classeTipoRanking(tipo) {
    const tipoNormalizado = normalizarTextoRanking(tipo)
        .replace(/[.]/g, "")
        .trim();

    if (tipoNormalizado === "receitas") return "tipo-receitas";
    if (tipoNormalizado === "despesas") return "tipo-despesas";
    if (tipoNormalizado === "cartoes") return "tipo-cartoes";
    if (tipoNormalizado === "investimentos") return "tipo-investimentos";
    if (tipoNormalizado === "receitas nao-oper") return "tipo-receitas-nao-oper";
    if (tipoNormalizado === "saidas nao-oper") return "tipo-saidas-nao-oper";

    return "";
}

function inicializarFiltrosRanking() {
    const container = document.getElementById("rankingFiltrosTipos");

    if (!container) return;

    const tipos = [
        "RECEITAS",
        "CARTÕES",
        "INVESTIMENTOS",
        "DESPESAS",
        "RECEITAS NÃO-OPER.",
        "SAÍDAS NÃO-OPER."
    ];

    container.innerHTML = `
        <label>
            <input type="checkbox" id="rankingSelecionarTodos" checked>
            Todos os tipos
        </label>
        <hr>
        ${tipos.map((tipo, index) => `
            <label>
                <input
                    type="checkbox"
                    class="ranking-tipo-checkbox"
                    value="${tipo}"
                    checked
                    id="rankingTipo${index}"
                >
                ${tipo}
            </label>
        `).join("")}
    `;

    container.addEventListener("change", function(e) {
        if (e.target.id === "rankingSelecionarTodos") {
            container.querySelectorAll(".ranking-tipo-checkbox")
                .forEach(cb => cb.checked = e.target.checked);
        } else if (e.target.classList.contains("ranking-tipo-checkbox")) {
            const todos = [...container.querySelectorAll(".ranking-tipo-checkbox")]
                .every(cb => cb.checked);

            document.getElementById("rankingSelecionarTodos").checked = todos;
        }

        renderizarRanking();
    });
}

function renderizarRanking() {
    const corpo = document.getElementById("rankingTabelaCorpo");
    const pesquisa = normalizarTextoRanking(
        document.getElementById("rankingFiltro")?.value || ""
    );

    if (!corpo) return;

    const tiposSelecionados = [
        ...document.querySelectorAll(".ranking-tipo-checkbox:checked")
    ].map(cb => normalizarTextoRanking(cb.value));

    const ranking = agruparMovimentacoesRanking()
        .filter(item => {
            const descricao = normalizarTextoRanking(item.descricao);
            const tipo = normalizarTextoRanking(obterTipoRanking(item));

            const correspondePesquisa =
                !pesquisa ||
                descricao.includes(pesquisa) ||
                tipo.includes(pesquisa);

            const correspondeTipo =
                tiposSelecionados.includes(tipo);

            return correspondePesquisa && correspondeTipo;
        })
        .sort((a, b) => b.total - a.total);

    document.getElementById("rankingContagem").textContent =
        `${ranking.length} movimentações`;

    if (!ranking.length) {
        corpo.innerHTML = `
            <tr>
                <td colspan="5">Nenhuma movimentação encontrada.</td>
            </tr>
        `;
        return;
    }

    corpo.innerHTML = ranking.map((item, index) => {
        const meses = [...item.meses]
            .sort()
            .map(chave => {
                const [ano, mes] = chave.split("-");
                return `${rankingMeses[Number(mes) - 1]}-${ano.slice(-2)}`;
            })
            .join(", ");

        const classe = classeTipoRanking(obterTipoRanking(item));

        return `
            <tr class="${classe}">
                <td>${index + 1}</td>
                <td>${escaparTextoBoletim(item.descricao)}</td>
                <td>${escaparTextoBoletim(item.tipo)}</td>
                <td class="${classeValorBoletim(item.total)}">
                    ${formatarMoedaRanking(Math.abs(item.total))}
                </td>
                <td>${meses}</td>
            </tr>
        `;
    }).join("");
}



/* ==========================================
   INICIALIZAR RANKING
========================================== */

function inicializarRanking() {
    const filtro = document.getElementById("rankingFiltro");

    if (filtro) {
        filtro.addEventListener("input", renderizarRanking);
    }

    inicializarFiltrosRanking();
    renderizarRanking();
}

document.addEventListener("DOMContentLoaded", inicializarRanking);


/* ==========================================
   INICIALIZAÇÃO
========================================== */

if (document.readyState === "loading") {

    document.addEventListener("DOMContentLoaded", inicializarRanking);

} else {

    inicializarRanking();

}



// ========================================
// DASHBOARD FINANCEIRO
// ========================================

const dashboardMeses = [
    "Janeiro", "Fevereiro", "Março",
    "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro",
    "Outubro", "Novembro", "Dezembro"
];

const dashboardMesesAbreviados = [
    "Jan", "Fev", "Mar", "Abr",
    "Mai", "Jun", "Jul", "Ago",
    "Set", "Out", "Nov", "Dez"
];

const dashboardCores = {
    receitas: "#2ecc71",
    despesas: "#e74c3c",
    cartoes: "#f1c40f",
    investimentos: "#3498db",
    receitasNaoOper: "#1abc9c",
    saidasNaoOper: "#e67e22",
    resultado: "#3498db"
};

const dashboardGraficos = {};

let dashboardDadosAno = null;


// ========================================
// CONVERSÕES
// ========================================

function dashboardNormalizar(texto) {
    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

function dashboardConverterValor(valor) {
    if (typeof valor === "number") {
        return Math.abs(valor);
    }

    let texto = String(valor || "0")
        .replace(/[R$\s]/g, "")
        .trim();

    if (texto.includes(",")) {
        texto = texto.replace(/\./g, "").replace(",", ".");
    }

    const numero = Number(texto);

    return Number.isFinite(numero) ? Math.abs(numero) : 0;
}

function dashboardFormatarMoeda(valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function dashboardConverterData(data) {
    if (!data) return null;

    const texto = String(data).trim();

    let ano, mes, dia;

    if (/^\d{4}-\d{2}-\d{2}/.test(texto)) {
        const partes = texto.substring(0, 10).split("-");
        ano = Number(partes[0]);
        mes = Number(partes[1]);
        dia = Number(partes[2]);
    } else {
        const partes = texto.substring(0, 10).split("/");

        if (partes.length !== 3) return null;

        dia = Number(partes[0]);
        mes = Number(partes[1]);
        ano = Number(partes[2]);
    }

    const dataValida = new Date(ano, mes - 1, dia);

    if (
        !ano ||
        mes < 1 || mes > 12 ||
        dia < 1 || dia > 31 ||
        dataValida.getFullYear() !== ano ||
        dataValida.getMonth() !== mes - 1 ||
        dataValida.getDate() !== dia
    ) {
        return null;
    }

    return { ano, mes, dia };
}


// ========================================
// CLASSIFICAÇÃO DAS MOVIMENTAÇÕES
// ========================================

function dashboardClassificarTipo(tipo) {
    const normalizado = dashboardNormalizar(tipo);

    if (normalizado === "receitas") return "receitas";
    if (normalizado === "despesas") return "despesas";
    if (normalizado === "cartoes" || normalizado === "cartao") return "cartoes";
    if (normalizado === "investimentos") return "investimentos";

    if (
        normalizado === "receitas nao oper" ||
        normalizado === "receitas nao operacional"
    ) {
        return "receitasNaoOper";
    }

    if (
        normalizado === "saidas nao oper" ||
        normalizado === "saidas nao operacional"
    ) {
        return "saidasNaoOper";
    }

    // Caso exista uma categoria de custos diretos,
    // ela também será considerada uma saída.
    if (
        normalizado.includes("custo") ||
        normalizado.includes("despesa")
    ) {
        return "despesas";
    }

    return null;
}


// ========================================
// PREPARAÇÃO DOS DADOS DO ANO
// ========================================

function dashboardPrepararDados(ano) {

    const meses = Array.from({ length: 12 }, () => ({
        entradas: 0,
        saidas: 0,
        resultado: 0,

        receitas: 0,
        despesas: 0,
        cartoes: 0,
        investimentos: 0,
        receitasNaoOper: 0,
        saidasNaoOper: 0,

        quantidade: 0
    }));

    const maioresDespesas = new Map();
    const maioresEntradas = new Map();

    let quantidadeTotal = 0;

    movimentacoes.forEach(m => {

        if (!m.data || !m.tipo) return;

        const data = dashboardConverterData(m.data);

        if (!data || data.ano !== Number(ano)) return;

        const categoria = dashboardClassificarTipo(m.tipo);

        if (!categoria) return;

        const valor = dashboardConverterValor(m.valor);

        const mes = meses[data.mes - 1];

        mes[categoria] += valor;
        mes.quantidade++;

        quantidadeTotal++;

       // ENTRADAS
        if (
            categoria === "receitas" ||
            categoria === "receitasNaoOper"
        ) {
            mes.entradas += valor;

            const descricao = String(
                m.descricao || "Sem descrição"
            ).trim();

            if (!/valor total$/i.test(descricao)) {

                const chave = descricao;

                const atual = maioresEntradas.get(chave) || {
                    valor: 0,
                    tipo: categoria
                };

                atual.valor += valor;

                maioresEntradas.set(chave, atual);
            }
        }

        // SAÍDAS
        if (
            categoria === "despesas" ||
            categoria === "cartoes" ||
            categoria === "investimentos" ||
            categoria === "saidasNaoOper"
        ) {
            mes.saidas += valor;

            const descricao = String(
                m.descricao || "Sem descrição"
            ).trim();

            if (!/valor total$/i.test(descricao)) {

                const chave = descricao;

                const atual = maioresDespesas.get(chave) || {
                    valor: 0,
                    tipo: categoria
                };

                atual.valor += valor;

                maioresDespesas.set(chave, atual);
            }
        }
    });

    meses.forEach(m => {
        m.resultado = m.entradas - m.saidas;
    });

    const totalEntradas = meses.reduce(
        (soma, m) => soma + m.entradas, 0
    );

    const totalSaidas = meses.reduce(
        (soma, m) => soma + m.saidas, 0
    );

    const resultado = totalEntradas - totalSaidas;

    const mesesAtivos = meses.filter(
        m => m.quantidade > 0
    ).length;

    const totalPorCategoria = {
        receitas: meses.reduce((s, m) => s + m.receitas, 0),
        despesas: meses.reduce((s, m) => s + m.despesas, 0),
        cartoes: meses.reduce((s, m) => s + m.cartoes, 0),
        investimentos: meses.reduce((s, m) => s + m.investimentos, 0),
        receitasNaoOper: meses.reduce((s, m) => s + m.receitasNaoOper, 0),
        saidasNaoOper: meses.reduce((s, m) => s + m.saidasNaoOper, 0)
    };

    return {
        meses,
        totalEntradas,
        totalSaidas,
        resultado,
        quantidadeTotal,
        mesesAtivos,
        totalPorCategoria,

        maioresDespesas: [...maioresDespesas.entries()]
            .map(([descricao, dados]) => [
                descricao,
                dados.valor,
                dados.tipo
            ])
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8),

        maioresEntradas: [...maioresEntradas.entries()]
            .map(([descricao, dados]) => [
                descricao,
                dados.valor,
                dados.tipo
            ])
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
    };
}


// ========================================
// INDICADORES
// ========================================

function dashboardAtualizarIndicadores(dados) {

    document.getElementById("dashTotalEntradas").textContent =
        dashboardFormatarMoeda(dados.totalEntradas);

    document.getElementById("dashTotalSaidas").textContent =
        dashboardFormatarMoeda(dados.totalSaidas);

    const resultadoElemento = document.getElementById("dashResultado");

    resultadoElemento.textContent =
        dashboardFormatarMoeda(dados.resultado);

    resultadoElemento.style.color =
        dados.resultado >= 0 ? "#2ecc71" : "#e74c3c";

    document.getElementById("dashMediaEntradas").textContent =
        `Média mensal: ${dashboardFormatarMoeda(dados.totalEntradas / 12)}`;

    document.getElementById("dashMediaSaidas").textContent =
        `Média mensal: ${dashboardFormatarMoeda(dados.totalSaidas / 12)}`;

    const percentual = dados.totalEntradas > 0
        ? (dados.resultado / dados.totalEntradas) * 100
        : 0;

    document.getElementById("dashPercentualResultado").textContent =
        `${percentual.toLocaleString("pt-BR", {
            maximumFractionDigits: 2
        })}% das entradas`;

    document.getElementById("dashQuantidade").textContent =
        dados.quantidadeTotal.toLocaleString("pt-BR");

    document.getElementById("dashMesesAtivos").textContent =
        `${dados.mesesAtivos} meses com movimentações`;
}


// ========================================
// CONFIGURAÇÃO GERAL DOS GRÁFICOS
// ========================================

function dashboardCriarGrafico(id, configuracao) {

    if (dashboardGraficos[id]) {
        dashboardGraficos[id].destroy();
    }

    const canvas = document.getElementById(id);

    if (!canvas) return;

    dashboardGraficos[id] = new Chart(canvas, configuracao);
}

function dashboardOpcoesGrafico(tipoValor = "moeda") {

    return {
        responsive: true,
        maintainAspectRatio: false,

        interaction: {
            intersect: false,
            mode: "index"
        },

        plugins: {
            legend: {
                position: "bottom",
                labels: {
                    color: "#aeb7c4",
                    usePointStyle: true,
                    padding: 18,
                    font: {
                        size: 11
                    }
                }
            },

            tooltip: {
                callbacks: {
                    label: function(context) {
                        const valor = context.parsed.y ?? context.parsed;

                        return `${context.dataset.label}: ${
                            tipoValor === "moeda"
                                ? dashboardFormatarMoeda(valor)
                                : valor
                        }`;
                    }
                }
            }
        },

        scales: {
            x: {
                grid: {
                    display: false
                },
                ticks: {
                    color: "#aeb7c4"
                },
                border: {
                    display: false
                }
            },

            y: {
                beginAtZero: true,
                grid: {
                    color: "rgba(150, 160, 180, 0.10)"
                },
                ticks: {
                    color: "#aeb7c4",
                    callback: function(valor) {
                        return Number(valor).toLocaleString("pt-BR", {
                            notation: "compact",
                            maximumFractionDigits: 1
                        });
                    }
                },
                border: {
                    display: false
                }
            }
        }
    };
}


// ========================================
// GRÁFICO 1
// RECEITAS X DESPESAS EM LINHA
// ========================================

function dashboardGraficoReceitasDespesas(dados) {

    const opcoes = dashboardOpcoesGrafico();

    dashboardCriarGrafico("graficoReceitasDespesas", {
        type: "line",

        data: {
            labels: dashboardMesesAbreviados,

            datasets: [
                {
                    label: "Entradas",
                    data: dados.meses.map(m => m.entradas),
                    borderColor: dashboardCores.receitas,
                    backgroundColor: "rgba(46, 204, 113, 0.10)",
                    borderWidth: 3,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    tension: 0.35,
                    fill: true
                },
                {
                    label: "Saídas",
                    data: dados.meses.map(m => m.saidas),
                    borderColor: dashboardCores.despesas,
                    backgroundColor: "rgba(231, 76, 60, 0.08)",
                    borderWidth: 3,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    tension: 0.35,
                    fill: true
                }
            ]
        },

        options: opcoes
    });
}


// ========================================
// GRÁFICO 2
// RECEITAS X DESPESAS EM BARRAS
// ========================================

function dashboardGraficoBarras(dados) {

    const opcoes = dashboardOpcoesGrafico();

    dashboardCriarGrafico("graficoBarrasMensais", {
        type: "bar",

        data: {
            labels: dashboardMesesAbreviados,

            datasets: [
                {
                    label: "Entradas",
                    data: dados.meses.map(m => m.entradas),
                    backgroundColor: dashboardCores.receitas,
                    borderRadius: 5,
                    maxBarThickness: 25
                },
                {
                    label: "Saídas",
                    data: dados.meses.map(m => m.saidas),
                    backgroundColor: dashboardCores.despesas,
                    borderRadius: 5,
                    maxBarThickness: 25
                }
            ]
        },

        options: opcoes
    });
}


// ========================================
// GRÁFICO 3
// RESULTADO MENSAL
// ========================================

function dashboardGraficoResultado(dados) {

    const opcoes = dashboardOpcoesGrafico();

    opcoes.scales.y.beginAtZero = false;

    dashboardCriarGrafico("graficoResultado", {
        type: "line",

        data: {
            labels: dashboardMesesAbreviados,

            datasets: [
                {
                    label: "Resultado",
                    data: dados.meses.map(m => m.resultado),
                    borderColor: dashboardCores.resultado,
                    backgroundColor: "rgba(52, 152, 219, 0.15)",
                    borderWidth: 3,
                    pointRadius: 4,
                    pointHoverRadius: 7,
                    tension: 0.35,
                    fill: true,
                    segment: {
                        borderColor: ctx => {
                            return ctx.p1.parsed.y >= 0
                                ? "#3498db"
                                : "#e74c3c";
                        }
                    }
                }
            ]
        },

        options: opcoes
    });
}


// ========================================
// GRÁFICO 4
// COMPOSIÇÃO DAS SAÍDAS
// ========================================

function dashboardGraficoComposicao(dados) {

    const categorias = [
        {
            nome: "Despesas",
            valor: dados.totalPorCategoria.despesas,
            cor: dashboardCores.despesas
        },
        {
            nome: "Cartões",
            valor: dados.totalPorCategoria.cartoes,
            cor: dashboardCores.cartoes
        },
        {
            nome: "Investimentos",
            valor: dados.totalPorCategoria.investimentos,
            cor: dashboardCores.investimentos
        },
        {
            nome: "Saídas não operacionais",
            valor: dados.totalPorCategoria.saidasNaoOper,
            cor: dashboardCores.saidasNaoOper
        }
    ].filter(c => c.valor > 0);

    dashboardCriarGrafico("graficoComposicao", {
        type: "doughnut",

        data: {
            labels: categorias.map(c => c.nome),

            datasets: [{
                data: categorias.map(c => c.valor),
                backgroundColor: categorias.map(c => c.cor),
                borderWidth: 0,
                hoverOffset: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "68%",

            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: "#aeb7c4",
                        usePointStyle: true,
                        padding: 15,
                        font: {
                            size: 10
                        }
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.label}: ${
                                dashboardFormatarMoeda(context.raw)
                            }`;
                        }
                    }
                }
            }
        }
    });
}


// ========================================
// GRÁFICO 5
// MAIORES DESPESAS
// ========================================

function dashboardGraficoMaioresDespesas(dados) {

    const despesas = dados.maioresDespesas;

    const cores = {
        despesas: dashboardCores.despesas,
        cartoes: dashboardCores.cartoes,
        investimentos: dashboardCores.investimentos,
        saidasNaoOper: dashboardCores.saidasNaoOper
    };

    dashboardCriarGrafico("graficoMaioresDespesas", {
        type: "bar",

        data: {
            labels: despesas.map(d => d[0]),

            datasets: [{
                label: "Total",
                data: despesas.map(d => d[1]),

                backgroundColor: despesas.map(
                    d => cores[d[2]] || "#e67e22"
                ),

                borderRadius: 5,
                maxBarThickness: 24
            }]
        },

        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: dashboardCriarLegendaTipos([
                    {
                        nome: "Despesas",
                        cor: dashboardCores.despesas
                    },
                    {
                        nome: "Cartões",
                        cor: dashboardCores.cartoes
                    },
                    {
                        nome: "Investimentos",
                        cor: dashboardCores.investimentos
                    },
                    {
                        nome: "Saídas não operacionais",
                        cor: dashboardCores.saidasNaoOper
                    }
                ]),
                tooltip: {
                    callbacks: {
                        label: context =>
                            dashboardFormatarMoeda(context.raw)
                    }
                }
            },

            scales: {
                x: {
                    beginAtZero: true,
                    grid: {
                        color: "rgba(150, 160, 180, 0.10)"
                    },
                    ticks: {
                        color: "#aeb7c4",
                        callback: valor =>
                            Number(valor).toLocaleString("pt-BR", {
                                notation: "compact"
                            })
                    }
                },
                y: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: "#aeb7c4",
                        font: {
                            size: 10
                        }
                    }
                }
            }
        }
    });
}


// ========================================
// GRÁFICO 6
// RESULTADO ACUMULADO
// ========================================

function dashboardGraficoAcumulado(dados) {

    let acumulado = 0;

    const valores = dados.meses.map(m => {
        acumulado += m.resultado;
        return acumulado;
    });

    const opcoes = dashboardOpcoesGrafico();

    opcoes.scales.y.beginAtZero = false;

    dashboardCriarGrafico("graficoAcumulado", {
        type: "line",

        data: {
            labels: dashboardMesesAbreviados,

            datasets: [{
                label: "Saldo acumulado",
                data: valores,
                borderColor: "#9b59b6",
                backgroundColor: "rgba(155, 89, 182, 0.13)",
                borderWidth: 3,
                pointRadius: 3,
                pointHoverRadius: 6,
                tension: 0.35,
                fill: true
            }]
        },

        options: opcoes
    });
}



// ========================================
// GRÁFICO 7
// COMPOSIÇÃO DAS ENTRADAS
// ========================================

function dashboardGraficoComposicaoEntradas(dados) {

    const categorias = [
        {
            nome: "Receitas",
            valor: dados.totalPorCategoria.receitas,
            cor: dashboardCores.receitas
        },
        {
            nome: "Receitas não operacionais",
            valor: dados.totalPorCategoria.receitasNaoOper,
            cor: dashboardCores.receitasNaoOper
        }
    ].filter(c => c.valor > 0);

    dashboardCriarGrafico("graficoComposicaoEntradas", {
        type: "doughnut",

        data: {
            labels: categorias.map(c => c.nome),

            datasets: [{
                data: categorias.map(c => c.valor),
                backgroundColor: categorias.map(c => c.cor),
                borderWidth: 0,
                hoverOffset: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "68%",

            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: "#aeb7c4",
                        usePointStyle: true,
                        padding: 15,
                        font: {
                            size: 10
                        }
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.label}: ${
                                dashboardFormatarMoeda(context.raw)
                            }`;
                        }
                    }
                }
            }
        }
    });
}


// ========================================
// GRÁFICO 8
// MAIORES ENTRADAS
// ========================================

function dashboardGraficoMaioresEntradas(dados) {

    const entradas = dados.maioresEntradas;

    const cores = {
        receitas: dashboardCores.receitas,
        receitasNaoOper: dashboardCores.receitasNaoOper
    };

    dashboardCriarGrafico("graficoMaioresEntradas", {
        type: "bar",

        data: {
            labels: entradas.map(e => e[0]),

            datasets: [{
                label: "Total",
                data: entradas.map(e => e[1]),

                backgroundColor: entradas.map(
                    e => cores[e[2]] || dashboardCores.receitas
                ),

                borderRadius: 5,
                maxBarThickness: 24
            }]
        },

        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: dashboardCriarLegendaTipos([
                    {
                        nome: "Receitas",
                        cor: dashboardCores.receitas
                    },
                    {
                        nome: "Receitas não operacionais",
                        cor: dashboardCores.receitasNaoOper
                    }
                ]),

                tooltip: {
                    callbacks: {
                        label: context =>
                            dashboardFormatarMoeda(context.raw)
                    }
                }
            },

            scales: {
                x: {
                    beginAtZero: true,
                    grid: {
                        color: "rgba(150, 160, 180, 0.10)"
                    },
                    ticks: {
                        color: "#aeb7c4",
                        callback: valor =>
                            Number(valor).toLocaleString("pt-BR", {
                                notation: "compact"
                            })
                    }
                },

                y: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: "#aeb7c4",
                        font: {
                            size: 10
                        }
                    }
                }
            }
        }
    });
}

function dashboardCriarLegendaTipos(tipos) {

    return {
        display: true,
        position: "bottom",

        labels: {
            color: "#ffffff",

            generateLabels: (chart) => {

                return tipos.map((tipo, index) => ({
                    text: tipo.nome,
                    fillStyle: tipo.cor,
                    strokeStyle: tipo.cor,
                    lineWidth: 0,
                    fontColor: "#ffffff",
                    color: "#ffffff",
                    hidden: false,
                    index: index
                }));
            }
        }
    };
}

// ========================================
// GRÁFICO 9
// EVOLUÇÃO MENSAL POR TIPO
// ========================================

function dashboardGraficoEvolucaoTipos(dados) {

    const categorias = [
        {
            label: "Receitas",
            campo: "receitas",
            cor: dashboardCores.receitas
        },
        {
            label: "Receitas não operacionais",
            campo: "receitasNaoOper",
            cor: dashboardCores.receitasNaoOper
        },
        {
            label: "Despesas",
            campo: "despesas",
            cor: dashboardCores.despesas
        },
        {
            label: "Cartões",
            campo: "cartoes",
            cor: dashboardCores.cartoes
        },
        {
            label: "Investimentos",
            campo: "investimentos",
            cor: dashboardCores.investimentos
        },
        {
            label: "Saídas não operacionais",
            campo: "saidasNaoOper",
            cor: dashboardCores.saidasNaoOper
        }
    ];

    const datasets = categorias.map(categoria => ({
        label: categoria.label,

        data: dados.meses.map(m => m[categoria.campo]),

        borderColor: categoria.cor,
        backgroundColor: categoria.cor,

        borderWidth: 2.5,
        pointRadius: 3,
        pointHoverRadius: 6,
        tension: 0.35,

        fill: false
    }));

    dashboardCriarGrafico("graficoEvolucaoTipos", {
        type: "line",

        data: {
            labels: dashboardMesesAbreviados,
            datasets: datasets
        },

        options: dashboardOpcoesGrafico()
    });
}


// ========================================
// TABELA RESUMO MENSAL
// ========================================

function dashboardAtualizarTabela(dados) {

    const corpo = document.getElementById("dashboardTabelaCorpo");
    const rodape = document.getElementById("dashboardTabelaRodape");

    corpo.innerHTML = dados.meses.map((m, i) => {

        const margem = m.entradas > 0
            ? (m.resultado / m.entradas) * 100
            : 0;

        const classeResultado = m.resultado >= 0
            ? "dashboard-positivo"
            : "dashboard-negativo";

        return `
            <tr>
                <td>${dashboardMeses[i]}</td>

                <td class="dashboard-positivo">
                    ${dashboardFormatarMoeda(m.entradas)}
                </td>

                <td class="dashboard-negativo">
                    ${dashboardFormatarMoeda(m.saidas)}
                </td>

                <td class="${classeResultado}">
                    ${dashboardFormatarMoeda(m.resultado)}
                </td>

                <td class="${classeResultado}">
                    ${margem.toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })}%
                </td>
            </tr>
        `;
    }).join("");

    const margemTotal = dados.totalEntradas > 0
        ? (dados.resultado / dados.totalEntradas) * 100
        : 0;

    const classeTotal = dados.resultado >= 0
        ? "dashboard-positivo"
        : "dashboard-negativo";

    rodape.innerHTML = `
        <tr>
            <td>TOTAL DO ANO</td>

            <td class="dashboard-positivo">
                ${dashboardFormatarMoeda(dados.totalEntradas)}
            </td>

            <td class="dashboard-negativo">
                ${dashboardFormatarMoeda(dados.totalSaidas)}
            </td>

            <td class="${classeTotal}">
                ${dashboardFormatarMoeda(dados.resultado)}
            </td>

            <td class="${classeTotal}">
                ${margemTotal.toLocaleString("pt-BR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })}%
            </td>
        </tr>
    `;
}


// ========================================
// ATUALIZAÇÃO COMPLETA DO DASHBOARD
// ========================================

function atualizarDashboard() {

    const seletor = document.getElementById("dashboardAno");

    if (!seletor || !seletor.value) return;

    const ano = Number(seletor.value);

    const dados = dashboardPrepararDados(ano);

    dashboardDadosAno = dados;

    dashboardAtualizarIndicadores(dados);

    dashboardGraficoReceitasDespesas(dados);
    dashboardGraficoBarras(dados);
    dashboardGraficoResultado(dados);

    // GRÁFICOS DE SAÍDAS
    dashboardGraficoComposicao(dados);
    dashboardGraficoMaioresDespesas(dados);

    // GRÁFICOS DE ENTRADAS
    dashboardGraficoComposicaoEntradas(dados);
    dashboardGraficoMaioresEntradas(dados);

    // COMPARAÇÃO MENSAL
    dashboardGraficoEvolucaoTipos(dados);

    // RESULTADO ACUMULADO
    dashboardGraficoAcumulado(dados);

    dashboardAtualizarTabela(dados);
}


// ========================================
// INICIALIZAÇÃO
// ========================================

function inicializarDashboard() {

    const seletor = document.getElementById("dashboardAno");

    if (!seletor || typeof movimentacoes === "undefined") return;

    const anos = [...new Set(
        movimentacoes
            .map(m => dashboardConverterData(m.data))
            .filter(Boolean)
            .map(data => data.ano)
    )].sort((a, b) => b - a);

    const anoAtual = new Date().getFullYear();

    if (!anos.length) {
        anos.push(anoAtual);
    }

    seletor.innerHTML = anos.map(ano => `
        <option value="${ano}">${ano}</option>
    `).join("");

    seletor.value = anos.includes(anoAtual)
        ? anoAtual
        : anos[0];

    seletor.addEventListener("change", atualizarDashboard);

    atualizarDashboard();
}

window.addEventListener("load", carregarMovimentacoes);



let boletinsChartTotal = null;
let boletinsChartIndividual = null;

function atualizarGraficosBoletins(dadosAno, filtros, ano) {

    const container = document.getElementById("boletinsGraficos");

    if (!container) return;

    // Verificar se existe pesquisa por descrição
    const possuiFiltro = filtros && filtros.length > 0;

    // Sem pesquisa, destruir gráficos e ocultar container
    if (!possuiFiltro) {

        if (boletinsChartTotal) {
            boletinsChartTotal.destroy();
            boletinsChartTotal = null;
        }

        if (boletinsChartIndividual) {
            boletinsChartIndividual.destroy();
            boletinsChartIndividual = null;
        }

        container.hidden = true;

        return;
    }

    // Mostrar gráficos
    container.hidden = false;

    // Evitar atualização antes da biblioteca carregar
    if (typeof Chart === "undefined") {
        console.error("Chart.js não foi carregado.");
        return;
    }

    // Nomes dos meses
    const meses = boletinsMeses;

    // Preparar valores dos gráficos
    const totaisMensais = Array(12).fill(0);

    const valoresPorFiltro = filtros.map(filtro => ({
        nome: filtro,
        valores: Array(12).fill(0)
    }));

    // Percorrer todas as movimentações do ano
    dadosAno.forEach(m => {

        const indiceMes = m.dataConvertida.mes - 1;

        const descricao = m.descricao;
        const valor = converterValorBoletim(m.valor);

        // Verificar se corresponde à pesquisa completa
        if (correspondeFiltroBoletim(descricao, filtros)) {

            totaisMensais[indiceMes] += Math.abs(valor);

        }

        // Calcular individualmente cada pesquisa
        filtros.forEach((filtro, indice) => {

            if (correspondeFiltroBoletim(descricao, [filtro])) {

                valoresPorFiltro[indice].valores[indiceMes] += Math.abs(valor);

            }

        });

    });

    // Configuração comum
    const configuracaoComum = {

        responsive: true,
        maintainAspectRatio: false,

        animation: false,

        resizeDelay: 100,

        interaction: {
            intersect: false,
            mode: "index"
        },

        plugins: {

            legend: {
                display: true,
                position: "bottom"
            },

           tooltip: {

                enabled: true,

                callbacks: {

                    title: function(context) {

                        return context[0].label;

                    },

                    label: function(context) {

                        return context.dataset.label + ": " +
                            formatarMoedaBoletim(context.parsed.y);

                    },

                    footer: function(context) {

                        return "Ano: " + ano;

                    }

                }

            }

        },

        scales: {

            y: {

                ticks: {

                    callback: function(valor) {

                        return Number(valor).toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL"
                        });

                    }

                }

            }

        }

    };

    // =====================================
    // GRÁFICO 1: TOTAL MENSAL
    // =====================================

    if (boletinsChartTotal) {
        boletinsChartTotal.destroy();
    }

    const canvasTotal = document.getElementById("boletinsGraficoTotal");

    boletinsChartTotal = new Chart(canvasTotal, {

        type: "line",

        data: {

            labels: meses,

            datasets: [{

                label: "Total encontrado",

                data: totaisMensais,

                borderColor: "#3498db",
                backgroundColor: "rgba(52, 152, 219, 0.12)",

                borderWidth: 2.5,
                pointRadius: 4,
                pointHoverRadius: 7,

                tension: 0.3,
                fill: true

            }]

        },

        options: configuracaoComum

    });


    // =====================================
    // GRÁFICO 2: COMPARAÇÃO POR PESQUISA
    // =====================================

    if (boletinsChartIndividual) {
        boletinsChartIndividual.destroy();
    }

    const cores = [
        "#3498db",
        "#2ecc71",
        "#e67e22",
        "#9b59b6",
        "#e74c3c",
        "#1abc9c",
        "#f1c40f",
        "#34495e",
        "#fd79a8",
        "#00cec9"
    ];

    const datasets = valoresPorFiltro.map((item, indice) => {

        const cor = cores[indice % cores.length];

        return {

            label: item.nome,

            data: item.valores,

            borderColor: cor,
            backgroundColor: cor,

            borderWidth: 2.5,

            pointRadius: 4,
            pointHoverRadius: 7,

            tension: 0.3,

            fill: false

        };

    });

    const canvasIndividual = document.getElementById("boletinsGraficoIndividual");

    boletinsChartIndividual = new Chart(canvasIndividual, {

        type: "line",

        data: {

            labels: meses,

            datasets: datasets

        },

        options: configuracaoComum

    });

}





/* =========================================
   PROJEÇÃO FINANCEIRA
========================================= */

let projecaoGraficoInstancia = null;

const projecaoMeses = [
    "Janeiro", "Fevereiro", "Março",
    "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro",
    "Outubro", "Novembro", "Dezembro"
];

function projecaoConverterValor(valor) {

    if (typeof valor === "number") {
        return Number.isFinite(valor) ? Math.abs(valor) : 0;
    }

    if (!valor) return 0;

    let numero = String(valor)
        .replace(/[R$\s]/g, "")
        .replace(/\./g, "")
        .replace(",", ".");

    numero = Number(numero);

    return Number.isFinite(numero) ? Math.abs(numero) : 0;
}


function projecaoConverterData(data) {

    if (!data) return null;

    let ano, mes, dia;

    if (/^\d{4}-\d{2}-\d{2}/.test(data)) {

        const partes = data.substring(0, 10).split("-");

        ano = Number(partes[0]);
        mes = Number(partes[1]);
        dia = Number(partes[2]);

    } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(data)) {

        const partes = data.split("/");

        dia = Number(partes[0]);
        mes = Number(partes[1]);
        ano = Number(partes[2]);

    } else {
        return null;
    }

    const dataConvertida = new Date(ano, mes - 1, dia);

    if (
        dataConvertida.getFullYear() !== ano ||
        dataConvertida.getMonth() !== mes - 1 ||
        dataConvertida.getDate() !== dia
    ) {
        return null;
    }

    return dataConvertida;
}


function projecaoFormatarMoeda(valor) {

    return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}


function projecaoNormalizarDescricao(descricao) {

    return String(descricao || "")
        .trim()
        .toUpperCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}


function projecaoObterGrupo(tipo) {

    const t = String(tipo || "").trim().toUpperCase();

    // RECEITAS OPERACIONAIS
    if (t === "RECEITAS") {
        return "receitas";
    }

    // RECEITAS NÃO OPERACIONAIS
    if (
        t === "RECEITAS NÃO-OPER." ||
        t === "RECEITAS NAO-OPER."
    ) {
        return "receitasNaoOperacionais";
    }

    // DESPESAS
    if (t === "DESPESAS") {
        return "despesas";
    }

    // CARTÕES
    if (t === "CARTÕES" || t === "CARTOES") {
        return "cartoes";
    }

    // INVESTIMENTOS
    if (t === "INVESTIMENTOS") {
        return "investimentos";
    }

    // SAÍDAS NÃO OPERACIONAIS
    if (
        t === "SAÍDAS NÃO-OPER." ||
        t === "SAIDAS NAO-OPER."
    ) {
        return "naoOperacionais";
    }

    return null;
}


/* =========================================
   CÁLCULO PRINCIPAL
========================================= */

function calcularProjecaoFinanceira() {

    const hoje = new Date();

    // Últimos 12 meses completos, sem incluir o mês atual.
    const inicioHistorico = new Date(
        hoje.getFullYear(),
        hoje.getMonth() - 12,
        1
    );

    const mesesHistorico = [];

    for (let i = 0; i < 12; i++) {

        const data = new Date(
            inicioHistorico.getFullYear(),
            inicioHistorico.getMonth() + i,
            1
        );

        mesesHistorico.push({
            ano: data.getFullYear(),
            mes: data.getMonth(),
            chave: `${data.getFullYear()}-${data.getMonth()}`,
            nome: projecaoMeses[data.getMonth()]
        });
    }

    // Agrupa os valores por descrição, tipo e mês.
    const agrupados = {};

    movimentacoes.forEach(m => {

        const data = projecaoConverterData(m.data);

        if (!data) return;

        if (data < inicioHistorico) return;

        if (
            data.getFullYear() > hoje.getFullYear() ||
            (
                data.getFullYear() === hoje.getFullYear() &&
                data.getMonth() >= hoje.getMonth()
            )
        ) {
            return;
        }

        const grupo = projecaoObterGrupo(m.tipo);

        if (!grupo) return;

        const descricao = String(m.descricao || "").trim();

        if (!descricao) return;

        const chaveDescricao = projecaoNormalizarDescricao(descricao);

        const chave = `${chaveDescricao}|${String(m.tipo).trim().toUpperCase()}`;

        const chaveMes = `${data.getFullYear()}-${data.getMonth()}`;

        if (!agrupados[chave]) {

            agrupados[chave] = {
                descricao,
                tipo: String(m.tipo).trim(),
                grupo,
                meses: {}
            };
        }

        if (!agrupados[chave].meses[chaveMes]) {
            agrupados[chave].meses[chaveMes] = 0;
        }

        agrupados[chave].meses[chaveMes] +=
            projecaoConverterValor(m.valor);

    });


    
    // Identifica as movimentações recorrentes.
    const recorrentes = [];

    Object.values(agrupados).forEach(item => {

        const valoresHistoricos = mesesHistorico.map(m =>
            item.meses[m.chave] || 0
        );

        const mesesComMovimentacao = valoresHistoricos.filter(
            valor => valor > 0
        ).length;

        if (mesesComMovimentacao < 6) return;

        const totalHistorico = valoresHistoricos.reduce(
            (total, valor) => total + valor,
            0
        );

        const mediaMensal = totalHistorico / 12;

        if (mediaMensal <= 0) return;

        // Média ponderada dos últimos três meses.
        const ultimosTres = valoresHistoricos.slice(-3);

        const pesos = [1, 2, 3];

        let somaPonderada = 0;
        let somaPesos = 0;

        ultimosTres.forEach((valor, indice) => {

            somaPonderada += valor * pesos[indice];
            somaPesos += pesos[indice];

        });

        let mediaRecente = somaPesos > 0
            ? somaPonderada / somaPesos
            : mediaMensal;

        // Evita projeção zerada quando os últimos meses
        // não tiveram movimentação.
        if (mediaRecente <= 0) {
            mediaRecente = mediaMensal;
        }

        recorrentes.push({

            descricao: item.descricao,
            tipo: item.tipo,
            grupo: item.grupo,

            mesesComMovimentacao,

            mediaMensal,
            mediaRecente,

            valoresHistoricos,

            totalAnual: 0

        });

    });

    // Organiza os próximos 12 meses.
    const saldoInicial = Number(
        document.getElementById("projecaoSaldoInicial").value
    ) || 0;


    
    /* =========================================
        VALORES REALIZADOS DOS ÚLTIMOS 12 MESES
    ========================================= */

    const historicoMensal = mesesHistorico.map(m => {

        const valores = {
            receitas: 0,
            despesas: 0
        };

        Object.values(agrupados).forEach(item => {

            const valor = item.meses[m.chave] || 0;

            // TODAS AS ENTRADAS
            if (
                item.grupo === "receitas" ||
                item.grupo === "receitasNaoOperacionais"
            ) {

                valores.receitas += valor;

            }

            // TODAS AS SAÍDAS
            else if (
                item.grupo === "despesas" ||
                item.grupo === "cartoes" ||
                item.grupo === "investimentos" ||
                item.grupo === "naoOperacionais"
            ) {

                valores.despesas += valor;

            }

        });

        return {
            nome: m.nome,
            ano: m.ano,
            mes: m.mes,
            receitas: valores.receitas,
            despesas: valores.despesas
        };

    });



    const mesesProjetados = [];

    let saldoAcumulado = saldoInicial;

    for (let i = 1; i <= 12; i++) {

        const data = new Date(
            hoje.getFullYear(),
            hoje.getMonth() + i,
            1
        );

        const mes = {
            nome: projecaoMeses[data.getMonth()],
            ano: data.getFullYear(),
            mes: data.getMonth(),

            receitas: 0,
            receitasNaoOperacionais: 0,
            despesas: 0,
            cartoes: 0,
            investimentos: 0,
            naoOperacionais: 0,
            resultado: 0,
            saldo: 0
        };

        recorrentes.forEach(item => {

            const valorProjetado = projetarValorMensal(
                item,
                data,
                mesesHistorico
            );

            mes[item.grupo] += valorProjetado;

        });

        const entradas = mes.receitas + mes.receitasNaoOperacionais;

        const saidas = mes.despesas + mes.cartoes +  mes.investimentos + mes.naoOperacionais;

        mes.resultado = entradas - saidas;

        saldoAcumulado += mes.resultado;

        mes.saldo = saldoAcumulado;

        mesesProjetados.push(mes);
    }

    return {
        mesesHistorico,
        historicoMensal,
        recorrentes,
        mesesProjetados,
        saldoInicial
    };
}


/* =========================================
   RENDERIZAÇÃO
========================================= */

function renderizarProjecaoFinanceira() {
    const hoje = new Date();

    if (!Array.isArray(movimentacoes)) return;

    const dados = calcularProjecaoFinanceira();

    const meses = dados.mesesProjetados;
    const recorrentes = dados.recorrentes;

    const totalReceitas = meses.reduce(
        (soma, m) => soma +
            m.receitas +
            m.receitasNaoOperacionais,
        0
    );

    const totalDespesas = meses.reduce(
        (soma, m) => soma +
            m.despesas +
            m.cartoes +
            m.investimentos +
            m.naoOperacionais,
        0
    );

    const resultadoTotal = totalReceitas - totalDespesas;

    const saldoFinal = dados.saldoInicial + resultadoTotal;


    // Resumo.
    document.getElementById("projecaoReceitas").textContent =
        projecaoFormatarMoeda(totalReceitas);

    document.getElementById("projecaoDespesas").textContent =
        projecaoFormatarMoeda(totalDespesas);

    document.getElementById("projecaoResultado").textContent =
        projecaoFormatarMoeda(resultadoTotal);

    document.getElementById("projecaoSaldoFinal").textContent =
        projecaoFormatarMoeda(saldoFinal);

    document.getElementById("projecaoTotalRecorrentes").textContent =
        recorrentes.length;


    const inicio = dados.mesesHistorico[0];
    const fim = dados.mesesHistorico[11];

    document.getElementById("projecaoPeriodoHistorico").textContent =
        `${inicio.nome}/${inicio.ano} até ${fim.nome}/${fim.ano}`;


    // Tabela mensal.
    const corpo = document.getElementById("projecaoTabelaCorpo");

    corpo.innerHTML = "";

    meses.forEach(m => {

        const classeResultado =
            m.resultado >= 0
                ? "projecao-positivo"
                : "projecao-negativo";

        const classeSaldo =
            m.saldo >= 0
                ? "projecao-positivo"
                : "projecao-negativo";

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td>${m.nome}/${m.ano}</td>

            <td class="projecao-positivo">
                ${projecaoFormatarMoeda(m.receitas)}
            </td>

            <td>
                ${projecaoFormatarMoeda(m.despesas)}
            </td>

            <td>
                ${projecaoFormatarMoeda(m.cartoes)}
            </td>

            <td>
                ${projecaoFormatarMoeda(m.investimentos)}
            </td>

            <td class="projecao-positivo">
                ${projecaoFormatarMoeda(m.receitasNaoOperacionais)}
            </td>

            <td>
                ${projecaoFormatarMoeda(m.naoOperacionais)}
            </td>

            <td class="${classeResultado}">
                ${projecaoFormatarMoeda(m.resultado)}
            </td>

            <td class="${classeSaldo}">
                ${projecaoFormatarMoeda(m.saldo)}
            </td>
        `;

        corpo.appendChild(tr);

    });


    // Detalhamento individual.
    const corpoIndividual = document.getElementById(
        "projecaoIndividualCorpo"
    );

    corpoIndividual.innerHTML = "";

    if (recorrentes.length === 0) {

        corpoIndividual.innerHTML = `
            <tr>
                <td colspan="5" class="projecao-vazio">
                    Não foram encontradas movimentações recorrentes
                    suficientes nos últimos 12 meses.
                </td>
            </tr>
        `;

    } else {

        recorrentes.forEach(item => {

            item.totalAnual = 0;

            for (let i = 1; i <= 12; i++) {

                const data = new Date(
                    hoje.getFullYear(),
                    hoje.getMonth() + i,
                    1
                );

                item.totalAnual += projetarValorMensal(
                    item,
                    data,
                    dados.mesesHistorico
                );

            }

        });

        recorrentes.sort((a, b) =>
            b.totalAnual - a.totalAnual
        );

        recorrentes.forEach(item => {

            const tr = document.createElement("tr");

            // Identifica a classe conforme o tipo da movimentação.
            const tipoClasse = {
                "RECEITAS": "tipo-receitas",
                "DESPESAS": "tipo-despesas",
                "CARTÕES": "tipo-cartoes",
                "CARTOES": "tipo-cartoes",
                "INVESTIMENTOS": "tipo-investimentos",
                "RECEITAS NÃO-OPER.": "tipo-receitas-nao-oper",
                "RECEITAS NAO-OPER.": "tipo-receitas-nao-oper",
                "SAÍDAS NÃO-OPER.": "tipo-saidas-nao-oper",
                "SAIDAS NAO-OPER.": "tipo-saidas-nao-oper"
            };

            const tipo = String(item.tipo || "").trim().toUpperCase();

            tr.classList.add(tipoClasse[tipo] || "");

            tr.innerHTML = `
                <td>${item.descricao}</td>
                <td>${item.tipo}</td>
                <td>${item.mesesComMovimentacao} de 12</td>
                <td>${projecaoFormatarMoeda(item.mediaMensal)}</td>
                <td>${projecaoFormatarMoeda(item.totalAnual)}</td>
            `;

            corpoIndividual.appendChild(tr);

        });
    }


    // Gráfico principal.
    atualizarGraficoProjecao(meses);

    // Gráfico comparativo.
    atualizarGraficoComparativo(
        dados.historicoMensal,
        meses
    );


    // Observação.
    document.getElementById("projecaoObservacao").textContent =
        `A projeção considera ${recorrentes.length} descrições recorrentes. ` +
        `Foram analisados os últimos 12 meses completos. ` +
        `Movimentações identificadas em menos de 6 meses não entram ` +
        `na estimativa automática. O saldo acumulado começa no valor ` +
        `informado em Saldo inicial.`;
}


/* =========================================
   GRÁFICO
========================================= */

function atualizarGraficoProjecao(meses) {

    const canvas = document.getElementById("projecaoGrafico");

    if (!canvas || typeof Chart === "undefined") return;

    if (projecaoGraficoInstancia) {
        projecaoGraficoInstancia.destroy();
    }

    const labels = meses.map(m =>
        `${m.nome.substring(0, 3)}/${String(m.ano).slice(-2)}`
    );

    projecaoGraficoInstancia = new Chart(canvas, {

        type: "line",

        data: {
            labels,

            datasets: [

                {
                    label: "Receitas",
                    data: meses.map(m => m.receitas),
                    borderColor: "#2ecc71",
                    backgroundColor: "rgba(46, 204, 113, .10)",
                    borderWidth: 2,
                    tension: .3
                },

                {
                    label: "Despesas",
                    data: meses.map(m =>
                        m.despesas +
                        m.cartoes +
                        m.investimentos +
                        m.naoOperacionais
                    ),
                    borderColor: "#e74c3c",
                    backgroundColor: "rgba(231, 76, 60, .10)",
                    borderWidth: 2,
                    tension: .3
                },

                {
                    label: "Resultado",
                    data: meses.map(m => m.resultado),
                    borderColor: "#3498db",
                    backgroundColor: "rgba(52, 152, 219, .10)",
                    borderWidth: 2,
                    tension: .3
                },

                {
                    label: "Saldo acumulado",
                    data: meses.map(m => m.saldo),
                    borderColor: "#f1c40f",
                    borderWidth: 2,
                    borderDash: [6, 4],
                    tension: .3
                }

            ]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {

                legend: {
                    position: "bottom"
                },

                tooltip: {
                    enabled: true,

                    callbacks: {
                        label: function(context) {

                            return context.dataset.label + ": " +
                                projecaoFormatarMoeda(context.parsed.y);

                        }
                    }
                }

            },

            scales: {

                y: {
                    ticks: {
                        callback: function(valor) {

                            return Number(valor).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                                maximumFractionDigits: 0
                            });

                        }
                    }
                }

            }

        }

    });

}


/* =========================================
   INICIALIZAÇÃO
========================================= */

function inicializarProjecaoFinanceira() {

    const botao = document.getElementById("projecaoAtualizar");
    const saldo = document.getElementById("projecaoSaldoInicial");

    if (!botao || !saldo) return;

    botao.addEventListener("click", renderizarProjecaoFinanceira);

    saldo.addEventListener("input", renderizarProjecaoFinanceira);

    renderizarProjecaoFinanceira();
}

function projetarValorMensal(item, data, mesesHistorico) {

    // Localiza o mesmo mês no histórico do ano anterior.
    const indiceHistorico = mesesHistorico.findIndex(
        m => m.mes === data.getMonth()
    );

    const valorMesmoMes = indiceHistorico >= 0
        ? item.valoresHistoricos[indiceHistorico]
        : 0;

    // Se houver histórico para o mesmo mês,
    // combina sazonalidade e tendência recente.
    if (valorMesmoMes > 0) {

        return (
            valorMesmoMes * 0.65 +
            item.mediaRecente * 0.35
        );

    }

    // Sem registro no mesmo mês, utiliza a tendência recente.
    return item.mediaRecente;

}


let projecaoGraficoComparativoInstancia = null;

/* =========================================
   GRÁFICO COMPARATIVO
   COMPARAÇÃO MÊS A MÊS
========================================= */

function atualizarGraficoComparativo(historico, projetados) {

    const canvas = document.getElementById(
        "projecaoGraficoComparativo"
    );

    if (!canvas || typeof Chart === "undefined") return;

    if (projecaoGraficoComparativoInstancia) {
        projecaoGraficoComparativoInstancia.destroy();
    }

    // Organiza os meses de janeiro a dezembro.
    const comparacoes = [];

    for (let i = 0; i < 12; i++) {

        const realizado = historico.find(m => m.mes === i);
        const projetado = projetados.find(m => m.mes === i);

        if (!realizado || !projetado) continue;

        comparacoes.push({
            nome: realizado.nome.substring(0, 3),

            anoRealizado: realizado.ano,
            anoProjetado: projetado.ano,

            receitasRealizadas: realizado.receitas,
            receitasProjetadas:
                projetado.receitas +
                projetado.receitasNaoOperacionais,

            despesasRealizadas: realizado.despesas,

            despesasProjetadas:
                projetado.despesas +
                projetado.cartoes +
                projetado.investimentos +
                projetado.naoOperacionais
        });

    }

    const labels = comparacoes.map(m =>
        `${m.nome} ${m.anoRealizado} - ${m.anoProjetado}`
    );

    projecaoGraficoComparativoInstancia = new Chart(canvas, {

        type: "bar",

        data: {

            labels,

            datasets: [

                {
                    label: "Receitas realizadas",
                    data: comparacoes.map(m => m.receitasRealizadas),
                    backgroundColor: "rgba(46, 204, 113, .75)",
                    borderColor: "#2ecc71",
                    borderWidth: 1
                },

                {
                    label: "Receitas projetadas",
                    data: comparacoes.map(m => m.receitasProjetadas),
                    backgroundColor: "rgba(46, 204, 113, .30)",
                    borderColor: "#2ecc71",
                    borderWidth: 1
                },

                {
                    label: "Despesas realizadas",
                    data: comparacoes.map(m => m.despesasRealizadas),
                    backgroundColor: "rgba(231, 76, 60, .75)",
                    borderColor: "#e74c3c",
                    borderWidth: 1
                },

                {
                    label: "Despesas projetadas",
                    data: comparacoes.map(m => m.despesasProjetadas),
                    backgroundColor: "rgba(231, 76, 60, .30)",
                    borderColor: "#e74c3c",
                    borderWidth: 1
                }

            ]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {

                legend: {
                    position: "bottom"
                },

                tooltip: {

                    enabled: true,

                    callbacks: {

                        title: function(context) {

                            const indice = context[0].dataIndex;
                            const m = comparacoes[indice];

                            return [
                                `Realizado: ${m.nome}/${m.anoRealizado}`,
                                `Projetado: ${m.nome}/${m.anoProjetado}`
                            ];

                        },

                        label: function(context) {

                            return context.dataset.label + ": " +
                                projecaoFormatarMoeda(context.parsed.y);

                        }

                    }

                }

            },

            scales: {

                x: {
                    stacked: false
                },

                y: {

                    beginAtZero: true,

                    ticks: {

                        callback: function(valor) {

                            return Number(valor).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                                maximumFractionDigits: 0
                            });

                        }

                    }

                }

            }

        }

    });

}




/* ==========================================
   GERAR PDF COMPLETO
========================================== */

document.getElementById("gerarPdf").addEventListener("click", async function () {

    // Primeiro, exibe todas as abas
    document.body.classList.add("modo-pdf");

    // Aguarda o navegador atualizar o layout
    await new Promise(resolve => requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
    }));

    // Agora carrega os dados e cria os gráficos
    atualizarTodosAnos();
    await carregarTudo();

    // Aguarda a renderização dos gráficos
    await new Promise(resolve => requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
    }));

    // Redimensiona e atualiza todos os gráficos
    if (typeof Chart !== "undefined" && Chart.instances) {

        Object.values(Chart.instances).forEach(grafico => {
            grafico.resize();
            grafico.update("none");
        });

    }

    await new Promise(resolve => setTimeout(resolve, 500));

    prepararFluxoPdf();

    // Aguarda o navegador atualizar o calendário e o layout
    await new Promise(resolve => requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
    }));

    // Abre a impressão
    window.print();

});

// Remove o modo PDF depois da impressão
window.addEventListener("afterprint", function () {

    document.getElementById("fluxo-pdf-container")?.remove();

    const tabela = document.getElementById("fluxoTabela");

    if (tabela) {
        tabela.style.display = "";
    }

    document.body.classList.remove("modo-pdf");

});


/* ==========================================
   CARREGAR TODOS OS DADOS
========================================== */

async function carregarTudo() {

    await inicializarDashboard();
    await carregarAnosFluxo();
    await renderizarAnalises();
    await renderizarDREBalanço();
    await renderizarBoletins();
    await renderizarProjecaoFinanceira();
    await inicializarCalendarioFinanceiro();

}


if (typeof Chart !== "undefined" && Chart.instances) {

    Object.values(Chart.instances).forEach(grafico => {

        grafico.resize();

        // Obriga o eixo horizontal a mostrar todos os meses
        if (grafico.options.scales?.x?.ticks) {
            grafico.options.scales.x.ticks.autoSkip = false;
            grafico.options.scales.x.ticks.maxRotation = 0;
            grafico.options.scales.x.ticks.minRotation = 0;
        }

        grafico.update("none");

    });

}


function prepararFluxoPdf() {

    const tabelaOriginal = document.getElementById("fluxoTabela");

    if (!tabelaOriginal) return;

    document.getElementById("fluxo-pdf-container")?.remove();

    const container = document.createElement("div");
    container.id = "fluxo-pdf-container";

    // Cria os quatro trimestres
    for (let trimestre = 1; trimestre <= 4; trimestre++) {

        const bloco = document.createElement("div");
        bloco.className = "fluxo-pdf-bloco";

        const titulo = document.createElement("h3");
        titulo.textContent = `${trimestre}º Trimestre`;

        const tabela = tabelaOriginal.cloneNode(true);
        tabela.removeAttribute("id");

        const primeiroMes = (trimestre - 1) * 3 + 1;
        const ultimoMes = primeiroMes + 2;

        tabela.querySelectorAll("[data-mes]").forEach(elemento => {
            const mes = Number(elemento.dataset.mes);
            elemento.hidden = mes < primeiroMes || mes > ultimoMes;
        });

        // Não mostrar o total anual nos trimestres
        tabela.querySelectorAll(".fluxo-coluna-anual").forEach(elemento => {
            elemento.hidden = true;
        });

        tabela.querySelectorAll("[data-trimestre]").forEach(elemento => {
            elemento.hidden = Number(elemento.dataset.trimestre) !== trimestre;
        });

        tabela.querySelectorAll("[data-separador-trimestre]").forEach(elemento => {
            elemento.hidden = true;
        });

        bloco.appendChild(titulo);
        bloco.appendChild(tabela);
        container.appendChild(bloco);
    }

    // Cria o bloco final: somente os valores anuais
    const blocoTotal = document.createElement("div");
    blocoTotal.className = "fluxo-pdf-bloco fluxo-pdf-total";

    const tituloTotal = document.createElement("h3");
    tituloTotal.textContent = "Total Anual";

    const tabelaTotal = tabelaOriginal.cloneNode(true);
    tabelaTotal.removeAttribute("id");

    // Esconde todas as colunas mensais
    tabelaTotal.querySelectorAll("[data-mes]").forEach(elemento => {
        elemento.hidden = true;
    });

    // Esconde os títulos dos trimestres
    tabelaTotal.querySelectorAll("[data-trimestre]").forEach(elemento => {
        elemento.hidden = true;
    });

    // Esconde os separadores
    tabelaTotal.querySelectorAll("[data-separador-trimestre]").forEach(elemento => {
        elemento.hidden = true;
    });

    // Mantém somente a coluna anual
    tabelaTotal.querySelectorAll("th, td").forEach(elemento => {

        if (
            elemento.classList.contains("fluxo-coluna-anual") ||
            elemento.cellIndex === 0
        ) {
            elemento.hidden = false;
        } else if (!elemento.classList.contains("fluxo-espacador")) {
            elemento.hidden = true;
        }

    });

    blocoTotal.appendChild(tituloTotal);
    blocoTotal.appendChild(tabelaTotal);

    container.appendChild(blocoTotal);

    tabelaOriginal.parentElement.appendChild(container);

    tabelaOriginal.style.display = "none";
}

function atualizarTodosAnos() {

    const ano = document.getElementById("dashboardAno").value;

    const selects = [
        "fluxoAno",
        "analisesAno",
        "dreAno",
        "boletinsAno"
    ];

    selects.forEach(id => {

        const select = document.getElementById(id);

        if (!select) return;

        // Verifica se o ano existe nas opções
        const opcaoExiste = [...select.options].some(
            opcao => opcao.value === ano
        );

        if (opcaoExiste) {
            select.value = ano;
        }

    });

}





/* =========================================
   CALENDÁRIO FINANCEIRO
========================================= */

let anoAtualCalendario = new Date().getFullYear();

const categoriasCalendario = [
    {
        tipo: "RECEITAS",
        nome: "Receitas",
        classe: "calendario-cor-receitas",
        cor: "#2ecc71",
        positivo: true
    },
    {
        tipo: "DESPESAS",
        nome: "Despesas",
        classe: "calendario-cor-despesas",
        cor: "#e74c3c",
        positivo: false
    },
    {
        tipo: "CARTÕES",
        nome: "Cartões",
        classe: "calendario-cor-cartoes",
        cor: "#f1c40f",
        positivo: false
    },
    {
        tipo: "INVESTIMENTOS",
        nome: "Investimentos",
        classe: "calendario-cor-investimentos",
        cor: "#3498db",
        positivo: false
    },
    {
        tipo: "RECEITAS NÃO-OPER.",
        nome: "Receitas não operacionais",
        classe: "calendario-cor-receitas-nao-oper",
        cor: "#1abc9c",
        positivo: true
    },
    {
        tipo: "SAÍDAS NÃO-OPER.",
        nome: "Saídas não operacionais",
        classe: "calendario-cor-saidas-nao-oper",
        cor: "#e67e22",
        positivo: false
    }
];


/* =========================================
   FUNÇÕES AUXILIARES
========================================= */

function valorCalendario(valor) {

    if (typeof valor === "number") {
        return Number.isFinite(valor) ? valor : 0;
    }

    if (!valor) return 0;

    let texto = String(valor)
        .replace(/R\$/gi, "")
        .replace(/\s/g, "")
        .trim();

    if (texto.includes(",")) {
        texto = texto
            .replace(/\./g, "")
            .replace(",", ".");
    }

    const numero = Number(texto);

    return Number.isFinite(numero) ? numero : 0;
}



function dataCalendario(data) {

    if (!data) return null;

    let ano, mes, dia;

    if (data instanceof Date) {

        if (isNaN(data.getTime())) return null;

        ano = data.getFullYear();
        mes = data.getMonth() + 1;
        dia = data.getDate();

    } else {

        const texto = String(data).trim();

        let partes;

        // FORMATO AAAA-MM-DD
        if (/^\d{4}-\d{2}-\d{2}/.test(texto)) {

            partes = texto.substring(0, 10).split("-");

            ano = Number(partes[0]);
            mes = Number(partes[1]);
            dia = Number(partes[2]);

        }

        // FORMATO DD/MM/AAAA
        else if (/^\d{2}\/\d{2}\/\d{4}$/.test(texto)) {

            partes = texto.split("/");

            dia = Number(partes[0]);
            mes = Number(partes[1]);
            ano = Number(partes[2]);

        } else {
            return null;
        }
    }

    // VALIDAÇÃO SEM CONVERSÃO UTC
    const dataValida = new Date(ano, mes - 1, dia);

    if (
        dataValida.getFullYear() !== ano ||
        dataValida.getMonth() !== mes - 1 ||
        dataValida.getDate() !== dia
    ) {
        return null;
    }

    return {
        ano,
        mes,
        dia,
        chave:
            `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`
    };
}



function moedaCalendario(valor) {

    return (valor < 0 ? "-R$ " : "R$ ") +
        Math.abs(valor).toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
}


function obterCategoriaCalendario(tipo) {

    return categoriasCalendario.find(c => c.tipo === tipo);
}


function obterMovimentacoesDia(chave) {

    return obterMovimentacoesFiltradasCalendario().filter(m => {

        const data = dataCalendario(m.data);

        return data && data.chave === chave;

    });

}


function calcularDadosCalendario(lista) {

    const grupos = {};

    let totalMovimentado = 0;
    let resultado = 0;

    categoriasCalendario.forEach(c => {

        grupos[c.tipo] = {
            categoria: c,
            quantidade: 0,
            total: 0
        };

    });

    lista.forEach(m => {

        const categoria = obterCategoriaCalendario(m.tipo);

        if (!categoria) return;

        const valor = Math.abs(valorCalendario(m.valor));

        if (valor === 0) return;

        const grupo = grupos[m.tipo];

        grupo.quantidade++;
        grupo.total += valor;

        totalMovimentado += valor;

        resultado += categoria.positivo ? valor : -valor;

    });

    return {
        grupos,
        totalMovimentado,
        resultado
    };
}


/* =========================================
   NAVEGAÇÃO DO ANO
========================================= */

function alterarAnoCalendario(diferenca) {

    anoAtualCalendario += diferenca;

    renderizarCalendarioFinanceiro();

}


/* =========================================
   INICIALIZAÇÃO
========================================= */

function inicializarCalendarioFinanceiro() {

    if (typeof movimentacoes === "undefined") return;

    const anos = movimentacoes
        .map(m => dataCalendario(m.data))
        .filter(Boolean)
        .map(d => d.ano);

    if (anos.length) {
        anoAtualCalendario = Math.max(...anos);
    }

    renderizarCalendarioFinanceiro();

}


/* =========================================
   RENDERIZAÇÃO PRINCIPAL
========================================= */

function renderizarCalendarioFinanceiro() {

    const elementoAno = document.getElementById("anoCalendario");
    const elementoLegenda = document.getElementById("calendarioLegenda");
    const elementoResumo = document.getElementById("calendarioResumo");
    const elementoMeses = document.getElementById("calendarioMeses");

    if (
        !elementoAno ||
        !elementoLegenda ||
        !elementoResumo ||
        !elementoMeses
    ) return;

    elementoAno.textContent = anoAtualCalendario;

    renderizarLegendaCalendario();

    renderizarResumoAnualCalendario();

    elementoMeses.innerHTML = "";

    const nomesMeses = [
        "Janeiro", "Fevereiro", "Março",
        "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro",
        "Outubro", "Novembro", "Dezembro"
    ];

    for (let mes = 0; mes < 12; mes++) {

        elementoMeses.appendChild(
            criarMesCalendario(mes, nomesMeses[mes])
        );

    }

}


/* =========================================
   LEGENDA
========================================= */

function renderizarLegendaCalendario() {

    const elemento = document.getElementById("calendarioLegenda");

    elemento.innerHTML = categoriasCalendario.map(c => `

        <div class="calendario-legenda-item">

            <span class="calendario-legenda-cor"
                  style="background:${c.cor}">
            </span>

            ${c.nome}

        </div>

    `).join("");

}



/* =========================================
   FILTROS GERAIS DO CALENDÁRIO
========================================= */

function normalizarTextoCalendario(texto) {

    return String(texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

}


function obterMovimentacoesFiltradasCalendario() {

    const campoDescricao = document.getElementById(
        "calendarioFiltroDescricao"
    );

    const pesquisa = normalizarTextoCalendario(
        campoDescricao ? campoDescricao.value : ""
    );

    // Pesquisa múltipla por vírgula, ponto e vírgula ou quebra de linha
    const termos = pesquisa
        .split(/[,;\n]+/)
        .map(t => t.trim())
        .filter(Boolean);

    // Tipos selecionados
    const tiposSelecionados = Array.from(
        document.querySelectorAll(
            "#calendarioFiltrosTipos input:checked"
        )
    ).map(input => input.value);

    return movimentacoes.filter(m => {

        const descricao = normalizarTextoCalendario(m.descricao);

        // Basta encontrar uma das descrições pesquisadas
        const correspondeDescricao =
            termos.length === 0 ||
            termos.some(termo => descricao.includes(termo));

        // Se nenhum tipo estiver marcado, considera todos
        const correspondeTipo =
            tiposSelecionados.length === 0 ||
            tiposSelecionados.includes(m.tipo);

        return correspondeDescricao && correspondeTipo;

    });

}


/* =========================================
   CRIAR FILTROS DE TIPO
========================================= */

function inicializarFiltrosCalendario() {

    const container = document.getElementById(
        "calendarioFiltrosTipos"
    );

    if (!container) return;

    container.innerHTML = categoriasCalendario.map(c => `

        <label>
            <input
                type="checkbox"
                value="${escaparTextoCalendario(c.tipo)}"
            >
            <span>${escaparTextoCalendario(c.nome)}</span>
        </label>

    `).join("");

    // Atualiza o calendário ao pesquisar
    document.getElementById("calendarioFiltroDescricao")
        .addEventListener("input", renderizarCalendarioFinanceiro);

    // Atualiza ao selecionar tipos
    container.addEventListener("change", renderizarCalendarioFinanceiro);

    // Limpa todos os filtros
    document.getElementById("calendarioLimparFiltros")
        .addEventListener("click", function() {

            document.getElementById("calendarioFiltroDescricao").value = "";

            container.querySelectorAll("input[type='checkbox']")
                .forEach(input => input.checked = false);

            renderizarCalendarioFinanceiro();

        });

}


/* =========================================
   RESUMO ANUAL
========================================= */

function renderizarResumoAnualCalendario() {

    const elemento = document.getElementById("calendarioResumo");

    const lista = obterMovimentacoesFiltradasCalendario().filter(m => {

        const data = dataCalendario(m.data);

        return data && data.ano === anoAtualCalendario;

    });

    const dados = calcularDadosCalendario(lista);

    const receitas =
        dados.grupos["RECEITAS"].total +
        dados.grupos["RECEITAS NÃO-OPER."].total;

    const despesas =
        dados.grupos["DESPESAS"].total +
        dados.grupos["CARTÕES"].total +
        dados.grupos["INVESTIMENTOS"].total +
        dados.grupos["SAÍDAS NÃO-OPER."].total;

    const dias = new Set(
        lista
            .map(m => dataCalendario(m.data))
            .filter(Boolean)
            .map(d => d.chave)
    );

    elemento.innerHTML = `

        <div class="calendario-resumo-card">
            <span>Total movimentado</span>
            <strong>${moedaCalendario(dados.totalMovimentado)}</strong>
        </div>

        <div class="calendario-resumo-card">
            <span>Receitas</span>
            <strong class="calendario-positivo">
                ${moedaCalendario(receitas)}
            </strong>
        </div>

        <div class="calendario-resumo-card">
            <span>Saídas</span>
            <strong class="calendario-negativo">
                ${moedaCalendario(despesas)}
            </strong>
        </div>

        <div class="calendario-resumo-card">
            <span>Resultado anual</span>
            <strong class="${dados.resultado >= 0 ? "calendario-positivo" : "calendario-negativo"}">
                ${moedaCalendario(dados.resultado)}
            </strong>
        </div>

    `;

}


/* =========================================
   CRIAR MÊS
========================================= */

function criarMesCalendario(mes, nomeMes) {

    const container = document.createElement("div");

    container.className = "calendario-mes";

    const primeiroDia = new Date(
        anoAtualCalendario,
        mes,
        1
    ).getDay();

    const quantidadeDias = new Date(
        anoAtualCalendario,
        mes + 1,
        0
    ).getDate();

    const diasSemana = [
        "D", "S", "T", "Q", "Q", "S", "S"
    ];

    const dadosMes = obterMovimentacoesFiltradasCalendario().filter(m => {

        const data = dataCalendario(m.data);

        return data &&
            data.ano === anoAtualCalendario &&
            data.mes === mes + 1;

    });

    const resumoMes = calcularDadosCalendario(dadosMes);

    const htmlDiasSemana = diasSemana.map(d => `
        <div class="calendario-dia-semana">${d}</div>
    `).join("");

    let htmlDias = "";

    // Espaços antes do primeiro dia
    for (let i = 0; i < primeiroDia; i++) {
        htmlDias += `<div></div>`;
    }

    // Dias do mês
    for (let dia = 1; dia <= quantidadeDias; dia++) {

        const chave =
            `${anoAtualCalendario}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

        const listaDia = obterMovimentacoesDia(chave);

        const dadosDia = calcularDadosCalendario(listaDia);

        const temMovimentacao = dadosDia.totalMovimentado > 0;

        let htmlBarra = "";

        if (temMovimentacao) {

            categoriasCalendario.forEach(c => {

                const total = dadosDia.grupos[c.tipo].total;

                if (total <= 0) return;

                const percentual =
                    (total / dadosDia.totalMovimentado) * 100;

                htmlBarra += `

                    <span
                        class="${c.classe}"
                        style="width:${percentual}%"
                        title="${c.nome}: ${percentual.toFixed(1)}% | ${moedaCalendario(total)}"
                        onclick="event.stopPropagation(); abrirDetalhesCalendario('${chave}', '${c.tipo}')"
                    ></span>

                `;

            });

        }

        const resultado = dadosDia.resultado;

        const htmlResultado = temMovimentacao ? `

            <div class="calendario-dia-resultado ${resultado >= 0 ? "positivo" : "negativo"}">
                ${resultado >= 0 ? "+" : ""}${moedaCalendario(resultado)}
            </div>

        ` : "";

        htmlDias += `

            <div
                class="calendario-dia ${temMovimentacao ? "tem-movimentacao" : ""}"
                ${temMovimentacao ? `onclick="abrirDetalhesCalendario('${chave}')"` : ""}
                title="${temMovimentacao ? "Consultar movimentações" : "Sem movimentações"}"
            >

                <span class="calendario-dia-numero">
                    ${dia}
                </span>

                ${temMovimentacao ? `

                    <div class="calendario-dia-valores">

                        <div class="calendario-dia-total">
                            ${moedaCalendario(dadosDia.totalMovimentado)}
                        </div>

                        ${htmlResultado}

                    </div>

                    <div class="calendario-dia-barra">
                        ${htmlBarra}
                    </div>

                ` : ""}

            </div>

        `;

    }

    const receitas =
        resumoMes.grupos["RECEITAS"].total +
        resumoMes.grupos["RECEITAS NÃO-OPER."].total;

    const saidas =
        resumoMes.totalMovimentado - receitas;

    container.innerHTML = `

        <h3>${nomeMes}</h3>

        <div class="calendario-mes-resumo">

            <span>
                Entradas: ${moedaCalendario(receitas)}
            </span>

            <span>
                Resultado:
                <strong class="${resumoMes.resultado >= 0 ? "calendario-positivo" : "calendario-negativo"}">
                    ${moedaCalendario(resumoMes.resultado)}
                </strong>
            </span>

        </div>

        <div class="calendario-dias-semana">
            ${htmlDiasSemana}
        </div>

        <div class="calendario-dias">
            ${htmlDias}
        </div>

    `;

    return container;

}


/* =========================================
   DETALHAMENTO DO DIA
========================================= */

function abrirDetalhesCalendario(chave, tipoSelecionado = null) {

    const lista = obterMovimentacoesDia(chave);

    if (!lista.length) return;

    const dados = calcularDadosCalendario(lista);

    const [ano, mes, dia] = chave.split("-").map(Number);

    const dataFormatada = new Date(
        ano,
        mes - 1,
        dia
    ).toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
    });

    document.getElementById("calendarioModalTitulo").textContent =
        "Movimentações do dia";

    document.getElementById("calendarioModalData").textContent =
        dataFormatada;

    const receitas =
        dados.grupos["RECEITAS"].total +
        dados.grupos["RECEITAS NÃO-OPER."].total;

    const saidas =
        dados.totalMovimentado - receitas;

    document.getElementById("calendarioModalResumo").innerHTML = `

        <div class="calendario-dia-resumo">

            <div class="calendario-dia-resumo-item">
                <span>Movimentado</span>
                <strong>${moedaCalendario(dados.totalMovimentado)}</strong>
            </div>

            <div class="calendario-dia-resumo-item">
                <span>Entradas</span>
                <strong class="calendario-positivo">
                    ${moedaCalendario(receitas)}
                </strong>
            </div>

            <div class="calendario-dia-resumo-item">
                <span>Saídas</span>
                <strong class="calendario-negativo">
                    ${moedaCalendario(saidas)}
                </strong>
            </div>

        </div>

        <div class="calendario-dia-resumo-item" style="margin-bottom:18px">

            <span>Resultado do dia</span>

            <strong class="${dados.resultado >= 0 ? "calendario-positivo" : "calendario-negativo"}">
                ${moedaCalendario(dados.resultado)}
            </strong>

        </div>

    `;

    let htmlGrupos = "";

    categoriasCalendario.forEach(c => {

        if (tipoSelecionado && c.tipo !== tipoSelecionado) {
            return;
        }

        const grupo = dados.grupos[c.tipo];

        if (grupo.quantidade === 0) return;

        const movimentacoesGrupo = lista.filter(
            m => m.tipo === c.tipo
        );

        const totalGrupo = grupo.total;

        const percentual =
            (totalGrupo / dados.totalMovimentado) * 100;

        const totalAssinado = c.positivo
            ? totalGrupo
            : -totalGrupo;

        htmlGrupos += `

            <div class="calendario-grupo">

                <div
                    class="calendario-grupo-header"
                    style="background:${c.cor}18; border-left:3px solid ${c.cor}"
                >

                    <strong>
                        ${c.nome}
                        (${percentual.toFixed(1)}%)
                    </strong>

                    <strong>
                        ${moedaCalendario(totalAssinado)}
                    </strong>

                </div>

                <div class="calendario-grupo-lista">

                    ${movimentacoesGrupo.map(m => {

                        const valor = Math.abs(
                            valorCalendario(m.valor)
                        );

                        const valorAssinado = c.positivo
                            ? valor
                            : -valor;

                        return `

                            <div class="calendario-movimentacao">

                                <span class="calendario-movimentacao-descricao">
                                    ${escaparTextoCalendario(m.descricao || "Sem descrição")}
                                </span>

                                <span class="calendario-movimentacao-valor ${c.positivo ? "calendario-positivo" : "calendario-negativo"}">
                                    ${moedaCalendario(valorAssinado)}
                                </span>

                            </div>

                        `;

                    }).join("")}

                </div>

                <div class="calendario-grupo-total">

                    <span>
                        Total de ${grupo.quantidade} movimentação(ões)
                    </span>

                    <strong>
                        ${moedaCalendario(totalAssinado)}
                    </strong>

                </div>

            </div>

        `;

    });

    document.getElementById(
        "calendarioModalMovimentacoes"
    ).innerHTML = htmlGrupos || `
        <p style="color:var(--text-secondary)">
            Nenhuma movimentação encontrada.
        </p>
    `;

    document.getElementById("calendarioModal").hidden = false;

    document.body.style.overflow = "hidden";

}


/* =========================================
   SEGURANÇA DE TEXTO
========================================= */

function escaparTextoCalendario(texto) {

    return String(texto).replace(/[&<>"']/g, caractere => {

        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[caractere];

    });

}


/* =========================================
   FECHAR DETALHAMENTO
========================================= */

function fecharDetalhesCalendario() {

    document.getElementById("calendarioModal").hidden = true;

    document.body.style.overflow = "";

}


/* =========================================
   FECHAR COM ESC
========================================= */

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        const modal = document.getElementById("calendarioModal");

        if (modal && !modal.hidden) {
            fecharDetalhesCalendario();
        }

    }

});


inicializarFiltrosCalendario();




// =====================================
// DICIONÁRIO DE CATEGORIAS
// =====================================

let dicionarioCategorias = {};

try {
    dicionarioCategorias = JSON.parse(
        localStorage.getItem("dicionarioCategorias") || "{}"
    );
} catch (erro) {
    console.error("Erro ao carregar categorias:", erro);
    dicionarioCategorias = {};
}

function salvarCategorias() {
    localStorage.setItem(
        "dicionarioCategorias",
        JSON.stringify(dicionarioCategorias)
    );
}


// ======================================================
// CONFIGURAÇÃO E FUNÇÕES AUXILIARES
// ======================================================

let dadosImportacaoCategorias = [];

function normalizarTextoExcel(texto) {
    return String(texto ?? "")
        .trim()
        .toLocaleLowerCase("pt-BR")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}


// Obtém todas as descrições únicas das movimentações
function obterDescricoesParaExcel() {

    const descricoes = new Map();

    obterDescricoesUnicas().forEach(item => {

        descricoes.set(item.chave, {
            descricao: item.descricao,
            tipos: item.tipos
        });

    });

    return descricoes;
}


// ======================================================
// EXPORTAR EXCEL
// ======================================================


async function carregarExcelJS() {

    if (window.ExcelJS) {
        return window.ExcelJS;
    }

    return new Promise((resolve, reject) => {

        const script = document.createElement("script");

        script.src =
            "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";

        script.onload = () => resolve(window.ExcelJS);

        script.onerror = () => reject(
            new Error("Não foi possível carregar o ExcelJS.")
        );

        document.head.appendChild(script);

    });

}

async function exportarCategoriasExcel() {

    try {

        const ExcelJS = await carregarExcelJS();

        if (!ExcelJS) {
            throw new Error("ExcelJS não foi carregado.");
        }

        const descricoes = obterDescricoesUnicas();

        const workbook = new ExcelJS.Workbook();

        workbook.creator = "Sistema Financeiro";
        workbook.subject = "Classificação de movimentações";
        workbook.created = new Date();

        // =====================================
        // ABA PRINCIPAL
        // =====================================

        const ws = workbook.addWorksheet("Classificações");

        ws.columns = [
            { header: "Descrição", key: "descricao", width: 42 },
            { header: "Tipo", key: "tipo", width: 25 },
            { header: "Categoria", key: "categoria", width: 32 },
            { header: "Subcategoria", key: "subcategoria", width: 32 },
            { header: "Auxiliar", key: "auxiliar", width: 15 }
        ];

        // =====================================
        // ABA AUXILIAR
        // =====================================

        const listas = workbook.addWorksheet("Listas");

        const categorias = Object.entries(estruturaCategorias);

        listas.getCell("A1").value = "Categoria";
        listas.getCell("B1").value = "Nome da lista";

        const fimCategorias = categorias.length + 1;

        // Lista de categorias e seus nomes internos.
        categorias.forEach(([categoria, subcategorias], index) => {

            const linha = index + 2;
            const nomeLista = `CAT_${index + 1}`;
            const coluna = 4 + index;

            listas.getCell(`A${linha}`).value = categoria;
            listas.getCell(`B${linha}`).value = nomeLista;

            listas.getCell(1, coluna).value = categoria;

            subcategorias.forEach((subcategoria, subIndex) => {

                listas.getCell(subIndex + 2, coluna).value =
                    subcategoria;

            });

            const letraColuna = listas.getColumn(coluna).letter;
            const ultimaLinha = subcategorias.length + 1;

            workbook.definedNames.add(
                `'Listas'!$${letraColuna}$2:$${letraColuna}$${ultimaLinha}`,
                nomeLista
            );

        });

        // Nome da lista geral de categorias.
        workbook.definedNames.add(
            `'Listas'!$A$2:$A$${fimCategorias}`,
            "CATEGORIAS_DISPONIVEIS"
        );

        listas.state = "veryHidden";

        // =====================================
        // CABEÇALHO
        // =====================================

        const cabecalho = ws.getRow(1);

        cabecalho.height = 28;

        cabecalho.eachCell(cell => {

            cell.font = {
                bold: true,
                color: { argb: "FFFFFFFF" },
                size: 11
            };

            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FF263445" }
            };

            cell.alignment = {
                vertical: "middle",
                horizontal: "center"
            };

            cell.border = {
                bottom: {
                    style: "medium",
                    color: { argb: "FF64748B" }
                }
            };

        });

        // =====================================
        // MOVIMENTAÇÕES
        // =====================================

        descricoes.forEach(item => {

            const automatica = obterCategoriaAutomatica(item);

            const dados = automatica ||
                dicionarioCategorias[item.chave] || {};

            const categoria = dados.categoria || "";
            const subcategoria = dados.subcategoria || "";

            const subcategoriasValidas =
                estruturaCategorias[categoria] || [];

            const classificacaoValida = automatica ||
                (
                    categoria &&
                    subcategoriasValidas.includes(subcategoria)
                );

            const linha = ws.addRow({
                descricao: item.descricao,
                tipo: item.tipos.join(", "),
                categoria: classificacaoValida ? categoria : "",
                subcategoria: classificacaoValida ? subcategoria : "",
                auxiliar: ""
            });

            const numeroLinha = linha.number;

            // =====================================
            // COR DAS LINHAS
            // =====================================

            let cor;

            if (automatica) {

                cor = "FFE5E7EB";

            } else if (classificacaoValida) {

                cor = "FFE2F0D9";

            } else {

                cor = "FFFFF2CC";

            }

            linha.eachCell(cell => {

                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: cor }
                };

                cell.alignment = {
                    vertical: "middle"
                };

                cell.border = {
                    bottom: {
                        style: "thin",
                        color: { argb: "FFE2E8F0" }
                    }
                };

            });

            // =====================================
            // LISTA SUSPENSA DE CATEGORIAS
            // =====================================

            if (!automatica) {

                ws.getCell(`C${numeroLinha}`).dataValidation = {
                    type: "list",
                    allowBlank: true,
                    formulae: ["=CATEGORIAS_DISPONIVEIS"],
                    showErrorMessage: true,
                    errorTitle: "Categoria inválida",
                    error: "Selecione uma categoria disponível."
                };

                // Fórmula que identifica a lista de subcategorias
                // correspondente à categoria escolhida.

                ws.getCell(`E${numeroLinha}`).value = {
                    formula:
                        `IFERROR(VLOOKUP(C${numeroLinha},'Listas'!$A$2:$B$${fimCategorias},2,FALSE),"")`
                };

                // Lista suspensa dependente da categoria.

                ws.getCell(`D${numeroLinha}`).dataValidation = {
                    type: "list",
                    allowBlank: true,
                    formulae: [`=INDIRECT($E${numeroLinha})`],
                    showErrorMessage: true,
                    errorTitle: "Subcategoria inválida",
                    error: "Escolha uma subcategoria da categoria selecionada."
                };

                // Libera apenas categoria e subcategoria.
                ws.getCell(`C${numeroLinha}`).protection = {
                    locked: false
                };

                ws.getCell(`D${numeroLinha}`).protection = {
                    locked: false
                };

            } else {

                // Cartões ficam bloqueados para edição.
                ws.getCell(`C${numeroLinha}`).protection = {
                    locked: true
                };

                ws.getCell(`D${numeroLinha}`).protection = {
                    locked: true
                };

            }

            // Descrição, tipo e coluna auxiliar permanecem bloqueados.
            ["A", "B", "E"].forEach(coluna => {

                ws.getCell(`${coluna}${numeroLinha}`).protection = {
                    locked: true
                };

            });

        });

        // =====================================
        // FILTROS E CONGELAMENTO
        // =====================================

        const ultimaLinha = ws.rowCount;

        ws.autoFilter = {
            from: "A1",
            to: `D${ultimaLinha}`
        };

        ws.views = [{
            state: "frozen",
            xSplit: 2,
            ySplit: 1,
            topLeftCell: "C2",
            activeCell: "C2"
        }];

        // Esconde a coluna auxiliar.
        ws.getColumn(5).hidden = true;

        // =====================================
        // PROTEGER PLANILHA
        // =====================================

        await ws.protect("", {
            autoFilter: true,
            sort: true,
            selectLockedCells: true,
            selectUnlockedCells: true
        });

        // =====================================
        // GERAR ARQUIVO
        // =====================================

        const buffer = await workbook.xlsx.writeBuffer();

        const blob = new Blob(
            [buffer],
            {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "Classificacao_Movimentacoes.xlsx";

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(url);

    } catch (erro) {

        console.error("Erro ao exportar Excel:", erro);

        alert(
            "Não foi possível gerar a planilha.\n\n" +
            erro.message
        );

    }

}


// ======================================================
// MOSTRAR CATEGORIAS DISPONÍVEIS NA IMPORTAÇÃO
// ======================================================

function renderizarListaCategoriasExcel() {

    const container = document.getElementById(
        "listaCategoriasExcel"
    );

    container.innerHTML = "";

    Object.entries(estruturaCategorias).forEach(
        ([categoria, subcategorias]) => {

            const item = document.createElement("div");
            item.className = "categoria-excel-item";

            const titulo = document.createElement("strong");
            titulo.textContent = categoria;

            const lista = document.createElement("span");
            lista.textContent = subcategorias.join(" · ");

            item.appendChild(titulo);
            item.appendChild(lista);

            container.appendChild(item);

        }
    );

}


// ======================================================
// VALIDAR UMA LINHA DA PLANILHA
// ======================================================

function validarLinhaImportacao(linha, descricoesExistentes) {

    const descricao = String(linha["Descrição"] ?? "").trim();
    const tipo = String(linha["Tipo"] ?? "").trim();
    const categoria = String(linha["Categoria"] ?? "").trim();
    const subcategoria = String(linha["Subcategoria"] ?? "").trim();

    if (!descricao) {
        return { valida: false, motivo: "Descrição vazia" };
    }

    const chave = normalizarDescricao(descricao);

    if (!descricoesExistentes.has(chave)) {
        return { valida: false, motivo: "Descrição não encontrada" };
    }

    const dadosDescricao = descricoesExistentes.get(chave);
    const tipoAtual = dadosDescricao.tipos.join(", ");

    if (
        normalizarTextoExcel(tipo) !==
        normalizarTextoExcel(tipoAtual)
    ) {
        return { valida: false, motivo: "Tipo diferente do cadastro atual" };
    }

    // Verifica se a descrição é um cartão automático.
    const item = {
        tipos: dadosDescricao.tipos
    };

    const automatica = obterCategoriaAutomatica(item);

    if (automatica) {

        const classificacaoCorreta =
            normalizarTextoExcel(categoria) ===
                normalizarTextoExcel(automatica.categoria) &&
            normalizarTextoExcel(subcategoria) ===
                normalizarTextoExcel(automatica.subcategoria);

        if (!classificacaoCorreta) {
            return {
                valida: false,
                motivo: "Classificação automática de cartão não pode ser alterada"
            };
        }

        return {
            valida: true,
            chave,
            descricao: dadosDescricao.descricao,
            tipo: tipoAtual,
            categoria: automatica.categoria,
            subcategoria: automatica.subcategoria,
            automatica: true
        };
    }

    if (!categoria) {
        return { valida: false, motivo: "Categoria vazia" };
    }

    const categoriaEncontrada = Object.keys(
        estruturaCategorias
    ).find(cat =>
        normalizarTextoExcel(cat) ===
        normalizarTextoExcel(categoria)
    );

    if (!categoriaEncontrada) {
        return { valida: false, motivo: "Categoria inexistente" };
    }

    if (!subcategoria) {
        return { valida: false, motivo: "Subcategoria vazia" };
    }

    const subcategoriaEncontrada =
        estruturaCategorias[categoriaEncontrada].find(sub =>
            normalizarTextoExcel(sub) ===
            normalizarTextoExcel(subcategoria)
        );

    if (!subcategoriaEncontrada) {
        return { valida: false, motivo: "Subcategoria inválida" };
    }

    return {
        valida: true,
        chave,
        descricao: dadosDescricao.descricao,
        tipo: tipoAtual,
        categoria: categoriaEncontrada,
        subcategoria: subcategoriaEncontrada,
        automatica: false
    };

}


// ======================================================
// SELECIONAR PLANILHA
// ======================================================

function selecionarArquivoCategorias() {

    document.getElementById("arquivoCategorias").click();

}


// ======================================================
// LER PLANILHA E PREPARAR PRÉ-VISUALIZAÇÃO
// ======================================================


async function lerPlanilhaCategorias(arquivo) {

    if (typeof XLSX === "undefined") {
        alert("A biblioteca Excel não foi carregada.");
        return;
    }

    try {

        const dadosArquivo = await arquivo.arrayBuffer();

        const workbook = XLSX.read(dadosArquivo, {
            type: "array"
        });

        // Procura uma aba que contenha os quatro cabeçalhos necessários
        const cabecalhosNecessarios = [
            "descricao",
            "tipo",
            "categoria",
            "subcategoria"
        ];

        let nomeAba = null;
        let planilha = null;

        for (const nome of workbook.SheetNames) {

            const abaAtual = workbook.Sheets[nome];

            const primeiraLinha = XLSX.utils.sheet_to_json(
                abaAtual,
                {
                    header: 1,
                    defval: "",
                    raw: false
                }
            )[0] || [];

            const cabecalhos = primeiraLinha.map(item =>
                normalizarTextoExcel(item)
            );

            const possuiColunas = cabecalhosNecessarios.every(
                coluna => cabecalhos.includes(coluna)
            );

            if (possuiColunas) {
                nomeAba = nome;
                planilha = abaAtual;
                break;
            }
        }

        if (!planilha) {
            alert(
                "Nenhuma aba da planilha possui os quatro cabeçalhos necessários:\n\n" +
                "Descrição, Tipo, Categoria e Subcategoria."
            );
            return;
        }

        // Lê os dados da aba identificada
        const linhas = XLSX.utils.sheet_to_json(planilha, {
            defval: "",
            raw: false
        });

        if (!linhas.length) {
            alert("A planilha não possui movimentações.");
            return;
        }

        // Localiza os nomes reais das colunas, ignorando diferenças
        // de maiúsculas, minúsculas e acentuação
        const colunasOriginais = Object.keys(linhas[0]);

        const encontrarColuna = nome =>
            colunasOriginais.find(coluna =>
                normalizarTextoExcel(coluna) ===
                normalizarTextoExcel(nome)
            );

        const colunaDescricao = encontrarColuna("Descrição");
        const colunaTipo = encontrarColuna("Tipo");
        const colunaCategoria = encontrarColuna("Categoria");
        const colunaSubcategoria = encontrarColuna("Subcategoria");

        if (
            !colunaDescricao ||
            !colunaTipo ||
            !colunaCategoria ||
            !colunaSubcategoria
        ) {
            alert(
                "A planilha precisa conter as colunas: " +
                "Descrição, Tipo, Categoria e Subcategoria."
            );
            return;
        }

        const descricoesExistentes = obterDescricoesParaExcel();

        dadosImportacaoCategorias = linhas
            .filter(linha =>
                String(linha[colunaDescricao] ?? "").trim() ||
                String(linha[colunaCategoria] ?? "").trim() ||
                String(linha[colunaSubcategoria] ?? "").trim()
            )
            .map(linha => {

                const linhaNormalizada = {
                    "Descrição": String(
                        linha[colunaDescricao] ?? ""
                    ).trim(),

                    "Tipo": String(
                        linha[colunaTipo] ?? ""
                    ).trim(),

                    "Categoria": String(
                        linha[colunaCategoria] ?? ""
                    ).trim(),

                    "Subcategoria": String(
                        linha[colunaSubcategoria] ?? ""
                    ).trim()
                };

                const validacao = validarLinhaImportacao(
                    linhaNormalizada,
                    descricoesExistentes
                );

                return {
                    descricao: linhaNormalizada["Descrição"],
                    tipo: linhaNormalizada["Tipo"],
                    categoria: linhaNormalizada["Categoria"],
                    subcategoria: linhaNormalizada["Subcategoria"],
                    validacao
                };

            });

        if (!dadosImportacaoCategorias.length) {
            alert("Não foram encontradas linhas para importar.");
            return;
        }

        // Mostra a área de importação
        document.getElementById(
            "areaImportacaoCategorias"
        ).hidden = false;

        document.getElementById(
            "nomeArquivoCategorias"
        ).textContent = arquivo.name;

        renderizarListaCategoriasExcel();

        renderizarPreviaImportacaoCategorias();

    } catch (erro) {

        console.error("Erro ao ler Excel:", erro);

        alert("Não foi possível ler essa planilha.");

    }

}


// ======================================================
// RENDERIZAR PRÉ-VISUALIZAÇÃO
// ======================================================

function renderizarPreviaImportacaoCategorias() {

    const corpo = document.getElementById(
        "corpoPreviaImportacao"
    );

    corpo.innerHTML = "";

    let validas = 0;
    let ignoradas = 0;

    dadosImportacaoCategorias.forEach(item => {

        const validacao = item.validacao;

        const linha = document.createElement("tr");

        const tdDescricao = document.createElement("td");
        tdDescricao.textContent = item.descricao;

        const tdCategoria = document.createElement("td");
        tdCategoria.textContent = item.categoria || "—";

        const tdSubcategoria = document.createElement("td");
        tdSubcategoria.textContent = item.subcategoria || "—";

        const tdStatus = document.createElement("td");

        if (validacao.valida) {

            validas++;

            tdStatus.textContent = validacao.automatica
                ? "Automática"
                : "Válida";

            tdStatus.className = validacao.automatica
                ? "status-automatico"
                : "status-classificado";

        } else {

            ignoradas++;

            tdStatus.textContent = validacao.motivo || "Inválida";
            tdStatus.className = "status-pendente";

        }

        linha.append(
            tdDescricao,
            tdCategoria,
            tdSubcategoria,
            tdStatus
        );

        corpo.appendChild(linha);

    });

    document.getElementById(
        "totalLinhasImportacao"
    ).textContent = dadosImportacaoCategorias.length;

    document.getElementById(
        "totalValidasImportacao"
    ).textContent = validas;

    document.getElementById(
        "totalIgnoradasImportacao"
    ).textContent = ignoradas;

    document.getElementById(
        "confirmarImportacao"
    ).disabled = validas === 0;

    document.getElementById(
        "mensagemImportacao"
    ).textContent =
        validas > 0
            ? "Confira as classificações antes de confirmar."
            : "Nenhuma classificação válida foi encontrada.";

}


// ======================================================
// CONFIRMAR IMPORTAÇÃO
// ======================================================

function confirmarImportacaoCategorias() {

    const descricoesExistentes =
        obterDescricoesParaExcel();

    let atualizadas = 0;
    let automaticas = 0;
    let ignoradas = 0;

    dadosImportacaoCategorias.forEach(item => {

        // Ignora linhas inválidas.
        if (!item.validacao.valida) {
            ignoradas++;
            return;
        }

        // Valida novamente antes de salvar.
        const validacaoAtualizada = validarLinhaImportacao(
            {
                "Descrição": item.descricao,
                "Tipo": item.tipo,
                "Categoria": item.categoria,
                "Subcategoria": item.subcategoria
            },
            descricoesExistentes
        );

        if (!validacaoAtualizada.valida) {
            ignoradas++;
            return;
        }

        // Cartões continuam classificados automaticamente.
        if (validacaoAtualizada.automatica) {
            automaticas++;
            return;
        }

        // Atualiza o dicionário.
        dicionarioCategorias[validacaoAtualizada.chave] = {
            descricao: validacaoAtualizada.descricao,
            tipo: validacaoAtualizada.tipo,
            categoria: validacaoAtualizada.categoria,
            subcategoria: validacaoAtualizada.subcategoria
        };

        atualizadas++;

    });

    // Salva as classificações.
    salvarCategorias();

    // Indica alteração somente se alguma classificação foi atualizada.
    if (atualizadas > 0) {
        indicarAlteracao();
    }

    // Fecha a área de importação.
    document.getElementById(
        "areaImportacaoCategorias"
    ).hidden = true;

    document.getElementById(
        "arquivoCategorias"
    ).value = "";

    dadosImportacaoCategorias = [];

    // Atualiza a tabela principal.
    renderizarCategorias();

    alert(
        "Importação concluída!\n\n" +
        "Classificações atualizadas: " + atualizadas + "\n" +
        "Cartões automáticos preservados: " + automaticas + "\n" +
        "Linhas ignoradas: " + ignoradas
    );

}


// ======================================================
// CANCELAR IMPORTAÇÃO
// ======================================================

function cancelarImportacaoCategorias() {

    dadosImportacaoCategorias = [];

    document.getElementById(
        "areaImportacaoCategorias"
    ).hidden = true;

    document.getElementById(
        "arquivoCategorias"
    ).value = "";

}


// ======================================================
// EVENTOS DOS BOTÕES
// ======================================================

document.getElementById(
    "exportarCategorias"
).addEventListener("click", exportarCategoriasExcel);


document.getElementById(
    "selecionarImportacao"
).addEventListener("click", selecionarArquivoCategorias);


document.getElementById(
    "arquivoCategorias"
).addEventListener("change", function () {

    const arquivo = this.files[0];

    if (arquivo) {
        lerPlanilhaCategorias(arquivo);
    }

});


document.getElementById(
    "confirmarImportacao"
).addEventListener("click", confirmarImportacaoCategorias);


document.getElementById(
    "cancelarImportacao"
).addEventListener("click", cancelarImportacaoCategorias);


// =====================================
// CATEGORIAS E SUBCATEGORIAS
// =====================================

const estruturaCategorias = {

    "Alimentação": [
        "Supermercado",
        "Açougue",
        "Padaria",
        "Restaurantes e lanches",
        "Delivery",
        "Bebidas",
        "Doces e sobremesas",
        "Conveniência",
        "Outros"
    ],

    "Moradia e contas": [
        "Aluguel",
        "Energia elétrica",
        "Água",
        "Internet",
        "Gás",
        "Produtos de limpeza",
        "Manutenção residencial",
        "Móveis e decoração",
        "Eletrodomésticos",
        "Outros"
    ],

    "Transporte e veículo": [
        "Combustível",
        "Aplicativos de transporte",
        "Transporte público",
        "Estacionamento e pedágios",
        "Manutenção de veículo",
        "Seguro de veículo",
        "IPVA e licenciamento",
        "Multas de trânsito",
        "Outros"
    ],

    "Saúde e bem-estar": [
        "Medicamentos",
        "Consultas e exames",
        "Dentista",
        "Plano de saúde",
        "Academia",
        "Suplementos",
        "Tratamentos",
        "Outros"
    ],

    "Educação": [
        "Cursos e certificações",
        "Livros e materiais",
        "Mensalidades",
        "Outros"
    ],

    "Lazer e entretenimento": [
        "Jogos",
        "Cinema e eventos",
        "Passeios e viagens",
        "Hobbies",
        "Streaming",
        "Outros"
    ],

    "Compras e cuidados pessoais": [
        "Roupas e calçados",
        "Acessórios",
        "Eletrônicos e informática",
        "Celulares",
        "Presentes",
        "Higiene pessoal",
        "Cosméticos e perfumaria",
        "Barbearia e cabeleireiro",
        "Cuidados estéticos",
        "Outros"
    ],

    "Serviços e financeiro": [
        "Aplicativos e softwares",
        "Armazenamento em nuvem",
        "Telefonia",
        "Serviços digitais e assinaturas",
        "Tarifas bancárias",
        "Juros e IOF",
        "Anuidade de cartão",
        "Empréstimos",
        "Pagamento de dívidas",
        "Outros"
    ],

    "Impostos e obrigações": [
        "Imposto de renda",
        "IPTU",
        "Taxas governamentais",
        "Documentação",
        "Outros"
    ],

    "Investimentos": [
        "Compra",
        "Venda",
        "Renda fixa",
        "Criptomoedas",
        "Proventos",
        "Juros recebidos",
        "Outros investimentos"
    ],

    "Receitas": [
        "Salário",
        "Renda extra",
        "Freelance",
        "Vendas",
        "Benefícios",
        "Outras receitas"
    ],

    "Transferências e reservas": [
        "Transferência entre contas",
        "Depósito",
        "Saque",
        "Cofrinho",
        "Reserva financeira",
        "Retirada de reserva",
        "Ajuste de saldo",
        "Outros"
    ]

};


// =====================================
// NORMALIZAÇÃO DA DESCRIÇÃO
// =====================================

function normalizarDescricao(descricao) {

    return String(descricao || "")
        .trim()
        .toLocaleLowerCase("pt-BR");

}


// =====================================
// OBTER DESCRIÇÕES ÚNICAS
// =====================================

function obterDescricoesUnicas() {

    const unicas = new Map();

    movimentacoes.forEach(mov => {

        const descricao = String(mov.descricao || "").trim();

        if (!descricao) return;

        const chave = normalizarDescricao(descricao);

        if (!unicas.has(chave)) {

            unicas.set(chave, {
                descricao: descricao,
                tipos: new Set()
            });

        }

        unicas.get(chave).tipos.add(mov.tipo);

    });

    return Array.from(unicas.entries()).map(([chave, item]) => ({

        chave,
        descricao: item.descricao,
        tipos: Array.from(item.tipos)

    }));

}


// =====================================
// IDENTIFICAR CATEGORIAS AUTOMÁTICAS
// =====================================

function obterCategoriaAutomatica(item) {

    // Só automatiza quando todas as ocorrências
    // da descrição são do tipo CARTÕES.

    if (
        item.tipos.length === 1 &&
        item.tipos[0] === "CARTÕES"
    ) {

        return {
            categoria: "Cartões",
            subcategoria: "Fatura de cartão",
            automatica: true
        };

    }

    return null;

}


// =====================================
// CRIAR OPÇÕES DE CATEGORIA
// =====================================

function criarSelectCategorias(chave, selecionada = "") {

    const select = document.createElement("select");

    select.dataset.chave = chave;
    select.dataset.campo = "categoria";

    select.innerHTML = `
        <option value="">Selecione...</option>
    `;

    Object.keys(estruturaCategorias).forEach(categoria => {

        const option = document.createElement("option");

        option.value = categoria;
        option.textContent = categoria;

        option.selected = categoria === selecionada;

        select.appendChild(option);

    });

    select.addEventListener("change", function () {

        const chave = this.dataset.chave;

        if (!dicionarioCategorias[chave]) {
            dicionarioCategorias[chave] = {};
        }

        dicionarioCategorias[chave].categoria = this.value;

        // Ao mudar a categoria, limpa a subcategoria.
        dicionarioCategorias[chave].subcategoria = "";

        salvarCategorias();
        atualizarSubcategoria(chave);

        atualizarStatusLinha(chave);
        atualizarIndicadores();

        indicarAlteracao();
    });

    return select;

}


// =====================================
// CRIAR OPÇÕES DE SUBCATEGORIA
// =====================================

function criarSelectSubcategorias(
    chave,
    categoria,
    selecionada = ""
) {

    const select = document.createElement("select");

    select.dataset.chave = chave;
    select.dataset.campo = "subcategoria";

    select.innerHTML = `
        <option value="">Selecione...</option>
    `;

    const opcoes = estruturaCategorias[categoria] || [];

    opcoes.forEach(subcategoria => {

        const option = document.createElement("option");

        option.value = subcategoria;
        option.textContent = subcategoria;

        option.selected = subcategoria === selecionada;

        select.appendChild(option);

    });

    select.disabled = !categoria;

    select.addEventListener("change", function () {

        if (!dicionarioCategorias[chave]) {
            dicionarioCategorias[chave] = {};
        }

        dicionarioCategorias[chave].subcategoria = this.value;

        salvarCategorias();
        atualizarIndicadores();

        atualizarStatusLinha(chave);

        atualizarStatusLinha(chave);
        indicarAlteracao();
    });

    return select;

}


// =====================================
// ATUALIZAR SUBCATEGORIA
// =====================================

function atualizarSubcategoria(chave) {

    const categoria = dicionarioCategorias[chave]?.categoria || "";

    const linha = document.querySelector(
        `tr[data-chave="${CSS.escape(chave)}"]`
    );

    if (!linha) return;

    const celula = linha.querySelector(".celula-subcategoria");

    celula.innerHTML = "";

    celula.appendChild(
        criarSelectSubcategorias(
            chave,
            categoria
        )
    );

}


// =====================================
// SALVAR CLASSIFICAÇÕES
// =====================================

function salvarCategorias() {

    localStorage.setItem(
        "dicionarioCategorias",
        JSON.stringify(dicionarioCategorias)
    );

}


// =====================================
// ATUALIZAR STATUS
// =====================================

function atualizarStatusLinha(chave) {

    const linha = document.querySelector(
        `tr[data-chave="${CSS.escape(chave)}"]`
    );

    if (!linha) return;

    const dados = dicionarioCategorias[chave] || {};

    const status = linha.querySelector(".celula-status");

    const categoria = dados.categoria || "";
    const subcategoria = dados.subcategoria || "";

    const subcategoriasValidas =
        estruturaCategorias[categoria] || [];

    const completa =
        categoria !== "" &&
        subcategoria !== "" &&
        subcategoriasValidas.includes(subcategoria);

    status.innerHTML = completa
        ? `<span class="categoria-status status-classificado">Classificado</span>`
        : `<span class="categoria-status status-pendente">Pendente</span>`;

}


// =====================================
// RENDERIZAR TABELA
// =====================================

function renderizarCategorias() {

    const corpo = document.getElementById("corpoCategorias");

    corpo.innerHTML = "";

    const descricoes = obterDescricoesUnicas();

    const pesquisa = document
        .getElementById("pesquisarDescricao")
        .value.toLocaleLowerCase("pt-BR");

    const filtro = document.getElementById("filtroCategorias").value;

    let exibidas = 0;

    descricoes.forEach(item => {

        const automatica = obterCategoriaAutomatica(item);

        let dados = automatica || dicionarioCategorias[item.chave] || {};

        // Atualiza automaticamente a classificação de cartões.
        if (automatica) {

            dicionarioCategorias[item.chave] = {
                categoria: automatica.categoria,
                subcategoria: automatica.subcategoria
            };

        }

        const categoria = dados.categoria || "";
        const subcategoria = dados.subcategoria || "";

        const classificada = Boolean(categoria && subcategoria);

        if (
            !item.descricao.toLocaleLowerCase("pt-BR").includes(pesquisa)
        ) return;

        if (filtro === "PENDENTES" && (classificada || automatica)) return;

        if (filtro === "CLASSIFICADAS" && (!classificada || automatica)) return;

        if (filtro === "AUTOMATICAS" && !automatica) return;

        exibidas++;

        const linha = document.createElement("tr");

        linha.dataset.chave = item.chave;

        const tipos = item.tipos.join(", ");

        const tdDescricao = document.createElement("td");
        tdDescricao.className = "categoria-descricao";
        tdDescricao.textContent = item.descricao;

        const tdTipo = document.createElement("td");
        tdTipo.className = "categoria-tipo";
        tdTipo.textContent = tipos;

        const tdCategoria = document.createElement("td");

        const selectCategoria = criarSelectCategorias(
            item.chave,
            categoria
        );

        selectCategoria.disabled = Boolean(automatica);

        tdCategoria.appendChild(selectCategoria);

        const tdSubcategoria = document.createElement("td");
        tdSubcategoria.className = "celula-subcategoria";

        const selectSubcategoria = criarSelectSubcategorias(
            item.chave,
            categoria,
            subcategoria
        );

        selectSubcategoria.disabled = Boolean(automatica) || !categoria;

        tdSubcategoria.appendChild(selectSubcategoria);

        const tdStatus = document.createElement("td");
        tdStatus.className = "celula-status";

        if (automatica) {

            tdStatus.innerHTML = `
                <span class="categoria-status status-automatico">
                    Automático
                </span>
            `;

        } else {

            tdStatus.innerHTML = classificada
                ? `<span class="categoria-status status-classificado">Classificado</span>`
                : `<span class="categoria-status status-pendente">Pendente</span>`;

        }

        linha.append(
            tdDescricao,
            tdTipo,
            tdCategoria,
            tdSubcategoria,
            tdStatus
        );

        corpo.appendChild(linha);

    });

    document.getElementById("categoriasVazio").hidden = exibidas > 0;

    atualizarIndicadores();

    salvarCategorias();

}


// =====================================
// ATUALIZAR INDICADORES
// =====================================

function atualizarIndicadores() {

    const descricoes = obterDescricoesUnicas();

    let classificadas = 0;
    let automaticas = 0;

    descricoes.forEach(item => {

        const automatica = obterCategoriaAutomatica(item);

        const dados = automatica || dicionarioCategorias[item.chave] || {};

        if (automatica) automaticas++;

        if (dados.categoria && dados.subcategoria) {
            classificadas++;
        }

    });

    document.getElementById("totalDescricoes").textContent =
        descricoes.length;

    document.getElementById("totalClassificadas").textContent =
        classificadas;

    document.getElementById("totalPendentes").textContent =
        descricoes.length - classificadas;

}


// =====================================
// EVENTOS DE PESQUISA E FILTRO
// =====================================

document.getElementById("pesquisarDescricao")
    .addEventListener("input", renderizarCategorias);

document.getElementById("filtroCategorias")
    .addEventListener("change", renderizarCategorias);


// =====================================
// INICIALIZAR
// =====================================

renderizarCategorias();





/* =========================================
   ANÁLISE POR CATEGORIAS
========================================= */

let graficoDistribuicaoCategorias = null;
let graficoEvolucaoCategorias = null;
let graficosEvolucaoSubcategorias = [];

let graficoDistribuicaoGeralCategorias = null;
let graficoEvolucaoGeralCategorias = null;

let graficoPizzaEntradas = null;
let graficoPizzaSaidas = null;

let dadosAnaliseCategorias = null;

const CORES_ANALISE_CATEGORIAS = [
    "#3B82F6",
    "#10B981",
    "#F59E0B",
    "#8B5CF6",
    "#EF4444",
    "#06B6D4",
    "#EC4899",
    "#84CC16",
    "#F97316",
    "#64748B",
    "#A855F7",
    "#14B8A6"
];

const MESES_ANALISE_CATEGORIAS = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro"
];


function formatarMoedaAnalise(valor) {

    return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

}


function obterClassificacaoAnalise(item) {

    const chave = normalizarDescricao(item.descricao);

    const classificacao = dicionarioCategorias[chave];

    if (classificacao) {

        const categoriaValida =
            estruturaCategorias[classificacao.categoria];

        const subcategoriaValida =
            categoriaValida &&
            categoriaValida.some(sub =>
                normalizarTextoExcel(sub) ===
                normalizarTextoExcel(classificacao.subcategoria)
            );

        if (
            subcategoriaValida &&
            classificacao.tipo === item.tipo
        ) {

            return {
                categoria: classificacao.categoria,
                subcategoria: classificacao.subcategoria,
                automatica: false
            };

        }

    }

    // Classificação automática dos cartões
    if (typeof obterCategoriaAutomatica === "function") {

        const descricoes = obterDescricoesParaExcel();
        const dadosDescricao = descricoes.get(chave);

        if (dadosDescricao) {

            const automatica = obterCategoriaAutomatica({
                ...dadosDescricao
            });

            if (automatica && item.tipo === "CARTÕES") {
                return automatica;
            }

        }

    }

    return null;

}


function obterMovimentacoesFiltradasAnalise() {
    const ano = document.getElementById("filtroAnoCategorias").value;
    const mes = document.getElementById("filtroMesCategorias").value;

    return movimentacoes.filter(item => {
        if (!item.data) return false;

        const partesData = String(item.data).split("-");
        if (partesData.length < 3) return false;

        const anoItem = partesData[0];
        const mesItem = partesData[1];

        if (ano !== "todos" && anoItem !== ano) return false;
        if (mes !== "todos" && mesItem !== mes) return false;

        return true;
    });
}


function obterTipoFinanceiroAnalise(tipo) {

    const tipos = {
        "DESPESAS": "despesas",
        "RECEITAS": "receitas",
        "RECEITAS NÃO-OPER.": "receitas",
        "INVESTIMENTOS": "investimentos",
        "SAÍDAS NÃO-OPER.": "saidas",
        "CARTÕES": "cartoes"
    };

    return tipos[tipo] || "outros";

}


function calcularDadosAnaliseCategorias() {

    const movimentacoesFiltradas =
        obterMovimentacoesFiltradasAnalise();

    const categorias = {};
    const pendencias = {};

    let totalDespesas = 0;
    let totalReceitas = 0;
    let totalInvestimentos = 0;

    movimentacoesFiltradas.forEach(item => {

        const valor = Math.abs(Number(item.valor) || 0);

        const tipoFinanceiro =
            obterTipoFinanceiroAnalise(item.tipo);

        if (tipoFinanceiro === "despesas") {
            totalDespesas += valor;
        }

        if (tipoFinanceiro === "receitas") {
            totalReceitas += valor;
        }

        if (tipoFinanceiro === "investimentos") {
            totalInvestimentos += valor;
        }

        const classificacao =
            obterClassificacaoAnalise(item);

        // Movimentação sem classificação
        if (!classificacao) {

            const chave =
                normalizarDescricao(item.descricao) +
                "|" +
                item.tipo;

            if (!pendencias[chave]) {

                pendencias[chave] = {
                    descricao: item.descricao,
                    tipo: item.tipo,
                    ocorrencias: 0,
                    total: 0
                };

            }

            pendencias[chave].ocorrencias++;
            pendencias[chave].total += valor;

            return;

        }

        const categoria = classificacao.categoria;
        const subcategoria = classificacao.subcategoria;

        const chaveCategoria =
            tipoFinanceiro + "|" + categoria;

        if (!categorias[chaveCategoria]) {

            categorias[chaveCategoria] = {
                categoria: categoria,
                tipo: item.tipo,
                tipoFinanceiro: tipoFinanceiro,
                total: 0,
                ocorrencias: 0,
                subcategorias: {}
            };

        }

        const grupo = categorias[chaveCategoria];

        grupo.total += valor;
        grupo.ocorrencias++;

        if (!grupo.subcategorias[subcategoria]) {

            grupo.subcategorias[subcategoria] = {
                nome: subcategoria,
                total: 0,
                ocorrencias: 0
            };

        }

        grupo.subcategorias[subcategoria].total += valor;
        grupo.subcategorias[subcategoria].ocorrencias++;

    });

    dadosAnaliseCategorias = {
        movimentacoes: movimentacoesFiltradas,
        categorias: categorias,
        pendencias: Object.values(pendencias),
        totalDespesas: totalDespesas,
        totalReceitas: totalReceitas,
        totalInvestimentos: totalInvestimentos
    };

    return dadosAnaliseCategorias;

}


/* =========================================
   INDICADORES
========================================= */


function renderizarIndicadoresAnaliseCategorias(dados) {

    const contadorPendencias = document.getElementById(
        "contadorPendenciasCategorias"
    );

    if (contadorPendencias) {
        contadorPendencias.textContent =
            dados.pendencias.length + " pendentes";
    }

}



/* =========================================
   DISTRIBUIÇÃO
========================================= */


function renderizarGraficoDistribuicaoCategorias(dados) {
    const canvas = document.getElementById("graficoDistribuicaoCategorias");

    if (!canvas) {
        console.error(
            "Canvas graficoDistribuicaoCategorias não encontrado no HTML."
        );
        return;
    }

    const container = canvas.parentElement;

    if (!container) {
        console.error("Container do gráfico de distribuição não encontrado.");
        return;
    }

    // Remove mensagem anterior, sem destruir o canvas.
    const mensagemAnterior = container.querySelector(
        ".mensagem-grafico-vazio"
    );

    if (mensagemAnterior) {
        mensagemAnterior.remove();
    }

    // Destroi o gráfico anterior, caso exista.
    if (graficoDistribuicaoCategorias) {
        graficoDistribuicaoCategorias.destroy();
        graficoDistribuicaoCategorias = null;
    }

    const tipo = document.getElementById(
        "filtroGraficoCategorias"
    )?.value || "DESPESAS";

    const grupos = Object.values(dados.categorias).filter(
        item => item.tipo === tipo
    );

    // Se não houver dados, mantém o canvas no HTML.
    if (!grupos.length) {
        const mensagem = document.createElement("div");

        mensagem.className = "mensagem-grafico-vazio";
        mensagem.textContent = "Não existem dados para exibir neste período.";

        mensagem.style.textAlign = "center";
        mensagem.style.padding = "20px";
        mensagem.style.color = "#94a3b8";

        container.appendChild(mensagem);
        return;
    }

    const contexto = canvas.getContext("2d");

    graficoDistribuicaoCategorias = new Chart(contexto, {
        type: "doughnut",
        data: {
            labels: grupos.map(item => item.categoria),
            datasets: [{
                data: grupos.map(item => item.total),
                backgroundColor: grupos.map(
                    (_, indice) =>
                        CORES_ANALISE_CATEGORIAS[
                            indice % CORES_ANALISE_CATEGORIAS.length
                        ]
                ),
                borderColor: "#1e293b",
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: "#e2e8f0",
                        padding: 15
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(contexto) {
                            const valor = contexto.raw;
                            return contexto.label + ": " +
                                formatarMoedaAnalise(valor);
                        }
                    }
                }
            }
        }
    });
}



/* =========================================
   RANKING
========================================= */

function renderizarRankingCategorias(dados) {

    const container = document.getElementById(
        "rankingCategorias"
    );

    const tipo = document.getElementById(
        "filtroGraficoCategorias"
    ).value;

    const grupos = Object.values(dados.categorias)
        .filter(item => item.tipo === tipo)
        .sort((a, b) => b.total - a.total);

    container.innerHTML = "";

    if (!grupos.length) {

        container.innerHTML =
            '<div class="analise-vazia">Nenhuma categoria encontrada.</div>';

        return;

    }

    const total = grupos.reduce(
        (soma, item) => soma + item.total,
        0
    );

    grupos.forEach((item, index) => {

        const percentual = total > 0
            ? item.total / total * 100
            : 0;

        const linha = document.createElement("div");
        linha.className = "item-ranking-categoria";

        const cabecalho = document.createElement("div");
        cabecalho.className = "ranking-cabecalho";

        const nome = document.createElement("span");
        nome.className = "ranking-nome";
        nome.textContent =
            (index + 1) + ". " + item.categoria;

        const valor = document.createElement("span");
        valor.className = "ranking-valor";
        valor.textContent = formatarMoedaAnalise(item.total);

        cabecalho.append(nome, valor);

        const fundo = document.createElement("div");
        fundo.className = "ranking-barra-fundo";

        const barra = document.createElement("div");
        barra.className = "ranking-barra";

        barra.style.width = percentual + "%";

        barra.style.backgroundColor =
            CORES_ANALISE_CATEGORIAS[
                index % CORES_ANALISE_CATEGORIAS.length
            ];

        fundo.appendChild(barra);

        const percentualTexto = document.createElement("span");
        percentualTexto.className = "ranking-percentual";
        percentualTexto.textContent =
            percentual.toFixed(1) + "% do total";

        linha.append(
            cabecalho,
            fundo,
            percentualTexto
        );

        container.appendChild(linha);

    });

}


/* =========================================
   DETALHAMENTO POR CATEGORIA
========================================= */

function renderizarDetalhamentoCategorias(dados) {

    const container = document.getElementById(
        "detalhamentoCategorias"
    );

    const tipo = document.getElementById(
        "filtroDetalhamentoCategorias"
    ).value;

    const grupos = Object.values(dados.categorias)
        .filter(item => item.tipo === tipo)
        .sort((a, b) => b.total - a.total);

    container.innerHTML = "";

    if (!grupos.length) {

        container.innerHTML =
            '<div class="analise-vazia">Nenhuma categoria encontrada.</div>';

        return;

    }

    grupos.forEach((item, index) => {

        const bloco = document.createElement("div");

        bloco.className =
            "item-detalhamento-categoria";

        const cabecalho = document.createElement("div");
        cabecalho.className = "detalhamento-cabecalho";

        cabecalho.setAttribute("role", "button");
        cabecalho.setAttribute("tabindex", "0");

        const nome = document.createElement("span");
        nome.className = "detalhamento-nome";
        nome.textContent =
            item.categoria +
            " (" +
            item.ocorrencias +
            " movimentações)";

        const valor = document.createElement("span");
        valor.className = "detalhamento-total";
        valor.textContent = formatarMoedaAnalise(item.total);

        cabecalho.append(nome, valor);

        const conteudo = document.createElement("div");
        conteudo.className = "detalhamento-conteudo";
        conteudo.hidden = false;

        Object.values(item.subcategorias)
            .sort((a, b) => b.total - a.total)
            .forEach(sub => {

                const linha = document.createElement("div");
                linha.className = "linha-subcategoria";

                const nomeSub = document.createElement("span");
                nomeSub.className = "subcategoria-nome";

                nomeSub.textContent =
                    sub.nome +
                    " (" +
                    sub.ocorrencias +
                    ")";

                const valorSub = document.createElement("span");
                valorSub.className = "subcategoria-valor";

                valorSub.textContent =
                    formatarMoedaAnalise(sub.total);

                linha.append(nomeSub, valorSub);
                conteudo.appendChild(linha);

            });

        function alternarDetalhamento() {
            conteudo.hidden = !conteudo.hidden;
        }

        cabecalho.addEventListener(
            "click",
            alternarDetalhamento
        );

        cabecalho.addEventListener("keydown", evento => {

            if (
                evento.key === "Enter" ||
                evento.key === " "
            ) {

                evento.preventDefault();
                alternarDetalhamento();

            }

        });

        bloco.append(cabecalho, conteudo);

        container.appendChild(bloco);

    });

}


/* =========================================
   PENDÊNCIAS
========================================= */

function renderizarPendenciasCategorias(dados) {

    const corpo = document.getElementById(
        "corpoPendenciasCategorias"
    );

    corpo.innerHTML = "";

    if (!dados.pendencias.length) {

        const linha = document.createElement("tr");
        const celula = document.createElement("td");

        celula.colSpan = 4;
        celula.textContent =
            "Todas as movimentações do período possuem classificação.";

        celula.className = "analise-vazia";

        linha.appendChild(celula);
        corpo.appendChild(linha);

        return;

    }

    dados.pendencias
        .sort((a, b) => b.total - a.total)
        .forEach(item => {

            const linha = document.createElement("tr");

            const descricao = document.createElement("td");
            descricao.textContent = item.descricao;

            const tipo = document.createElement("td");
            tipo.textContent = item.tipo;

            const ocorrencias = document.createElement("td");
            ocorrencias.textContent = item.ocorrencias;

            const total = document.createElement("td");
            total.textContent =
                formatarMoedaAnalise(item.total);

            linha.append(
                descricao,
                tipo,
                ocorrencias,
                total
            );

            corpo.appendChild(linha);

        });

}


/* =========================================
   EVOLUÇÃO MENSAL
========================================= */


function renderizarEvolucaoMensalCategorias() {

    const container = document.getElementById(
        "graficosEvolucaoCategorias"
    );

    if (!container) {
        console.error("Container dos gráficos de evolução não encontrado.");
        return;
    }

    // Destroi os gráficos anteriores.
    if (graficoEvolucaoCategorias) {
        graficoEvolucaoCategorias.destroy();
        graficoEvolucaoCategorias = null;
    }

    graficosEvolucaoSubcategorias.forEach(grafico => {
        grafico.destroy();
    });

    graficosEvolucaoSubcategorias = [];

    container.innerHTML = "";

    // Obtém o tipo selecionado.
    const tipo = document.getElementById(
        "filtroGraficoCategorias"
    ).value;

    // Obtém o ano selecionado.
    const anoSelecionado = document.getElementById(
        "filtroAnoCategorias"
    ).value;

    // Se estiver em Todos os anos, utiliza o ano atual.
    const ano = anoSelecionado !== "todos"
        ? anoSelecionado
        : String(new Date().getFullYear());

    const nomesMeses = [
        "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
        "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    ];

    // Estrutura que armazenará categorias e subcategorias.
    const categorias = {};

    // Percorre todas as movimentações.
    movimentacoes.forEach(item => {

        if (item.tipo !== tipo) return;
        if (!item.data) return;

        const partesData = String(item.data).split("-");

        if (partesData.length < 3) return;

        const anoItem = partesData[0];
        const mesItem = Number(partesData[1]);

        if (anoItem !== ano || mesItem < 1 || mesItem > 12) {
            return;
        }

        const classificacao = obterClassificacaoAnalise(item);

        if (!classificacao) return;

        const nomeCategoria = classificacao.categoria;
        const nomeSubcategoria = classificacao.subcategoria;

        const valor = Math.abs(Number(item.valor) || 0);

        // Cria a categoria, caso ainda não exista.
        if (!categorias[nomeCategoria]) {

            categorias[nomeCategoria] = {
                nome: nomeCategoria,
                total: 0,
                ocorrencias: 0,
                meses: Array(12).fill(0),
                subcategorias: {}
            };

        }

        const categoria = categorias[nomeCategoria];

        categoria.total += valor;
        categoria.ocorrencias++;
        categoria.meses[mesItem - 1] += valor;

        // Cria a subcategoria, caso ainda não exista.
        if (!categoria.subcategorias[nomeSubcategoria]) {

            categoria.subcategorias[nomeSubcategoria] = {
                nome: nomeSubcategoria,
                total: 0,
                ocorrencias: 0,
                meses: Array(12).fill(0)
            };

        }

        const subcategoria = categoria.subcategorias[nomeSubcategoria];

        subcategoria.total += valor;
        subcategoria.ocorrencias++;
        subcategoria.meses[mesItem - 1] += valor;

    });

    const listaCategorias = Object.values(categorias).sort(
        (a, b) => b.total - a.total
    );

    // Exibe mensagem quando não existem movimentações.
    if (!listaCategorias.length) {

        container.innerHTML = `
            <div class="mensagem-grafico-vazio">
                Não existem movimentações classificadas para
                ${tipo} em ${ano}.
            </div>
        `;

        return;
    }

    // Paleta de cores.
    const obterCor = indice =>
        CORES_ANALISE_CATEGORIAS[
            indice % CORES_ANALISE_CATEGORIAS.length
        ];

    // Configuração comum dos gráficos.
    function criarConfiguracao(datasets) {

        return {
            type: "line",

            data: {
                labels: nomesMeses,
                datasets: datasets
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                interaction: {
                    intersect: false,
                    mode: "index"
                },

                plugins: {

                    legend: {
                        position: "bottom",

                        labels: {
                            color: "#e2e8f0",
                            padding: 15,
                            usePointStyle: true
                        }
                    },

                    tooltip: {
                        callbacks: {
                            label: function(contexto) {
                                return contexto.dataset.label + ": " +
                                    formatarMoedaAnalise(contexto.parsed.y);
                            }
                        }
                    }

                },

                scales: {

                    x: {
                        ticks: {
                            color: "#cbd5e1"
                        },

                        grid: {
                            color: "rgba(148, 163, 184, 0.12)"
                        }
                    },

                    y: {
                        beginAtZero: true,

                        ticks: {
                            color: "#cbd5e1",

                            callback: function(valor) {
                                return Number(valor).toLocaleString(
                                    "pt-BR",
                                    {
                                        notation: "compact",
                                        maximumFractionDigits: 1
                                    }
                                );
                            }
                        },

                        grid: {
                            color: "rgba(148, 163, 184, 0.12)"
                        }
                    }

                }

            }

        };

    }

    // Cria um painel para cada gráfico.
    function criarPainel(titulo, descricao) {

        const painel = document.createElement("div");

        painel.className = "painel-grafico-evolucao";

        const cabecalho = document.createElement("div");
        cabecalho.className = "painel-grafico-evolucao-cabecalho";

        const tituloElemento = document.createElement("h3");
        tituloElemento.textContent = titulo;

        const descricaoElemento = document.createElement("p");
        descricaoElemento.textContent = descricao;

        cabecalho.append(tituloElemento, descricaoElemento);

        const areaGrafico = document.createElement("div");
        areaGrafico.className = "area-grafico-evolucao";

        const canvas = document.createElement("canvas");

        areaGrafico.appendChild(canvas);

        painel.append(cabecalho, areaGrafico);

        container.appendChild(painel);

        return canvas;

    }

    // =====================================================
    // GRÁFICO 1: EVOLUÇÃO MENSAL DAS CATEGORIAS
    // =====================================================

    const datasetsCategorias = listaCategorias.map(
        (categoria, indice) => {

            const cor = obterCor(indice);

            return {
                label: `${categoria.nome} (${categoria.ocorrencias})`,
                data: categoria.meses,
                borderColor: cor,
                backgroundColor: cor,
                pointBackgroundColor: cor,
                pointRadius: 3,
                pointHoverRadius: 6,
                borderWidth: 2,
                tension: 0.3,
                fill: false
            };

        }
    );

    const canvasPrincipal = criarPainel(
        `Evolução mensal — Categorias (${ano})`,
        `Movimentação mensal de todas as categorias de ${tipo}.`
    );

    graficoEvolucaoCategorias = new Chart(
        canvasPrincipal.getContext("2d"),
        criarConfiguracao(datasetsCategorias)
    );

    // =====================================================
    // GRÁFICOS INDIVIDUAIS: EVOLUÇÃO DAS SUBCATEGORIAS
    // =====================================================

    listaCategorias.forEach((categoria, indiceCategoria) => {

        const subcategorias = Object.values(
            categoria.subcategorias
        ).sort((a, b) => b.total - a.total);

        const datasetsSubcategorias = subcategorias.map(
            (subcategoria, indice) => {

                const cor = obterCor(indice);

                return {
                    label: `${subcategoria.nome} (${subcategoria.ocorrencias})`,
                    data: subcategoria.meses,
                    borderColor: cor,
                    backgroundColor: cor,
                    pointBackgroundColor: cor,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    borderWidth: 2,
                    tension: 0.3,
                    fill: false
                };

            }
        );

        const canvasCategoria = criarPainel(
            `Evolução mensal — ${categoria.nome}`,
            `${categoria.ocorrencias} movimentações | ` +
            `${subcategorias.length} subcategorias`
        );

        const grafico = new Chart(
            canvasCategoria.getContext("2d"),
            criarConfiguracao(datasetsSubcategorias)
        );

        graficosEvolucaoSubcategorias.push(grafico);

    });

}



/* =========================================
   ESTRUTURA DE CATEGORIAS
========================================= */

function renderizarEstruturaVisualCategorias() {

    const container = document.getElementById(
        "estruturaVisualCategorias"
    );

    container.innerHTML = "";

    Object.entries(estruturaCategorias).forEach(
        ([categoria, subcategorias]) => {

            const bloco = document.createElement("div");

            bloco.className =
                "estrutura-item-categoria";

            const titulo = document.createElement("h4");
            titulo.textContent = categoria;

            const lista = document.createElement("ul");

            subcategorias.forEach(subcategoria => {

                const item = document.createElement("li");

                item.textContent = subcategoria;

                lista.appendChild(item);

            });

            bloco.append(titulo, lista);

            container.appendChild(bloco);

        }
    );

}


/* =========================================
   ATUALIZAÇÃO GERAL
========================================= */

function atualizarAnaliseCategorias() {

    if (
        typeof movimentacoes === "undefined" ||
        !Array.isArray(movimentacoes)
    ) {
        console.error("Movimentações não estão disponíveis.");
        return;
    }

    if (
        typeof dicionarioCategorias === "undefined" ||
        typeof estruturaCategorias === "undefined"
    ) {
        console.error("Estrutura de categorias não está disponível.");
        return;
    }

    const dados = calcularDadosAnaliseCategorias();

    renderizarIndicadoresAnaliseCategorias(dados);

    renderizarGraficoDistribuicaoCategorias(dados);

    renderizarRankingCategorias(dados);

    renderizarDetalhamentoCategorias(dados);

    renderizarPendenciasCategorias(dados);

    renderizarEvolucaoMensalCategorias();

    renderizarEstruturaVisualCategorias();


    // =========================================
    // NOVA ANÁLISE GERAL
    // =========================================

    // Utiliza os filtros gerais de ano e mês.
    const dadosGeraisCategorias = calcularDadosGeraisCategorias(
        obterMovimentacoesFiltradasAnalise()
    );

    // Atualiza os novos indicadores.
    renderizarIndicadoresGeraisCategorias(dadosGeraisCategorias);

    // NOVA ANÁLISE DE ENTRADAS
    renderizarPizzaFluxoCategorias(dadosGeraisCategorias, "entrada");
    renderizarRankingFluxoCategorias(dadosGeraisCategorias, "entrada");

    // NOVA ANÁLISE DE SAÍDAS
    renderizarPizzaFluxoCategorias(dadosGeraisCategorias, "saida");
    renderizarRankingFluxoCategorias(dadosGeraisCategorias, "saida");

    // Atualiza a evolução anual de todas as categorias.
    renderizarEvolucaoAnualGeralCategorias();

}


/* =========================================
   INICIALIZAÇÃO E EVENTOS
========================================= */

function inicializarAnaliseCategorias() {

    const seletorAno = document.getElementById(
        "filtroAnoCategorias"
    );

    if (!seletorAno) return;

    const anos = [
        ...new Set(
            movimentacoes
                .filter(item => item.data)
                .map(item => String(item.data).substring(0, 4))
        )
    ].sort((a, b) => b.localeCompare(a));

    const anoAtual = String(new Date().getFullYear());

    seletorAno.innerHTML = "";

    seletorAno.add(new Option("Todos os anos", "todos"));

    anos.forEach(ano => {
        seletorAno.add(new Option(ano, ano));
    });

    if (anos.includes(anoAtual)) {
        seletorAno.value = anoAtual;
    } else {
        seletorAno.value = "todos";
    }

    // Define o mês atual.
    document.getElementById("filtroMesCategorias").value =
        String(new Date().getMonth() + 1).padStart(2, "0");

    // Sincroniza os filtros antes da primeira atualização.
    document.getElementById("filtroDetalhamentoCategorias").value =
        document.getElementById("filtroGraficoCategorias").value;

    atualizarAnaliseCategorias();

}


// Eventos dos filtros
document.getElementById(
    "filtroAnoCategorias"
).addEventListener("change", atualizarAnaliseCategorias);

document.getElementById(
    "filtroMesCategorias"
).addEventListener("change", atualizarAnaliseCategorias);

document.getElementById("filtroGraficoCategorias")
    .addEventListener("change", function() {

        // Sincroniza o filtro oculto de detalhamento.
        document.getElementById("filtroDetalhamentoCategorias").value =
            this.value;

        atualizarAnaliseCategorias();

    });



document.getElementById(
    "filtroDetalhamentoCategorias"
).addEventListener("change", atualizarAnaliseCategorias);


document.getElementById(
    "limparFiltrosCategorias"
).addEventListener("click", () => {

    document.getElementById(
        "filtroAnoCategorias"
    ).value = "todos";

    document.getElementById(
        "filtroMesCategorias"
    ).value = "todos";

    document.getElementById(
        "filtroTipoCategorias"
    ).value = "todos";

    atualizarAnaliseCategorias();

});


document.getElementById(
    "atualizarAnaliseCategorias"
).addEventListener("click", atualizarAnaliseCategorias);




function calcularDadosGeraisCategorias(movimentacoesFiltradas) {

    const resultado = {
        totalEntradas: 0,
        totalSaidas: 0,
        saldo: 0,
        quantidadeMovimentacoes: movimentacoesFiltradas.length,

        categorias: {},
        categoriasEntradas: {},
        categoriasSaidas: {}
    };

    function adicionarCategoria(destino, nome, valor, mes) {

        if (!destino[nome]) {
            destino[nome] = {
                nome: nome,
                total: 0,
                ocorrencias: 0,
                meses: Array(12).fill(0)
            };
        }

        destino[nome].total += valor;
        destino[nome].ocorrencias++;

        if (mes >= 1 && mes <= 12) {
            destino[nome].meses[mes - 1] += valor;
        }
    }

    movimentacoesFiltradas.forEach(item => {

        const valor = Math.abs(Number(item.valor) || 0);
        const tipo = String(item.tipo || "").trim();

        const classificacao = obterClassificacaoAnalise(item);

        let fluxo = null;

        if (
            tipo === "RECEITAS" ||
            tipo === "RECEITAS NÃO-OPER."
        ) {
            fluxo = "entrada";
        }

        else if (
            tipo === "DESPESAS" ||
            tipo === "SAÍDAS NÃO-OPER." ||
            tipo === "CARTÕES"
        ) {
            fluxo = "saida";
        }

        else if (tipo === "INVESTIMENTOS") {

            const subcategoria = classificacao
                ? normalizarTextoExcel(classificacao.subcategoria)
                : "";

            fluxo = subcategoria === "venda"
                ? "entrada"
                : "saida";
        }

        if (fluxo === "entrada") {
            resultado.totalEntradas += valor;
        }

        else if (fluxo === "saida") {
            resultado.totalSaidas += valor;
        }

        if (!classificacao) return;

        const nome = classificacao.categoria;

        const partesData = String(item.data || "").split("-");
        const mes = Number(partesData[1]);

        // Agrupamento geral, utilizado pela evolução anual.
        adicionarCategoria(
            resultado.categorias,
            nome,
            valor,
            mes
        );

        // Agrupamentos separados por fluxo financeiro.
        if (fluxo === "entrada") {
            adicionarCategoria(
                resultado.categoriasEntradas,
                nome,
                valor,
                mes
            );
        }

        else if (fluxo === "saida") {
            adicionarCategoria(
                resultado.categoriasSaidas,
                nome,
                valor,
                mes
            );
        }

    });

    resultado.saldo =
        resultado.totalEntradas - resultado.totalSaidas;

    return resultado;
}




function renderizarPizzaFluxoCategorias(dados, fluxo) {

    const entradas = fluxo === "entrada";

    const fluxoKey = entradas ? "entrada" : "saida";

    const idCanvas = entradas
        ? "graficoPizzaEntradas"
        : "graficoPizzaSaidas";

    const idBotao = entradas
        ? "btnApresentarEntradas"
        : "btnApresentarSaidas";

    const canvas = document.getElementById(idCanvas);

    const botao = document.getElementById(idBotao);

    if (!canvas) return;

    const container = canvas.parentElement;

    // Cancela apresentação anterior, caso exista.
    cancelarApresentacaoPizzaCategorias(fluxoKey);

    if (botao) {
        botao.onclick = null;
        botao.disabled = false;
    }

    const graficoAnterior = entradas
        ? graficoPizzaEntradas
        : graficoPizzaSaidas;

    if (graficoAnterior) {
        graficoAnterior.destroy();
    }

    // Mantém a ordenação original:
    // maior categoria primeiro e menor por último.
    const categorias = Object.values(
        entradas
            ? dados.categoriasEntradas
            : dados.categoriasSaidas
    )
        .filter(item => item.total > 0)
        .sort((a, b) => b.total - a.total);

    let mensagem = container.querySelector(
        ".mensagem-grafico-vazio"
    );

    if (mensagem) mensagem.remove();

    if (!categorias.length) {

        canvas.style.display = "none";

        if (botao) {
            botao.disabled = true;
        }

        mensagem = document.createElement("div");

        mensagem.className = "mensagem-grafico-vazio";

        mensagem.textContent = entradas
            ? "Nenhuma entrada classificada neste período."
            : "Nenhuma saída classificada neste período.";

        container.appendChild(mensagem);

        if (entradas) graficoPizzaEntradas = null;
        else graficoPizzaSaidas = null;

        return;
    }

    canvas.style.display = "block";

    const novoGrafico = new Chart(
        canvas.getContext("2d"),
        {
            type: "pie",

            data: {
                labels: categorias.map(item => item.nome),

                datasets: [{
                    data: categorias.map(item => item.total),

                    backgroundColor: categorias.map(
                        (_, indice) =>
                            CORES_ANALISE_CATEGORIAS[
                                indice % CORES_ANALISE_CATEGORIAS.length
                            ]
                    ),

                    borderColor: "#1e293b",
                    borderWidth: 2
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                // Animação suave das fatias.
                animation: {
                    duration: 900,
                    easing: "easeOutQuart"
                },

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            color: "#e2e8f0",
                            padding: 12,
                            usePointStyle: true
                        }
                    },

                    tooltip: {
                        callbacks: {
                            label: function(contexto) {

                                const total = contexto.dataset.data.reduce(
                                    (soma, valor) => soma + valor,
                                    0
                                );

                                const valor = contexto.raw;

                                const percentual = total > 0
                                    ? (valor / total) * 100
                                    : 0;

                                return contexto.label + ": " +
                                    formatarMoedaAnalise(valor) +
                                    " (" +
                                    percentual.toFixed(1).replace(".", ",") +
                                    "%)";
                            }
                        }
                    }
                }
            }
        }
    );

    if (entradas) {
        graficoPizzaEntradas = novoGrafico;
    } else {
        graficoPizzaSaidas = novoGrafico;
    }

    // Configura o botão de apresentação.
    if (botao) {

        botao.onclick = function() {

            iniciarApresentacaoPizzaCategorias(
                fluxoKey,
                novoGrafico,
                botao
            );

        };

    }

}


// =========================================
// APRESENTAÇÃO PROGRESSIVA DOS GRÁFICOS
// =========================================

const apresentacoesPizzaCategorias = {
    entrada: null,
    saida: null
};


// Cancela uma apresentação em andamento.
function cancelarApresentacaoPizzaCategorias(fluxo) {

    const estado = apresentacoesPizzaCategorias[fluxo];

    if (!estado) return;

    if (estado.timer) {
        clearTimeout(estado.timer);
    }

    if (estado.botao) {
        estado.botao.textContent = "▶ Apresentar";
    }

    apresentacoesPizzaCategorias[fluxo] = null;
}


// Inicia ou reinicia a apresentação.
function iniciarApresentacaoPizzaCategorias(
    fluxo,
    grafico,
    botao
) {

    // Cancela qualquer apresentação anterior.
    cancelarApresentacaoPizzaCategorias(fluxo);

    const quantidade = grafico.data.datasets[0].data.length;

    if (!quantidade) return;

    // Cria o estado da apresentação.
    const estado = {
        timer: null,
        botao: botao
    };

    apresentacoesPizzaCategorias[fluxo] = estado;

    botao.textContent = "⏳ Apresentando...";

    // Oculta todas as fatias.
    for (let i = 0; i < quantidade; i++) {

        if (grafico.getDataVisibility(i)) {
            grafico.toggleDataVisibility(i);
        }

    }

    // Atualiza imediatamente para mostrar o gráfico vazio.
    grafico.update("none");

    // Começa pela última posição,
    // que representa a menor categoria.
    let indice = quantidade - 1;


    function revelarProximaCategoria() {

        // Verifica se a apresentação ainda é válida.
        if (
            apresentacoesPizzaCategorias[fluxo] !== estado
        ) {
            return;
        }

        // Todas as categorias já foram apresentadas.
        if (indice < 0) {

            estado.timer = null;

            botao.textContent = "↻ Repetir apresentação";

            return;
        }

        // Revela a categoria atual.
        grafico.toggleDataVisibility(indice);

        // Anima o crescimento da fatia.
        grafico.update();

        // Próxima categoria.
        indice--;

        // Aguarda 1,5 segundo para continuar.
        if (indice >= 0) {

            estado.timer = setTimeout(
                revelarProximaCategoria,
                1000
            );

        } else {

            estado.timer = null;

            botao.textContent = "↻ Repetir apresentação";

        }

    }


    // Primeira categoria aparece após 1,5 segundo.
    estado.timer = setTimeout(
        revelarProximaCategoria,
        1500
    );

}


function renderizarIndicadoresGeraisCategorias(dados) {

    document.getElementById("analiseTotalEntradas").textContent =
        formatarMoedaAnalise(dados.totalEntradas);

    document.getElementById("analiseTotalSaidas").textContent =
        formatarMoedaAnalise(dados.totalSaidas);

    document.getElementById("analiseSaldo").textContent =
        formatarMoedaAnalise(dados.saldo);

    document.getElementById("analiseQuantidadeMovimentacoes").textContent =
        dados.quantidadeMovimentacoes.toLocaleString("pt-BR");

    const saldo = document.getElementById("analiseSaldo");

    saldo.style.color = dados.saldo >= 0
        ? "#4ade80"
        : "#f87171";
}



function renderizarDistribuicaoGeralCategorias(dados) {

    const canvas = document.getElementById(
        "graficoDistribuicaoGeralCategorias"
    );

    if (!canvas) return;

    const container = canvas.parentElement;

    if (!container) return;

    if (graficoDistribuicaoGeralCategorias) {
        graficoDistribuicaoGeralCategorias.destroy();
        graficoDistribuicaoGeralCategorias = null;
    }

    const mensagemAnterior = container.querySelector(
        ".mensagem-grafico-vazio"
    );

    if (mensagemAnterior) mensagemAnterior.remove();

    const categorias = Object.values(dados.categorias)
        .filter(item => item.total > 0)
        .sort((a, b) => b.total - a.total);

    if (!categorias.length) {

        canvas.style.display = "none";

        const mensagem = document.createElement("div");
        mensagem.className = "mensagem-grafico-vazio";
        mensagem.textContent =
            "Não existem categorias com movimentações neste período.";

        container.appendChild(mensagem);

        return;
    }

    canvas.style.display = "block";

    graficoDistribuicaoGeralCategorias = new Chart(
        canvas.getContext("2d"),
        {
            type: "pie",

            data: {
                labels: categorias.map(item => item.nome),

                datasets: [{
                    data: categorias.map(item => item.total),

                    backgroundColor: categorias.map(
                        (_, indice) =>
                            CORES_ANALISE_CATEGORIAS[
                                indice % CORES_ANALISE_CATEGORIAS.length
                            ]
                    ),

                    borderColor: "#1e293b",
                    borderWidth: 2
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {

                    legend: {
                        position: "bottom",

                        labels: {
                            color: "#e2e8f0",
                            padding: 12,
                            usePointStyle: true
                        }
                    },

                    tooltip: {
                        callbacks: {

                            label: function(contexto) {

                                const total = contexto.dataset.data.reduce(
                                    (soma, valor) => soma + valor,
                                    0
                                );

                                const valor = contexto.raw;

                                const percentual = total > 0
                                    ? (valor / total) * 100
                                    : 0;

                                return contexto.label + ": " +
                                    formatarMoedaAnalise(valor) +
                                    " (" +
                                    percentual.toFixed(1).replace(".", ",") +
                                    "%)";
                            }

                        }
                    }

                }

            }
        }
    );

}



function renderizarRankingGeralCategorias(dados) {

    const container = document.getElementById(
        "rankingGeralCategorias"
    );

    if (!container) return;

    container.innerHTML = "";

    const categorias = Object.values(dados.categorias)
        .filter(item => item.total > 0)
        .sort((a, b) => b.total - a.total);

    if (!categorias.length) {

        container.textContent =
            "Nenhuma categoria encontrada neste período.";

        return;
    }

    const maiorValor = categorias[0].total;

    categorias.forEach((categoria, indice) => {

        const item = document.createElement("div");
        item.className = "item-ranking-geral";

        const cabecalho = document.createElement("div");
        cabecalho.className = "ranking-geral-cabecalho";

        const nome = document.createElement("span");
        nome.textContent = `${indice + 1}. ${categoria.nome}`;

        const valor = document.createElement("strong");
        valor.textContent = formatarMoedaAnalise(categoria.total);

        cabecalho.append(nome, valor);

        const barraContainer = document.createElement("div");
        barraContainer.className = "ranking-geral-barra-container";

        const barra = document.createElement("div");
        barra.className = "ranking-geral-barra";

        barra.style.width =
            `${(categoria.total / maiorValor) * 100}%`;

        barra.style.backgroundColor =
            CORES_ANALISE_CATEGORIAS[
                indice % CORES_ANALISE_CATEGORIAS.length
            ];

        barraContainer.appendChild(barra);

        const ocorrencias = document.createElement("small");

        ocorrencias.textContent =
            `${categoria.ocorrencias.toLocaleString("pt-BR")} movimentações`;

        item.append(cabecalho, barraContainer, ocorrencias);

        container.appendChild(item);

    });

}



function renderizarEvolucaoAnualGeralCategorias() {

    const canvas = document.getElementById(
        "graficoEvolucaoGeralCategorias"
    );

    if (!canvas) return;

    const container = canvas.parentElement;

    if (!container) return;

    if (graficoEvolucaoGeralCategorias) {
        graficoEvolucaoGeralCategorias.destroy();
        graficoEvolucaoGeralCategorias = null;
    }

    const mensagemAnterior = container.querySelector(
        ".mensagem-grafico-vazio"
    );

    if (mensagemAnterior) mensagemAnterior.remove();

    const anoSelecionado = document.getElementById(
        "filtroAnoCategorias"
    ).value;

    const ano = anoSelecionado !== "todos"
        ? anoSelecionado
        : String(new Date().getFullYear());

    // Filtra somente pelo ano, ignorando o filtro de mês.
    const movimentacoesAno = movimentacoes.filter(item => {

        if (!item.data) return false;

        const partesData = String(item.data).split("-");

        return partesData.length >= 3 &&
            partesData[0] === ano;

    });

    const dados = calcularDadosGeraisCategorias(movimentacoesAno);

    const categorias = Object.values(dados.categorias)
        .filter(item => item.total > 0)
        .sort((a, b) => b.total - a.total);

    if (!categorias.length) {

        canvas.style.display = "none";

        const mensagem = document.createElement("div");
        mensagem.className = "mensagem-grafico-vazio";
        mensagem.textContent =
            `Não existem movimentações classificadas em ${ano}.`;

        container.appendChild(mensagem);

        return;
    }

    canvas.style.display = "block";

    const meses = [
        "Janeiro", "Fevereiro", "Março", "Abril",
        "Maio", "Junho", "Julho", "Agosto",
        "Setembro", "Outubro", "Novembro", "Dezembro"
    ];

    const datasets = categorias.map((categoria, indice) => {

        const cor = CORES_ANALISE_CATEGORIAS[
            indice % CORES_ANALISE_CATEGORIAS.length
        ];

        return {
            label: categoria.nome,
            data: categoria.meses,

            borderColor: cor,
            backgroundColor: cor,
            pointBackgroundColor: cor,

            borderWidth: 2,
            pointRadius: 3,
            pointHoverRadius: 6,

            tension: 0.3,
            fill: false
        };

    });

    graficoEvolucaoGeralCategorias = new Chart(
        canvas.getContext("2d"),
        {
            type: "line",

            data: {
                labels: meses,
                datasets: datasets
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                interaction: {
                    intersect: false,
                    mode: "index"
                },

                plugins: {

                    legend: {
                        position: "bottom",

                        labels: {
                            color: "#e2e8f0",
                            padding: 15,
                            usePointStyle: true
                        }
                    },

                    tooltip: {
                        callbacks: {

                            label: function(contexto) {
                                return contexto.dataset.label + ": " +
                                    formatarMoedaAnalise(contexto.parsed.y);
                            }

                        }
                    }

                },

                scales: {

                    x: {
                        ticks: {
                            color: "#cbd5e1"
                        },

                        grid: {
                            color: "rgba(148, 163, 184, 0.12)"
                        }
                    },

                    y: {
                        beginAtZero: true,

                        ticks: {
                            color: "#cbd5e1",

                            callback: function(valor) {
                                return Number(valor).toLocaleString(
                                    "pt-BR",
                                    {
                                        notation: "compact",
                                        maximumFractionDigits: 1
                                    }
                                );
                            }
                        },

                        grid: {
                            color: "rgba(148, 163, 184, 0.12)"
                        }
                    }

                }

            }
        }
    );

}



function renderizarRankingFluxoCategorias(dados, fluxo) {

    const entradas = fluxo === "entrada";

    const idContainer = entradas
        ? "rankingEntradas"
        : "rankingSaidas";

    const container = document.getElementById(idContainer);

    if (!container) return;

    container.innerHTML = "";

    const categorias = Object.values(
        entradas
            ? dados.categoriasEntradas
            : dados.categoriasSaidas
    )
        .filter(item => item.total > 0)
        .sort((a, b) => b.total - a.total);

    if (!categorias.length) {

        container.textContent = entradas
            ? "Nenhuma entrada classificada neste período."
            : "Nenhuma saída classificada neste período.";

        return;
    }

    const maiorValor = categorias[0].total;
	
	const totalFluxo = categorias.reduce(
		(soma, categoria) => soma + categoria.total,
		0
	);

    categorias.forEach((categoria, indice) => {

        const item = document.createElement("div");
        item.className = "item-ranking-geral";

        const cabecalho = document.createElement("div");
        cabecalho.className = "ranking-geral-cabecalho";

        const nome = document.createElement("span");
        nome.textContent = `${indice + 1}. ${categoria.nome}`;

        const valor = document.createElement("strong");
        valor.textContent = formatarMoedaAnalise(categoria.total);

        cabecalho.append(nome, valor);

        const barraContainer = document.createElement("div");
        barraContainer.className = "ranking-geral-barra-container";

        const barra = document.createElement("div");
        barra.className = "ranking-geral-barra";

        barra.style.width =
            `${(categoria.total / maiorValor) * 100}%`;

        barra.style.backgroundColor =
            CORES_ANALISE_CATEGORIAS[
                indice % CORES_ANALISE_CATEGORIAS.length
            ];

        barraContainer.appendChild(barra);

        const ocorrencias = document.createElement("small");

		const percentual = totalFluxo > 0
			? (categoria.total / totalFluxo) * 100
			: 0;

		ocorrencias.textContent =
			`${categoria.ocorrencias.toLocaleString("pt-BR")} movimentações • ${percentual.toLocaleString("pt-BR", {
				minimumFractionDigits: 1,
				maximumFractionDigits: 1
			})}%`;

        item.append(cabecalho, barraContainer, ocorrencias);

        container.appendChild(item);

    });
}
