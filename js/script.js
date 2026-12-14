var formulario = document.getElementById("formTarefa");
var campoTitulo = document.getElementById("titulo");
var campoDescricao = document.getElementById("descricao");
var campoPrioridade = document.getElementById("prioridade");
var campoPrazo = document.getElementById("prazo");
var botaoSalvar = document.getElementById("botaoSalvar");
var botaoCancelar = document.getElementById("botaoCancelar");

var listaTarefas = JSON.parse(localStorage.getItem("kanbanEstadoOperacional")) || [];
var identificadorEdicao = null;


var sequenciaVisualTarefas = [
    { situacao: "A fazer", id: "lista-fazer" },
    { situacao: "Em andamento", id: "lista-andamento" },
    { situacao: "Concluídas", id: "lista-concluidas" }
];

var graficoKanban = new Chart(document.getElementById("graficoKanban"), {
    type: "pie",
    data: {
        labels: ["A fazer", "Em andamento", "Concluídas"],
        datasets: [{
            data: [0, 0, 0],
            backgroundColor: ["#ec80a8", "#b07acb", "#73b99a"]
        }]
    },
    options: {
        responsive: true
    }
});

function salvarDados() {
    localStorage.setItem("kanbanEstadoOperacional", JSON.stringify(listaTarefas));
}

function calcularQuantidades() {
    var quantitativoSituacoes = {
        fazer: 0,
        andamento: 0,
        concluidas: 0
    };

    for (var i = 0; i < listaTarefas.length; i++) {
        if (listaTarefas[i].situacao == "A fazer") {
            quantitativoSituacoes.fazer++;
        } else if (listaTarefas[i].situacao == "Em andamento") {
            quantitativoSituacoes.andamento++;
        } else {
            quantitativoSituacoes.concluidas++;
        }
    }

    return quantitativoSituacoes;
}

function atualizarDistribuicaoKanban(quantitativoSituacoes) {
    graficoKanban.data.datasets[0].data = [
        quantitativoSituacoes.fazer,
        quantitativoSituacoes.andamento,
        quantitativoSituacoes.concluidas
    ];

    graficoKanban.update();
}

function criarCartao(registroTarefaKanban) {
    var cartao = document.createElement("div");
    cartao.className = "cartao prioridade-" +
        registroTarefaKanban.prioridade.toLowerCase().replace("é", "e");
    cartao.setAttribute("data-id", registroTarefaKanban.id);

    var titulo = document.createElement("h4");
    titulo.textContent = registroTarefaKanban.titulo;

    var descricao = document.createElement("p");
    descricao.textContent = registroTarefaKanban.descricao;

    var prioridade = document.createElement("p");
    prioridade.textContent = "Prioridade: " + registroTarefaKanban.prioridade;

    var prazo = document.createElement("p");
    var data = registroTarefaKanban.prazo.split("-");
    prazo.textContent = "Prazo: " + data[2] + "/" + data[1] + "/" + data[0];

    var acoes = document.createElement("div");
    acoes.className = "acoes";

    var editar = document.createElement("button");
    editar.textContent = "Editar";
    editar.addEventListener("click", function() {
        editarTarefa(registroTarefaKanban.id);
    });

    var mover = document.createElement("button");
    mover.textContent = "Mover";
    mover.addEventListener("click", function() {
        movimentarTarefa(registroTarefaKanban.id);
    });

    var excluir = document.createElement("button");
    excluir.textContent = "Excluir";
    excluir.addEventListener("click", function() {
        excluirTarefa(registroTarefaKanban.id);
    });

    acoes.appendChild(editar);
    acoes.appendChild(mover);
    acoes.appendChild(excluir);

    cartao.appendChild(titulo);
    cartao.appendChild(descricao);
    cartao.appendChild(prioridade);
    cartao.appendChild(prazo);
    cartao.appendChild(acoes);

    return cartao;
}

