/**
 * 0008_produto_projetos_e_status_projetos.js
 *
 * Reestruturação (passo 1 do plano aprovado):
 *  - nova coleção `produto_projetos` (aba "Produto-Projetos");
 *  - nova coleção `status_projetos` (abas "Status Projetos (ddmmaaaa)",
 *    UM snapshot datado por aba — data_status vem do nome da aba);
 *  - `resumo_os_usts` ganha o campo `produto` (visões 5.1 por OS e
 *    5.2 por Produto da aba "Resumo OS USTs").
 *
 * Idempotente: reexecutar não duplica campos nem coleções. Não toca em
 * users nem apaga registros (a coleção existente só recebe o campo novo).
 */
migrate(
  (app) => {
    const regras = {
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
    }
    const autodates = [
      { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
      { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
    ]
    const existe = (nome) => {
      try {
        return app.findCollectionByNameOrId(nome)
      } catch (_) {
        return null
      }
    }

    // 1. produto_projetos — aba "Produto-Projetos"
    if (!existe('produto_projetos')) {
      app.save(
        new Collection(
          Object.assign(
            {
              name: 'produto_projetos',
              type: 'base',
              fields: [
                { name: 'nome_produto_projeto', type: 'text' },
                { name: 'descricao_escopo', type: 'text' },
                { name: 'status', type: 'text' },
                { name: 'data_demanda', type: 'date' },
                { name: 'data_inicio', type: 'date' },
                { name: 'data_desenvolvimento', type: 'date' },
                { name: 'prazo_alvo', type: 'date' },
                { name: 'data_finalizacao_real', type: 'date' },
                { name: 'pausa', type: 'text' },
                { name: 'motivo_pausa', type: 'text' },
                { name: 'classificacao', type: 'text' },
                { name: 'progresso_pct', type: 'number' },
              ].concat(autodates),
              indexes: [
                'CREATE INDEX idx_produto_projetos_nome ON produto_projetos (nome_produto_projeto)',
              ],
            },
            regras,
          ),
        ),
      )
    }

    // 2. status_projetos — abas "Status Projetos (ddmmaaaa)" (snapshots datados)
    if (!existe('status_projetos')) {
      app.save(
        new Collection(
          Object.assign(
            {
              name: 'status_projetos',
              type: 'base',
              fields: [
                { name: 'nome_projeto', type: 'text' },
                { name: 'status', type: 'text' },
                { name: 'andamento_atual', type: 'text' },
                { name: 'proximos_passos', type: 'text' },
                { name: 'data_status', type: 'date', required: true },
              ].concat(autodates),
              indexes: [
                'CREATE INDEX idx_status_projetos_data ON status_projetos (data_status)',
                'CREATE INDEX idx_status_projetos_nome ON status_projetos (nome_projeto)',
              ],
            },
            regras,
          ),
        ),
      )
    }

    // 3. resumo_os_usts — campo `produto` (visão 5.2, totais por Produto),
    //    alinhado ao campo `produto` que detalhes_os/ordens_servico já têm.
    const resumo = existe('resumo_os_usts')
    if (resumo && !resumo.fields.getByName('produto')) {
      resumo.fields.add(new TextField({ name: 'produto' }))
      app.save(resumo)
    }
  },
  (app) => {
    // rollback: só derruba o que ESTA migração criou; resumo_os_usts fica.
    for (const nome of ['status_projetos', 'produto_projetos']) {
      try {
        app.delete(app.findCollectionByNameOrId(nome))
      } catch (_) {}
    }
  },
)
