import React, { useState, useEffect } from 'react';
import { Funcionario } from '../../types';

interface BancoHorasRegisto {
  id: string;
  funcionario_id: string;
  funcionario_nome: string;
  data: string;
  tipo: 'entrada' | 'saida';
  horas: number;
  minutos: number;
  total_minutos: number;
  observacao: string;
  saldo_minutos: number;
  created_at: string;
}

const API_BASE = 'http://localhost:3001/api';

export default function BancoHorasTab() {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [registos, setRegistos] = useState<BancoHorasRegisto[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [dbConectado, setDbConectado] = useState<boolean | null>(null);
  const [activeSection, setActiveSection] = useState<'movimentacoes' | 'relatorio-geral' | 'relatorio-funcionario'>('movimentacoes');
  
  // Form novo funcionário
  const [novoFuncionarioNome, setNovoFuncionarioNome] = useState('');
  const [novoFuncionarioCargo, setNovoFuncionarioCargo] = useState('');
  
  // Form movimentação
  const [funcionarioSelecionado, setFuncionarioSelecionado] = useState('');
  const [tipoMovimentacao, setTipoMovimentacao] = useState<'entrada' | 'saida'>('entrada');
  const [horas, setHoras] = useState('');
  const [minutos, setMinutos] = useState('');
  const [observacao, setObservacao] = useState('');
  const [dataMovimentacao, setDataMovimentacao] = useState(new Date().toISOString().split('T')[0]);
  
  // Filtros relatório
  const [mesSelecionado, setMesSelecionado] = useState(new Date().getMonth());
  const [anoSelecionado, setAnoSelecionado] = useState(new Date().getFullYear());
  const [funcionarioRelatorio, setFuncionarioRelatorio] = useState('');
  
  // Dados relatório
  const [dadosRelatorio, setDadosRelatorio] = useState<any>(null);

  const meses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const anos = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  useEffect(() => {
    verificarConexao();
  }, []);

  // Verificar se a base de dados está conectada
  const verificarConexao = async () => {
    try {
      const response = await fetch(`${API_BASE}/health`);
      const data = await response.json();
      
      setDbConectado(data.database === 'connected');
      
      if (data.database === 'connected') {
        carregarFuncionarios();
        carregarRegistos();
      } else {
        setErro('⚠️ Base de dados não conectada. Verifique a configuração em Configurações > Base de Dados.');
        setLoading(false);
      }
    } catch (err) {
      console.error('Erro ao verificar conexão:', err);
      setDbConectado(false);
      setErro('⚠️ Não foi possível conectar ao servidor. Verifique se o servidor está em execução (npm run server).');
      setLoading(false);
    }
  };

  const carregarFuncionarios = async () => {
    try {
      setErro(null);
      const response = await fetch(`${API_BASE}/funcionarios`);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.erro || `Erro ${response.status}`);
      }
      
      const data = await response.json();
      setFuncionarios(data);
    } catch (err: any) {
      console.error('Erro ao carregar funcionários:', err);
      setErro(`Erro ao carregar funcionários: ${err.message}`);
    }
  };

  const carregarRegistos = async () => {
    setLoading(true);
    setErro(null);
    
    try {
      const response = await fetch(`${API_BASE}/banco-horas`);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        // Verificar se é erro de tabela não existente
        if (errorData.erro && errorData.erro.includes('relation') && errorData.erro.includes('does not exist')) {
          setErro('⚠️ A tabela de banco de horas não existe. Clique em "Inicializar Tabelas" em Configurações.');
        } else {
          throw new Error(errorData.erro || `Erro ${response.status}`);
        }
        
        setRegistos([]);
        return;
      }
      
      const data = await response.json();
      setRegistos(data);
    } catch (err: any) {
      console.error('Erro ao carregar registos:', err);
      setErro(`Erro ao carregar registos: ${err.message}`);
      setRegistos([]);
    } finally {
      setLoading(false);
    }
  };

  const adicionarFuncionario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoFuncionarioNome.trim()) return;

    try {
      const response = await fetch(`${API_BASE}/funcionarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: novoFuncionarioNome,
          cargo: novoFuncionarioCargo,
        }),
      });

      if (response.ok) {
        alert('✅ Funcionário adicionado com sucesso!');
        setNovoFuncionarioNome('');
        setNovoFuncionarioCargo('');
        carregarFuncionarios();
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert('❌ Erro ao adicionar funcionário: ' + (errorData.erro || 'Erro desconhecido'));
      }
    } catch (err: any) {
      alert('❌ Erro ao adicionar funcionário: ' + err.message);
    }
  };

  const adicionarMovimentacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!funcionarioSelecionado || !horas || !minutos) {
      alert('❌ Preencha todos os campos obrigatórios');
      return;
    }

    const func = funcionarios.find(f => f.id === funcionarioSelecionado);
    if (!func) return;

    try {
      const response = await fetch(`${API_BASE}/banco-horas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          funcionarioId: funcionarioSelecionado,
          funcionarioNome: func.nome,
          data: dataMovimentacao,
          tipo: tipoMovimentacao,
          horas: parseInt(horas),
          minutos: parseInt(minutos),
          observacao,
        }),
      });

      if (response.ok) {
        alert(`✅ ${tipoMovimentacao === 'entrada' ? 'Horas adicionadas' : 'Horas subtraídas'} com sucesso!`);
        setHoras('');
        setMinutos('');
        setObservacao('');
        carregarRegistos();
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert('❌ Erro ao registar movimentação: ' + (errorData.erro || 'Erro desconhecido'));
      }
    } catch (err: any) {
      alert('❌ Erro ao registar movimentação: ' + err.message);
    }
  };

  const apagarRegisto = async (id: string) => {
    if (!confirm('Tem a certeza que deseja apagar este registo?')) return;

    try {
      const response = await fetch(`${API_BASE}/banco-horas/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        alert('✅ Registo apagado com sucesso!');
        carregarRegistos();
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert('❌ Erro ao apagar registo: ' + (errorData.erro || 'Erro desconhecido'));
      }
    } catch (err: any) {
      alert('❌ Erro ao apagar registo: ' + err.message);
    }
  };

  const gerarRelatorioGeral = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/banco-horas/relatorio/geral?mes=${mesSelecionado}&ano=${anoSelecionado}`
      );
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        alert('❌ Erro ao gerar relatório: ' + (errorData.erro || 'Erro desconhecido'));
        return;
      }
      
      const data = await response.json();
      setDadosRelatorio(data);
      setActiveSection('relatorio-geral');
    } catch (err: any) {
      alert('❌ Erro ao gerar relatório: ' + err.message);
    }
  };

  const gerarRelatorioFuncionario = async () => {
    if (!funcionarioRelatorio) {
      alert('❌ Selecione um funcionário');
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE}/banco-horas/relatorio/funcionario/${funcionarioRelatorio}?mes=${mesSelecionado}&ano=${anoSelecionado}`
      );
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        alert('❌ Erro ao gerar relatório: ' + (errorData.erro || 'Erro desconhecido'));
        return;
      }
      
      const data = await response.json();
      setDadosRelatorio(data);
      setActiveSection('relatorio-funcionario');
    } catch (err: any) {
      alert('❌ Erro ao gerar relatório: ' + err.message);
    }
  };

  const imprimirRelatorio = () => {
    window.print();
  };

  const formatarTempo = (minutos: number) => {
    const h = Math.floor(Math.abs(minutos) / 60);
    const m = Math.abs(minutos) % 60;
    const sinal = minutos < 0 ? '-' : '+';
    return `${sinal}${h}h ${m}m`;
  };

  const formatarData = (data: string) => {
    return new Date(data).toLocaleDateString('pt-PT');
  };

  // Render mensagem de erro
  if (erro) {
    return (
      <div style={styles.container}>
        <h2 style={styles.title}>⏱️ Banco de Horas</h2>
        <div style={styles.errorCard}>
          <h3 style={styles.errorTitle}>⚠️ Problema Detectado</h3>
          <p style={styles.errorMessage}>{erro}</p>
          <div style={styles.errorActions}>
            <button onClick={verificarConexao} style={styles.buttonPrimary}>
              🔄 Tentar Novamente
            </button>
            <button 
              onClick={() => window.location.href = '/configuracoes'} 
              style={styles.buttonSecondary}
            >
              ⚙️ Ir para Configurações
            </button>
          </div>
          {dbConectado === false && (
            <div style={styles.errorHelp}>
              <h4>Como resolver:</h4>
              <ol>
                <li>Verifique se o servidor está em execução: <code>npm run server</code></li>
                <li>Verifique a configuração da base de dados em Configurações</li>
                <li>Clique em "Inicializar Tabelas" para criar as tabelas necessárias</li>
                <li>Reinicie o servidor se necessário</li>
              </ol>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Seção de Movimentações
  const renderMovimentacoes = () => (
    <>
      {/* Adicionar Funcionário */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>👤 Adicionar Colaborador</h3>
        <form onSubmit={adicionarFuncionario}>
          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Nome do Colaborador *</label>
              <input
                type="text"
                style={styles.input}
                value={novoFuncionarioNome}
                onChange={(e) => setNovoFuncionarioNome(e.target.value)}
                placeholder="Ex: João Silva"
                required
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Cargo</label>
              <input
                type="text"
                style={styles.input}
                value={novoFuncionarioCargo}
                onChange={(e) => setNovoFuncionarioCargo(e.target.value)}
                placeholder="Ex: Caixa, Gerente"
              />
            </div>
          </div>
          <button type="submit" style={styles.buttonPrimary}>
            ➕ Adicionar Colaborador
          </button>
        </form>
      </div>

      {/* Movimentações */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>⏱️ Registar Movimentação</h3>
        <form onSubmit={adicionarMovimentacao}>
          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Colaborador *</label>
              <select
                style={styles.select}
                value={funcionarioSelecionado}
                onChange={(e) => setFuncionarioSelecionado(e.target.value)}
                required
              >
                <option value="">Selecione</option>
                {funcionarios.map(f => (
                  <option key={f.id} value={f.id}>{f.nome}</option>
                ))}
              </select>
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Data *</label>
              <input
                type="date"
                style={styles.input}
                value={dataMovimentacao}
                onChange={(e) => setDataMovimentacao(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Tipo *</label>
              <select
                style={styles.select}
                value={tipoMovimentacao}
                onChange={(e) => setTipoMovimentacao(e.target.value as 'entrada' | 'saida')}
                required
              >
                <option value="entrada">➕ Adicionar Horas</option>
                <option value="saida">➖ Subtrair Horas</option>
              </select>
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Horas *</label>
              <input
                type="number"
                style={styles.input}
                value={horas}
                onChange={(e) => setHoras(e.target.value)}
                min="0"
                max="23"
                placeholder="0"
                required
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Minutos *</label>
              <input
                type="number"
                style={styles.input}
                value={minutos}
                onChange={(e) => setMinutos(e.target.value)}
                min="0"
                max="59"
                placeholder="0"
                required
              />
            </div>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Observação</label>
            <input
              type="text"
              style={styles.input}
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Ex: Horas extras, falta, etc."
            />
          </div>

          <button type="submit" style={tipoMovimentacao === 'entrada' ? styles.buttonSuccess : styles.buttonWarning}>
            {tipoMovimentacao === 'entrada' ? '➕ Adicionar Horas' : '➖ Subtrair Horas'}
          </button>
        </form>
      </div>

      {/* Histórico de Movimentações */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>📋 Histórico de Movimentações</h3>
        {loading ? (
          <p style={styles.empty}>🔄 A carregar...</p>
        ) : registos.length === 0 ? (
          <p style={styles.empty}>Nenhuma movimentação registada</p>
        ) : (
          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Colaborador</th>
                  <th>Tipo</th>
                  <th>Tempo</th>
                  <th>Observação</th>
                  <th>Saldo</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {registos.map(registo => (
                  <tr key={registo.id}>
                    <td>{formatarData(registo.data)}</td>
                    <td>{registo.funcionario_nome}</td>
                    <td>
                      <span style={{
                        ...styles.badge,
                        backgroundColor: registo.tipo === 'entrada' ? '#d4edda' : '#f8d7da',
                        color: registo.tipo === 'entrada' ? '#155724' : '#721c24',
                      }}>
                        {registo.tipo === 'entrada' ? '➕ Entrada' : '➖ Saída'}
                      </span>
                    </td>
                    <td>{registo.horas}h {registo.minutos}m</td>
                    <td>{registo.observacao || '-'}</td>
                    <td style={{ 
                      color: registo.saldo_minutos >= 0 ? '#27ae60' : '#e74c3c',
                      fontWeight: 600 
                    }}>
                      {formatarTempo(registo.saldo_minutos)}
                    </td>
                    <td>
                      <button
                        onClick={() => apagarRegisto(registo.id)}
                        style={styles.buttonSmallDanger}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );

  // Seção de Relatório Geral
  const renderRelatorioGeral = () => (
    <div style={styles.card}>
      <div style={styles.printHeader}>
        <h2 style={styles.relatorioTitle}>📊 Relatório Geral de Banco de Horas</h2>
        <p style={styles.relatorioSubtitle}>
          {meses[mesSelecionado]} de {anoSelecionado}
        </p>
      </div>

      {dadosRelatorio ? (
        <>
          <div style={styles.resumoBox}>
            <div style={styles.resumoGrid}>
              <div style={styles.resumoItem}>
                <span style={styles.resumoLabel}>Total Colaboradores</span>
                <span style={styles.resumoValue}>{dadosRelatorio.resumo_geral.total_funcionarios}</span>
              </div>
              <div style={styles.resumoItem}>
                <span style={styles.resumoLabel}>Total Entrada</span>
                <span style={{...styles.resumoValue, color: '#27ae60'}}>
                  {formatarTempo(dadosRelatorio.resumo_geral.total_entrada_minutos)}
                </span>
              </div>
              <div style={styles.resumoItem}>
                <span style={styles.resumoLabel}>Total Saída</span>
                <span style={{...styles.resumoValue, color: '#e74c3c'}}>
                  {formatarTempo(dadosRelatorio.resumo_geral.total_saida_minutos)}
                </span>
              </div>
              <div style={styles.resumoItem}>
                <span style={styles.resumoLabel}>Saldo Geral</span>
                <span style={{
                  ...styles.resumoValue, 
                  color: dadosRelatorio.resumo_geral.saldo_geral_minutos >= 0 ? '#27ae60' : '#e74c3c'
                }}>
                  {formatarTempo(dadosRelatorio.resumo_geral.saldo_geral_minutos)}
                </span>
              </div>
            </div>
          </div>

          {dadosRelatorio.funcionarios.map((func: any) => (
            <div key={func.id} style={styles.funcionarioRelatorio}>
              <h4 style={styles.funcionarioNome}>{func.nome}</h4>
              {func.cargo && <p style={styles.funcionarioCargo}>{func.cargo}</p>}
              <div style={styles.funcionarioResumo}>
                <span>Entrada: <strong style={{color: '#27ae60'}}>{formatarTempo(func.total_entrada_minutos)}</strong></span>
                <span>Saída: <strong style={{color: '#e74c3c'}}>{formatarTempo(func.total_saida_minutos)}</strong></span>
                <span>Saldo: <strong style={{color: func.saldo_minutos >= 0 ? '#27ae60' : '#e74c3c'}}>
                  {formatarTempo(func.saldo_minutos)}
                </strong></span>
              </div>
              
              <table style={styles.tableSmall}>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Tipo</th>
                    <th>Tempo</th>
                    <th>Observação</th>
                  </tr>
                </thead>
                <tbody>
                  {func.registos.map((reg: any) => (
                    <tr key={reg.id}>
                      <td>{formatarData(reg.data)}</td>
                      <td>{reg.tipo === 'entrada' ? '➕ Entrada' : '➖ Saída'}</td>
                      <td>{reg.horas}h {reg.minutos}m</td>
                      <td>{reg.observacao || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

          <div style={styles.noPrint}>
            <button onClick={imprimirRelatorio} style={styles.buttonPrimary}>
              🖨️ Imprimir
            </button>
          </div>
        </>
      ) : (
        <p style={styles.empty}>Clique em "Gerar Relatório Geral" para ver os dados</p>
      )}
    </div>
  );

  // Seção de Relatório por Funcionário
  const renderRelatorioFuncionario = () => (
    <div style={styles.card}>
      <div style={styles.printHeader}>
        <h2 style={styles.relatorioTitle}>📄 Relatório de Banco de Horas</h2>
        {dadosRelatorio && (
          <>
            <p style={styles.relatorioSubtitle}>
              {dadosRelatorio.funcionario.nome} - {meses[mesSelecionado]} de {anoSelecionado}
            </p>
            {dadosRelatorio.funcionario.cargo && (
              <p style={styles.relatorioCargo}>{dadosRelatorio.funcionario.cargo}</p>
            )}
          </>
        )}
      </div>

      {dadosRelatorio ? (
        <>
          <div style={styles.resumoBox}>
            <div style={styles.resumoGrid}>
              <div style={styles.resumoItem}>
                <span style={styles.resumoLabel}>Total Entrada</span>
                <span style={{...styles.resumoValue, color: '#27ae60'}}>
                  {dadosRelatorio.resumo.total_entrada_formatado}
                </span>
              </div>
              <div style={styles.resumoItem}>
                <span style={styles.resumoLabel}>Total Saída</span>
                <span style={{...styles.resumoValue, color: '#e74c3c'}}>
                  {dadosRelatorio.resumo.total_saida_formatado}
                </span>
              </div>
              <div style={styles.resumoItem}>
                <span style={styles.resumoLabel}>Saldo</span>
                <span style={{
                  ...styles.resumoValue, 
                  color: dadosRelatorio.resumo.saldo_minutos >= 0 ? '#27ae60' : '#e74c3c'
                }}>
                  {dadosRelatorio.resumo.saldo_formatado}
                </span>
              </div>
            </div>
          </div>

          <table style={styles.table}>
            <thead>
              <tr>
                <th>Data</th>
                <th>Tipo</th>
                <th>Tempo</th>
                <th>Observação</th>
              </tr>
            </thead>
            <tbody>
              {dadosRelatorio.registos.map((reg: any) => (
                <tr key={reg.id}>
                  <td>{formatarData(reg.data)}</td>
                  <td>
                    <span style={{
                      ...styles.badge,
                      backgroundColor: reg.tipo === 'entrada' ? '#d4edda' : '#f8d7da',
                      color: reg.tipo === 'entrada' ? '#155724' : '#721c24',
                    }}>
                      {reg.tipo === 'entrada' ? '➕ Entrada' : '➖ Saída'}
                    </span>
                  </td>
                  <td>{reg.horas}h {reg.minutos}m</td>
                  <td>{reg.observacao || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={styles.noPrint}>
            <button onClick={imprimirRelatorio} style={styles.buttonPrimary}>
              🖨️ Imprimir
            </button>
          </div>
        </>
      ) : (
        <p style={styles.empty}>Clique em "Gerar Relatório" para ver os dados</p>
      )}
    </div>
  );

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>⏱️ Banco de Horas</h2>

      {/* Menu de Secções */}
      <div style={styles.menuTabs}>
        <button
          onClick={() => setActiveSection('movimentacoes')}
          style={activeSection === 'movimentacoes' ? styles.menuTabActive : styles.menuTab}
        >
          📝 Movimentações
        </button>
        <button
          onClick={() => setActiveSection('relatorio-geral')}
          style={activeSection === 'relatorio-geral' ? styles.menuTabActive : styles.menuTab}
        >
          📊 Relatório Geral
        </button>
        <button
          onClick={() => setActiveSection('relatorio-funcionario')}
          style={activeSection === 'relatorio-funcionario' ? styles.menuTabActive : styles.menuTab}
        >
          📄 Relatório por Colaborador
        </button>
      </div>

      {/* Filtros para relatórios */}
      {activeSection !== 'movimentacoes' && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>📅 Selecionar Período</h3>
          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Mês</label>
              <select
                style={styles.select}
                value={mesSelecionado}
                onChange={(e) => setMesSelecionado(parseInt(e.target.value))}
              >
                {meses.map((m, i) => (
                  <option key={i} value={i}>{m}</option>
                ))}
              </select>
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Ano</label>
              <select
                style={styles.select}
                value={anoSelecionado}
                onChange={(e) => setAnoSelecionado(parseInt(e.target.value))}
              >
                {anos.map(a => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            {activeSection === 'relatorio-funcionario' && (
              <div style={styles.formGroup}>
                <label style={styles.label}>Colaborador</label>
                <select
                  style={styles.select}
                  value={funcionarioRelatorio}
                  onChange={(e) => setFuncionarioRelatorio(e.target.value)}
                >
                  <option value="">Selecione</option>
                  {funcionarios.map(f => (
                    <option key={f.id} value={f.id}>{f.nome}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {activeSection === 'relatorio-geral' && (
            <button onClick={gerarRelatorioGeral} style={styles.buttonPrimary}>
              📊 Gerar Relatório Geral
            </button>
          )}
          {activeSection === 'relatorio-funcionario' && (
            <button onClick={gerarRelatorioFuncionario} style={styles.buttonPrimary}>
              📄 Gerar Relatório
            </button>
          )}
        </div>
      )}

      {/* Conteúdo da secção ativa */}
      {activeSection === 'movimentacoes' && renderMovimentacoes()}
      {activeSection === 'relatorio-geral' && renderRelatorioGeral()}
      {activeSection === 'relatorio-funcionario' && renderRelatorioFuncionario()}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    animation: 'fadeIn 0.3s ease-out',
  },
  title: {
    color: 'white',
    marginBottom: '20px',
  },
  errorCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '30px',
    boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
  },
  errorTitle: {
    color: '#e74c3c',
    marginTop: 0,
    marginBottom: '15px',
  },
  errorMessage: {
    color: '#666',
    fontSize: '16px',
    marginBottom: '20px',
    lineHeight: 1.5,
  },
  errorActions: {
    display: 'flex',
    gap: '15px',
    marginBottom: '25px',
  },
  errorHelp: {
    background: '#f8f9fa',
    padding: '20px',
    borderRadius: '8px',
    borderLeft: '4px solid #f39c12',
  },
  menuTabs: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    flexWrap: 'wrap',
  },
  menuTab: {
    padding: '12px 20px',
    border: 'none',
    background: 'rgba(255,255,255,0.2)',
    color: 'white',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 500,
  },
  menuTabActive: {
    padding: '12px 20px',
    border: 'none',
    background: 'white',
    color: '#333',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  card: {
    background: 'white',
    borderRadius: '12px',
    padding: '25px',
    marginBottom: '20px',
    boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
  },
  cardTitle: {
    marginTop: 0,
    marginBottom: '20px',
    color: '#333',
  },
  formRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '15px',
    marginBottom: '15px',
  },
  formGroup: {
    marginBottom: '15px',
  },
  label: {
    display: 'block',
    marginBottom: '5px',
    fontWeight: 600,
    color: '#333',
    fontSize: '14px',
  },
  input: {
    width: '100%',
    padding: '10px',
    border: '2px solid #e0e0e0',
    borderRadius: '6px',
    fontSize: '14px',
  },
  select: {
    width: '100%',
    padding: '10px',
    border: '2px solid #e0e0e0',
    borderRadius: '6px',
    fontSize: '14px',
    backgroundColor: 'white',
  },
  buttonPrimary: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  buttonSecondary: {
    background: '#ecf0f1',
    color: '#333',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  buttonSuccess: {
    background: '#27ae60',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  buttonWarning: {
    background: '#f39c12',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  buttonSmallDanger: {
    background: '#e74c3c',
    color: 'white',
    border: 'none',
    padding: '5px 10px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  tableContainer: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  tableSmall: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
  },
  badge: {
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 600,
  },
  empty: {
    textAlign: 'center',
    color: '#999',
    padding: '40px',
  },
  printHeader: {
    textAlign: 'center',
    marginBottom: '30px',
    paddingBottom: '20px',
    borderBottom: '2px solid #e0e0e0',
  },
  relatorioTitle: {
    color: '#667eea',
    fontSize: '24px',
    marginBottom: '5px',
  },
  relatorioSubtitle: {
    color: '#666',
    fontSize: '16px',
  },
  relatorioCargo: {
    color: '#999',
    fontSize: '14px',
    marginTop: '5px',
  },
  resumoBox: {
    background: '#f8f9fa',
    padding: '20px',
    borderRadius: '10px',
    marginBottom: '25px',
  },
  resumoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '15px',
  },
  resumoItem: {
    textAlign: 'center',
  },
  resumoLabel: {
    display: 'block',
    fontSize: '13px',
    color: '#666',
    marginBottom: '5px',
  },
  resumoValue: {
    display: 'block',
    fontSize: '20px',
    fontWeight: 700,
  },
  funcionarioRelatorio: {
    marginBottom: '30px',
    padding: '20px',
    background: '#f8f9fa',
    borderRadius: '10px',
  },
  funcionarioNome: {
    margin: '0 0 5px 0',
    color: '#333',
  },
  funcionarioCargo: {
    margin: '0 0 10px 0',
    color: '#666',
    fontSize: '14px',
  },
  funcionarioResumo: {
    display: 'flex',
    gap: '20px',
    marginBottom: '15px',
    fontSize: '14px',
  },
  noPrint: {
    marginTop: '20px',
    textAlign: 'center',
  },
};