function sincronizarEstadoQuadro() {
    for (var i = 0; i < sequenciaVisualTarefas.length; i++) {
        document.getElementById(sequenciaVisualTarefas[i].id).innerHTML = "";
    }

    for (var i = 0; i < listaTarefas.length; i++) {
        var registroTarefaKanban = listaTarefas[i];

        for (var j = 0; j < sequenciaVisualTarefas.length; j++) {
            if (registroTarefaKanban.situacao == sequenciaVisualTarefas[j].situacao) {
                var coluna = document.getElementById(sequenciaVisualTarefas[j].id);
                coluna.appendChild(criarCartao(registroTarefaKanban));
            }
        }
    }

    var quantitativoSituacoes = calcularQuantidades();

    document.getElementById("contador-fazer").textContent = quantitativoSituacoes.fazer;
    document.getElementById("contador-andamento").textContent = quantitativoSituacoes.andamento;
    document.getElementById("contador-concluidas").textContent = quantitativoSituacoes.concluidas;

    atualizarDistribuicaoKanban(quantitativoSituacoes);
}

function configurarSortable() {
    for (var i = 0; i < sequenciaVisualTarefas.length; i++) {
        var coluna = document.getElementById(sequenciaVisualTarefas[i].id);

        Sortable.create(coluna, {
            group: "tarefasKanban",
            animation: 150,
            onEnd: function(evento) {
                var idTarefa = evento.item.getAttribute("data-id");
                var idColuna = evento.to.id;

                for (var j = 0; j < listaTarefas.length; j++) {
                    if (listaTarefas[j].id == idTarefa) {
                        for (var k = 0; k < sequenciaVisualTarefas.length; k++) {
                            if (sequenciaVisualTarefas[k].id == idColuna) {
                                listaTarefas[j].situacao = sequenciaVisualTarefas[k].situacao;
                            }
                        }
                    }
                }

                salvarDados();
                sincronizarEstadoQuadro();
            }
        });
    }
}


formulario.addEventListener("submit", function(event) {
    event.preventDefault();

    var registroTarefaKanban = {
        id: identificadorEdicao == null ? Date.now().toString() : identificadorEdicao,
        titulo: campoTitulo.value,
        descricao: campoDescricao.value,
        prioridade: campoPrioridade.value,
        prazo: campoPrazo.value,
        situacao: "A fazer"
    };

    if (identificadorEdicao == null) {
        listaTarefas.push(registroTarefaKanban);
    } else {
        for (var i = 0; i < listaTarefas.length; i++) {
            if (listaTarefas[i].id == identificadorEdicao) {
                registroTarefaKanban.situacao = listaTarefas[i].situacao;
                listaTarefas[i] = registroTarefaKanban;
            }
        }
    }

    salvarDados();
    sincronizarEstadoQuadro();
    limparFormulario();
});


function editarTarefa(id) {
    for (var i = 0; i < listaTarefas.length; i++) {
        if (listaTarefas[i].id == id) {
            identificadorEdicao = id;
            campoTitulo.value = listaTarefas[i].titulo;
            campoDescricao.value = listaTarefas[i].descricao;
            campoPrioridade.value = listaTarefas[i].prioridade;
            campoPrazo.value = listaTarefas[i].prazo;

            document.getElementById("tituloFormulario").textContent = "Editar tarefa";
            botaoSalvar.textContent = "Salvar alterações";
            botaoCancelar.classList.remove("oculto");
        }
    }
}


function limparFormulario() {
    formulario.reset();
    identificadorEdicao = null;
    document.getElementById("tituloFormulario").textContent = "Cadastrar tarefa";
    botaoSalvar.textContent = "Cadastrar";
    botaoCancelar.classList.add("oculto");
}

botaoCancelar.addEventListener("click", limparFormulario);


function excluirTarefa(id) {
    
    if (confirm("Deseja excluir a tarefa?")) {
        var novaLista = [];

        for (var i = 0; i < listaTarefas.length; i++) {
            if (listaTarefas[i].id != id) {
                novaLista.push(listaTarefas[i]);
            }
        }

        listaTarefas = novaLista;
        salvarDados();
        sincronizarEstadoQuadro();

        if (identificadorEdicao == id) {
            limparFormulario();
        }
    }
}


function movimentarTarefa(id) {
    for (var i = 0; i < listaTarefas.length; i++) {
        if (listaTarefas[i].id == id) {
            if (listaTarefas[i].situacao == "A fazer") {
                listaTarefas[i].situacao = "Em andamento";
            } else if (listaTarefas[i].situacao == "Em andamento") {
                listaTarefas[i].situacao = "Concluídas";
            } else {
                listaTarefas[i].situacao = "A fazer";
            }
        }
    }

    salvarDados();
    sincronizarEstadoQuadro();
}

configurarSortable();
sincronizarEstadoQuadro();
