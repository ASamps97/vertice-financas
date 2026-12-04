import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Home,
  ArrowLeftRight,
  Landmark,
  CreditCard,
  Layers,
  Repeat,
  Upload,
  CheckCircle2,
  PieChart as PieChartIcon,
  Users,
  TrendingUp,
  Briefcase,
  Shield,
  Target,
  FileBarChart2,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Sun,
  Moon,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Calendar,
  Filter,
  Clock,
  Info,
  Building2,
  PiggyBank,
  Scale,
  Plus,
  Sparkles,
  Lock,
  Settings,
  Database,
  Tag,
  Edit3,
  Trash2,
  Download,
  RotateCcw,
  AlertTriangle,
  Check,
  Archive,
  UserPlus,
  FolderTree,
  Search,
  Copy,
  Eye,
  ArrowUpDown,
  FileSpreadsheet,
  Paperclip,
  FileText,
  Image as ImageIcon,
  Palette,
  Printer,
  Zap,
  History,
  ShieldCheck,
  Play,
  Pause,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  ComposedChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';

// ============================================================================
// 1. UTILITÁRIOS DE FORMATAÇÃO, PARSE MONETÁRIO E VALIDAÇÃO
// ============================================================================

/**
 * Converte um valor inteiro em centavos para string monetária no padrão brasileiro.
 * Exemplo: 123456 -> "R$ 1.234,56"
 */
const formatBRL = (cents) => {
  const value = (Number(cents) || 0) / 100;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

/**
 * Formata valores compactos para eixos de gráficos.
 */
const formatCompactBRL = (cents) => {
  const value = (Number(cents) || 0) / 100;
  if (Math.abs(value) >= 1000) {
    return `R$ ${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
  }
  return `R$ ${value.toFixed(0)}`;
};

/**
 * Formata data ISO (YYYY-MM-DD) para padrão brasileiro (DD/MM/AAAA).
 */
const formatDateBR = (isoDate) => {
  if (!isoDate || typeof isoDate !== 'string' || !isoDate.includes('-')) return '-';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
};

/**
 * Formata percentual no padrão brasileiro.
 */
const formatPercent = (value) => {
  return `${(Number(value) || 0).toFixed(1).replace('.', ',')}%`;
};

/**
 * Converte texto digitado pelo usuário (ex: "1.250,50", "1250.50", "-50,00") em centavos inteiros.
 * Retorna null se inválido.
 */
const parseBRLInputToCents = (rawValue) => {
  if (rawValue === '' || rawValue === null || rawValue === undefined) return null;
  let cleaned = String(rawValue).trim().replace(/[R$\s]/g, '');
  if (!cleaned) return null;

  // Se houver vírgula, assume formato brasileiro (ponto como milhar, vírgula como decimal)
  if (cleaned.includes(',')) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  }
  const num = Number(cleaned);
  if (Number.isNaN(num) || !Number.isFinite(num)) return null;
  return Math.round(num * 100);
};

/**
 * Converte centavos inteiros para string editável em inputs ("1250,50").
 */
const formatCentsToInput = (cents) => {
  const value = (Number(cents) || 0) / 100;
  return value.toFixed(2).replace('.', ',');
};

/**
 * Gera identificador único legível por entidade.
 */
const generateId = (prefix) => {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
};

/**
 * Retorna data atual no formato ISO (YYYY-MM-DD).
 */
const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Soma (ou subtrai) dias a uma data ISO (YYYY-MM-DD).
 */
const addDaysISO = (isoDate, days) => {
  const [y, m, d] = (isoDate || getTodayISO()).split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
};

/**
 * Avança uma data ISO de acordo com a frequência de recorrência.
 */
const advanceDateByFrequency = (isoDate, frequency) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  switch (frequency) {
    case 'weekly':
      return addDaysISO(isoDate, 7);
    case 'biweekly':
      return addDaysISO(isoDate, 15);
    case 'bimonthly':
      return buildClampedISODate(addMonthsToYYYYMM(`${y}-${String(m).padStart(2, '0')}`, 2), d);
    case 'quarterly':
      return buildClampedISODate(addMonthsToYYYYMM(`${y}-${String(m).padStart(2, '0')}`, 3), d);
    case 'semiannual':
      return buildClampedISODate(addMonthsToYYYYMM(`${y}-${String(m).padStart(2, '0')}`, 6), d);
    case 'annual':
      return buildClampedISODate(addMonthsToYYYYMM(`${y}-${String(m).padStart(2, '0')}`, 12), d);
    case 'monthly':
    default:
      return buildClampedISODate(addMonthsToYYYYMM(`${y}-${String(m).padStart(2, '0')}`, 1), d);
  }
};

/**
 * Gera todas as ocorrências (datas ISO) de uma recorrência dentro de [rangeStartISO, rangeEndISO].
 */
const generateRecurrenceOccurrences = (rec, rangeStartISO, rangeEndISO) => {
  if (!rec || !rec.active || !rec.startDate) return [];
  const occurrences = [];
  let cursor = rec.startDate;
  const maxEnd = rec.endDate && rec.endDate < rangeEndISO ? rec.endDate : rangeEndISO;
  let guard = 0;

  while (cursor <= maxEnd && guard < 400) {
    if (cursor >= rangeStartISO) {
      occurrences.push(cursor);
    }
    const next = advanceDateByFrequency(cursor, rec.frequency);
    if (next <= cursor) break;
    cursor = next;
    guard += 1;
  }
  return occurrences;
};

const MONTH_NAMES_SHORT = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

/**
 * Soma (ou subtrai) meses a uma competência YYYY-MM.
 */
const addMonthsToYYYYMM = (yyyyMm, offset) => {
  if (!yyyyMm || !yyyyMm.includes('-')) return getTodayISO().slice(0, 7);
  const [y, m] = yyyyMm.split('-').map(Number);
  const date = new Date(y, m - 1 + offset, 1);
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
};

/**
 * Formata YYYY-MM para "Dez/2026".
 */
const formatMonthYearBR = (yyyyMm) => {
  if (!yyyyMm || !yyyyMm.includes('-')) return '-';
  const [y, m] = yyyyMm.split('-').map(Number);
  return `${MONTH_NAMES_SHORT[(m - 1) % 12]}/${y}`;
};

/**
 * Monta uma data ISO válida respeitando o último dia do mês (ex: dia 31 em fevereiro -> 28/29).
 */
const buildClampedISODate = (yyyyMm, day) => {
  const [y, m] = yyyyMm.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const safeDay = Math.min(Math.max(1, Number(day) || 1), lastDay);
  return `${y}-${String(m).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
};

/**
 * Calcula em qual fatura (mês de vencimento YYYY-MM) uma compra cai,
 * respeitando exatamente o dia de fechamento e o dia de vencimento do cartão.
 */
const computeCardInvoiceCycle = (purchaseDateISO, closingDay, dueDay) => {
  const safeDate = purchaseDateISO || getTodayISO();
  const [y, m, d] = safeDate.split('-').map(Number);
  const baseYm = `${y}-${String(m).padStart(2, '0')}`;

  // Se a compra ocorreu no dia do fechamento ou depois, entra no ciclo do mês seguinte
  const closingMonth = d >= closingDay ? addMonthsToYYYYMM(baseYm, 1) : baseYm;
  // Se o dia de vencimento é menor que o dia de fechamento, vence no mês seguinte ao fechamento
  const invoiceMonth = dueDay < closingDay ? addMonthsToYYYYMM(closingMonth, 1) : closingMonth;

  return {
    closingMonth,
    invoiceMonth,
    closingDate: buildClampedISODate(closingMonth, closingDay),
    dueDate: buildClampedISODate(invoiceMonth, dueDay),
  };
};

/**
 * Divide um valor inteiro em centavos em N parcelas sem perder nenhum centavo.
 * Eventual diferença de arredondamento (1 ou mais centavos) é somada na 1ª parcela.
 */
const splitCentsIntoInstallments = (totalCents, count) => {
  const n = Math.max(1, Number(count) || 1);
  const base = Math.floor(totalCents / n);
  const remainder = totalCents - base * n;
  return Array.from({ length: n }, (_, idx) => (idx === 0 ? base + remainder : base));
};

/**
 * Normaliza datas vindas de extratos CSV ou OFX para ISO (YYYY-MM-DD).
 * Aceita: DD/MM/AAAA, DD-MM-AAAA, YYYY-MM-DD, YYYY/MM/DD e YYYYMMDD (OFX).
 */
const normalizeImportedDate = (raw) => {
  if (!raw) return null;
  const str = String(raw).trim();

  // Formato OFX: YYYYMMDD ou YYYYMMDDHHMMSS[-3:BRT]
  const ofxMatch = str.match(/^(\d{4})(\d{2})(\d{2})/);
  if (ofxMatch) {
    return `${ofxMatch[1]}-${ofxMatch[2]}-${ofxMatch[3]}`;
  }

  // Formato brasileiro: DD/MM/AAAA ou DD-MM-AAAA
  const brMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (brMatch) {
    const day = brMatch[1].padStart(2, '0');
    const month = brMatch[2].padStart(2, '0');
    const year = brMatch[3].length === 2 ? `20${brMatch[3]}` : brMatch[3];
    return `${year}-${month}-${day}`;
  }

  // Formato ISO: YYYY-MM-DD ou YYYY/MM/DD
  const isoMatch = str.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }

  return null;
};

/**
 * Faz o parse de texto CSV respeitando aspas e detectando delimitador (';', ',' ou '\t').
 */
const parseCSVText = (text) => {
  const clean = String(text || '').replace(/^\uFEFF/, '').trim();
  if (!clean) return { headers: [], rows: [], delimiter: ';' };

  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [], delimiter: ';' };

  const firstLine = lines[0];
  const semiCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const delimiter = tabCount > semiCount && tabCount > commaCount ? '\t' : semiCount >= commaCount ? ';' : ',';

  const splitLine = (line) => {
    const cells = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const parsedLines = lines.map(splitLine);
  const headers = parsedLines[0].map((h, idx) => h || `Coluna ${idx + 1}`);
  const rows = parsedLines.slice(1).filter((r) => r.some((cell) => cell !== ''));
  return { headers, rows, delimiter };
};

/**
 * Faz o parse de extratos bancários no formato OFX (SGML/XML padrão bancos brasileiros).
 * Extrai transações (<STMTTRN>) e, quando presente, o saldo final do extrato (<LEDGERBAL>).
 */
const parseOFXText = (text) => {
  const raw = String(text || '');
  const getTag = (block, tag) => {
    const regex = new RegExp(`<${tag}>([^<\\r\\n]+)`, 'i');
    const match = block.match(regex);
    return match ? match[1].trim() : '';
  };

  const trnBlocks = raw.match(/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>|$)/gi) || [];
  const items = trnBlocks
    .map((block) => {
      const dtPosted = getTag(block, 'DTPOSTED');
      const trnAmt = getTag(block, 'TRNAMT');
      const memo = getTag(block, 'MEMO');
      const name = getTag(block, 'NAME');
      const fitId = getTag(block, 'FITID');

      const date = normalizeImportedDate(dtPosted);
      const amountCents = parseBRLInputToCents(trnAmt);
      const description = (memo || name || 'Movimentação OFX').replace(/\s+/g, ' ').trim();

      if (!date || amountCents === null || amountCents === 0) return null;
      return { date, description, signedCents: amountCents, externalId: fitId || null };
    })
    .filter(Boolean);

  // Tenta extrair o saldo do extrato (<LEDGERBAL><BALAMT>)
  let statementBalanceCents = null;
  let statementBalanceDate = null;
  const ledgerMatch = raw.match(/<LEDGERBAL>[\s\S]*?(?=<\/LEDGERBAL>|<AVAILBAL>|$)/i);
  if (ledgerMatch) {
    const balAmt = getTag(ledgerMatch[0], 'BALAMT');
    const dtAsOf = getTag(ledgerMatch[0], 'DTASOF');
    const parsedBal = parseBRLInputToCents(balAmt);
    if (parsedBal !== null) statementBalanceCents = parsedBal;
    if (dtAsOf) statementBalanceDate = normalizeImportedDate(dtAsOf);
  }

  return { items, statementBalanceCents, statementBalanceDate };
};

/**
 * Sugere categoria automaticamente a partir da descrição do extrato bancário.
 */
const suggestCategoryFromDescription = (description, type, categories) => {
  const desc = String(description || '').toLowerCase();
  const candidates = (categories || []).filter((c) => c.type === type);
  if (candidates.length === 0) return null;

  const rules =
    type === 'income'
      ? [
          { keywords: ['salario', 'salário', 'folha', 'pagamento empresa', 'remuneracao'], match: ['salário', 'salario'] },
          { keywords: ['freela', 'consultoria', 'pix recebido', 'projeto', 'honorario'], match: ['renda extra', 'extra'] },
        ]
      : [
          { keywords: ['mercado', 'supermercado', 'carrefour', 'pao de acucar', 'assai', 'ifood', 'rappi', 'restaurante', 'padaria', 'cafe', 'lanchonete'], match: ['alimentação', 'alimentacao'] },
          { keywords: ['uber', '99app', '99pop', 'posto', 'combustivel', 'shell', 'ipiranga', 'estacionamento', 'pedagio', 'sem parar'], match: ['transporte'] },
          { keywords: ['aluguel', 'condominio', 'energia', 'enel', 'cpfl', 'sabesp', 'agua', 'vivo', 'claro', 'tim', 'internet', 'fibra'], match: ['moradia'] },
          { keywords: ['farmacia', 'drogaria', 'drogasil', 'raia', 'unimed', 'amil', 'sulamerica', 'laboratorio', 'fleury', 'consulta', 'clinica'], match: ['saúde', 'saude'] },
          { keywords: ['netflix', 'spotify', 'cinema', 'ingresso', 'prime video', 'disney', 'viagem', 'hotel', 'airbnb'], match: ['lazer'] },
          { keywords: ['amazon', 'mercado livre', 'magalu', 'shopee', 'renner', 'zara', 'kalunga', 'leroy'], match: ['compras'] },
        ];

  for (const rule of rules) {
    if (rule.keywords.some((kw) => desc.includes(kw))) {
      const found = candidates.find((c) =>
        rule.match.some((m) => c.name.toLowerCase().includes(m))
      );
      if (found) return found;
    }
  }
  return candidates[0];
};

// ============================================================================
// 2. CONSTANTES DE DOMÍNIO E NAVEGAÇÃO
// ============================================================================

const ACCOUNT_TYPES = [
  { value: 'checking', label: 'Conta Corrente' },
  { value: 'savings', label: 'Conta Poupança' },
  { value: 'payment', label: 'Conta de Pagamento' },
  { value: 'digital_wallet', label: 'Carteira Digital' },
  { value: 'cash', label: 'Dinheiro em Espécie' },
  { value: 'other', label: 'Outros' },
];

const PARTICIPANT_ROLES = [
  { value: 'owner', label: 'Titular' },
  { value: 'partner', label: 'Cônjuge / Parceiro(a)' },
  { value: 'family', label: 'Familiar' },
  { value: 'friend', label: 'Amigo(a)' },
  { value: 'other', label: 'Outro' },
];

/**
 * Tipos de movimentação conforme regras de integridade financeira.
 * - economicImpact: se entra como receita/despesa no Resultado Econômico.
 * - cashDirection: impacto no saldo da conta bancária quando liquidado.
 */
const TRANSACTION_TYPES = [
  { value: 'expense', label: 'Despesa', short: 'Despesa', color: 'text-rose-600', bg: 'bg-rose-500/10' },
  { value: 'income', label: 'Receita', short: 'Receita', color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
  { value: 'transfer', label: 'Transferência entre Contas', short: 'Transferência', color: 'text-sky-600', bg: 'bg-sky-500/10' },
  { value: 'investment', label: 'Aporte em Investimento', short: 'Aporte', color: 'text-indigo-600', bg: 'bg-indigo-500/10' },
  { value: 'redemption', label: 'Resgate de Investimento', short: 'Resgate', color: 'text-teal-600', bg: 'bg-teal-500/10' },
  { value: 'invoice_payment', label: 'Pagamento de Fatura', short: 'Pag. Fatura', color: 'text-amber-600', bg: 'bg-amber-500/10' },
  { value: 'refund', label: 'Reembolso Recebido', short: 'Reembolso', color: 'text-cyan-600', bg: 'bg-cyan-500/10' },
  { value: 'settlement_out', label: 'Acerto Compartilhado (Pago)', short: 'Acerto Pago', color: 'text-cyan-600', bg: 'bg-cyan-500/10' },
  { value: 'chargeback', label: 'Estorno', short: 'Estorno', color: 'text-violet-600', bg: 'bg-violet-500/10' },
  { value: 'adjustment', label: 'Ajuste Patrimonial', short: 'Ajuste', color: 'text-slate-600', bg: 'bg-slate-500/10' },
];

const PAYMENT_METHODS = [
  { value: 'pix', label: 'PIX' },
  { value: 'debit', label: 'Débito' },
  { value: 'credit_card', label: 'Cartão de Crédito' },
  { value: 'boleto', label: 'Boleto' },
  { value: 'ted_doc', label: 'TED / Transferência' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'auto_debit', label: 'Débito Automático' },
];

const TRANSACTION_STATUSES = [
  { value: 'liquidado', label: 'Liquidado' },
  { value: 'pendente', label: 'Pendente' },
  { value: 'agendado', label: 'Agendado' },
];

const RECURRENCE_FREQUENCIES = [
  { value: 'weekly', label: 'Semanal', monthlyFactor: 4.33 },
  { value: 'biweekly', label: 'Quinzenal', monthlyFactor: 2 },
  { value: 'monthly', label: 'Mensal', monthlyFactor: 1 },
  { value: 'bimonthly', label: 'Bimestral', monthlyFactor: 0.5 },
  { value: 'quarterly', label: 'Trimestral', monthlyFactor: 1 / 3 },
  { value: 'semiannual', label: 'Semestral', monthlyFactor: 1 / 6 },
  { value: 'annual', label: 'Anual', monthlyFactor: 1 / 12 },
];

const INVESTMENT_CLASSES = [
  { value: 'tesouro', label: 'Tesouro Direto', color: '#059669' },
  { value: 'cdb', label: 'CDB', color: '#2563eb' },
  { value: 'lci', label: 'LCI', color: '#0891b2' },
  { value: 'lca', label: 'LCA', color: '#0d9488' },
  { value: 'fundos', label: 'Fundos', color: '#7c3aed' },
  { value: 'acoes', label: 'Ações', color: '#4f46e5' },
  { value: 'etfs', label: 'ETFs', color: '#d97706' },
  { value: 'fiis', label: 'FIIs', color: '#e11d48' },
  { value: 'previdencia', label: 'Previdência', color: '#334155' },
  { value: 'outros', label: 'Outros Ativos', color: '#64748b' },
];

const INVESTMENT_INDEXERS = [
  { value: 'CDI', label: 'CDI' },
  { value: 'SELIC', label: 'Selic' },
  { value: 'IPCA+', label: 'IPCA+' },
  { value: 'PRE', label: 'Prefixado' },
  { value: 'VARIAVEL', label: 'Renda Variável' },
  { value: 'OUTRO', label: 'Outro' },
];

const INVESTMENT_LIQUIDITY = [
  { value: 'D+0', label: 'Diária (D+0)' },
  { value: 'D+1', label: 'D+1' },
  { value: 'D+2', label: 'D+2' },
  { value: 'D+30', label: 'D+30' },
  { value: 'VENCIMENTO', label: 'No Vencimento' },
];

const OTHER_ASSET_CATEGORIES = [
  { value: 'real_estate', label: 'Imóvel' },
  { value: 'vehicle', label: 'Veículo' },
  { value: 'fgts_pension', label: 'FGTS / Direitos' },
  { value: 'business', label: 'Participação Societária' },
  { value: 'other', label: 'Outros Bens' },
];

const OTHER_LIABILITY_CATEGORIES = [
  { value: 'loan', label: 'Empréstimo' },
  { value: 'financing', label: 'Financiamento' },
  { value: 'tax_obligation', label: 'Obrigação Fiscal / Tributária' },
  { value: 'other', label: 'Outras Obrigações' },
];

const GOAL_TYPES = [
  { value: 'emergency', label: 'Reserva de Emergência', color: '#059669' },
  { value: 'travel', label: 'Viagens', color: '#0891b2' },
  { value: 'purchase', label: 'Compras', color: '#7c3aed' },
  { value: 'education', label: 'Educação', color: '#2563eb' },
  { value: 'real_estate', label: 'Imóveis', color: '#334155' },
  { value: 'independence', label: 'Independência Financeira', color: '#4f46e5' },
  { value: 'net_worth', label: 'Patrimônio-Alvo', color: '#d97706' },
];

const GOAL_PRIORITIES = [
  { value: 'high', label: 'Alta', cls: 'bg-rose-500/10 text-rose-600' },
  { value: 'medium', label: 'Média', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  { value: 'low', label: 'Baixa', cls: 'bg-slate-500/15 text-slate-500' },
];

const GOAL_STATUSES = [
  { value: 'in_progress', label: 'Em Andamento' },
  { value: 'completed', label: 'Concluída' },
  { value: 'paused', label: 'Pausada' },
];

const COLOR_SWATCHES = [
  '#334155', // Slate
  '#059669', // Emerald
  '#4f46e5', // Indigo
  '#d97706', // Amber
  '#0891b2', // Cyan
  '#7c3aed', // Violet
  '#e11d48', // Rose
  '#2563eb', // Blue
  '#64748b', // Gray
];

const DEMO_PERIODS = [
  { key: '2026-12', label: 'Dezembro 2026', short: 'Dez/26' },
  { key: '2026-11', label: 'Novembro 2026', short: 'Nov/26' },
  { key: '2026-10', label: 'Outubro 2026', short: 'Out/26' },
  { key: '2026-09', label: 'Setembro 2026', short: 'Set/26' },
  { key: '2026-08', label: 'Agosto 2026', short: 'Ago/26' },
  { key: '2026-07', label: 'Julho 2026', short: 'Jul/26' },
];

const NAVIGATION_GROUPS = [
  {
    label: 'Visão Geral',
    items: [
      { id: 'home', label: 'Início', icon: Home, stage: 2, ready: true },
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, stage: 1, ready: true },
    ],
  },
  {
    label: 'Operacional',
    items: [
      { id: 'transactions', label: 'Lançamentos', icon: ArrowLeftRight, stage: 3, ready: true },
      { id: 'accounts', label: 'Contas Bancárias', icon: Landmark, stage: 2, ready: true },
      { id: 'cards', label: 'Cartões de Crédito', icon: CreditCard, stage: 4, ready: true },
      { id: 'installments', label: 'Parcelamentos', icon: Layers, stage: 4, ready: true },
      { id: 'recurrences', label: 'Recorrências', icon: Repeat, stage: 6, ready: true },
      { id: 'shared', label: 'Compartilhado', icon: Users, stage: 5, ready: true },
    ],
  },
  {
    label: 'Planejamento & Patrimônio',
    items: [
      { id: 'budget', label: 'Orçamento', icon: PieChartIcon, stage: 6, ready: true },
      { id: 'cashflow', label: 'Fluxo de Caixa', icon: TrendingUp, stage: 6, ready: true },
      { id: 'investments', label: 'Investimentos', icon: Briefcase, stage: 7, ready: true },
      { id: 'networth', label: 'Patrimônio', icon: Shield, stage: 7, ready: true },
      { id: 'goals', label: 'Metas Financeiras', icon: Target, stage: 7, ready: true },
    ],
  },
  {
    label: 'Análise & Sistema',
    items: [
      { id: 'reports', label: 'Relatórios', icon: FileBarChart2, stage: 8, ready: true },
      { id: 'simulators', label: 'Simuladores', icon: Calculator, stage: 8, ready: true },
      { id: 'import', label: 'Importar Extratos', icon: Upload, stage: 9, ready: true },
      { id: 'reconciliation', label: 'Conciliação', icon: CheckCircle2, stage: 9, ready: true },
      { id: 'settings', label: 'Cadastros & Base', icon: Settings, stage: 2, ready: true },
    ],
  },
];

// ============================================================================
// 3. BANCO DE DADOS RELACIONAL & CAMADA DE PERSISTÊNCIA (REPOSITORY PATTERN)
// ============================================================================

const STORAGE_KEY = 'vertice_financas_db_v2';
const DB_VERSION = 2;

/**
 * Categorias padrão reutilizáveis tanto na base demo quanto na base limpa.
 */
const createDefaultCategories = () => [
  {
    id: 'cat_salary',
    name: 'Salário',
    type: 'income',
    color: '#059669',
    essentialDefault: true,
    status: 'active',
    subcategories: [
      { id: 'sub_sal_fixo', name: 'Salário Fixo', color: '#059669' },
      { id: 'sub_sal_bonus', name: 'Bônus / PLR', color: '#0891b2' },
    ],
  },
  {
    id: 'cat_extra',
    name: 'Renda Extra',
    type: 'income',
    color: '#0891b2',
    essentialDefault: false,
    status: 'active',
    subcategories: [{ id: 'sub_ext_freela', name: 'Consultoria / Projetos', color: '#0891b2' }],
  },
  {
    id: 'cat_housing',
    name: 'Moradia',
    type: 'expense',
    color: '#334155',
    essentialDefault: true,
    status: 'active',
    subcategories: [
      { id: 'sub_hou_rent', name: 'Aluguel e Condomínio', color: '#334155' },
      { id: 'sub_hou_util', name: 'Energia, Água e Internet', color: '#64748b' },
    ],
  },
  {
    id: 'cat_food',
    name: 'Alimentação',
    type: 'expense',
    color: '#059669',
    essentialDefault: true,
    status: 'active',
    subcategories: [
      { id: 'sub_foo_market', name: 'Supermercado', color: '#059669' },
      { id: 'sub_foo_out', name: 'Restaurantes e Cafés', color: '#d97706' },
      { id: 'sub_foo_delivery', name: 'Delivery', color: '#e11d48' },
    ],
  },
  {
    id: 'cat_transport',
    name: 'Transporte',
    type: 'expense',
    color: '#4f46e5',
    essentialDefault: true,
    status: 'active',
    subcategories: [
      { id: 'sub_tra_fuel', name: 'Combustível', color: '#4f46e5' },
      { id: 'sub_tra_uber', name: 'Uber', color: '#334155' },
      { id: 'sub_tra_maint', name: 'Manutenção', color: '#64748b' },
    ],
  },
  {
    id: 'cat_health',
    name: 'Saúde',
    type: 'expense',
    color: '#0891b2',
    essentialDefault: true,
    status: 'active',
    subcategories: [
      { id: 'sub_hea_plan', name: 'Plano de Saúde', color: '#0891b2' },
      { id: 'sub_hea_consultas', name: 'Consultas', color: '#2563eb' },
      { id: 'sub_hea_farmacia', name: 'Farmácia', color: '#059669' },
      { id: 'sub_hea_pharma', name: 'Exames', color: '#7c3aed' },
    ],
  },
  {
    id: 'cat_leisure',
    name: 'Lazer',
    type: 'expense',
    color: '#d97706',
    essentialDefault: false,
    status: 'active',
    subcategories: [
      { id: 'sub_lei_trips', name: 'Viagens', color: '#d97706' },
      { id: 'sub_lei_stream', name: 'Cinema e Streaming', color: '#7c3aed' },
    ],
  },
  {
    id: 'cat_tech',
    name: 'Compras',
    type: 'expense',
    color: '#7c3aed',
    essentialDefault: false,
    status: 'active',
    subcategories: [
      { id: 'sub_tec_equip', name: 'Equipamentos', color: '#7c3aed' },
      { id: 'sub_com_utensilios', name: 'Utensílios Domésticos', color: '#2563eb' },
      { id: 'sub_com_roupas', name: 'Roupas', color: '#e11d48' },
    ],
  },
];

/**
 * Cria a base de demonstração completa, coerente com todas as regras financeiras.
 */
const createDemoDatabase = () => {
  const now = new Date().toISOString();

  // Gera automaticamente as parcelas 3/10 até 10/10 do Notebook Pro (Personalité Black)
  const notebookFutureInstallments = Array.from({ length: 8 }, (_, idx) => {
    const number = idx + 3;
    const invoiceMonth = addMonthsToYYYYMM('2026-12', idx + 1); // Jan/27 .. Ago/27
    return {
      id: `tx_105_p${number}`,
      period: invoiceMonth,
      invoiceMonth,
      date: '2026-11-04',
      dueDate: buildClampedISODate(invoiceMonth, 15),
      settlementDate: null,
      description: `Notebook Pro (Parcela ${number}/10)`,
      type: 'expense',
      categoryId: 'cat_tech',
      categoryName: 'Compras',
      subcategoryId: 'sub_tec_equip',
      subcategoryName: 'Equipamentos',
      accountId: null,
      cardId: 'crd_itau',
      accountOrCard: 'Personalité Black',
      paymentMethod: 'credit_card',
      scope: 'individual',
      essential: false,
      totalCents: 45000,
      userShareCents: 45000,
      installmentType: 'installment',
      installmentsCount: 10,
      installmentNumber: number,
      installmentPlanId: 'inst_notebook_demo',
      status: 'agendado',
      origin: 'manual',
    };
  });

  return {
    meta: {
      version: DB_VERSION,
      categoriesMigratedV3: true,
      installmentsMigratedV4: true,
      sharedMigratedV5: true,
      budgetCashflowMigratedV6: true,
      investmentsNetWorthMigratedV7: true,
      importReconciliationMigratedV9: true,
      auditMigratedV10: true,
      isDemo: true,
      currency: 'BRL',
      lastBackupAt: null,
      createdAt: now,
      updatedAt: now,
    },
    auditLogs: [
      {
        id: 'aud_init_demo',
        timestamp: now,
        module: 'Sistema',
        action: 'Inicialização',
        details: 'Base de demonstração inicializada com todas as regras de integridade.',
      },
    ],
    participants: [
      {
        id: 'prt_owner',
        name: 'Você (Titular)',
        role: 'owner',
        email: 'titular@vertice.local',
        defaultSharePct: 50,
        isOwner: true,
        color: '#334155',
        status: 'active',
      },
      {
        id: 'prt_ana',
        name: 'Ana Silva',
        role: 'partner',
        email: 'ana@vertice.local',
        defaultSharePct: 50,
        isOwner: false,
        color: '#4f46e5',
        status: 'active',
      },
    ],
    accounts: [
      {
        id: 'acc_itau',
        institution: 'Itaú',
        name: 'Conta Principal',
        type: 'checking',
        initialBalanceCents: 377000, // Com as movimentações de Dez/26 em conta, resulta em R$ 6.850,00
        baseDate: '2026-12-01',
        status: 'active',
      },
      {
        id: 'acc_nubank',
        institution: 'Nubank',
        name: 'Conta Digital',
        type: 'payment',
        initialBalanceCents: 242000, // R$ 2.420,00
        baseDate: '2026-12-01',
        status: 'active',
      },
      {
        id: 'acc_cash',
        institution: 'Carteira Física',
        name: 'Dinheiro em Espécie',
        type: 'cash',
        initialBalanceCents: 35000, // R$ 350,00
        baseDate: '2026-12-01',
        status: 'active',
      },
    ],
    cards: [
      {
        id: 'crd_nubank',
        bank: 'Nubank',
        name: 'Nubank Ultravioleta',
        limitCents: 1800000, // R$ 18.000,00
        closingDay: 1,
        dueDay: 8,
        paymentAccountId: 'acc_nubank',
        status: 'active',
      },
      {
        id: 'crd_itau',
        bank: 'Itaú',
        name: 'Personalité Black',
        limitCents: 2500000, // R$ 25.000,00
        closingDay: 8,
        dueDay: 15,
        paymentAccountId: 'acc_itau',
        status: 'active',
      },
    ],
    installmentPlans: [
      {
        id: 'inst_notebook_demo',
        description: 'Notebook Pro',
        totalCents: 450000, // R$ 4.500,00
        purchaseDate: '2026-11-04',
        cardId: 'crd_itau',
        categoryId: 'cat_tech',
        categoryName: 'Compras',
        subcategoryId: 'sub_tec_equip',
        subcategoryName: 'Equipamentos',
        installmentsCount: 10,
        firstInvoiceMonth: '2026-11',
        scope: 'individual',
        userSharePct: 100,
        essential: false,
        notes: 'Compra parcelada de demonstração (10x sem juros)',
      },
    ],
    categories: createDefaultCategories(),
    investmentsTotalCents: 4250000,
    investments: [
      {
        id: 'inv_tesouro_selic',
        institution: 'Tesouro Direto / BTG',
        asset: 'Tesouro Selic 2029',
        assetClass: 'tesouro',
        acquisitionDate: '2025-06-10',
        appliedCents: 2000000,
        quantity: 1.45,
        rate: 'Selic + 0,12%',
        indexer: 'SELIC',
        maturityDate: '2029-03-01',
        liquidity: 'D+1',
        currentValueCents: 2185000,
        lastUpdated: '2026-12-03',
        notes: 'Reserva de emergência (inclui aporte demo de R$ 1.000 em Dez/26).',
      },
      {
        id: 'inv_cdb_itau',
        institution: 'Itaú',
        asset: 'CDB Liquidez Diária 100% CDI',
        assetClass: 'cdb',
        acquisitionDate: '2025-11-15',
        appliedCents: 1000000,
        quantity: 1,
        rate: '100% CDI',
        indexer: 'CDI',
        maturityDate: '2028-11-15',
        liquidity: 'D+0',
        currentValueCents: 1075000,
        lastUpdated: '2026-12-03',
        notes: 'Caixa de oportunidades com resgate imediato.',
      },
      {
        id: 'inv_etf_ivvb11',
        institution: 'BTG Pactual',
        asset: 'IVVB11 (S&P 500)',
        assetClass: 'etfs',
        acquisitionDate: '2026-02-20',
        appliedCents: 600000,
        quantity: 18,
        rate: 'Renda Variável',
        indexer: 'VARIAVEL',
        maturityDate: '',
        liquidity: 'D+2',
        currentValueCents: 680000,
        lastUpdated: '2026-12-03',
        notes: 'Exposição internacional em dólar.',
      },
      {
        id: 'inv_fii_hglg11',
        institution: 'XP Investimentos',
        asset: 'HGLG11 (Logística)',
        assetClass: 'fiis',
        acquisitionDate: '2026-04-08',
        appliedCents: 300000,
        quantity: 19,
        rate: 'Dividendos Mensais',
        indexer: 'VARIAVEL',
        maturityDate: '',
        liquidity: 'D+2',
        currentValueCents: 310000,
        lastUpdated: '2026-12-03',
        notes: 'Fundo imobiliário de galpões logísticos.',
      },
    ],
    otherAssets: [
      {
        id: 'ast_demo_car',
        name: 'Veículo Passeio (Tabela FIPE — Demo)',
        category: 'vehicle',
        valueCents: 6500000,
        acquisitionDate: '2024-08-15',
        notes: 'Bem durável de demonstração. Atualize ou remova conforme seu patrimônio real.',
      },
    ],
    otherLiabilities: [
      {
        id: 'lia_demo_fin',
        name: 'Financiamento Veículo — Saldo Devedor (Demo)',
        category: 'financing',
        balanceCents: 1800000,
        dueDate: '2028-08-15',
        notes: 'Obrigação de longo prazo de demonstração.',
      },
    ],
    netWorthSnapshots: [
      { id: 'snp_2026_07', period: '2026-07', date: '2026-07-31', assetsCents: 10850000, liabilitiesCents: 2680000, netWorthCents: 8170000 },
      { id: 'snp_2026_08', period: '2026-08', date: '2026-08-31', assetsCents: 11090000, liabilitiesCents: 2560000, netWorthCents: 8530000 },
      { id: 'snp_2026_09', period: '2026-09', date: '2026-09-30', assetsCents: 11340000, liabilitiesCents: 2440000, netWorthCents: 8900000 },
      { id: 'snp_2026_10', period: '2026-10', date: '2026-10-31', assetsCents: 11520000, liabilitiesCents: 2350000, netWorthCents: 9170000 },
      { id: 'snp_2026_11', period: '2026-11', date: '2026-11-30', assetsCents: 11710000, liabilitiesCents: 2290000, netWorthCents: 9420000 },
    ],
    goals: [
      {
        id: 'gol_emergency',
        title: 'Reserva de Emergência (6 meses)',
        type: 'emergency',
        targetCents: 3000000,
        accumulatedCents: 2185000,
        deadline: '2027-06-30',
        monthlyContributionCents: 120000,
        priority: 'high',
        status: 'in_progress',
        notes: 'Aplicada em Tesouro Selic com liquidez diária.',
      },
      {
        id: 'gol_travel',
        title: 'Viagem Europa 2027',
        type: 'travel',
        targetCents: 1500000,
        accumulatedCents: 480000,
        deadline: '2027-10-15',
        monthlyContributionCents: 100000,
        priority: 'medium',
        status: 'in_progress',
        notes: 'Passagens, hospedagem e câmbio planejados.',
      },
      {
        id: 'gol_independence',
        title: 'Patrimônio de Independência (1ª Etapa)',
        type: 'independence',
        targetCents: 25000000,
        accumulatedCents: 4250000,
        deadline: '2035-12-31',
        monthlyContributionCents: 150000,
        priority: 'medium',
        status: 'in_progress',
        notes: 'Carteira diversificada de longo prazo.',
      },
    ],
    liabilities: {
      openInvoicesCents: 218000,
      futureInstallmentsCents: 360000,
    },
    monthlyHistory: [
      { period: '2026-07', short: 'Jul', incomeIndividual: 700000, incomeShared: 0, expenseIndividual: 285000, expenseSharedUserShare: 145000 },
      { period: '2026-08', short: 'Ago', incomeIndividual: 700000, incomeShared: 0, expenseIndividual: 310000, expenseSharedUserShare: 152000 },
      { period: '2026-09', short: 'Set', incomeIndividual: 745000, incomeShared: 0, expenseIndividual: 295000, expenseSharedUserShare: 148000 },
      { period: '2026-10', short: 'Out', incomeIndividual: 700000, incomeShared: 0, expenseIndividual: 330000, expenseSharedUserShare: 160000 },
      { period: '2026-11', short: 'Nov', incomeIndividual: 720000, incomeShared: 0, expenseIndividual: 278000, expenseSharedUserShare: 155000 },
      { period: '2026-12', short: 'Dez', incomeIndividual: 700000, incomeShared: 0, expenseIndividual: 249000, expenseSharedUserShare: 155000 },
    ],
    transactions: [
      // --- DEZEMBRO 2026 ---
      {
        id: 'tx_101',
        period: '2026-12',
        date: '2026-12-01',
        description: 'Salário Mensal',
        type: 'income',
        categoryId: 'cat_salary',
        categoryName: 'Salário',
        accountId: 'acc_itau',
        cardId: null,
        accountOrCard: 'Itaú • Conta Principal',
        scope: 'individual',
        totalCents: 700000,
        userShareCents: 700000,
        status: 'liquidado',
      },
      {
        id: 'tx_102',
        period: '2026-12',
        date: '2026-12-02',
        description: 'Aluguel e Condomínio (Rateio 50/50 com Ana)',
        type: 'expense',
        categoryId: 'cat_housing',
        categoryName: 'Moradia',
        accountId: 'acc_itau',
        cardId: null,
        accountOrCard: 'Itaú • Conta Principal',
        scope: 'shared',
        paidByParticipantId: 'prt_owner',
        splitMode: 'percentage',
        splits: [
          { participantId: 'prt_owner', pct: 50, amountCents: 120000 },
          { participantId: 'prt_ana', pct: 50, amountCents: 120000 },
        ],
        totalCents: 240000,
        userShareCents: 120000,
        status: 'liquidado',
      },
      {
        id: 'tx_103',
        period: '2026-12',
        date: '2026-12-02',
        description: 'Supermercado Pão de Açúcar (50/50)',
        type: 'expense',
        categoryId: 'cat_food',
        categoryName: 'Alimentação',
        accountId: null,
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank Ultravioleta',
        scope: 'shared',
        paidByParticipantId: 'prt_owner',
        splitMode: 'percentage',
        splits: [
          { participantId: 'prt_owner', pct: 50, amountCents: 35000 },
          { participantId: 'prt_ana', pct: 50, amountCents: 35000 },
        ],
        totalCents: 70000,
        userShareCents: 35000,
        status: 'liquidado',
      },
      {
        id: 'tx_110',
        period: '2026-12',
        date: '2026-12-03',
        description: 'Jantar Comemorativo (Pago por Ana • 50/50)',
        type: 'expense',
        categoryId: 'cat_food',
        categoryName: 'Alimentação',
        subcategoryId: 'sub_foo_out',
        subcategoryName: 'Restaurantes e Cafés',
        accountId: null,
        cardId: null,
        accountOrCard: 'Pago por Ana Silva',
        paymentMethod: 'pix',
        scope: 'shared',
        paidByParticipantId: 'prt_ana',
        splitMode: 'percentage',
        splits: [
          { participantId: 'prt_owner', pct: 50, amountCents: 14000 },
          { participantId: 'prt_ana', pct: 50, amountCents: 14000 },
        ],
        totalCents: 28000,
        userShareCents: 14000,
        status: 'liquidado',
      },
      {
        id: 'tx_104',
        period: '2026-12',
        date: '2026-12-03',
        description: 'Aporte Tesouro Selic 2029 (Reserva)',
        type: 'investment',
        categoryId: null,
        categoryName: 'Investimentos',
        accountId: 'acc_itau',
        cardId: null,
        accountOrCard: 'Itaú • Conta Principal',
        scope: 'individual',
        totalCents: 100000,
        userShareCents: 100000,
        status: 'liquidado',
      },
      {
        id: 'tx_105',
        period: '2026-12',
        invoiceMonth: '2026-12',
        date: '2026-11-04',
        dueDate: '2026-12-15',
        description: 'Notebook Pro (Parcela 2/10)',
        type: 'expense',
        categoryId: 'cat_tech',
        categoryName: 'Compras',
        subcategoryId: 'sub_tec_equip',
        subcategoryName: 'Equipamentos',
        accountId: null,
        cardId: 'crd_itau',
        accountOrCard: 'Personalité Black',
        paymentMethod: 'credit_card',
        scope: 'individual',
        totalCents: 45000,
        userShareCents: 45000,
        installmentType: 'installment',
        installmentsCount: 10,
        installmentNumber: 2,
        installmentPlanId: 'inst_notebook_demo',
        status: 'liquidado',
      },
      {
        id: 'tx_106',
        period: '2026-12',
        date: '2026-12-02',
        description: 'Restaurantes e Cafés',
        type: 'expense',
        categoryId: 'cat_food',
        categoryName: 'Alimentação',
        accountId: null,
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank Ultravioleta',
        scope: 'individual',
        totalCents: 58000,
        userShareCents: 58000,
        status: 'liquidado',
      },
      {
        id: 'tx_107',
        period: '2026-12',
        date: '2026-12-01',
        description: 'Combustível e Uber',
        type: 'expense',
        categoryId: 'cat_transport',
        categoryName: 'Transporte',
        accountId: null,
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank Ultravioleta',
        scope: 'individual',
        totalCents: 46000,
        userShareCents: 46000,
        status: 'liquidado',
      },
      {
        id: 'tx_108',
        period: '2026-12',
        date: '2026-12-01',
        description: 'Plano de Saúde e Farmácia',
        type: 'expense',
        categoryId: 'cat_health',
        categoryName: 'Saúde',
        accountId: 'acc_itau',
        cardId: null,
        accountOrCard: 'Itaú • Conta Principal',
        scope: 'individual',
        totalCents: 52000,
        userShareCents: 52000,
        status: 'liquidado',
      },
      {
        id: 'tx_109',
        period: '2026-12',
        date: '2026-12-02',
        description: 'Cinema, Streaming e Lazer',
        type: 'expense',
        categoryId: 'cat_leisure',
        categoryName: 'Lazer',
        accountId: null,
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank Ultravioleta',
        scope: 'individual',
        totalCents: 48000,
        userShareCents: 48000,
        status: 'liquidado',
      },

      // --- NOVEMBRO 2026 ---
      {
        id: 'tx_201',
        period: '2026-11',
        date: '2026-11-01',
        description: 'Salário + Reembolso Corporativo',
        type: 'income',
        categoryId: 'cat_salary',
        categoryName: 'Salário',
        accountId: 'acc_itau',
        cardId: null,
        accountOrCard: 'Itaú • Conta Principal',
        scope: 'individual',
        totalCents: 720000,
        userShareCents: 720000,
        status: 'liquidado',
      },
      {
        id: 'tx_202',
        period: '2026-11',
        date: '2026-11-05',
        description: 'Aluguel e Condomínio (50/50 com Ana)',
        type: 'expense',
        categoryId: 'cat_housing',
        categoryName: 'Moradia',
        accountId: 'acc_itau',
        cardId: null,
        accountOrCard: 'Itaú • Conta Principal',
        scope: 'shared',
        totalCents: 240000,
        userShareCents: 120000,
        status: 'liquidado',
      },
      {
        id: 'tx_203',
        period: '2026-11',
        date: '2026-11-12',
        description: 'Supermercado Mensal (50/50)',
        type: 'expense',
        categoryId: 'cat_food',
        categoryName: 'Alimentação',
        accountId: null,
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank Ultravioleta',
        scope: 'shared',
        totalCents: 70000,
        userShareCents: 35000,
        status: 'liquidado',
      },
      {
        id: 'tx_204',
        period: '2026-11',
        invoiceMonth: '2026-11',
        date: '2026-11-04',
        dueDate: '2026-11-15',
        description: 'Notebook Pro (Parcela 1/10)',
        type: 'expense',
        categoryId: 'cat_tech',
        categoryName: 'Compras',
        subcategoryId: 'sub_tec_equip',
        subcategoryName: 'Equipamentos',
        accountId: null,
        cardId: 'crd_itau',
        accountOrCard: 'Personalité Black',
        paymentMethod: 'credit_card',
        scope: 'individual',
        totalCents: 45000,
        userShareCents: 45000,
        installmentType: 'installment',
        installmentsCount: 10,
        installmentNumber: 1,
        installmentPlanId: 'inst_notebook_demo',
        status: 'liquidado',
      },
      {
        id: 'tx_205',
        period: '2026-11',
        date: '2026-11-18',
        description: 'Alimentação Fora e Delivery',
        type: 'expense',
        categoryId: 'cat_food',
        categoryName: 'Alimentação',
        accountId: null,
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank Ultravioleta',
        scope: 'individual',
        totalCents: 76000,
        userShareCents: 76000,
        status: 'liquidado',
      },
      {
        id: 'tx_206',
        period: '2026-11',
        date: '2026-11-20',
        description: 'Transporte e Estacionamento',
        type: 'expense',
        categoryId: 'cat_transport',
        categoryName: 'Transporte',
        accountId: null,
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank Ultravioleta',
        scope: 'individual',
        totalCents: 51000,
        userShareCents: 51000,
        status: 'liquidado',
      },
      {
        id: 'tx_207',
        period: '2026-11',
        date: '2026-11-22',
        description: 'Saúde e Academia',
        type: 'expense',
        categoryId: 'cat_health',
        categoryName: 'Saúde',
        accountId: 'acc_itau',
        cardId: null,
        accountOrCard: 'Itaú • Conta Principal',
        scope: 'individual',
        totalCents: 54000,
        userShareCents: 54000,
        status: 'liquidado',
      },
      {
        id: 'tx_208',
        period: '2026-11',
        date: '2026-11-25',
        description: 'Viagem Fim de Semana',
        type: 'expense',
        categoryId: 'cat_leisure',
        categoryName: 'Lazer',
        accountId: null,
        cardId: 'crd_itau',
        accountOrCard: 'Personalité Black',
        scope: 'individual',
        totalCents: 52000,
        userShareCents: 52000,
        status: 'liquidado',
      },

      // --- OUTUBRO 2026 ---
      {
        id: 'tx_301',
        period: '2026-10',
        date: '2026-10-01',
        description: 'Salário Mensal',
        type: 'income',
        categoryId: 'cat_salary',
        categoryName: 'Salário',
        accountId: 'acc_itau',
        cardId: null,
        accountOrCard: 'Itaú • Conta Principal',
        scope: 'individual',
        totalCents: 700000,
        userShareCents: 700000,
        status: 'liquidado',
      },
      {
        id: 'tx_302',
        period: '2026-10',
        date: '2026-10-05',
        description: 'Aluguel e Condomínio (50/50)',
        type: 'expense',
        categoryId: 'cat_housing',
        categoryName: 'Moradia',
        accountId: 'acc_itau',
        cardId: null,
        accountOrCard: 'Itaú • Conta Principal',
        scope: 'shared',
        totalCents: 240000,
        userShareCents: 120000,
        status: 'liquidado',
      },
      {
        id: 'tx_303',
        period: '2026-10',
        date: '2026-10-10',
        description: 'Compras da Casa (50/50)',
        type: 'expense',
        categoryId: 'cat_food',
        categoryName: 'Alimentação',
        accountId: null,
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank Ultravioleta',
        scope: 'shared',
        totalCents: 80000,
        userShareCents: 40000,
        status: 'liquidado',
      },
      {
        id: 'tx_304',
        period: '2026-10',
        date: '2026-10-14',
        description: 'Alimentação e Restaurantes',
        type: 'expense',
        categoryId: 'cat_food',
        categoryName: 'Alimentação',
        accountId: null,
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank Ultravioleta',
        scope: 'individual',
        totalCents: 98000,
        userShareCents: 98000,
        status: 'liquidado',
      },
      {
        id: 'tx_305',
        period: '2026-10',
        date: '2026-10-19',
        description: 'Manutenção Carro e Combustível',
        type: 'expense',
        categoryId: 'cat_transport',
        categoryName: 'Transporte',
        accountId: null,
        cardId: 'crd_itau',
        accountOrCard: 'Personalité Black',
        scope: 'individual',
        totalCents: 112000,
        userShareCents: 112000,
        status: 'liquidado',
      },
      {
        id: 'tx_306',
        period: '2026-10',
        date: '2026-10-22',
        description: 'Saúde e Exames',
        type: 'expense',
        categoryId: 'cat_health',
        categoryName: 'Saúde',
        accountId: 'acc_itau',
        cardId: null,
        accountOrCard: 'Itaú • Conta Principal',
        scope: 'individual',
        totalCents: 60000,
        userShareCents: 60000,
        status: 'liquidado',
      },
      {
        id: 'tx_307',
        period: '2026-10',
        date: '2026-10-26',
        description: 'Shows e Lazer',
        type: 'expense',
        categoryId: 'cat_leisure',
        categoryName: 'Lazer',
        accountId: null,
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank Ultravioleta',
        scope: 'individual',
        totalCents: 60000,
        userShareCents: 60000,
        status: 'liquidado',
      },
      // Pagamentos de faturas anteriores (Out/26 e Nov/26) para histórico realista sem duplicar despesas
      {
        id: 'tx_pay_nov_nu',
        period: '2026-11',
        invoiceMonth: '2026-11',
        date: '2026-11-08',
        description: 'Pagamento Fatura Nubank Ultravioleta (Nov/2026)',
        type: 'invoice_payment',
        categoryId: null,
        categoryName: 'Pag. Fatura',
        accountId: 'acc_nubank',
        cardId: 'crd_nubank',
        accountOrCard: 'Nubank • Conta Digital',
        paymentMethod: 'auto_debit',
        scope: 'individual',
        totalCents: 197000,
        userShareCents: 197000,
        status: 'liquidado',
      },
      {
        id: 'tx_pay_nov_itau',
        period: '2026-11',
        invoiceMonth: '2026-11',
        date: '2026-11-15',
        description: 'Pagamento Fatura Personalité Black (Nov/2026)',
        type: 'invoice_payment',
        categoryId: null,
        categoryName: 'Pag. Fatura',
        accountId: 'acc_itau',
        cardId: 'crd_itau',
        accountOrCard: 'Itaú • Conta Principal',
        paymentMethod: 'auto_debit',
        scope: 'individual',
        totalCents: 97000,
        userShareCents: 97000,
        status: 'liquidado',
      },
      ...notebookFutureInstallments,
    ],
    sharedSettlements: [
      {
        id: 'stl_demo_nov',
        date: '2026-11-28',
        period: '2026-11',
        fromParticipantId: 'prt_ana',
        toParticipantId: 'prt_owner',
        amountCents: 155000,
        accountId: 'acc_itau',
        linkedTxId: null,
        notes: 'Acerto mensal das despesas compartilhadas de Novembro/2026 (Aluguel + Supermercado).',
      },
    ],
    imports: [],
    reconciliations: {
      acc_itau: { bankBalanceCents: 685000, referenceDate: '2026-12-03', updatedAt: now },
      acc_nubank: { bankBalanceCents: 242000, referenceDate: '2026-12-03', updatedAt: now },
    },
    recurrences: [
      {
        id: 'rec_salary',
        description: 'Salário Mensal',
        type: 'income',
        categoryId: 'cat_salary',
        subcategoryId: 'sub_sal_fixo',
        amountCents: 700000,
        frequency: 'monthly',
        startDate: '2026-12-01',
        endDate: '',
        paymentMethod: 'ted_doc',
        accountId: 'acc_itau',
        cardId: null,
        scope: 'individual',
        userSharePct: 100,
        essential: true,
        active: true,
        notes: 'Crédito mensal em conta corrente Itaú.',
      },
      {
        id: 'rec_rent',
        description: 'Aluguel e Condomínio (50/50)',
        type: 'expense',
        categoryId: 'cat_housing',
        subcategoryId: 'sub_hou_rent',
        amountCents: 240000,
        frequency: 'monthly',
        startDate: '2026-12-05',
        endDate: '',
        paymentMethod: 'boleto',
        accountId: 'acc_itau',
        cardId: null,
        scope: 'shared',
        userSharePct: 50,
        essential: true,
        active: true,
        notes: 'Rateio 50/50 com Ana Silva.',
      },
      {
        id: 'rec_health',
        description: 'Plano de Saúde',
        type: 'expense',
        categoryId: 'cat_health',
        subcategoryId: 'sub_hea_plan',
        amountCents: 52000,
        frequency: 'monthly',
        startDate: '2026-12-10',
        endDate: '',
        paymentMethod: 'auto_debit',
        accountId: 'acc_itau',
        cardId: null,
        scope: 'individual',
        userSharePct: 100,
        essential: true,
        active: true,
        notes: 'Débito automático mensal.',
      },
      {
        id: 'rec_utilities',
        description: 'Internet Fibra e Energia (50/50)',
        type: 'expense',
        categoryId: 'cat_housing',
        subcategoryId: 'sub_hou_util',
        amountCents: 37000,
        frequency: 'monthly',
        startDate: '2026-12-10',
        endDate: '',
        paymentMethod: 'pix',
        accountId: 'acc_nubank',
        cardId: null,
        scope: 'shared',
        userSharePct: 50,
        essential: true,
        active: true,
        notes: 'Contas fixas residenciais.',
      },
      {
        id: 'rec_streaming',
        description: 'Assinaturas e Streaming',
        type: 'expense',
        categoryId: 'cat_leisure',
        subcategoryId: 'sub_lei_stream',
        amountCents: 8990,
        frequency: 'monthly',
        startDate: '2026-12-18',
        endDate: '',
        paymentMethod: 'credit_card',
        accountId: null,
        cardId: 'crd_nubank',
        scope: 'individual',
        userSharePct: 100,
        essential: false,
        active: true,
        notes: 'Cobrança recorrente no cartão Nubank.',
      },
    ],
    budgets: [
      { id: 'bdg_dec_housing', period: '2026-12', categoryId: 'cat_housing', subcategoryId: null, plannedCents: 150000 },
      { id: 'bdg_dec_food', period: '2026-12', categoryId: 'cat_food', subcategoryId: null, plannedCents: 100000 },
      { id: 'bdg_dec_transport', period: '2026-12', categoryId: 'cat_transport', subcategoryId: null, plannedCents: 50000 },
      { id: 'bdg_dec_health', period: '2026-12', categoryId: 'cat_health', subcategoryId: null, plannedCents: 60000 },
      { id: 'bdg_dec_leisure', period: '2026-12', categoryId: 'cat_leisure', subcategoryId: null, plannedCents: 60000 },
      { id: 'bdg_dec_tech', period: '2026-12', categoryId: 'cat_tech', subcategoryId: null, plannedCents: 50000 },
      // Mês anterior (Nov/26) para comparação
      { id: 'bdg_nov_housing', period: '2026-11', categoryId: 'cat_housing', subcategoryId: null, plannedCents: 150000 },
      { id: 'bdg_nov_food', period: '2026-11', categoryId: 'cat_food', subcategoryId: null, plannedCents: 110000 },
      { id: 'bdg_nov_transport', period: '2026-11', categoryId: 'cat_transport', subcategoryId: null, plannedCents: 55000 },
      { id: 'bdg_nov_health', period: '2026-11', categoryId: 'cat_health', subcategoryId: null, plannedCents: 60000 },
      { id: 'bdg_nov_leisure', period: '2026-11', categoryId: 'cat_leisure', subcategoryId: null, plannedCents: 60000 },
      { id: 'bdg_nov_tech', period: '2026-11', categoryId: 'cat_tech', subcategoryId: null, plannedCents: 50000 },
    ],
    upcomingBills: [
      {
        id: 'bill_1',
        title: 'Fatura Nubank Ultravioleta',
        category: 'Cartão de Crédito',
        dueDate: '2026-12-08',
        amountCents: 142000,
        scope: 'individual',
        urgency: 'soon',
        daysLabel: 'Em 5 dias',
      },
      {
        id: 'bill_2',
        title: 'Internet Fibra e Energia (50/50)',
        category: 'Moradia',
        dueDate: '2026-12-10',
        amountCents: 18500,
        scope: 'shared',
        urgency: 'normal',
        daysLabel: 'Em 7 dias',
      },
      {
        id: 'bill_3',
        title: 'Fatura Personalité Black',
        category: 'Cartão de Crédito',
        dueDate: '2026-12-15',
        amountCents: 76000,
        scope: 'individual',
        urgency: 'normal',
        daysLabel: 'Em 12 dias',
      },
      {
        id: 'bill_4',
        title: 'Seguro Residencial Anual',
        category: 'Moradia',
        dueDate: '2026-12-20',
        amountCents: 32000,
        scope: 'shared',
        urgency: 'normal',
        daysLabel: 'Em 17 dias',
      },
    ],
  };
};

/**
 * Cria uma base limpa (sem dados fictícios de demonstração), pronta para uso real.
 */
const createCleanDatabase = () => {
  const now = new Date().toISOString();
  return {
    meta: {
      version: DB_VERSION,
      categoriesMigratedV3: true,
      installmentsMigratedV4: true,
      sharedMigratedV5: true,
      budgetCashflowMigratedV6: true,
      investmentsNetWorthMigratedV7: true,
      importReconciliationMigratedV9: true,
      auditMigratedV10: true,
      isDemo: false,
      currency: 'BRL',
      lastBackupAt: null,
      createdAt: now,
      updatedAt: now,
    },
    auditLogs: [
      {
        id: 'aud_init_clean',
        timestamp: now,
        module: 'Sistema',
        action: 'Base Limpa',
        details: 'Base financeira própria inicializada sem dados fictícios.',
      },
    ],
    participants: [
      {
        id: 'prt_owner',
        name: 'Você (Titular)',
        role: 'owner',
        email: '',
        defaultSharePct: 100,
        isOwner: true,
        color: '#334155',
        status: 'active',
      },
    ],
    accounts: [],
    cards: [],
    installmentPlans: [],
    categories: createDefaultCategories(),
    investmentsTotalCents: 0,
    investments: [],
    otherAssets: [],
    otherLiabilities: [],
    netWorthSnapshots: [],
    goals: [],
    liabilities: {
      openInvoicesCents: 0,
      futureInstallmentsCents: 0,
    },
    monthlyHistory: [],
    transactions: [],
    sharedSettlements: [],
    imports: [],
    reconciliations: {},
    recurrences: [],
    budgets: [],
    upcomingBills: [],
  };
};

/**
 * Migra suavemente bases já salvas no navegador para refletir as atualizações
 * de categorias e subcategorias padrão sem apagar dados do usuário.
 */
const migrateDatabase = (db) => {
  if (!db) return db;
  let nextDb = db;

  if (!nextDb.meta?.categoriesMigratedV3) {
    const updatedCategories = (nextDb.categories || []).map((cat) => {
      const subs = (cat.subcategories || []).map((s) => ({
        ...s,
        color: s.color || cat.color || COLOR_SWATCHES[0],
      }));

      if (cat.id === 'cat_food') {
        const hasDelivery = subs.some((s) => s.name.toLowerCase() === 'delivery');
        if (!hasDelivery) {
          subs.push({ id: 'sub_foo_delivery', name: 'Delivery', color: '#e11d48' });
        }
        return { ...cat, subcategories: subs };
      }

      if (cat.id === 'cat_transport') {
        const nextSubs = [];
        let addedUber = false;
        subs.forEach((s) => {
          if (s.id === 'sub_tra_fuel' || s.name.toLowerCase().includes('combustível e app')) {
            nextSubs.push({ ...s, name: 'Combustível', color: s.color || '#4f46e5' });
            if (!subs.some((x) => x.name.toLowerCase() === 'uber')) {
              nextSubs.push({ id: 'sub_tra_uber', name: 'Uber', color: '#334155' });
              addedUber = true;
            }
          } else {
            nextSubs.push(s);
          }
        });
        if (!addedUber && !nextSubs.some((x) => x.name.toLowerCase() === 'uber')) {
          nextSubs.push({ id: 'sub_tra_uber', name: 'Uber', color: '#334155' });
        }
        return { ...cat, subcategories: nextSubs };
      }

      if (cat.id === 'cat_health') {
        const nextSubs = subs.map((s) =>
          s.id === 'sub_hea_pharma' || s.name.toLowerCase() === 'farmácia e exames'
            ? { ...s, name: 'Exames', color: s.color || '#7c3aed' }
            : s
        );
        if (!nextSubs.some((s) => s.name.toLowerCase() === 'consultas')) {
          nextSubs.push({ id: 'sub_hea_consultas', name: 'Consultas', color: '#2563eb' });
        }
        if (!nextSubs.some((s) => s.name.toLowerCase() === 'farmácia')) {
          nextSubs.push({ id: 'sub_hea_farmacia', name: 'Farmácia', color: '#059669' });
        }
        return { ...cat, subcategories: nextSubs };
      }

      if (cat.id === 'cat_tech') {
        const nextSubs = [...subs];
        if (!nextSubs.some((s) => s.name.toLowerCase() === 'utensílios domésticos')) {
          nextSubs.push({
            id: 'sub_com_utensilios',
            name: 'Utensílios Domésticos',
            color: '#2563eb',
          });
        }
        if (!nextSubs.some((s) => s.name.toLowerCase() === 'roupas')) {
          nextSubs.push({ id: 'sub_com_roupas', name: 'Roupas', color: '#e11d48' });
        }
        return { ...cat, name: 'Compras', subcategories: nextSubs };
      }

      return { ...cat, subcategories: subs };
    });

    const updatedTransactions = (nextDb.transactions || []).map((tx) =>
      tx.categoryId === 'cat_tech' && tx.categoryName === 'Tecnologia'
        ? { ...tx, categoryName: 'Compras' }
        : tx
    );

    nextDb = {
      ...nextDb,
      meta: { ...nextDb.meta, categoriesMigratedV3: true },
      categories: updatedCategories,
      transactions: updatedTransactions,
    };
  }

  // Migração Etapa 4: garante array installmentPlans e vincula parcelas demo existentes
  if (!nextDb.meta?.installmentsMigratedV4) {
    const existingPlans = Array.isArray(nextDb.installmentPlans) ? [...nextDb.installmentPlans] : [];
    let txs = [...(nextDb.transactions || [])];

    const hasNotebookDemo =
      nextDb.meta?.isDemo &&
      txs.some((t) => t.id === 'tx_105') &&
      !existingPlans.some((p) => p.id === 'inst_notebook_demo');

    if (hasNotebookDemo) {
      existingPlans.push({
        id: 'inst_notebook_demo',
        description: 'Notebook Pro',
        totalCents: 450000,
        purchaseDate: '2026-11-04',
        cardId: 'crd_itau',
        categoryId: 'cat_tech',
        categoryName: 'Compras',
        subcategoryId: 'sub_tec_equip',
        subcategoryName: 'Equipamentos',
        installmentsCount: 10,
        firstInvoiceMonth: '2026-11',
        scope: 'individual',
        userSharePct: 100,
        essential: false,
        notes: 'Compra parcelada de demonstração (10x sem juros)',
      });

      txs = txs.map((t) => {
        if (t.id === 'tx_105') {
          return {
            ...t,
            invoiceMonth: '2026-12',
            installmentNumber: 2,
            installmentPlanId: 'inst_notebook_demo',
            paymentMethod: 'credit_card',
          };
        }
        if (t.id === 'tx_204') {
          return {
            ...t,
            invoiceMonth: '2026-11',
            installmentNumber: 1,
            installmentPlanId: 'inst_notebook_demo',
            paymentMethod: 'credit_card',
          };
        }
        return t;
      });

      for (let number = 3; number <= 10; number++) {
        const id = `tx_105_p${number}`;
        if (!txs.some((t) => t.id === id)) {
          const invoiceMonth = addMonthsToYYYYMM('2026-12', number - 2);
          txs.push({
            id,
            period: invoiceMonth,
            invoiceMonth,
            date: '2026-11-04',
            dueDate: buildClampedISODate(invoiceMonth, 15),
            settlementDate: null,
            description: `Notebook Pro (Parcela ${number}/10)`,
            type: 'expense',
            categoryId: 'cat_tech',
            categoryName: 'Compras',
            subcategoryId: 'sub_tec_equip',
            subcategoryName: 'Equipamentos',
            accountId: null,
            cardId: 'crd_itau',
            accountOrCard: 'Personalité Black',
            paymentMethod: 'credit_card',
            scope: 'individual',
            essential: false,
            totalCents: 45000,
            userShareCents: 45000,
            installmentType: 'installment',
            installmentsCount: 10,
            installmentNumber: number,
            installmentPlanId: 'inst_notebook_demo',
            status: 'agendado',
            origin: 'manual',
          });
        }
      }
    }

    nextDb = {
      ...nextDb,
      meta: { ...nextDb.meta, installmentsMigratedV4: true },
      installmentPlans: existingPlans,
      transactions: txs,
    };
  }

  // Migração Etapa 5: garante sharedSettlements e enriquece despesas compartilhadas existentes
  if (!nextDb.meta?.sharedMigratedV5) {
    const owner = (nextDb.participants || []).find((p) => p.isOwner) || nextDb.participants?.[0];
    const other = (nextDb.participants || []).find((p) => !p.isOwner);

    const enrichedTxs = (nextDb.transactions || []).map((tx) => {
      if (tx.scope !== 'shared' || tx.type !== 'expense') return tx;
      if (Array.isArray(tx.splits) && tx.splits.length > 0 && tx.paidByParticipantId) return tx;

      const ownerAmt = Number(tx.userShareCents) || Math.round((Number(tx.totalCents) || 0) / 2);
      const otherAmt = Math.max(0, (Number(tx.totalCents) || 0) - ownerAmt);
      const ownerPct = tx.totalCents > 0 ? Math.round((ownerAmt / tx.totalCents) * 100) : 50;

      const splits = owner
        ? [
            { participantId: owner.id, pct: ownerPct, amountCents: ownerAmt },
            ...(other
              ? [{ participantId: other.id, pct: Math.max(0, 100 - ownerPct), amountCents: otherAmt }]
              : []),
          ]
        : [];

      return {
        ...tx,
        paidByParticipantId: tx.paidByParticipantId || owner?.id || 'prt_owner',
        splitMode: tx.splitMode || 'percentage',
        splits,
      };
    });

    const existingSettlements = Array.isArray(nextDb.sharedSettlements)
      ? [...nextDb.sharedSettlements]
      : [];

    if (nextDb.meta?.isDemo && existingSettlements.length === 0 && owner && other) {
      existingSettlements.push({
        id: 'stl_demo_nov',
        date: '2026-11-28',
        period: '2026-11',
        fromParticipantId: other.id,
        toParticipantId: owner.id,
        amountCents: 155000,
        accountId: 'acc_itau',
        linkedTxId: null,
        notes: 'Acerto mensal das despesas compartilhadas de Novembro/2026.',
      });
    }

    nextDb = {
      ...nextDb,
      meta: { ...nextDb.meta, sharedMigratedV5: true },
      transactions: enrichedTxs,
      sharedSettlements: existingSettlements,
    };
  }

  // Migração Etapa 6: garante recurrences e budgets para bases já salvas
  if (!nextDb.meta?.budgetCashflowMigratedV6) {
    const demoBase = createDemoDatabase();
    const existingRecurrences = Array.isArray(nextDb.recurrences) ? nextDb.recurrences : null;
    const existingBudgets = Array.isArray(nextDb.budgets) ? nextDb.budgets : null;

    nextDb = {
      ...nextDb,
      meta: { ...nextDb.meta, budgetCashflowMigratedV6: true },
      recurrences:
        existingRecurrences && existingRecurrences.length > 0
          ? existingRecurrences
          : nextDb.meta?.isDemo
          ? demoBase.recurrences
          : [],
      budgets:
        existingBudgets && existingBudgets.length > 0
          ? existingBudgets
          : nextDb.meta?.isDemo
          ? demoBase.budgets
          : [],
    };
  }

  // Migração Etapa 7: garante investments, otherAssets, otherLiabilities, netWorthSnapshots e goals
  if (!nextDb.meta?.investmentsNetWorthMigratedV7) {
    const demoBase = createDemoDatabase();
    const isDemo = Boolean(nextDb.meta?.isDemo);

    nextDb = {
      ...nextDb,
      meta: { ...nextDb.meta, investmentsNetWorthMigratedV7: true },
      investments:
        Array.isArray(nextDb.investments) && nextDb.investments.length > 0
          ? nextDb.investments
          : isDemo
          ? demoBase.investments
          : [],
      otherAssets:
        Array.isArray(nextDb.otherAssets) && nextDb.otherAssets.length > 0
          ? nextDb.otherAssets
          : isDemo
          ? demoBase.otherAssets
          : [],
      otherLiabilities:
        Array.isArray(nextDb.otherLiabilities) && nextDb.otherLiabilities.length > 0
          ? nextDb.otherLiabilities
          : isDemo
          ? demoBase.otherLiabilities
          : [],
      netWorthSnapshots:
        Array.isArray(nextDb.netWorthSnapshots) && nextDb.netWorthSnapshots.length > 0
          ? nextDb.netWorthSnapshots
          : isDemo
          ? demoBase.netWorthSnapshots
          : [],
      goals:
        Array.isArray(nextDb.goals) && nextDb.goals.length > 0
          ? nextDb.goals
          : isDemo
          ? demoBase.goals
          : [],
    };
  }

  // Migração Etapa 9: garante imports e reconciliations
  if (!nextDb.meta?.importReconciliationMigratedV9) {
    const demoBase = createDemoDatabase();
    const isDemo = Boolean(nextDb.meta?.isDemo);
    nextDb = {
      ...nextDb,
      meta: { ...nextDb.meta, importReconciliationMigratedV9: true },
      imports: Array.isArray(nextDb.imports) ? nextDb.imports : [],
      reconciliations:
        nextDb.reconciliations && typeof nextDb.reconciliations === 'object'
          ? nextDb.reconciliations
          : isDemo
          ? demoBase.reconciliations
          : {},
    };
  }

  // Migração Etapa 10: garante trilha de auditoria e metadados de backup
  if (!nextDb.meta?.auditMigratedV10) {
    nextDb = {
      ...nextDb,
      meta: {
        ...nextDb.meta,
        auditMigratedV10: true,
        lastBackupAt: nextDb.meta?.lastBackupAt || null,
      },
      auditLogs: Array.isArray(nextDb.auditLogs)
        ? nextDb.auditLogs
        : [
            {
              id: generateId('aud'),
              timestamp: new Date().toISOString(),
              module: 'Sistema',
              action: 'Migração v10',
              details: 'Módulo de auditoria e automações ativado.',
            },
          ],
    };
  }

  return nextDb;
};

/**
 * Adaptador de persistência local desacoplado (pronto para migração futura para backend/Supabase).
 */
const DatabaseRepository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDemoDatabase();
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.meta || !Array.isArray(parsed.accounts) || !Array.isArray(parsed.categories)) {
        return createDemoDatabase();
      }
      return migrateDatabase(parsed);
    } catch (error) {
      console.error('Falha ao carregar base local:', error);
      return createDemoDatabase();
    }
  },
  save(db) {
    try {
      const payload = {
        ...db,
        meta: {
          ...db.meta,
          updatedAt: new Date().toISOString(),
        },
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (error) {
      console.error('Falha ao salvar base local:', error);
      return false;
    }
  },
  validateBackup(parsed) {
    if (!parsed || typeof parsed !== 'object') return 'Arquivo JSON inválido.';
    if (!parsed.meta || !Array.isArray(parsed.accounts) || !Array.isArray(parsed.categories)) {
      return 'Estrutura de backup incompatível com o Vértice Finanças.';
    }
    if (!Array.isArray(parsed.participants) || !Array.isArray(parsed.cards)) {
      return 'Backup incompleto: faltam tabelas de participantes ou cartões.';
    }
    return null;
  },
};

// ============================================================================
// 4. MOTOR DE CÁLCULO FINANCEIRO (SALDOS REAIS E CONSISTÊNCIA CONTÁBIL)
// ============================================================================

/**
 * Calcula o saldo atual de uma conta bancária respeitando integridade contábil:
 * - Receitas, Resgates, Reembolsos, Estornos (em conta) e Ajustes positivos somam.
 * - Despesas (em conta), Aportes e Pagamentos de Fatura subtraem.
 * - Transferências subtraem da conta origem (accountId) e somam na conta destino (toAccountId),
 *   sem gerar receita ou despesa.
 * - Compras no cartão de crédito (accountId === null) não afetam a conta bancária diretamente.
 */
const computeAccountCurrentBalance = (account, transactions) => {
  const baseDate = account.baseDate || '1900-01-01';
  let balance = Number(account.initialBalanceCents) || 0;

  transactions.forEach((tx) => {
    if (tx.status !== 'liquidado') return;
    const effectiveDate = tx.settlementDate || tx.date;
    if (effectiveDate < baseDate) return;

    const amount = Number(tx.totalCents) || 0;

    if (tx.type === 'transfer') {
      if (tx.accountId === account.id) balance -= amount;
      if (tx.toAccountId === account.id) balance += amount;
      return;
    }

    if (tx.accountId !== account.id) return;

    if (
      tx.type === 'income' ||
      tx.type === 'redemption' ||
      tx.type === 'refund' ||
      tx.type === 'chargeback'
    ) {
      balance += amount;
    } else if (
      tx.type === 'expense' ||
      tx.type === 'investment' ||
      tx.type === 'invoice_payment' ||
      tx.type === 'settlement_out'
    ) {
      balance -= amount;
    } else if (tx.type === 'adjustment') {
      balance += amount; // Permite ajuste positivo ou negativo
    }
  });

  return balance;
};

/**
 * Identifica possíveis lançamentos duplicados na base (mesma data, mesmo tipo, mesmo valor total
 * e mesma descrição normalizada). Retorna um Set com os IDs suspeitos.
 */
const detectDuplicateTransactionIds = (transactions) => {
  const signatureMap = new Map();
  const duplicateIds = new Set();

  transactions.forEach((tx) => {
    const normalizedDesc = (tx.description || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const sig = `${tx.date}|${tx.type}|${tx.totalCents}|${normalizedDesc}`;
    if (signatureMap.has(sig)) {
      duplicateIds.add(signatureMap.get(sig));
      duplicateIds.add(tx.id);
    } else {
      signatureMap.set(sig, tx.id);
    }
  });

  return duplicateIds;
};

/**
 * Resolve o nome legível de conta/cartão ou transferência de um lançamento.
 */
const resolveTransactionSourceLabel = (tx, accounts, cards) => {
  if (tx.type === 'transfer') {
    const fromAcc = accounts.find((a) => a.id === tx.accountId);
    const toAcc = accounts.find((a) => a.id === tx.toAccountId);
    const fromName = fromAcc ? `${fromAcc.institution} • ${fromAcc.name}` : 'Origem';
    const toName = toAcc ? `${toAcc.institution} • ${toAcc.name}` : 'Destino';
    return `${fromName} → ${toName}`;
  }
  if (tx.cardId) {
    const card = cards.find((c) => c.id === tx.cardId);
    return card ? card.name : tx.accountOrCard || 'Cartão';
  }
  if (tx.accountId) {
    const acc = accounts.find((a) => a.id === tx.accountId);
    return acc ? `${acc.institution} • ${acc.name}` : tx.accountOrCard || 'Conta';
  }
  return tx.accountOrCard || '-';
};

/**
 * Resolve o mês de fatura (YYYY-MM) de um lançamento vinculado a um cartão.
 */
const resolveTxInvoiceMonth = (tx, card) => {
  if (tx.invoiceMonth) return tx.invoiceMonth;
  if (tx.period) return tx.period;
  if (card && tx.date) {
    return computeCardInvoiceCycle(tx.date, card.closingDay, card.dueDay).invoiceMonth;
  }
  return (tx.date || getTodayISO()).slice(0, 7);
};

/**
 * Calcula o resumo completo de um cartão de crédito:
 * - Faturas agrupadas por mês (itens, total, valor pago, saldo em aberto, status)
 * - Fatura atual, próxima fatura, compromissos futuros
 * - Limite utilizado real (todas as faturas não quitadas, incluindo parcelas futuras)
 * - Limite disponível
 */
const computeCardMetrics = (card, transactions, referenceDateISO = getTodayISO()) => {
  const currentCycle = computeCardInvoiceCycle(referenceDateISO, card.closingDay, card.dueDay);
  const currentInvoiceMonth = currentCycle.invoiceMonth;
  const nextInvoiceMonth = addMonthsToYYYYMM(currentInvoiceMonth, 1);

  const invoiceMap = {};

  const ensureInvoice = (ym) => {
    if (!invoiceMap[ym]) {
      const closingMonth =
        card.dueDay < card.closingDay ? addMonthsToYYYYMM(ym, -1) : ym;
      invoiceMap[ym] = {
        month: ym,
        closingDate: buildClampedISODate(closingMonth, card.closingDay),
        dueDate: buildClampedISODate(ym, card.dueDay),
        items: [],
        payments: [],
        totalCents: 0,
        paidCents: 0,
      };
    }
    return invoiceMap[ym];
  };

  // Garante presença da fatura atual e próxima mesmo se vazias
  ensureInvoice(currentInvoiceMonth);
  ensureInvoice(nextInvoiceMonth);

  transactions.forEach((tx) => {
    if (tx.cardId !== card.id) return;
    const ym = resolveTxInvoiceMonth(tx, card);
    const inv = ensureInvoice(ym);

    if (tx.type === 'expense') {
      inv.items.push(tx);
      inv.totalCents += Number(tx.totalCents) || 0;
    } else if (tx.type === 'chargeback') {
      inv.items.push(tx);
      inv.totalCents -= Number(tx.totalCents) || 0;
    } else if (tx.type === 'invoice_payment') {
      inv.payments.push(tx);
      inv.paidCents += Number(tx.totalCents) || 0;
    }
  });

  // Finaliza status e saldo em aberto de cada fatura
  const invoices = Object.values(invoiceMap)
    .map((inv) => {
      const remainingCents = Math.max(0, inv.totalCents - inv.paidCents);
      let status = 'open';
      if (inv.totalCents <= 0) {
        status = inv.month > currentInvoiceMonth ? 'future' : 'empty';
      } else if (remainingCents === 0) {
        status = 'paid';
      } else if (inv.month < currentInvoiceMonth) {
        // Meses passados sem pagamento registrado no demo anterior a Nov/26 consideramos quitados se < 2026-11
        if (inv.month < '2026-11' && inv.payments.length === 0) {
          status = 'paid';
        } else {
          status = 'overdue';
        }
      } else if (inv.month === currentInvoiceMonth) {
        status = referenceDateISO >= inv.closingDate ? 'closed' : 'open';
      } else {
        status = 'future';
      }

      const openBalanceCents = status === 'paid' ? 0 : remainingCents;

      return {
        ...inv,
        openBalanceCents,
        status,
      };
    })
    .sort((a, b) => a.month.localeCompare(b.month));

  const currentInvoice = invoices.find((i) => i.month === currentInvoiceMonth) || ensureInvoice(currentInvoiceMonth);
  const nextInvoice = invoices.find((i) => i.month === nextInvoiceMonth) || ensureInvoice(nextInvoiceMonth);

  const openCurrentAndPastCents = invoices
    .filter((i) => i.month <= currentInvoiceMonth)
    .reduce((sum, i) => sum + i.openBalanceCents, 0);

  const futureCommitmentsCents = invoices
    .filter((i) => i.month > currentInvoiceMonth)
    .reduce((sum, i) => sum + i.openBalanceCents, 0);

  const usedLimitCents = openCurrentAndPastCents + futureCommitmentsCents;
  const availableLimitCents = Math.max(0, (card.limitCents || 0) - usedLimitCents);
  const usagePct = card.limitCents > 0 ? Math.min(100, (usedLimitCents / card.limitCents) * 100) : 0;

  return {
    currentInvoiceMonth,
    nextInvoiceMonth,
    currentInvoice,
    nextInvoice,
    invoices,
    openCurrentAndPastCents,
    futureCommitmentsCents,
    usedLimitCents,
    availableLimitCents,
    usagePct,
  };
};

/**
 * Motor Contábil de Finanças Compartilhadas (Etapa 5).
 * Regras de integridade aplicadas:
 * - Distingue valor total da despesa, responsabilidade econômica individual e valor efetivamente pago.
 * - Reembolsos/acertos abatem valores a receber e a pagar sem duplicar receitas ou despesas.
 */
const computeSharedFinances = (db, periodFilter = 'all') => {
  const participants = db.participants || [];
  const owner = participants.find((p) => p.isOwner) || participants[0] || { id: 'prt_owner', name: 'Você' };
  const defaultOther = participants.find((p) => p.id !== owner.id);

  const sharedExpenses = (db.transactions || []).filter((tx) => {
    if (tx.scope !== 'shared' || tx.type !== 'expense') return false;
    if (periodFilter !== 'all' && tx.period !== periodFilter) return false;
    return true;
  });

  const settlements = (db.sharedSettlements || []).filter((s) => {
    if (periodFilter !== 'all' && s.period !== periodFilter) return false;
    return true;
  });

  // Inicializa acumuladores por participante
  const byParticipant = {};
  participants.forEach((p) => {
    byParticipant[p.id] = {
      participant: p,
      totalPaidCents: 0,
      totalOwedCents: 0,
      settledOutCents: 0, // Reembolsos que este participante pagou
      settledInCents: 0,  // Reembolsos que este participante recebeu
      // Saldo bilateral direto com o titular (positivo = participante deve ao titular; negativo = titular deve ao participante)
      balanceWithOwnerCents: 0,
    };
  });

  const ensurePrt = (id) => {
    if (!byParticipant[id]) {
      byParticipant[id] = {
        participant: { id, name: 'Participante', color: '#64748b', isOwner: id === owner.id },
        totalPaidCents: 0,
        totalOwedCents: 0,
        settledOutCents: 0,
        settledInCents: 0,
        balanceWithOwnerCents: 0,
      };
    }
    return byParticipant[id];
  };

  let totalSharedSpentCents = 0;

  const normalizedExpenses = sharedExpenses.map((tx) => {
    const total = Number(tx.totalCents) || 0;
    totalSharedSpentCents += total;

    const payerId = tx.paidByParticipantId || owner.id;
    ensurePrt(payerId).totalPaidCents += total;

    // Resolve rateio (splits explícitos ou fallback a partir de userShareCents)
    let splits = Array.isArray(tx.splits) && tx.splits.length > 0 ? tx.splits : null;
    if (!splits) {
      const ownerShare = Number(tx.userShareCents) || Math.round(total / 2);
      const otherShare = Math.max(0, total - ownerShare);
      const ownerPct = total > 0 ? Math.round((ownerShare / total) * 100) : 50;
      splits = [{ participantId: owner.id, pct: ownerPct, amountCents: ownerShare }];
      if (defaultOther) {
        splits.push({
          participantId: defaultOther.id,
          pct: Math.max(0, 100 - ownerPct),
          amountCents: otherShare,
        });
      }
    }

    splits.forEach((sp) => {
      const amt = Number(sp.amountCents) || 0;
      ensurePrt(sp.participantId).totalOwedCents += amt;

      // Atualiza saldo bilateral com o titular
      if (payerId === owner.id && sp.participantId !== owner.id) {
        // Titular pagou -> outro participante deve sua cota ao titular
        ensurePrt(sp.participantId).balanceWithOwnerCents += amt;
      } else if (payerId !== owner.id && sp.participantId === owner.id) {
        // Outro participante pagou -> titular deve sua cota ao pagador
        ensurePrt(payerId).balanceWithOwnerCents -= amt;
      }
    });

    const ownerSplit = splits.find((s) => s.participantId === owner.id);
    const ownerShareCents = ownerSplit ? ownerSplit.amountCents : Number(tx.userShareCents) || 0;
    const payerName = ensurePrt(payerId).participant.name;

    return {
      ...tx,
      paidByParticipantId: payerId,
      payerName,
      splits,
      ownerShareCents,
    };
  });

  // Aplica reembolsos/acertos registrados
  settlements.forEach((stl) => {
    const amt = Number(stl.amountCents) || 0;
    ensurePrt(stl.fromParticipantId).settledOutCents += amt;
    ensurePrt(stl.toParticipantId).settledInCents += amt;

    if (stl.toParticipantId === owner.id && stl.fromParticipantId !== owner.id) {
      // Participante pagou reembolso ao titular -> reduz saldo que ele devia ao titular
      ensurePrt(stl.fromParticipantId).balanceWithOwnerCents -= amt;
    } else if (stl.fromParticipantId === owner.id && stl.toParticipantId !== owner.id) {
      // Titular pagou reembolso ao participante -> reduz dívida do titular (soma no saldo bilateral)
      ensurePrt(stl.toParticipantId).balanceWithOwnerCents += amt;
    }
  });

  const participantSummaries = Object.values(byParticipant).map((entry) => {
    const netPositionCents =
      entry.totalPaidCents + entry.settledOutCents - entry.totalOwedCents - entry.settledInCents;
    return {
      ...entry,
      netPositionCents,
    };
  });

  const ownerSummary = participantSummaries.find((p) => p.participant.id === owner.id) || {
    participant: owner,
    totalPaidCents: 0,
    totalOwedCents: 0,
    settledOutCents: 0,
    settledInCents: 0,
    netPositionCents: 0,
  };

  let totalReceivableCents = 0;
  let totalPayableCents = 0;
  participantSummaries.forEach((p) => {
    if (p.participant.id === owner.id) return;
    if (p.balanceWithOwnerCents > 0) totalReceivableCents += p.balanceWithOwnerCents;
    else if (p.balanceWithOwnerCents < 0) totalPayableCents += Math.abs(p.balanceWithOwnerCents);
  });

  return {
    owner,
    expenses: normalizedExpenses,
    settlements,
    participantSummaries,
    totalSharedSpentCents,
    ownerPaidCents: ownerSummary.totalPaidCents,
    ownerOwedCents: ownerSummary.totalOwedCents,
    totalReceivableCents,
    totalPayableCents,
    netBalanceCents: totalReceivableCents - totalPayableCents,
  };
};

/**
 * Motor de Orçamento Mensal (Etapa 6).
 * Calcula realizado vs. planejado por categoria/subcategoria, projeção mensal,
 * alertas de 80%, 90%, 100% e ultrapassado, e comparativo com o mês anterior.
 */
const computeBudgetMetrics = (db, period) => {
  const prevPeriod = addMonthsToYYYYMM(period, -1);
  const budgetsForPeriod = (db.budgets || []).filter((b) => b.period === period);
  const todayISO = getTodayISO();
  const isCurrentMonth = period === todayISO.slice(0, 7);
  const [y, m] = period.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const elapsedDays = isCurrentMonth ? Math.max(1, Number(todayISO.slice(8, 10))) : daysInMonth;

  const getActualFor = (targetPeriod, categoryId, subcategoryId) => {
    return (db.transactions || [])
      .filter((tx) => {
        if (tx.type !== 'expense' || tx.period !== targetPeriod) return false;
        if (tx.categoryId !== categoryId) return false;
        if (subcategoryId && tx.subcategoryId !== subcategoryId) return false;
        return true;
      })
      .reduce((sum, tx) => sum + (Number(tx.userShareCents) || 0), 0);
  };

  const items = budgetsForPeriod.map((b) => {
    const cat = db.categories.find((c) => c.id === b.categoryId);
    const sub = b.subcategoryId
      ? (cat?.subcategories || []).find((s) => s.id === b.subcategoryId)
      : null;

    const plannedCents = Number(b.plannedCents) || 0;
    const actualCents = getActualFor(period, b.categoryId, b.subcategoryId);
    const prevActualCents = getActualFor(prevPeriod, b.categoryId, b.subcategoryId);
    const availableCents = plannedCents - actualCents;
    const pctUsed = plannedCents > 0 ? (actualCents / plannedCents) * 100 : 0;
    const projectedCents = isCurrentMonth
      ? Math.round((actualCents / elapsedDays) * daysInMonth)
      : actualCents;

    let alertLevel = 'ok';
    let statusLabel = 'Dentro do limite';
    if (pctUsed > 100) {
      alertLevel = 'exceeded';
      statusLabel = 'Orçamento ultrapassado';
    } else if (pctUsed >= 100) {
      alertLevel = 'limit_100';
      statusLabel = '100% atingido';
    } else if (pctUsed >= 90) {
      alertLevel = 'warning_90';
      statusLabel = 'Alerta 90%';
    } else if (pctUsed >= 80) {
      alertLevel = 'warning_80';
      statusLabel = 'Alerta 80%';
    }

    return {
      ...b,
      categoryName: cat?.name || 'Categoria',
      categoryColor: sub?.color || cat?.color || '#4f46e5',
      subcategoryName: sub?.name || null,
      plannedCents,
      actualCents,
      prevActualCents,
      availableCents,
      pctUsed,
      projectedCents,
      alertLevel,
      statusLabel,
    };
  });

  const totalPlannedCents = items.reduce((s, i) => s + i.plannedCents, 0);
  const totalActualCents = items.reduce((s, i) => s + i.actualCents, 0);
  const totalAvailableCents = totalPlannedCents - totalActualCents;
  const totalPctUsed = totalPlannedCents > 0 ? (totalActualCents / totalPlannedCents) * 100 : 0;

  const alerts = items.filter((i) => i.alertLevel !== 'ok');

  return {
    period,
    prevPeriod,
    items,
    alerts,
    totalPlannedCents,
    totalActualCents,
    totalAvailableCents,
    totalPctUsed,
  };
};

/**
 * Motor de Fluxo de Caixa Projetado (Etapa 6).
 * Regra de integridade financeira:
 * - Compras e parcelas no cartão NÃO entram como saída de caixa na data da compra.
 * - O impacto no caixa ocorre exclusivamente na data de vencimento da fatura do cartão,
 *   evitando qualquer contabilização duplicada entre compras, parcelas e faturas.
 */
const computeCashFlowProjection = (db, horizonDays = 60, granularity = 'monthly') => {
  const todayISO = getTodayISO();
  const endDateISO = addDaysISO(todayISO, horizonDays);

  const activeAccounts = (db.accounts || []).filter((a) => a.status === 'active');
  const initialBalanceCents = activeAccounts.reduce(
    (sum, acc) => sum + computeAccountCurrentBalance(acc, db.transactions),
    0
  );

  // Coleta eventos de caixa no horizonte [todayISO, endDateISO]
  const events = [];

  // 1) Movimentações pendentes/agendadas diretamente em conta bancária (sem cartão)
  (db.transactions || []).forEach((tx) => {
    if (tx.cardId || !tx.accountId || tx.type === 'transfer') return;
    const effDate = tx.dueDate || tx.date;
    if (!effDate || effDate < todayISO || effDate > endDateISO) return;

    const isRealized = tx.status === 'liquidado';
    const isInflow =
      tx.type === 'income' || tx.type === 'redemption' || tx.type === 'refund' || tx.type === 'chargeback';
    const isOutflow =
      tx.type === 'expense' ||
      tx.type === 'investment' ||
      tx.type === 'invoice_payment' ||
      tx.type === 'settlement_out';

    if (!isInflow && !isOutflow) return;

    events.push({
      id: `cf_tx_${tx.id}`,
      date: effDate,
      description: tx.description,
      source: 'Lançamento',
      direction: isInflow ? 'in' : 'out',
      status: isRealized ? 'realized' : 'planned',
      amountCents: Number(tx.totalCents) || 0,
    });
  });

  // 2) Faturas em aberto e futuras dos cartões de crédito (na data de vencimento)
  (db.cards || []).forEach((card) => {
    const metrics = computeCardMetrics(card, db.transactions, todayISO);
    metrics.invoices.forEach((inv) => {
      if (inv.openBalanceCents <= 0) return;
      if (inv.dueDate < todayISO || inv.dueDate > endDateISO) return;
      events.push({
        id: `cf_inv_${card.id}_${inv.month}`,
        date: inv.dueDate,
        description: `Fatura ${card.name} (${formatMonthYearBR(inv.month)})`,
        source: 'Fatura Cartão',
        direction: 'out',
        status: 'planned',
        amountCents: inv.openBalanceCents,
      });
    });
  });

  // 3) Recorrências ativas vinculadas a conta bancária (exclui recorrências de cartão para não duplicar fatura)
  (db.recurrences || []).forEach((rec) => {
    if (!rec.active || rec.cardId) return;
    const occs = generateRecurrenceOccurrences(rec, todayISO, endDateISO);
    occs.forEach((occDate) => {
      const occMonth = occDate.slice(0, 7);
      // Evita duplicar se já existe lançamento gerado para esta recorrência ou mesma descrição/mês
      const alreadyExists = (db.transactions || []).some(
        (tx) =>
          (tx.recurrenceId === rec.id && tx.period === occMonth) ||
          (tx.period === occMonth &&
            tx.type === rec.type &&
            tx.totalCents === rec.amountCents &&
            tx.description.toLowerCase().includes(rec.description.toLowerCase().slice(0, 12)))
      );
      if (alreadyExists) return;

      events.push({
        id: `cf_rec_${rec.id}_${occDate}`,
        date: occDate,
        description: `${rec.description} (Recorrência)`,
        source: 'Recorrência',
        direction: rec.type === 'income' ? 'in' : 'out',
        status: 'planned',
        amountCents: Number(rec.amountCents) || 0,
      });
    });
  });

  // Função auxiliar para determinar a chave e rótulo do bucket
  const getBucketMeta = (isoDate) => {
    if (granularity === 'daily') {
      return { key: isoDate, label: `${isoDate.slice(8, 10)}/${isoDate.slice(5, 7)}` };
    }
    if (granularity === 'weekly') {
      const [y, m, d] = isoDate.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const dayOfWeek = dt.getDay(); // 0..6
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const mondayISO = addDaysISO(isoDate, diffToMonday);
      return { key: mondayISO, label: `Sem ${mondayISO.slice(8, 10)}/${mondayISO.slice(5, 7)}` };
    }
    if (granularity === 'annual') {
      const yr = isoDate.slice(0, 4);
      return { key: yr, label: yr };
    }
    // monthly
    const ym = isoDate.slice(0, 7);
    return { key: ym, label: formatMonthYearBR(ym) };
  };

  // Garante buckets contínuos dentro do horizonte
  const bucketMap = new Map();
  let cursor = todayISO;
  let guard = 0;
  const stepDays =
    granularity === 'daily' ? 1 : granularity === 'weekly' ? 7 : granularity === 'annual' ? 90 : 15;
  while (cursor <= endDateISO && guard < 400) {
    const meta = getBucketMeta(cursor);
    if (!bucketMap.has(meta.key)) {
      bucketMap.set(meta.key, {
        key: meta.key,
        label: meta.label,
        plannedInCents: 0,
        realizedInCents: 0,
        plannedOutCents: 0,
        realizedOutCents: 0,
        events: [],
      });
    }
    cursor = addDaysISO(cursor, stepDays);
    guard += 1;
  }

  // Distribui eventos nos buckets
  events
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach((ev) => {
      const meta = getBucketMeta(ev.date);
      if (!bucketMap.has(meta.key)) {
        bucketMap.set(meta.key, {
          key: meta.key,
          label: meta.label,
          plannedInCents: 0,
          realizedInCents: 0,
          plannedOutCents: 0,
          realizedOutCents: 0,
          events: [],
        });
      }
      const b = bucketMap.get(meta.key);
      b.events.push(ev);
      if (ev.direction === 'in') {
        if (ev.status === 'realized') b.realizedInCents += ev.amountCents;
        else b.plannedInCents += ev.amountCents;
      } else {
        if (ev.status === 'realized') b.realizedOutCents += ev.amountCents;
        else b.plannedOutCents += ev.amountCents;
      }
    });

  // Calcula saldos acumulados (real e projetado)
  let runningProjected = initialBalanceCents;
  let runningReal = initialBalanceCents;
  let minProjectedBalanceCents = initialBalanceCents;

  const buckets = Array.from(bucketMap.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((b) => {
      const openingProjectedCents = runningProjected;
      const totalIn = b.plannedInCents + b.realizedInCents;
      const totalOut = b.plannedOutCents + b.realizedOutCents;
      runningProjected = runningProjected + totalIn - totalOut;
      runningReal = runningReal + b.realizedInCents - b.realizedOutCents;
      if (runningProjected < minProjectedBalanceCents) {
        minProjectedBalanceCents = runningProjected;
      }

      return {
        ...b,
        openingProjectedCents,
        totalInCents: totalIn,
        totalOutCents: totalOut,
        closingProjectedCents: runningProjected,
        closingRealCents: runningReal,
      };
    });

  const totalPlannedInCents = buckets.reduce((s, b) => s + b.plannedInCents, 0);
  const totalRealizedInCents = buckets.reduce((s, b) => s + b.realizedInCents, 0);
  const totalPlannedOutCents = buckets.reduce((s, b) => s + b.plannedOutCents, 0);
  const totalRealizedOutCents = buckets.reduce((s, b) => s + b.realizedOutCents, 0);

  return {
    todayISO,
    endDateISO,
    initialBalanceCents,
    finalProjectedBalanceCents: runningProjected,
    minProjectedBalanceCents,
    totalPlannedInCents,
    totalRealizedInCents,
    totalPlannedOutCents,
    totalRealizedOutCents,
    buckets,
    eventsCount: events.length,
  };
};

/**
 * Motor Consolidado de Patrimônio Líquido (Etapa 7).
 * Regra de integridade financeira #10:
 * - Agrega ativos e passivos sem duplicidade entre contas, investimentos, cartões e rateios.
 * - Patrimônio Líquido = Ativos Totais - Passivos Totais.
 */
const computeNetWorthSummary = (db) => {
  const activeAccounts = (db.accounts || []).filter((a) => a.status === 'active');
  const accountsBalanceCents = activeAccounts.reduce(
    (sum, acc) => sum + computeAccountCurrentBalance(acc, db.transactions || []),
    0
  );

  const investmentsList = Array.isArray(db.investments) ? db.investments : [];
  const investmentsAppliedCents = investmentsList.reduce(
    (sum, inv) => sum + (Number(inv.appliedCents) || 0),
    0
  );
  const investmentsCurrentCents =
    investmentsList.length > 0
      ? investmentsList.reduce((sum, inv) => sum + (Number(inv.currentValueCents) || 0), 0)
      : Number(db.investmentsTotalCents) || 0;

  const liquidInvestmentsCents = investmentsList
    .filter((inv) => inv.liquidity === 'D+0' || inv.liquidity === 'D+1')
    .reduce((sum, inv) => sum + (Number(inv.currentValueCents) || 0), 0);

  const sharedSummary = computeSharedFinances(db, 'all');
  const sharedReceivableCents = sharedSummary.totalReceivableCents;
  const sharedPayableCents = sharedSummary.totalPayableCents;

  const otherAssetsCents = (db.otherAssets || []).reduce(
    (sum, a) => sum + (Number(a.valueCents) || 0),
    0
  );

  const cardsMetrics = (db.cards || []).reduce(
    (acc, card) => {
      const m = computeCardMetrics(card, db.transactions || []);
      return {
        openInvoices: acc.openInvoices + m.openCurrentAndPastCents,
        futureInstallments: acc.futureInstallments + m.futureCommitmentsCents,
      };
    },
    { openInvoices: 0, futureInstallments: 0 }
  );

  const cardsLiabilityCents =
    (db.cards || []).length > 0
      ? cardsMetrics.openInvoices + cardsMetrics.futureInstallments
      : (db.liabilities?.openInvoicesCents || 0) + (db.liabilities?.futureInstallmentsCents || 0);

  const otherLiabilitiesCents = (db.otherLiabilities || []).reduce(
    (sum, l) => sum + (Number(l.balanceCents) || 0),
    0
  );

  const totalAssetsCents =
    accountsBalanceCents + investmentsCurrentCents + sharedReceivableCents + otherAssetsCents;
  const totalLiabilitiesCents = cardsLiabilityCents + sharedPayableCents + otherLiabilitiesCents;
  const netWorthCents = totalAssetsCents - totalLiabilitiesCents;
  const debtRatioPct = totalAssetsCents > 0 ? (totalLiabilitiesCents / totalAssetsCents) * 100 : 0;
  const availableLiquidityCents = Math.max(0, accountsBalanceCents) + liquidInvestmentsCents;

  return {
    accountsBalanceCents,
    investmentsAppliedCents,
    investmentsCurrentCents,
    investmentsProfitCents: investmentsCurrentCents - investmentsAppliedCents,
    investmentsReturnPct:
      investmentsAppliedCents > 0
        ? ((investmentsCurrentCents - investmentsAppliedCents) / investmentsAppliedCents) * 100
        : 0,
    sharedReceivableCents,
    otherAssetsCents,
    cardsOpenInvoicesCents: cardsMetrics.openInvoices,
    cardsFutureInstallmentsCents: cardsMetrics.futureCommitmentsCents,
    cardsLiabilityCents,
    sharedPayableCents,
    otherLiabilitiesCents,
    totalAssetsCents,
    totalLiabilitiesCents,
    netWorthCents,
    debtRatioPct,
    availableLiquidityCents,
  };
};

/**
 * Suite de Testes Automatizados de Integridade Financeira (Etapa 10).
 * Valida em tempo real as regras contábeis obrigatórias sobre a base atual.
 */
const runFinancialIntegrityTests = (db) => {
  const txs = db.transactions || [];
  const nw = computeNetWorthSummary(db);
  const dupIds = detectDuplicateTransactionIds(txs);

  const nonIntegerCents = txs.filter(
    (t) => !Number.isInteger(Number(t.totalCents)) || !Number.isInteger(Number(t.userShareCents))
  );

  const invalidTransfers = txs.filter(
    (t) => t.type === 'transfer' && (!t.accountId || !t.toAccountId || t.accountId === t.toAccountId)
  );

  const invoicePaymentsWithCategory = txs.filter(
    (t) => t.type === 'invoice_payment' && t.categoryId !== null
  );

  const investmentsAsConsumption = txs.filter(
    (t) => (t.type === 'investment' || t.type === 'redemption') && t.categoryId !== null
  );

  const accountIds = new Set((db.accounts || []).map((a) => a.id));
  const cardIds = new Set((db.cards || []).map((c) => c.id));
  const orphanRefs = txs.filter(
    (t) =>
      (t.accountId && !accountIds.has(t.accountId)) ||
      (t.toAccountId && !accountIds.has(t.toAccountId)) ||
      (t.cardId && !cardIds.has(t.cardId))
  );

  const invalidSplits = txs.filter((t) => {
    if (t.scope !== 'shared' || !Array.isArray(t.splits) || t.splits.length === 0) return false;
    const sum = t.splits.reduce((s, sp) => s + (Number(sp.amountCents) || 0), 0);
    return Math.abs(sum - (Number(t.totalCents) || 0)) > 1;
  });

  const balanceEquationOk = nw.netWorthCents === nw.totalAssetsCents - nw.totalLiabilitiesCents;

  return [
    {
      id: 'precision',
      name: 'Precisão Monetária em Centavos Inteiros',
      passed: nonIntegerCents.length === 0,
      detail:
        nonIntegerCents.length === 0
          ? `${txs.length} lançamento(s) validado(s) sem erro de ponto flutuante.`
          : `${nonIntegerCents.length} registro(s) com valor não inteiro.`,
    },
    {
      id: 'transfers',
      name: 'Integridade de Transferências entre Contas',
      passed: invalidTransfers.length === 0,
      detail:
        invalidTransfers.length === 0
          ? 'Transferências isoladas do resultado econômico e com origem/destino válidos.'
          : `${invalidTransfers.length} transferência(s) inconsistente(s).`,
    },
    {
      id: 'invoices',
      name: 'Sem Dupla Contagem em Pagamentos de Fatura',
      passed: invoicePaymentsWithCategory.length === 0,
      detail:
        invoicePaymentsWithCategory.length === 0
          ? 'Pagamentos de fatura baixam o caixa sem gerar nova despesa.'
          : `${invoicePaymentsWithCategory.length} pagamento(s) classificado(s) indevidamente.`,
    },
    {
      id: 'investments',
      name: 'Aportes e Resgates Separados de Consumo',
      passed: investmentsAsConsumption.length === 0,
      detail:
        investmentsAsConsumption.length === 0
          ? 'Movimentações de investimento não distorcem despesas ou receitas.'
          : `${investmentsAsConsumption.length} registro(s) fora do padrão.`,
    },
    {
      id: 'refs',
      name: 'Integridade Referencial (Contas e Cartões)',
      passed: orphanRefs.length === 0,
      detail:
        orphanRefs.length === 0
          ? 'Todos os lançamentos apontam para contas e cartões existentes.'
          : `${orphanRefs.length} lançamento(s) com referência órfã.`,
    },
    {
      id: 'splits',
      name: 'Fechamento Exato dos Rateios Compartilhados',
      passed: invalidSplits.length === 0,
      detail:
        invalidSplits.length === 0
          ? 'A soma das cotas de cada despesa compartilhada fecha com o valor total.'
          : `${invalidSplits.length} rateio(s) com divergência de centavos.`,
    },
    {
      id: 'networth',
      name: 'Equação Patrimonial (Ativos − Passivos = PL)',
      passed: balanceEquationOk,
      detail: balanceEquationOk
        ? `Validado: ${formatBRL(nw.totalAssetsCents)} − ${formatBRL(
            nw.totalLiabilitiesCents
          )} = ${formatBRL(nw.netWorthCents)}.`
        : 'Divergência detectada no cálculo patrimonial.',
    },
    {
      id: 'duplicates',
      name: 'Verificação de Lançamentos Duplicados',
      passed: dupIds.size === 0,
      detail:
        dupIds.size === 0
          ? 'Nenhuma duplicidade suspeita detectada na base.'
          : `${dupIds.size} lançamento(s) potencialmente duplicado(s) para revisão.`,
    },
  ];
};

// ============================================================================
// 5. TOKENS DE DESIGN (MODO CLARO E MODO ESCURO)
// ============================================================================

const getTheme = (isDark) =>
  isDark
    ? {
        bgApp: 'bg-slate-950 text-slate-100',
        bgSidebar: 'bg-slate-900 border-slate-800',
        bgHeader: 'bg-slate-900/80 border-slate-800',
        bgCard: 'bg-slate-900 border-slate-800',
        bgSubtle: 'bg-slate-800/60',
        bgHover: 'hover:bg-slate-800/80',
        border: 'border-slate-800',
        textPrimary: 'text-slate-100',
        textSecondary: 'text-slate-400',
        textMuted: 'text-slate-500',
        inputBg: 'bg-slate-900 border-slate-700 text-slate-100 focus:border-indigo-500',
        chartGrid: '#1e293b',
        chartAxis: '#94a3b8',
        tooltipBg: '#0f172a',
        tooltipBorder: '#334155',
      }
    : {
        bgApp: 'bg-slate-50 text-slate-900',
        bgSidebar: 'bg-white border-slate-200/80',
        bgHeader: 'bg-white/80 border-slate-200/80',
        bgCard: 'bg-white border-slate-200/80',
        bgSubtle: 'bg-slate-100/80',
        bgHover: 'hover:bg-slate-100/80',
        border: 'border-slate-200/80',
        textPrimary: 'text-slate-900',
        textSecondary: 'text-slate-500',
        textMuted: 'text-slate-400',
        inputBg: 'bg-white border-slate-200 text-slate-800 focus:border-indigo-500',
        chartGrid: '#e2e8f0',
        chartAxis: '#64748b',
        tooltipBg: '#ffffff',
        tooltipBorder: '#e2e8f0',
      };

// ============================================================================
// 6. COMPONENTES REUTILIZÁVEIS DE INTERFACE
// ============================================================================

/**
 * Error Boundary Global para evitar tela branca em caso de erro inesperado.
 */
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Erro inesperado de renderização.' };
  }
  componentDidCatch(error, info) {
    console.error('Vértice ErrorBoundary:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-slate-100">
          <div className="max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center shadow-xl">
            <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
            <h2 className="mt-3 text-lg font-semibold">Ops! Algo inesperado aconteceu</h2>
            <p className="mt-2 text-xs text-slate-400">{this.state.message}</p>
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            >
              Tentar Recuperar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const KpiCard = ({ title, value, subtitle, icon: Icon, tone = 'neutral', trend, theme }) => {
  const toneStyles = {
    neutral: {
      valueColor: theme.textPrimary,
      iconWrap: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
    },
    positive: {
      valueColor: 'text-emerald-600 dark:text-emerald-400',
      iconWrap: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    negative: {
      valueColor: 'text-rose-600 dark:text-rose-400',
      iconWrap: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    },
    accent: {
      valueColor: 'text-indigo-600 dark:text-indigo-400',
      iconWrap: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    },
  };

  const currentTone = toneStyles[tone] || toneStyles.neutral;

  return (
    <div className={`rounded-2xl border p-5 transition-all duration-200 hover:shadow-sm ${theme.bgCard}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-xs font-medium uppercase tracking-wider ${theme.textSecondary}`}>
            {title}
          </p>
          <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${currentTone.valueColor}`}>
            {value}
          </p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${currentTone.iconWrap}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <span className={`truncate ${theme.textSecondary}`}>{subtitle}</span>
        {trend && (
          <span
            className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 font-medium ${
              trend.positive
                ? 'bg-emerald-500/10 text-emerald-600'
                : 'bg-rose-500/10 text-rose-600'
            }`}
          >
            {trend.positive ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5" />
            )}
            {trend.label}
          </span>
        )}
      </div>
    </div>
  );
};

const CustomChartTooltip = ({ active, payload, label, isDark }) => {
  if (!active || !payload || !payload.length) return null;
  const theme = getTheme(isDark);

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 shadow-lg text-xs ${theme.bgCard}`}
      style={{
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
      }}
    >
      {label && <p className={`mb-1.5 font-semibold ${theme.textPrimary}`}>{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color || entry.payload?.fill }}
              />
              <span className={theme.textSecondary}>{entry.name}:</span>
            </span>
            <span className={`font-semibold tabular-nums ${theme.textPrimary}`}>
              {formatBRL(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Modal genérico reutilizável (responsivo com scroll interno).
 */
const Modal = ({ isOpen, onClose, title, subtitle, children, theme, maxWidth = 'max-w-lg' }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div
        className={`flex max-h-[90vh] w-full flex-col rounded-2xl border shadow-2xl ${maxWidth} ${theme.bgCard}`}
      >
        <div className={`flex items-start justify-between gap-4 border-b px-6 py-4 ${theme.border}`}>
          <div>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>{title}</h3>
            {subtitle && <p className={`mt-0.5 text-xs ${theme.textSecondary}`}>{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className={`rounded-lg p-1.5 transition ${theme.bgHover} ${theme.textSecondary}`}
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

/**
 * Modal de Confirmação Seguro (substitui qualquer uso de window.confirm).
 */
const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmar',
  tone = 'danger',
  theme,
}) => {
  if (!isOpen) return null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} theme={theme} maxWidth="max-w-md">
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            tone === 'danger'
              ? 'bg-rose-500/10 text-rose-600'
              : 'bg-amber-500/10 text-amber-600'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <button
          onClick={onClose}
          className={`rounded-xl border px-4 py-2 text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
        >
          Cancelar
        </button>
        <button
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`rounded-xl px-4 py-2 text-xs font-medium text-white transition ${
            tone === 'danger'
              ? 'bg-rose-600 hover:bg-rose-700'
              : 'bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
};

/**
 * Toast de feedback discreto (substitui alert()).
 */
const ToastBanner = ({ toast, onDismiss }) => {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl">
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
          isError ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
        }`}
      >
        {isError ? <AlertTriangle className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
      </span>
      <span className="leading-snug">{toast.message}</span>
      <button onClick={onDismiss} className="ml-1 text-slate-400 hover:text-white" aria-label="Fechar aviso">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

const ModuleRoadmapPlaceholder = ({ moduleInfo, theme, onBackToDashboard }) => {
  const Icon = moduleInfo.icon;
  return (
    <div className={`mx-auto max-w-2xl rounded-2xl border p-8 text-center ${theme.bgCard}`}>
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600">
        <Icon className="h-7 w-7" />
      </div>
      <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-600">
        <Lock className="h-3.5 w-3.5" />
        Planejado para a Etapa {moduleInfo.stage}
      </div>
      <h2 className={`mt-3 text-xl font-semibold ${theme.textPrimary}`}>
        Módulo {moduleInfo.label}
      </h2>
      <p className={`mt-2 text-sm leading-relaxed ${theme.textSecondary}`}>
        A navegação e a estrutura de dados deste módulo já estão previstas na arquitetura. Conforme
        nosso plano incremental, a interface completa será construída na{' '}
        <strong>Etapa {moduleInfo.stage}</strong>.
        {moduleInfo.id === 'cards' && (
          <>
            {' '}
            Enquanto isso, você já pode cadastrar seus cartões de crédito em{' '}
            <strong>Cadastros & Base → Cartões</strong>.
          </>
        )}
      </p>
      <div className="mt-6">
        <button
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
        >
          <LayoutDashboard className="h-4 w-4" />
          Voltar ao Dashboard
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 6.5 MODAL DE LANÇAMENTO (CRIAR / EDITAR) — ETAPA 3
// ============================================================================

const MAX_ATTACHMENT_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB por arquivo (limite seguro para localStorage)

const TransactionFormModal = ({
  isOpen,
  onClose,
  editingTx,
  db,
  onSave,
  onQuickSaveCategory,
  onQuickSaveAccount,
  theme,
  isDark,
}) => {
  const activeAccounts = useMemo(
    () => db.accounts.filter((a) => a.status === 'active'),
    [db.accounts]
  );
  const activeCards = useMemo(
    () => db.cards.filter((c) => c.status !== 'archived'),
    [db.cards]
  );

  const buildInitialForm = (tx) => {
    if (tx) {
      const sharePct =
        tx.totalCents > 0 ? Math.round((tx.userShareCents / tx.totalCents) * 100) : 100;
      return {
        type: tx.type || 'expense',
        description: tx.description || '',
        totalStr: formatCentsToInput(tx.totalCents),
        date: tx.date || getTodayISO(),
        period: tx.period || (tx.date ? tx.date.slice(0, 7) : getTodayISO().slice(0, 7)),
        dueDate: tx.dueDate || tx.date || getTodayISO(),
        settlementDate: tx.settlementDate || tx.date || getTodayISO(),
        categoryId: tx.categoryId || '',
        subcategoryId: tx.subcategoryId || '',
        paymentMethod: tx.paymentMethod || (tx.cardId ? 'credit_card' : 'pix'),
        installmentType: tx.installmentType || 'single',
        installmentsCount: String(tx.installmentsCount || 2),
        accountId: tx.accountId || '',
        toAccountId: tx.toAccountId || '',
        cardId: tx.cardId || '',
        scope: tx.scope || 'individual',
        userSharePct: String(tx.scope === 'shared' ? sharePct : 100),
        essential: tx.essential !== undefined ? Boolean(tx.essential) : true,
        status: tx.status || 'liquidado',
        notes: tx.notes || '',
        attachments: Array.isArray(tx.attachments) ? tx.attachments : [],
      };
    }

    const today = getTodayISO();
    const defaultAccId = activeAccounts[0]?.id || '';
    const secondAccId = activeAccounts[1]?.id || '';
    const defaultExpCat = db.categories.find((c) => c.type === 'expense');

    return {
      type: 'expense',
      description: '',
      totalStr: '',
      date: today,
      period: today.slice(0, 7),
      dueDate: today,
      settlementDate: today,
      categoryId: defaultExpCat?.id || '',
      subcategoryId: '',
      paymentMethod: 'pix',
      installmentType: 'single',
      installmentsCount: '2',
      accountId: defaultAccId,
      toAccountId: secondAccId,
      cardId: activeCards[0]?.id || '',
      scope: 'individual',
      userSharePct: '50',
      essential: defaultExpCat ? Boolean(defaultExpCat.essentialDefault) : true,
      status: 'liquidado',
      notes: '',
      attachments: [],
    };
  };

  const [form, setForm] = useState(() => buildInitialForm(editingTx));
  const [errors, setErrors] = useState({});

  // Sub-painéis inline para criação/edição rápida dentro do lançamento
  const [inlinePanel, setInlinePanel] = useState(null); // null | 'new_cat' | 'edit_cat_color' | 'new_sub' | 'edit_sub_color' | 'new_acc'
  const [quickCat, setQuickCat] = useState({ name: '', color: COLOR_SWATCHES[1], essentialDefault: true });
  const [quickSub, setQuickSub] = useState({ name: '', color: COLOR_SWATCHES[2] });
  const [quickAcc, setQuickAcc] = useState({
    institution: '',
    name: '',
    type: 'checking',
    initialBalanceStr: '0,00',
    targetField: 'accountId',
  });
  const [quickError, setQuickError] = useState('');
  const [attachmentError, setAttachmentError] = useState('');
  const attachmentInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialForm(editingTx));
      setErrors({});
      setInlinePanel(null);
      setQuickError('');
      setAttachmentError('');
    }
  }, [isOpen, editingTx]);

  const availableCategories = useMemo(() => {
    if (form.type === 'income') return db.categories.filter((c) => c.type === 'income');
    if (form.type === 'expense') return db.categories.filter((c) => c.type === 'expense');
    return [];
  }, [db.categories, form.type]);

  const selectedCategory = useMemo(
    () => availableCategories.find((c) => c.id === form.categoryId),
    [availableCategories, form.categoryId]
  );

  const selectedSubcategory = useMemo(
    () => (selectedCategory?.subcategories || []).find((s) => s.id === form.subcategoryId),
    [selectedCategory, form.subcategoryId]
  );

  const isTransfer = form.type === 'transfer';
  const isCreditCardPayment =
    form.type === 'expense' && form.paymentMethod === 'credit_card';
  const showCategoryFields = form.type === 'expense' || form.type === 'income';
  const showSharedOption = form.type === 'expense';

  const handleTypeChange = (nextType) => {
    const nextCats = db.categories.filter(
      (c) => c.type === (nextType === 'income' ? 'income' : 'expense')
    );
    const firstCat = nextType === 'income' || nextType === 'expense' ? nextCats[0] : null;
    setInlinePanel(null);
    setForm((prev) => ({
      ...prev,
      type: nextType,
      categoryId: firstCat?.id || '',
      subcategoryId: '',
      essential: firstCat ? Boolean(firstCat.essentialDefault) : prev.essential,
      paymentMethod:
        nextType === 'transfer'
          ? 'ted_doc'
          : prev.paymentMethod === 'credit_card' && nextType !== 'expense'
          ? 'pix'
          : prev.paymentMethod,
      scope: nextType === 'expense' ? prev.scope : 'individual',
    }));
  };

  const handleCategoryChange = (catId) => {
    const cat = db.categories.find((c) => c.id === catId);
    setInlinePanel(null);
    setForm((prev) => ({
      ...prev,
      categoryId: catId,
      subcategoryId: '',
      essential: cat ? Boolean(cat.essentialDefault) : prev.essential,
    }));
  };

  const handleDateChange = (newDate) => {
    setForm((prev) => ({
      ...prev,
      date: newDate,
      period: newDate ? newDate.slice(0, 7) : prev.period,
      dueDate: prev.dueDate === prev.date ? newDate : prev.dueDate,
      settlementDate: prev.settlementDate === prev.date ? newDate : prev.settlementDate,
    }));
  };

  // --- Ações Inline: Nova Categoria, Cor da Categoria, Nova Subcategoria, Cor da Subcategoria, Nova Conta ---

  const handleCreateQuickCategory = () => {
    if (!quickCat.name.trim()) {
      setQuickError('Informe o nome da nova categoria.');
      return;
    }
    const newCat = {
      id: generateId('cat'),
      name: quickCat.name.trim(),
      type: form.type === 'income' ? 'income' : 'expense',
      color: quickCat.color,
      essentialDefault: Boolean(quickCat.essentialDefault),
      status: 'active',
      subcategories: [],
    };
    onQuickSaveCategory(newCat);
    setForm((prev) => ({
      ...prev,
      categoryId: newCat.id,
      subcategoryId: '',
      essential: newCat.essentialDefault,
    }));
    setQuickCat({ name: '', color: COLOR_SWATCHES[1], essentialDefault: true });
    setQuickError('');
    setInlinePanel(null);
  };

  const handleUpdateCategoryColor = (hex) => {
    if (!selectedCategory) return;
    onQuickSaveCategory({ ...selectedCategory, color: hex });
  };

  const handleCreateQuickSubcategory = () => {
    if (!selectedCategory) return;
    if (!quickSub.name.trim()) {
      setQuickError('Informe o nome da nova subcategoria.');
      return;
    }
    const newSub = {
      id: generateId('sub'),
      name: quickSub.name.trim(),
      color: quickSub.color,
    };
    const updatedCat = {
      ...selectedCategory,
      subcategories: [...(selectedCategory.subcategories || []), newSub],
    };
    onQuickSaveCategory(updatedCat);
    setForm((prev) => ({ ...prev, subcategoryId: newSub.id }));
    setQuickSub({ name: '', color: selectedCategory.color || COLOR_SWATCHES[2] });
    setQuickError('');
    setInlinePanel(null);
  };

  const handleUpdateSubcategoryColor = (hex) => {
    if (!selectedCategory || !selectedSubcategory) return;
    const updatedCat = {
      ...selectedCategory,
      subcategories: (selectedCategory.subcategories || []).map((s) =>
        s.id === selectedSubcategory.id ? { ...s, color: hex } : s
      ),
    };
    onQuickSaveCategory(updatedCat);
  };

  const handleCreateQuickAccount = () => {
    if (!quickAcc.institution.trim() || !quickAcc.name.trim()) {
      setQuickError('Informe a instituição e o nome da conta.');
      return;
    }
    const cents = parseBRLInputToCents(quickAcc.initialBalanceStr);
    if (cents === null) {
      setQuickError('Saldo inicial inválido.');
      return;
    }
    const newAcc = {
      id: generateId('acc'),
      institution: quickAcc.institution.trim(),
      name: quickAcc.name.trim(),
      type: quickAcc.type,
      initialBalanceCents: cents,
      baseDate: getTodayISO(),
      status: 'active',
    };
    onQuickSaveAccount(newAcc);
    setForm((prev) => ({
      ...prev,
      [quickAcc.targetField || 'accountId']: newAcc.id,
    }));
    setQuickAcc({
      institution: '',
      name: '',
      type: 'checking',
      initialBalanceStr: '0,00',
      targetField: 'accountId',
    });
    setQuickError('');
    setInlinePanel(null);
  };

  // --- Upload de Anexos (Imagens e PDFs) ---
  const handleAttachmentFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setAttachmentError('');

    files.forEach((file) => {
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf';
      if (!isImage && !isPdf) {
        setAttachmentError('Apenas imagens (JPG, PNG, WEBP) ou arquivos PDF são suportados.');
        return;
      }
      if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
        setAttachmentError(`O arquivo "${file.name}" excede o limite de 2 MB para armazenamento local.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (ev) => {
        const attachment = {
          id: generateId('att'),
          name: file.name,
          mimeType: file.type,
          size: file.size,
          dataUrl: String(ev.target?.result || ''),
        };
        setForm((prev) => ({
          ...prev,
          attachments: [...(prev.attachments || []), attachment],
        }));
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  const handleRemoveAttachment = (attId) => {
    setForm((prev) => ({
      ...prev,
      attachments: (prev.attachments || []).filter((a) => a.id !== attId),
    }));
  };

  const totalPreviewCents = parseBRLInputToCents(form.totalStr) || 0;
  const parsedSharePct = Math.min(100, Math.max(0, Number(form.userSharePct) || 0));
  const calculatedUserShareCents =
    form.scope === 'shared' && showSharedOption
      ? Math.round((totalPreviewCents * parsedSharePct) / 100)
      : totalPreviewCents;
  const parsedInstallmentsCount = Math.max(2, Math.min(48, Number(form.installmentsCount) || 2));
  const estimatedInstallmentCents =
    isCreditCardPayment && form.installmentType === 'installment'
      ? Math.round(totalPreviewCents / parsedInstallmentsCount)
      : totalPreviewCents;

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = {};

    if (!form.description.trim()) errs.description = 'Informe uma descrição para o lançamento.';
    const totalCents = parseBRLInputToCents(form.totalStr);
    if (
      totalCents === null ||
      (form.type !== 'adjustment' && totalCents <= 0) ||
      (form.type === 'adjustment' && totalCents === 0)
    ) {
      errs.totalStr =
        form.type === 'adjustment'
          ? 'Informe um valor diferente de zero (positivo ou negativo).'
          : 'Informe um valor maior que zero.';
    }
    if (!form.date) errs.date = 'Informe a data da transação.';

    if (isTransfer) {
      if (!form.accountId) errs.accountId = 'Selecione a conta de origem.';
      if (!form.toAccountId) errs.toAccountId = 'Selecione a conta de destino.';
      if (form.accountId && form.toAccountId && form.accountId === form.toAccountId) {
        errs.toAccountId = 'A conta de destino deve ser diferente da origem.';
      }
    } else if (isCreditCardPayment) {
      if (!form.cardId) errs.cardId = 'Selecione o cartão de crédito.';
      if (form.installmentType === 'installment') {
        const count = Number(form.installmentsCount);
        if (!Number.isInteger(count) || count < 2 || count > 48) {
          errs.installmentsCount = 'Informe entre 2 e 48 parcelas.';
        }
      }
    } else {
      if (!form.accountId) errs.accountId = 'Selecione a conta bancária.';
    }

    if (showCategoryFields && !form.categoryId) {
      errs.categoryId = 'Selecione uma categoria.';
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const catObj = db.categories.find((c) => c.id === form.categoryId);
    const subObj = catObj?.subcategories?.find((s) => s.id === form.subcategoryId);

    const typeMeta = TRANSACTION_TYPES.find((t) => t.value === form.type);
    const finalScope = showSharedOption ? form.scope : 'individual';
    const finalUserShareCents =
      finalScope === 'shared'
        ? Math.round((totalCents * parsedSharePct) / 100)
        : totalCents;

    const txRecord = {
      id: editingTx ? editingTx.id : generateId('tx'),
      date: form.date,
      period: form.period || form.date.slice(0, 7),
      dueDate: form.dueDate || form.date,
      settlementDate: form.status === 'liquidado' ? form.settlementDate || form.date : null,
      description: form.description.trim(),
      type: form.type,
      categoryId: showCategoryFields ? form.categoryId : null,
      categoryName: showCategoryFields ? catObj?.name || 'Outros' : typeMeta?.short || 'Movimentação',
      subcategoryId: showCategoryFields && subObj ? subObj.id : null,
      subcategoryName: showCategoryFields && subObj ? subObj.name : null,
      totalCents,
      userShareCents: finalUserShareCents,
      paymentMethod: isTransfer ? 'ted_doc' : form.paymentMethod,
      installmentType: isCreditCardPayment ? form.installmentType : 'single',
      installmentsCount:
        isCreditCardPayment && form.installmentType === 'installment'
          ? Number(form.installmentsCount)
          : 1,
      accountId: isCreditCardPayment ? null : form.accountId,
      toAccountId: isTransfer ? form.toAccountId : null,
      cardId: isCreditCardPayment ? form.cardId : null,
      scope: finalScope,
      essential: form.type === 'expense' ? Boolean(form.essential) : true,
      status: form.status,
      origin: editingTx?.origin || 'manual',
      notes: form.notes.trim(),
      attachments: form.attachments || [],
    };

    if (finalScope === 'shared') {
      const ownerPrt = db.participants.find((p) => p.isOwner) || db.participants[0];
      const otherPrt = db.participants.find((p) => !p.isOwner);
      txRecord.paidByParticipantId = editingTx?.paidByParticipantId || ownerPrt?.id || 'prt_owner';
      txRecord.splitMode = editingTx?.splitMode || 'percentage';
      if (editingTx?.splits && editingTx.totalCents === totalCents && editingTx.userShareCents === finalUserShareCents) {
        txRecord.splits = editingTx.splits;
      } else if (ownerPrt) {
        txRecord.splits = [
          { participantId: ownerPrt.id, pct: parsedSharePct, amountCents: finalUserShareCents },
          ...(otherPrt
            ? [
                {
                  participantId: otherPrt.id,
                  pct: Math.max(0, 100 - parsedSharePct),
                  amountCents: Math.max(0, totalCents - finalUserShareCents),
                },
              ]
            : []),
        ];
      }
    }

    if (isCreditCardPayment && form.cardId) {
      const cardObj = db.cards.find((c) => c.id === form.cardId);
      if (cardObj) {
        const cycle = computeCardInvoiceCycle(form.date, cardObj.closingDay, cardObj.dueDay);
        txRecord.invoiceMonth = editingTx?.invoiceMonth || cycle.invoiceMonth;
        txRecord.dueDate = editingTx?.dueDate || cycle.dueDate;
      }
    }

    txRecord.accountOrCard = resolveTransactionSourceLabel(txRecord, db.accounts, db.cards);

    onSave(txRecord);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingTx ? 'Editar Lançamento' : 'Novo Lançamento'}
      subtitle="Os saldos bancários e indicadores do Dashboard serão atualizados automaticamente."
      theme={theme}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Seletor de Tipo e Valor */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Tipo de Movimentação *
            </label>
            <select
              value={form.type}
              onChange={(e) => handleTypeChange(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none ${theme.inputBg}`}
            >
              {TRANSACTION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Valor Total (R$) *
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={form.totalStr}
              onChange={(e) => setForm({ ...form, totalStr: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
            />
            {errors.totalStr && <p className="mt-1 text-xs text-rose-500">{errors.totalStr}</p>}
          </div>
        </div>

        {/* Nota de integridade contábil para tipos especiais */}
        {(form.type === 'transfer' ||
          form.type === 'investment' ||
          form.type === 'invoice_payment' ||
          form.type === 'refund') && (
          <div
            className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
              isDark
                ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-200'
                : 'border-indigo-200 bg-indigo-50/70 text-indigo-900'
            }`}
          >
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span>
              {form.type === 'transfer' &&
                'Integridade: Transferências movimentam os saldos entre contas sem gerar receita ou despesa.'}
              {form.type === 'investment' &&
                'Integridade: Aportes reduzem o saldo em conta e não são contabilizados como despesa de consumo.'}
              {form.type === 'invoice_payment' &&
                'Integridade: Pagamentos de fatura baixam o saldo da conta sem duplicar despesas já registradas no cartão.'}
              {form.type === 'refund' &&
                'Integridade: Reembolsos recompõem o saldo em conta sem inflar artificialmente sua receita mensal.'}
            </span>
          </div>
        )}

        {/* Descrição */}
        <div>
          <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
            Descrição *
          </label>
          <input
            type="text"
            placeholder={
              isTransfer
                ? 'Ex: Transferência Itaú para Nubank'
                : 'Ex: Supermercado, Salário, Aluguel...'
            }
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-500">{errors.description}</p>
          )}
        </div>

        {/* Datas: Transação, Competência e Status */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Data da Transação *
            </label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => handleDateChange(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
            />
            {errors.date && <p className="mt-1 text-xs text-rose-500">{errors.date}</p>}
          </div>

          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Competência (Mês/Ano)
            </label>
            <input
              type="month"
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
            />
          </div>

          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
            >
              {TRANSACTION_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Categoria e Subcategoria + Criação rápida e edição de cores */}
        {showCategoryFields && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Campo Categoria */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className={`text-xs font-medium ${theme.textPrimary}`}>Categoria *</label>
                  <div className="flex items-center gap-1.5">
                    {selectedCategory && (
                      <button
                        type="button"
                        onClick={() =>
                          setInlinePanel((p) => (p === 'edit_cat_color' ? null : 'edit_cat_color'))
                        }
                        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition ${theme.bgHover} ${theme.textSecondary}`}
                        title="Alterar cor da categoria selecionada"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: selectedCategory.color }}
                        />
                        Cor
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setQuickError('');
                        setInlinePanel((p) => (p === 'new_cat' ? null : 'new_cat'));
                      }}
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <Plus className="h-3 w-3" />
                      Nova
                    </button>
                  </div>
                </div>
                <select
                  value={form.categoryId}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
                >
                  <option value="">Selecionar categoria...</option>
                  {availableCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId && (
                  <p className="mt-1 text-xs text-rose-500">{errors.categoryId}</p>
                )}
              </div>

              {/* Campo Subcategoria */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className={`text-xs font-medium ${theme.textPrimary}`}>Subcategoria</label>
                  <div className="flex items-center gap-1.5">
                    {selectedSubcategory && (
                      <button
                        type="button"
                        onClick={() =>
                          setInlinePanel((p) => (p === 'edit_sub_color' ? null : 'edit_sub_color'))
                        }
                        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition ${theme.bgHover} ${theme.textSecondary}`}
                        title="Alterar cor da subcategoria selecionada"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              selectedSubcategory.color || selectedCategory?.color || '#64748b',
                          }}
                        />
                        Cor
                      </button>
                    )}
                    {selectedCategory && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickError('');
                          setQuickSub({
                            name: '',
                            color: selectedCategory.color || COLOR_SWATCHES[2],
                          });
                          setInlinePanel((p) => (p === 'new_sub' ? null : 'new_sub'));
                        }}
                        className="inline-flex items-center gap-0.5 text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        <Plus className="h-3 w-3" />
                        Nova
                      </button>
                    )}
                  </div>
                </div>
                <select
                  value={form.subcategoryId}
                  onChange={(e) => setForm({ ...form, subcategoryId: e.target.value })}
                  disabled={!selectedCategory}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none disabled:opacity-50 ${theme.inputBg}`}
                >
                  <option value="">Nenhuma</option>
                  {(selectedCategory?.subcategories || []).map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Painel Inline: Nova Categoria */}
            {inlinePanel === 'new_cat' && (
              <div className={`space-y-3 rounded-xl border p-3.5 ${theme.border} ${theme.bgSubtle}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${theme.textPrimary}`}>
                    Nova Categoria ({form.type === 'income' ? 'Receita' : 'Despesa'})
                  </span>
                  <button
                    type="button"
                    onClick={() => setInlinePanel(null)}
                    className={`text-xs ${theme.textMuted} hover:underline`}
                  >
                    Fechar
                  </button>
                </div>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    placeholder="Nome da categoria (ex: Pets, Educação)"
                    value={quickCat.name}
                    onChange={(e) => setQuickCat({ ...quickCat, name: e.target.value })}
                    className={`flex-1 rounded-lg border px-3 py-1.5 text-xs outline-none ${theme.inputBg}`}
                  />
                  {form.type === 'expense' && (
                    <label className="flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={quickCat.essentialDefault}
                        onChange={(e) =>
                          setQuickCat({ ...quickCat, essentialDefault: e.target.checked })
                        }
                        className="h-3.5 w-3.5 rounded accent-indigo-600"
                      />
                      <span className={theme.textSecondary}>Essencial</span>
                    </label>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Palette className={`h-3.5 w-3.5 ${theme.textMuted}`} />
                    {COLOR_SWATCHES.map((hex) => (
                      <button
                        type="button"
                        key={hex}
                        onClick={() => setQuickCat({ ...quickCat, color: hex })}
                        className={`h-5 w-5 rounded-full border-2 transition ${
                          quickCat.color === hex
                            ? 'scale-110 border-slate-900 dark:border-white'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateQuickCategory}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                  >
                    Criar Categoria
                  </button>
                </div>
                {quickError && <p className="text-xs text-rose-500">{quickError}</p>}
              </div>
            )}

            {/* Painel Inline: Editar Cor da Categoria Selecionada */}
            {inlinePanel === 'edit_cat_color' && selectedCategory && (
              <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${theme.border} ${theme.bgSubtle}`}>
                <span className={`text-xs font-medium ${theme.textPrimary}`}>
                  Cor de <strong>{selectedCategory.name}</strong>:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      type="button"
                      key={hex}
                      onClick={() => handleUpdateCategoryColor(hex)}
                      className={`h-6 w-6 rounded-full border-2 transition ${
                        selectedCategory.color === hex
                          ? 'scale-110 border-slate-900 dark:border-white'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Painel Inline: Nova Subcategoria */}
            {inlinePanel === 'new_sub' && selectedCategory && (
              <div className={`space-y-3 rounded-xl border p-3.5 ${theme.border} ${theme.bgSubtle}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${theme.textPrimary}`}>
                    Nova Subcategoria em {selectedCategory.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInlinePanel(null)}
                    className={`text-xs ${theme.textMuted} hover:underline`}
                  >
                    Fechar
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Nome da subcategoria (ex: Padaria, Estacionamento)"
                  value={quickSub.name}
                  onChange={(e) => setQuickSub({ ...quickSub, name: e.target.value })}
                  className={`w-full rounded-lg border px-3 py-1.5 text-xs outline-none ${theme.inputBg}`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Palette className={`h-3.5 w-3.5 ${theme.textMuted}`} />
                    {COLOR_SWATCHES.map((hex) => (
                      <button
                        type="button"
                        key={hex}
                        onClick={() => setQuickSub({ ...quickSub, color: hex })}
                        className={`h-5 w-5 rounded-full border-2 transition ${
                          quickSub.color === hex
                            ? 'scale-110 border-slate-900 dark:border-white'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateQuickSubcategory}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                  >
                    Criar Subcategoria
                  </button>
                </div>
                {quickError && <p className="text-xs text-rose-500">{quickError}</p>}
              </div>
            )}

            {/* Painel Inline: Editar Cor da Subcategoria Selecionada */}
            {inlinePanel === 'edit_sub_color' && selectedSubcategory && (
              <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${theme.border} ${theme.bgSubtle}`}>
                <span className={`text-xs font-medium ${theme.textPrimary}`}>
                  Cor de <strong>{selectedSubcategory.name}</strong>:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      type="button"
                      key={hex}
                      onClick={() => handleUpdateSubcategoryColor(hex)}
                      className={`h-6 w-6 rounded-full border-2 transition ${
                        (selectedSubcategory.color || selectedCategory?.color) === hex
                          ? 'scale-110 border-slate-900 dark:border-white'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Conta / Cartão / Transferência + Nova Conta Inline */}
        <div className="space-y-3">
          {isTransfer ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className={`text-xs font-medium ${theme.textPrimary}`}>
                    Conta de Origem (Saída) *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickError('');
                      setQuickAcc((prev) => ({ ...prev, targetField: 'accountId' }));
                      setInlinePanel((p) => (p === 'new_acc' ? null : 'new_acc'));
                    }}
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <Plus className="h-3 w-3" />
                    Nova Conta
                  </button>
                </div>
                <select
                  value={form.accountId}
                  onChange={(e) => setForm({ ...form, accountId: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
                >
                  <option value="">Selecione...</option>
                  {activeAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.institution} • {acc.name}
                    </option>
                  ))}
                </select>
                {errors.accountId && (
                  <p className="mt-1 text-xs text-rose-500">{errors.accountId}</p>
                )}
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className={`text-xs font-medium ${theme.textPrimary}`}>
                    Conta de Destino (Entrada) *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickError('');
                      setQuickAcc((prev) => ({ ...prev, targetField: 'toAccountId' }));
                      setInlinePanel((p) => (p === 'new_acc' ? null : 'new_acc'));
                    }}
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <Plus className="h-3 w-3" />
                    Nova Conta
                  </button>
                </div>
                <select
                  value={form.toAccountId}
                  onChange={(e) => setForm({ ...form, toAccountId: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
                >
                  <option value="">Selecione...</option>
                  {activeAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.institution} • {acc.name}
                    </option>
                  ))}
                </select>
                {errors.toAccountId && (
                  <p className="mt-1 text-xs text-rose-500">{errors.toAccountId}</p>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                  Forma de Pagamento
                </label>
                <select
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
                >
                  {PAYMENT_METHODS.filter(
                    (m) => form.type === 'expense' || m.value !== 'credit_card'
                  ).map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              {isCreditCardPayment ? (
                <div>
                  <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                    Cartão de Crédito *
                  </label>
                  <select
                    value={form.cardId}
                    onChange={(e) => setForm({ ...form, cardId: e.target.value })}
                    className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
                  >
                    <option value="">Selecione o cartão...</option>
                    {activeCards.map((card) => (
                      <option key={card.id} value={card.id}>
                        {card.bank} • {card.name}
                      </option>
                    ))}
                  </select>
                  {errors.cardId && <p className="mt-1 text-xs text-rose-500">{errors.cardId}</p>}
                </div>
              ) : (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className={`text-xs font-medium ${theme.textPrimary}`}>
                      Conta Bancária *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickError('');
                        setQuickAcc((prev) => ({ ...prev, targetField: 'accountId' }));
                        setInlinePanel((p) => (p === 'new_acc' ? null : 'new_acc'));
                      }}
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <Plus className="h-3 w-3" />
                      Nova Conta
                    </button>
                  </div>
                  <select
                    value={form.accountId}
                    onChange={(e) => setForm({ ...form, accountId: e.target.value })}
                    className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
                  >
                    <option value="">Selecione a conta...</option>
                    {activeAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.institution} • {acc.name}
                      </option>
                    ))}
                  </select>
                  {errors.accountId && (
                    <p className="mt-1 text-xs text-rose-500">{errors.accountId}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Painel Inline: Nova Conta Bancária */}
          {inlinePanel === 'new_acc' && (
            <div className={`space-y-3 rounded-xl border p-3.5 ${theme.border} ${theme.bgSubtle}`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold ${theme.textPrimary}`}>
                  Cadastrar Nova Conta Bancária
                </span>
                <button
                  type="button"
                  onClick={() => setInlinePanel(null)}
                  className={`text-xs ${theme.textMuted} hover:underline`}
                >
                  Fechar
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Instituição (ex: BTG, Inter)"
                  value={quickAcc.institution}
                  onChange={(e) => setQuickAcc({ ...quickAcc, institution: e.target.value })}
                  className={`rounded-lg border px-3 py-1.5 text-xs outline-none ${theme.inputBg}`}
                />
                <input
                  type="text"
                  placeholder="Nome da conta (ex: Conta Reserva)"
                  value={quickAcc.name}
                  onChange={(e) => setQuickAcc({ ...quickAcc, name: e.target.value })}
                  className={`rounded-lg border px-3 py-1.5 text-xs outline-none ${theme.inputBg}`}
                />
                <select
                  value={quickAcc.type}
                  onChange={(e) => setQuickAcc({ ...quickAcc, type: e.target.value })}
                  className={`rounded-lg border px-3 py-1.5 text-xs outline-none ${theme.inputBg}`}
                >
                  {ACCOUNT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Saldo inicial (ex: 0,00)"
                  value={quickAcc.initialBalanceStr}
                  onChange={(e) => setQuickAcc({ ...quickAcc, initialBalanceStr: e.target.value })}
                  className={`rounded-lg border px-3 py-1.5 text-xs tabular-nums outline-none ${theme.inputBg}`}
                />
              </div>
              <div className="flex items-center justify-between">
                {quickError ? (
                  <p className="text-xs text-rose-500">{quickError}</p>
                ) : (
                  <span className={`text-[11px] ${theme.textMuted}`}>
                    A conta será salva e selecionada automaticamente.
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleCreateQuickAccount}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  Salvar Conta
                </button>
              </div>
            </div>
          )}

          {/* Caixa Adicional de Cartão de Crédito: À Vista ou Parcelado */}
          {isCreditCardPayment && (
            <div className={`rounded-xl border p-3.5 ${theme.border} ${theme.bgSubtle}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-indigo-500" />
                  <span className={`text-xs font-medium ${theme.textPrimary}`}>
                    Condição no Cartão:
                  </span>
                </div>
                <div className={`inline-flex rounded-lg border p-0.5 ${theme.bgCard}`}>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, installmentType: 'single' })}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                      form.installmentType === 'single'
                        ? 'bg-slate-900 text-white dark:bg-indigo-600'
                        : theme.textSecondary
                    }`}
                  >
                    À Vista (1x)
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, installmentType: 'installment' })}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                      form.installmentType === 'installment'
                        ? 'bg-indigo-600 text-white'
                        : theme.textSecondary
                    }`}
                  >
                    Parcelado
                  </button>
                </div>
              </div>

              {form.installmentType === 'installment' && (
                <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200/60 pt-3 sm:grid-cols-2 dark:border-slate-700/60">
                  <div>
                    <label className={`mb-1 block text-xs font-medium ${theme.textSecondary}`}>
                      Quantidade de Parcelas *
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="2"
                        max="48"
                        value={form.installmentsCount}
                        onChange={(e) =>
                          setForm({ ...form, installmentsCount: e.target.value })
                        }
                        className={`w-24 rounded-lg border px-2.5 py-1.5 text-xs tabular-nums outline-none ${theme.inputBg}`}
                      />
                      {[2, 3, 6, 10, 12].map((n) => (
                        <button
                          type="button"
                          key={n}
                          onClick={() => setForm({ ...form, installmentsCount: String(n) })}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${theme.border} ${theme.bgHover} ${theme.textSecondary}`}
                        >
                          {n}x
                        </button>
                      ))}
                    </div>
                    {errors.installmentsCount && (
                      <p className="mt-1 text-xs text-rose-500">{errors.installmentsCount}</p>
                    )}
                  </div>
                  <div className="flex flex-col justify-center text-xs">
                    <span className={theme.textSecondary}>Valor estimado por parcela:</span>
                    <span className={`text-sm font-semibold tabular-nums ${theme.textPrimary}`}>
                      {parsedInstallmentsCount}x de {formatBRL(estimatedInstallmentCents)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Responsabilidade (Individual vs Compartilhado) e Essencialidade */}
        {showSharedOption && (
          <div className={`rounded-xl border p-3.5 ${theme.border} ${theme.bgSubtle}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium ${theme.textPrimary}`}>Responsabilidade:</span>
                <div className={`inline-flex rounded-lg border p-0.5 ${theme.bgCard}`}>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, scope: 'individual' })}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      form.scope === 'individual'
                        ? 'bg-slate-900 text-white dark:bg-indigo-600'
                        : theme.textSecondary
                    }`}
                  >
                    Individual
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, scope: 'shared' })}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      form.scope === 'shared'
                        ? 'bg-indigo-600 text-white'
                        : theme.textSecondary
                    }`}
                  >
                    Compartilhado
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={form.essential}
                  onChange={(e) => setForm({ ...form, essential: e.target.checked })}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
                <span className={theme.textPrimary}>Despesa essencial</span>
              </label>
            </div>

            {form.scope === 'shared' && (
              <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200/60 pt-3 sm:grid-cols-2 dark:border-slate-700/60">
                <div>
                  <label className={`mb-1 block text-xs font-medium ${theme.textSecondary}`}>
                    Sua participação no rateio (%)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.userSharePct}
                      onChange={(e) => setForm({ ...form, userSharePct: e.target.value })}
                      className={`w-20 rounded-lg border px-2.5 py-1.5 text-xs tabular-nums outline-none ${theme.inputBg}`}
                    />
                    {[50, 60, 70].map((pct) => (
                      <button
                        type="button"
                        key={pct}
                        onClick={() => setForm({ ...form, userSharePct: String(pct) })}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${theme.border} ${theme.bgHover} ${theme.textSecondary}`}
                      >
                        {pct}/{100 - pct}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-center text-xs">
                  <span className={theme.textSecondary}>Sua cota econômica:</span>
                  <span className={`text-sm font-semibold tabular-nums ${theme.textPrimary}`}>
                    {formatBRL(calculatedUserShareCents)} ({parsedSharePct}%)
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Observações e Anexos (Fotos ou PDFs) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className={`text-xs font-medium ${theme.textPrimary}`}>
              Observações e Anexos (opcional)
            </label>
            <button
              type="button"
              onClick={() => attachmentInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              <Paperclip className="h-3.5 w-3.5 text-indigo-500" />
              Anexar Foto ou PDF
            </button>
            <input
              ref={attachmentInputRef}
              type="file"
              accept="image/*,application/pdf"
              multiple
              onChange={handleAttachmentFiles}
              className="hidden"
            />
          </div>

          <textarea
            rows={2}
            placeholder="Detalhes adicionais, número de nota fiscal ou referência..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
          />

          {attachmentError && <p className="text-xs text-rose-500">{attachmentError}</p>}

          {(form.attachments || []).length > 0 && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {form.attachments.map((att) => {
                const isImg = att.mimeType?.startsWith('image/');
                return (
                  <div
                    key={att.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2 ${theme.border} ${theme.bgSubtle}`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {isImg ? (
                        <img
                          src={att.dataUrl}
                          alt={att.name}
                          className="h-9 w-9 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600">
                          <FileText className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className={`truncate text-xs font-medium ${theme.textPrimary}`}>
                          {att.name}
                        </p>
                        <p className={`text-[10px] ${theme.textMuted}`}>
                          {isImg ? 'Imagem' : 'PDF'} • {Math.max(1, Math.round((att.size || 0) / 1024))} KB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(att.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                      title="Remover anexo"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl border px-4 py-2 text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            {editingTx ? 'Salvar Alterações' : 'Registrar Lançamento'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// ============================================================================
// 7. MÓDULO: INÍCIO / HOME (ETAPA 2)
// ============================================================================

const HomeView = ({ db, onNavigate, onOpenSettingsTab, onOpenNewTxModal, isDark, theme }) => {
  const activeAccounts = useMemo(
    () => db.accounts.filter((a) => a.status === 'active'),
    [db.accounts]
  );

  const netWorthSummary = useMemo(() => computeNetWorthSummary(db), [db]);
  const totalAccountsBalance = netWorthSummary.accountsBalanceCents;
  const netWorth = netWorthSummary.netWorthCents;

  const quickActions = [
    {
      label: 'Gerenciar Contas',
      desc: `${activeAccounts.length} ativa(s)`,
      icon: Landmark,
      action: () => onNavigate('accounts'),
    },
    {
      label: 'Categorias',
      desc: `${db.categories.length} cadastrada(s)`,
      icon: Tag,
      action: () => onOpenSettingsTab('categories'),
    },
    {
      label: 'Cartões de Crédito',
      desc: `${db.cards.length} cadastrado(s)`,
      icon: CreditCard,
      action: () => onOpenSettingsTab('cards'),
    },
    {
      label: 'Participantes',
      desc: `${db.participants.length} pessoa(s)`,
      icon: Users,
      action: () => onOpenSettingsTab('participants'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Cabeçalho de boas-vindas + Resumo rápido */}
      <div className={`rounded-2xl border p-6 ${theme.bgCard}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                db.meta.isDemo
                  ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                  : 'bg-emerald-500/10 text-emerald-600'
              }`}
            >
              <Database className="h-3 w-3" />
              {db.meta.isDemo ? 'Base de Demonstração Ativa' : 'Base Financeira Própria'}
            </span>
            <h2 className={`mt-2 text-xl font-semibold tracking-tight ${theme.textPrimary}`}>
              Centro de Controle Financeiro
            </h2>
            <p className={`mt-1 text-sm ${theme.textSecondary}`}>
              Acompanhe seu patrimônio, contas bancárias e compromissos em um só lugar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onNavigate('dashboard')}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Abrir Dashboard
            </button>
            <button
              onClick={onOpenNewTxModal}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              Novo Lançamento
            </button>
          </div>
        </div>

        {/* Mini resumo de patrimônio e liquidez */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className={`rounded-xl p-4 ${theme.bgSubtle}`}>
            <p className={`text-xs font-medium ${theme.textSecondary}`}>Saldo em Contas Ativas</p>
            <p className={`mt-1 text-xl font-semibold tabular-nums ${theme.textPrimary}`}>
              {formatBRL(totalAccountsBalance)}
            </p>
          </div>
          <div className={`rounded-xl p-4 ${theme.bgSubtle}`}>
            <p className={`text-xs font-medium ${theme.textSecondary}`}>Patrimônio Líquido</p>
            <p className={`mt-1 text-xl font-semibold tabular-nums ${theme.textPrimary}`}>
              {formatBRL(netWorth)}
            </p>
          </div>
          <div className={`rounded-xl p-4 ${theme.bgSubtle}`}>
            <p className={`text-xs font-medium ${theme.textSecondary}`}>Contas a Vencer</p>
            <p className={`mt-1 text-xl font-semibold tabular-nums ${theme.textPrimary}`}>
              {formatBRL(db.upcomingBills.reduce((s, b) => s + b.amountCents, 0))}
            </p>
          </div>
        </div>
      </div>

      {/* Acesso Rápido às Configurações e Cadastros da Etapa 2 */}
      <section>
        <h3 className={`mb-3 text-xs font-semibold uppercase tracking-wider ${theme.textSecondary}`}>
          Acesso Rápido • Cadastros & Base
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={item.action}
                className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition hover:shadow-sm ${theme.bgCard} ${theme.bgHover}`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className={`truncate text-sm font-semibold ${theme.textPrimary}`}>
                    {item.label}
                  </p>
                  <p className={`truncate text-xs ${theme.textSecondary}`}>{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Alertas + Próximos Vencimentos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Alertas Financeiros */}
        <div className={`rounded-2xl border p-5 lg:col-span-6 ${theme.bgCard}`}>
          <h3 className={`text-base font-semibold ${theme.textPrimary}`}>Alertas e Status</h3>
          <p className={`text-xs ${theme.textSecondary}`}>
            Acompanhamento automático da saúde da sua base
          </p>

          <div className="mt-4 space-y-3">
            {db.meta.isDemo && (
              <div
                className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-xs ${
                  isDark
                    ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-200'
                    : 'border-indigo-200 bg-indigo-50/70 text-indigo-900'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                  <div>
                    <p className="font-semibold">Dados de demonstração carregados</p>
                    <p className="mt-0.5 opacity-85">
                      Você pode remover os dados fictícios a qualquer momento em Cadastros & Base.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onOpenSettingsTab('database')}
                  className="shrink-0 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500"
                >
                  Gerenciar
                </button>
              </div>
            )}

            {activeAccounts.length === 0 && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold">Nenhuma conta bancária cadastrada</p>
                    <p className="mt-0.5 opacity-90">
                      Cadastre sua primeira conta para acompanhar saldos e patrimônio.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('accounts')}
                  className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-amber-500"
                >
                  Cadastrar
                </button>
              </div>
            )}

            {db.upcomingBills.filter((b) => b.urgency === 'soon').map((bill) => (
              <div
                key={bill.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-xs ${theme.border} ${theme.bgSubtle}`}
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-amber-500" />
                  <div>
                    <p className={`font-semibold ${theme.textPrimary}`}>{bill.title}</p>
                    <p className={theme.textSecondary}>
                      Vencimento em {formatDateBR(bill.dueDate)} ({bill.daysLabel})
                    </p>
                  </div>
                </div>
                <span className={`font-semibold tabular-nums ${theme.textPrimary}`}>
                  {formatBRL(bill.amountCents)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Resumo das Contas Cadastradas */}
        <div className={`rounded-2xl border p-5 lg:col-span-6 ${theme.bgCard}`}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className={`text-base font-semibold ${theme.textPrimary}`}>Minhas Contas</h3>
              <p className={`text-xs ${theme.textSecondary}`}>Saldos atualizados automaticamente</p>
            </div>
            <button
              onClick={() => onNavigate('accounts')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Ver todas
            </button>
          </div>

          {activeAccounts.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Nenhuma conta ativa cadastrada.
            </div>
          ) : (
            <div className={`mt-4 divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {activeAccounts.slice(0, 4).map((acc) => {
                const currentBalance = computeAccountCurrentBalance(acc, db.transactions);
                const typeLabel =
                  ACCOUNT_TYPES.find((t) => t.value === acc.type)?.label || acc.type;
                return (
                  <div key={acc.id} className="flex items-center justify-between py-3 first:pt-1">
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-medium ${theme.textPrimary}`}>
                        {acc.name}
                      </p>
                      <p className={`text-xs ${theme.textSecondary}`}>
                        {acc.institution} • {typeLabel}
                      </p>
                    </div>
                    <p
                      className={`text-sm font-semibold tabular-nums ${
                        currentBalance < 0 ? 'text-rose-600' : theme.textPrimary
                      }`}
                    >
                      {formatBRL(currentBalance)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 8. MÓDULO: DASHBOARD FINANCEIRO (ETAPA 1 CONECTADO AO BANCO DE DADOS REAL)
// ============================================================================

const DashboardView = ({ db, selectedPeriod, scopeFilter, isDark, theme }) => {
  const categoryColorMap = useMemo(() => {
    const map = {};
    db.categories.forEach((c) => {
      map[c.name] = c.color;
    });
    return map;
  }, [db.categories]);

  const periodTransactions = useMemo(() => {
    return db.transactions.filter((tx) => {
      const matchPeriod = tx.period === selectedPeriod;
      const matchScope = scopeFilter === 'all' || tx.scope === scopeFilter;
      return matchPeriod && matchScope;
    });
  }, [db.transactions, selectedPeriod, scopeFilter]);

  const activeAccounts = useMemo(
    () => db.accounts.filter((a) => a.status === 'active'),
    [db.accounts]
  );

  const kpis = useMemo(() => {
    const nw = computeNetWorthSummary(db);
    const totalAccountsBalance = nw.accountsBalanceCents;

    const monthlyIncome = periodTransactions
      .filter((tx) => tx.type === 'income')
      .reduce((acc, tx) => acc + tx.userShareCents, 0);

    const monthlyExpenses = periodTransactions
      .filter((tx) => tx.type === 'expense')
      .reduce((acc, tx) => acc + tx.userShareCents, 0);

    const monthlyResult = monthlyIncome - monthlyExpenses;
    const savingsRate = monthlyIncome > 0 ? (monthlyResult / monthlyIncome) * 100 : 0;

    return {
      totalAccountsBalance,
      monthlyIncome,
      monthlyExpenses,
      monthlyResult,
      savingsRate,
      netWorth: nw.netWorthCents,
      totalAssets: nw.totalAssetsCents,
      totalLiabilities: nw.totalLiabilitiesCents,
    };
  }, [db, periodTransactions]);

  const incomeVsExpenseData = useMemo(() => {
    // Mescla histórico base com totais reais dos meses que possuem lançamentos na base
    const txByPeriod = {};
    db.transactions.forEach((tx) => {
      if (!tx.period) return;
      if (!txByPeriod[tx.period]) {
        txByPeriod[tx.period] = {
          incomeIndividual: 0,
          incomeShared: 0,
          expenseIndividual: 0,
          expenseSharedUserShare: 0,
        };
      }
      if (tx.type === 'income') {
        if (tx.scope === 'shared') txByPeriod[tx.period].incomeShared += tx.userShareCents;
        else txByPeriod[tx.period].incomeIndividual += tx.userShareCents;
      } else if (tx.type === 'expense') {
        if (tx.scope === 'shared') txByPeriod[tx.period].expenseSharedUserShare += tx.userShareCents;
        else txByPeriod[tx.period].expenseIndividual += tx.userShareCents;
      }
    });

    const baseList =
      db.monthlyHistory && db.monthlyHistory.length > 0
        ? db.monthlyHistory
        : Object.keys(txByPeriod)
            .sort()
            .slice(-6)
            .map((p) => ({
              period: p,
              short: `${p.slice(5, 7)}/${p.slice(2, 4)}`,
              ...txByPeriod[p],
            }));

    return baseList.map((item) => {
      const live = txByPeriod[item.period];
      const source = live || item;
      let receitas = 0;
      let despesas = 0;

      if (scopeFilter === 'all') {
        receitas = source.incomeIndividual + source.incomeShared;
        despesas = source.expenseIndividual + source.expenseSharedUserShare;
      } else if (scopeFilter === 'individual') {
        receitas = source.incomeIndividual;
        despesas = source.expenseIndividual;
      } else {
        receitas = source.incomeShared;
        despesas = source.expenseSharedUserShare;
      }

      return {
        period: item.period,
        name: item.short,
        Receitas: receitas,
        Despesas: despesas,
      };
    });
  }, [db.monthlyHistory, db.transactions, scopeFilter]);

  const expensesByCategoryData = useMemo(() => {
    const map = {};
    periodTransactions
      .filter((tx) => tx.type === 'expense')
      .forEach((tx) => {
        const catName = tx.categoryName || 'Outros';
        map[catName] = (map[catName] || 0) + tx.userShareCents;
      });

    const total = Object.values(map).reduce((sum, val) => sum + val, 0);

    return Object.entries(map)
      .map(([name, value]) => ({
        name,
        value,
        percentage: total > 0 ? (value / total) * 100 : 0,
        color: categoryColorMap[name] || '#64748b',
      }))
      .sort((a, b) => b.value - a.value);
  }, [periodTransactions, categoryColorMap]);

  const filteredUpcomingBills = useMemo(() => {
    return (db.upcomingBills || []).filter(
      (bill) => scopeFilter === 'all' || bill.scope === scopeFilter
    );
  }, [db.upcomingBills, scopeFilter]);

  const currentPeriodObj = DEMO_PERIODS.find((p) => p.key === selectedPeriod) || DEMO_PERIODS[0];

  return (
    <div className="space-y-6">
      {db.meta.isDemo && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
            isDark
              ? 'border-indigo-500/20 bg-indigo-500/10 text-indigo-200'
              : 'border-indigo-200/80 bg-indigo-50/70 text-indigo-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Info className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>
              <strong>Modo Demonstração ativo:</strong> Conectado à base local persistida (
              {currentPeriodObj.label}). Alterações em Contas e Cadastros refletem aqui em tempo
              real.
            </span>
          </div>
          <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-medium text-indigo-600 dark:text-indigo-300">
            v1.0 • Sistema Completo
          </span>
        </div>
      )}

      {/* Grade de 6 KPIs Principais */}
      <section aria-label="Indicadores Financeiros Principais">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <KpiCard
            title="Saldo Total em Contas"
            value={formatBRL(kpis.totalAccountsBalance)}
            subtitle={
              activeAccounts.length > 0
                ? `${activeAccounts.length} conta(s) ativa(s) no cadastro`
                : 'Nenhuma conta ativa cadastrada'
            }
            icon={Wallet}
            tone="neutral"
            theme={theme}
          />
          <KpiCard
            title="Receitas do Mês"
            value={formatBRL(kpis.monthlyIncome)}
            subtitle={`Competência ${currentPeriodObj.short}`}
            icon={ArrowUpRight}
            tone="positive"
            theme={theme}
          />
          <KpiCard
            title="Despesas do Mês"
            value={formatBRL(kpis.monthlyExpenses)}
            subtitle={
              scopeFilter === 'shared'
                ? 'Apenas sua parte nas compartilhadas'
                : 'Aportes excluídos do consumo'
            }
            icon={ArrowDownRight}
            tone="negative"
            theme={theme}
          />
          <KpiCard
            title="Resultado Mensal"
            value={formatBRL(kpis.monthlyResult)}
            subtitle="Receitas menos despesas econômicas"
            icon={Scale}
            tone={kpis.monthlyResult >= 0 ? 'positive' : 'negative'}
            trend={
              kpis.monthlyIncome > 0
                ? {
                    positive: kpis.monthlyResult >= 0,
                    label: kpis.monthlyResult >= 0 ? 'Superávit' : 'Déficit',
                  }
                : null
            }
            theme={theme}
          />
          <KpiCard
            title="Taxa de Poupança"
            value={formatPercent(kpis.savingsRate)}
            subtitle="Meta recomendada: acima de 20%"
            icon={PiggyBank}
            tone={kpis.savingsRate >= 20 ? 'positive' : 'accent'}
            theme={theme}
          />
          <KpiCard
            title="Patrimônio Líquido"
            value={formatBRL(kpis.netWorth)}
            subtitle={`Ativos ${formatCompactBRL(kpis.totalAssets)} − Passivos ${formatCompactBRL(
              kpis.totalLiabilities
            )}`}
            icon={Shield}
            tone="accent"
            theme={theme}
          />
        </div>
      </section>

      {/* Gráficos */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className={`rounded-2xl border p-5 lg:col-span-7 ${theme.bgCard}`}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className={`text-base font-semibold ${theme.textPrimary}`}>
                Receitas vs. Despesas
              </h2>
              <p className={`text-xs ${theme.textSecondary}`}>
                Evolução dos últimos 6 meses (visão econômica)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className={theme.textSecondary}>Receitas</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                <span className={theme.textSecondary}>Despesas</span>
              </span>
            </div>
          </div>

          {incomeVsExpenseData.length === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center text-center">
              <FileBarChart2 className={`h-8 w-8 ${theme.textMuted}`} />
              <p className={`mt-2 text-sm ${theme.textSecondary}`}>
                Sem histórico mensal registrado ainda.
              </p>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={incomeVsExpenseData}
                  margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
                  barGap={6}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: theme.chartAxis, fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatCompactBRL}
                    tick={{ fill: theme.chartAxis, fontSize: 12 }}
                  />
                  <Tooltip
                    content={<CustomChartTooltip isDark={isDark} />}
                    cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                  />
                  <Bar dataKey="Receitas" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="Despesas" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className={`rounded-2xl border p-5 lg:col-span-5 ${theme.bgCard}`}>
          <div className="mb-4">
            <h2 className={`text-base font-semibold ${theme.textPrimary}`}>
              Despesas por Categoria
            </h2>
            <p className={`text-xs ${theme.textSecondary}`}>
              Distribuição em {currentPeriodObj.label}
            </p>
          </div>

          {expensesByCategoryData.length === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center text-center">
              <PieChartIcon className={`h-8 w-8 ${theme.textMuted}`} />
              <p className={`mt-2 text-sm ${theme.textSecondary}`}>
                Sem despesas registradas para este filtro.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expensesByCategoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {expensesByCategoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5">
                {expensesByCategoryData.map((cat) => (
                  <div key={cat.name} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className={`truncate font-medium ${theme.textPrimary}`}>
                        {cat.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 tabular-nums">
                      <span className={theme.textSecondary}>{formatPercent(cat.percentage)}</span>
                      <span className={`font-semibold ${theme.textPrimary}`}>
                        {formatBRL(cat.value)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Movimentações e Contas a Vencer */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className={`rounded-2xl border p-5 lg:col-span-7 ${theme.bgCard}`}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className={`text-base font-semibold ${theme.textPrimary}`}>
                Últimas Movimentações
              </h2>
              <p className={`text-xs ${theme.textSecondary}`}>
                {periodTransactions.length} registro(s) em {currentPeriodObj.label}
              </p>
            </div>
            <span className={`text-xs font-medium ${theme.textMuted}`}>Valores na sua cota</span>
          </div>

          {periodTransactions.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Nenhuma movimentação encontrada para o período e escopo selecionados.
            </div>
          ) : (
            <div className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {periodTransactions.slice(0, 6).map((tx) => {
                const isIncome = tx.type === 'income';
                const isInvestment = tx.type === 'investment';
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isIncome
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : isInvestment
                            ? 'bg-indigo-500/10 text-indigo-600'
                            : 'bg-rose-500/10 text-rose-600'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : isInvestment ? (
                          <Briefcase className="h-4 w-4" />
                        ) : (
                          <ArrowDownRight className="h-4 w-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`truncate text-sm font-medium ${theme.textPrimary}`}>
                            {tx.description}
                          </p>
                          {tx.scope === 'shared' && (
                            <span className="shrink-0 rounded-md bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                              50/50
                            </span>
                          )}
                        </div>
                        <p className={`truncate text-xs ${theme.textSecondary}`}>
                          {tx.categoryName || 'Geral'} • {tx.accountOrCard} •{' '}
                          {formatDateBR(tx.date)}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p
                        className={`text-sm font-semibold ${
                          isIncome
                            ? 'text-emerald-600'
                            : isInvestment
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : theme.textPrimary
                        }`}
                      >
                        {isIncome ? '+' : isInvestment ? '→ ' : '-'}
                        {formatBRL(tx.userShareCents)}
                      </p>
                      {tx.scope === 'shared' && tx.totalCents !== tx.userShareCents && (
                        <p className={`text-[11px] ${theme.textMuted}`}>
                          Total: {formatBRL(tx.totalCents)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className={`rounded-2xl border p-5 lg:col-span-5 ${theme.bgCard}`}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className={`text-base font-semibold ${theme.textPrimary}`}>
                Próximas Contas a Vencer
              </h2>
              <p className={`text-xs ${theme.textSecondary}`}>Compromissos previstos</p>
            </div>
            <Clock className={`h-4 w-4 ${theme.textMuted}`} />
          </div>

          {filteredUpcomingBills.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Nenhuma conta pendente de vencimento.
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {filteredUpcomingBills.map((bill) => (
                  <div
                    key={bill.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition ${theme.border} ${
                      isDark ? 'bg-slate-800/30' : 'bg-slate-50/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-medium ${theme.textPrimary}`}>
                        {bill.title}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className={theme.textSecondary}>
                          Vence {formatDateBR(bill.dueDate)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            bill.urgency === 'soon'
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              : isDark
                              ? 'bg-slate-800 text-slate-400'
                              : 'bg-slate-200/80 text-slate-600'
                          }`}
                        >
                          {bill.daysLabel}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p className={`text-sm font-semibold ${theme.textPrimary}`}>
                        {formatBRL(bill.amountCents)}
                      </p>
                      <p className={`text-[11px] ${theme.textMuted}`}>{bill.category}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div
                className={`mt-4 flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs ${theme.bgSubtle}`}
              >
                <span className={theme.textSecondary}>Total previsto no mês</span>
                <span className={`font-semibold tabular-nums ${theme.textPrimary}`}>
                  {formatBRL(filteredUpcomingBills.reduce((acc, b) => acc + b.amountCents, 0))}
                </span>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 8.5 MÓDULO: LANÇAMENTOS (ETAPA 3 — BANCO CENTRALIZADO DE MOVIMENTAÇÕES)
// ============================================================================

const TransactionsView = ({
  db,
  onOpenNew,
  onEditTx,
  onDuplicateTx,
  onDeleteTx,
  onExportCsv,
  theme,
  isDark,
}) => {
  const [search, setSearch] = useState('');
  const [periodFilter, setPeriodFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [scopeFilter, setScopeFilter] = useState('all');
  const [onlyDuplicates, setOnlyDuplicates] = useState(false);
  const [sortBy, setSortBy] = useState('date_desc');
  const [detailTx, setDetailTx] = useState(null);
  const [confirmDeleteTx, setConfirmDeleteTx] = useState(null);

  const duplicateIds = useMemo(
    () => detectDuplicateTransactionIds(db.transactions || []),
    [db.transactions]
  );

  const availablePeriods = useMemo(() => {
    const set = new Set((db.transactions || []).map((t) => t.period).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [db.transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (db.transactions || []).filter((tx) => {
      if (periodFilter !== 'all' && tx.period !== periodFilter) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
      if (scopeFilter !== 'all' && tx.scope !== scopeFilter) return false;
      if (onlyDuplicates && !duplicateIds.has(tx.id)) return false;
      if (q) {
        const hay = `${tx.description} ${tx.categoryName || ''} ${tx.subcategoryName || ''} ${
          tx.accountOrCard || ''
        } ${tx.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'date_asc') return (a.date || '').localeCompare(b.date || '');
      if (sortBy === 'amount_desc') return (b.userShareCents || 0) - (a.userShareCents || 0);
      if (sortBy === 'amount_asc') return (a.userShareCents || 0) - (b.userShareCents || 0);
      if (sortBy === 'desc_asc') return (a.description || '').localeCompare(b.description || '');
      return (b.date || '').localeCompare(a.date || '');
    });
  }, [db.transactions, search, periodFilter, typeFilter, categoryFilter, scopeFilter, onlyDuplicates, duplicateIds, sortBy]);

  const totals = useMemo(() => {
    const inc = filtered
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + (Number(t.userShareCents) || 0), 0);
    const exp = filtered
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + (Number(t.userShareCents) || 0), 0);
    return { inc, exp, net: inc - exp };
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* Resumo do Recorte */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          title="Receitas no Recorte"
          value={formatBRL(totals.inc)}
          subtitle={`${filtered.filter((t) => t.type === 'income').length} lançamento(s)`}
          icon={ArrowUpRight}
          tone="positive"
          theme={theme}
        />
        <KpiCard
          title="Despesas no Recorte"
          value={formatBRL(totals.exp)}
          subtitle="Valores na sua cota econômica"
          icon={ArrowDownRight}
          tone="negative"
          theme={theme}
        />
        <KpiCard
          title="Saldo Econômico Filtrado"
          value={formatBRL(totals.net)}
          subtitle={`${filtered.length} registro(s) listado(s)`}
          icon={Scale}
          tone={totals.net >= 0 ? 'positive' : 'negative'}
          theme={theme}
        />
      </div>

      {/* Alerta de Duplicidades */}
      {duplicateIds.size > 0 && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
            isDark
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span>
              <strong>{duplicateIds.size} possível(is) duplicidade(s)</strong> detectada(s) na base.
            </span>
          </div>
          <button
            onClick={() => setOnlyDuplicates((p) => !p)}
            className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-medium text-white hover:bg-amber-500"
          >
            {onlyDuplicates ? 'Mostrar Todos' : 'Filtrar Duplicidades'}
          </button>
        </div>
      )}

      {/* Filtros e Ações */}
      <div className={`space-y-3 rounded-2xl border p-4 ${theme.bgCard}`}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className={`pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${theme.textMuted}`}
            />
            <input
              type="text"
              placeholder="Pesquisar descrição, categoria, conta ou observação..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full rounded-xl border py-2 pl-8 pr-3 text-xs outline-none ${theme.inputBg}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onExportCsv(filtered)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              Exportar CSV
            </button>
            <button
              onClick={onOpenNew}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo Lançamento
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className={`rounded-xl border px-2.5 py-1.5 text-xs outline-none ${theme.inputBg}`}
          >
            <option value="all">Período: Todos</option>
            {availablePeriods.map((p) => (
              <option key={p} value={p}>
                {formatMonthYearBR(p)}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={`rounded-xl border px-2.5 py-1.5 text-xs outline-none ${theme.inputBg}`}
          >
            <option value="all">Tipo: Todos</option>
            {TRANSACTION_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.short}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={`rounded-xl border px-2.5 py-1.5 text-xs outline-none ${theme.inputBg}`}
          >
            <option value="all">Categoria: Todas</option>
            {db.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
            className={`rounded-xl border px-2.5 py-1.5 text-xs outline-none ${theme.inputBg}`}
          >
            <option value="all">Escopo: Todos</option>
            <option value="individual">Individual</option>
            <option value="shared">Compartilhado</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className={`rounded-xl border px-2.5 py-1.5 text-xs outline-none ${theme.inputBg}`}
          >
            <option value="date_desc">Mais recentes</option>
            <option value="date_asc">Mais antigos</option>
            <option value="amount_desc">Maior valor</option>
            <option value="amount_asc">Menor valor</option>
            <option value="desc_asc">Descrição (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Tabela de Lançamentos */}
      <div className={`overflow-hidden rounded-2xl border ${theme.bgCard}`}>
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            Nenhum lançamento encontrado para os filtros aplicados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead
                className={`border-b text-[11px] uppercase tracking-wider ${theme.border} ${theme.bgSubtle} ${theme.textSecondary}`}
              >
                <tr>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Descrição</th>
                  <th className="px-4 py-3">Tipo / Categoria</th>
                  <th className="px-4 py-3">Conta / Cartão</th>
                  <th className="px-4 py-3 text-right">Valor (Sua Cota)</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {filtered.map((tx) => {
                  const typeMeta = TRANSACTION_TYPES.find((t) => t.value === tx.type) || TRANSACTION_TYPES[0];
                  const isDup = duplicateIds.has(tx.id);
                  return (
                    <tr key={tx.id} className={theme.bgHover}>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                        <p className={`font-medium ${theme.textPrimary}`}>{formatDateBR(tx.date)}</p>
                        <p className={`text-[10px] ${theme.textMuted}`}>{tx.status}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <p className={`font-medium ${theme.textPrimary}`}>{tx.description}</p>
                          {tx.scope === 'shared' && (
                            <span className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                              Compartilhado
                            </span>
                          )}
                          {(tx.attachments || []).length > 0 && (
                            <Paperclip className="h-3 w-3 text-indigo-500" title="Possui anexos" />
                          )}
                          {isDup && (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" title="Possível duplicidade" />
                          )}
                        </div>
                        {tx.subcategoryName && (
                          <p className={`text-[11px] ${theme.textMuted}`}>{tx.subcategoryName}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold ${typeMeta.bg} ${typeMeta.color}`}>
                          {typeMeta.short}
                        </span>
                        <p className={`mt-0.5 text-[11px] ${theme.textSecondary}`}>
                          {tx.categoryName || '-'}
                        </p>
                      </td>
                      <td className={`px-4 py-3 ${theme.textSecondary}`}>
                        {resolveTransactionSourceLabel(tx, db.accounts, db.cards)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                        <p
                          className={`font-semibold ${
                            tx.type === 'income' ? 'text-emerald-600' : theme.textPrimary
                          }`}
                        >
                          {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                          {formatBRL(tx.userShareCents)}
                        </p>
                        {tx.scope === 'shared' && tx.totalCents !== tx.userShareCents && (
                          <p className={`text-[10px] ${theme.textMuted}`}>
                            Total: {formatBRL(tx.totalCents)}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setDetailTx(tx)}
                            className={`rounded-lg p-1.5 ${theme.bgHover} ${theme.textSecondary}`}
                            title="Detalhes"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onEditTx(tx)}
                            className={`rounded-lg p-1.5 ${theme.bgHover} ${theme.textSecondary}`}
                            title="Editar"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onDuplicateTx(tx)}
                            className={`rounded-lg p-1.5 ${theme.bgHover} ${theme.textSecondary}`}
                            title="Duplicar"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteTx(tx)}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                            title="Excluir"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detalhes do Lançamento */}
      <Modal
        isOpen={Boolean(detailTx)}
        onClose={() => setDetailTx(null)}
        title="Detalhes do Lançamento"
        subtitle={detailTx?.id || ''}
        theme={theme}
        maxWidth="max-w-lg"
      >
        {detailTx && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className={`rounded-xl p-3 ${theme.bgSubtle}`}>
                <p className={theme.textMuted}>Valor Total</p>
                <p className={`mt-0.5 text-base font-bold tabular-nums ${theme.textPrimary}`}>
                  {formatBRL(detailTx.totalCents)}
                </p>
              </div>
              <div className={`rounded-xl p-3 ${theme.bgSubtle}`}>
                <p className={theme.textMuted}>Sua Cota Econômica</p>
                <p className={`mt-0.5 text-base font-bold tabular-nums ${theme.textPrimary}`}>
                  {formatBRL(detailTx.userShareCents)}
                </p>
              </div>
            </div>
            <div className={`space-y-1.5 rounded-xl border p-3.5 ${theme.border}`}>
              <p><strong>Descrição:</strong> {detailTx.description}</p>
              <p><strong>Data / Competência:</strong> {formatDateBR(detailTx.date)} ({detailTx.period})</p>
              <p><strong>Categoria:</strong> {detailTx.categoryName || '-'} {detailTx.subcategoryName ? `› ${detailTx.subcategoryName}` : ''}</p>
              <p><strong>Conta / Cartão:</strong> {resolveTransactionSourceLabel(detailTx, db.accounts, db.cards)}</p>
              <p><strong>Origem / Status:</strong> {detailTx.origin || 'manual'} • {detailTx.status}</p>
              {detailTx.notes && <p><strong>Observações:</strong> {detailTx.notes}</p>}
            </div>
            {(detailTx.attachments || []).length > 0 && (
              <div>
                <p className={`mb-2 font-semibold ${theme.textPrimary}`}>Anexos ({detailTx.attachments.length})</p>
                <div className="space-y-2">
                  {detailTx.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.dataUrl}
                      download={att.name}
                      className={`flex items-center justify-between rounded-xl border p-2.5 ${theme.border} ${theme.bgHover}`}
                    >
                      <span className="truncate font-medium">{att.name}</span>
                      <Download className="h-4 w-4 text-indigo-500" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteTx)}
        onClose={() => setConfirmDeleteTx(null)}
        onConfirm={() => confirmDeleteTx && onDeleteTx(confirmDeleteTx.id)}
        title="Excluir Lançamento"
        message={`Deseja excluir "${confirmDeleteTx?.description}"? Os saldos serão recalculados automaticamente.`}
        confirmLabel="Excluir"
        theme={theme}
      />
    </div>
  );
};

// ============================================================================
// 8.6 MÓDULO: CARTÕES DE CRÉDITO (ETAPA 4 — FATURAS, LIMITES E PROJEÇÕES)
// ============================================================================

const CardsView = ({
  db,
  onSaveCard,
  onDeleteCard,
  onPayInvoice,
  onOpenNewTx,
  onNavigateInstallments,
  theme,
  isDark,
}) => {
  const [selectedCardId, setSelectedCardId] = useState(() => db.cards[0]?.id || '');
  const [selectedMonth, setSelectedMonth] = useState(() => getTodayISO().slice(0, 7));
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payAccountId, setPayAccountId] = useState('');
  const [payAmountStr, setPayAmountStr] = useState('');
  const [payDate, setPayDate] = useState(() => getTodayISO());

  useEffect(() => {
    if (!selectedCardId && db.cards.length > 0) setSelectedCardId(db.cards[0].id);
  }, [db.cards, selectedCardId]);

  const cardsWithMetrics = useMemo(
    () =>
      (db.cards || []).map((card) => ({
        card,
        metrics: computeCardMetrics(card, db.transactions || []),
      })),
    [db.cards, db.transactions]
  );

  const selectedEntry =
    cardsWithMetrics.find((c) => c.card.id === selectedCardId) || cardsWithMetrics[0] || null;

  const activeInvoice = useMemo(() => {
    if (!selectedEntry) return null;
    return (
      selectedEntry.metrics.invoices.find((i) => i.month === selectedMonth) || {
        month: selectedMonth,
        items: [],
        payments: [],
        totalCents: 0,
        paidCents: 0,
        openBalanceCents: 0,
        status: 'empty',
        closingDate: buildClampedISODate(selectedMonth, selectedEntry.card.closingDay),
        dueDate: buildClampedISODate(selectedMonth, selectedEntry.card.dueDay),
      }
    );
  }, [selectedEntry, selectedMonth]);

  const futureChartData = useMemo(() => {
    const base = getTodayISO().slice(0, 7);
    return Array.from({ length: 6 }, (_, idx) => {
      const ym = addMonthsToYYYYMM(base, idx);
      const total = cardsWithMetrics.reduce((sum, { metrics }) => {
        const inv = metrics.invoices.find((i) => i.month === ym);
        return sum + (inv ? inv.openBalanceCents : 0);
      }, 0);
      return { name: formatMonthYearBR(ym), 'Comprometido': total };
    });
  }, [cardsWithMetrics]);

  const totals = useMemo(() => {
    return cardsWithMetrics.reduce(
      (acc, { card, metrics }) => ({
        limit: acc.limit + (card.limitCents || 0),
        used: acc.used + metrics.usedLimitCents,
        available: acc.available + metrics.availableLimitCents,
        future: acc.future + metrics.futureCommitmentsCents,
      }),
      { limit: 0, used: 0, available: 0, future: 0 }
    );
  }, [cardsWithMetrics]);

  const openPayModal = () => {
    if (!selectedEntry || !activeInvoice) return;
    setPayAccountId(
      selectedEntry.card.paymentAccountId ||
        db.accounts.find((a) => a.status === 'active')?.id ||
        ''
    );
    setPayAmountStr(formatCentsToInput(activeInvoice.openBalanceCents));
    setPayDate(getTodayISO());
    setPayModalOpen(true);
  };

  const handleConfirmPay = (e) => {
    e.preventDefault();
    const cents = parseBRLInputToCents(payAmountStr);
    if (!selectedEntry || !payAccountId || !cents || cents <= 0) return;
    onPayInvoice({
      card: selectedEntry.card,
      invoiceMonth: activeInvoice.month,
      accountId: payAccountId,
      amountCents: cents,
      date: payDate,
    });
    setPayModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="Limite Total" value={formatBRL(totals.limit)} subtitle={`${db.cards.length} cartão(ões)`} icon={CreditCard} theme={theme} />
        <KpiCard title="Limite Utilizado" value={formatBRL(totals.used)} subtitle="Faturas em aberto + parcelas" icon={ArrowDownRight} tone="negative" theme={theme} />
        <KpiCard title="Limite Disponível" value={formatBRL(totals.available)} subtitle="Livre para novas compras" icon={Shield} tone="positive" theme={theme} />
        <KpiCard title="Compromissos Futuros" value={formatBRL(totals.future)} subtitle="Parcelas de meses seguintes" icon={Layers} tone="accent" theme={theme} />
      </div>

      {/* Cards de cada cartão */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {cardsWithMetrics.map(({ card, metrics }) => {
          const isSel = selectedEntry?.card.id === card.id;
          return (
            <button
              key={card.id}
              onClick={() => setSelectedCardId(card.id)}
              className={`rounded-2xl border p-5 text-left transition ${theme.bgCard} ${
                isSel ? 'ring-2 ring-indigo-500' : theme.bgHover
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className={`text-sm font-semibold ${theme.textPrimary}`}>{card.name}</p>
                  <p className={`text-xs ${theme.textSecondary}`}>
                    {card.bank} • Fecha dia {card.closingDay} • Vence dia {card.dueDay}
                  </p>
                </div>
                <span className="rounded-lg bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {formatPercent(metrics.usagePct)} usado
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-indigo-600"
                  style={{ width: `${Math.min(100, metrics.usagePct)}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-xs tabular-nums">
                <span className={theme.textSecondary}>
                  Fatura Atual: <strong className={theme.textPrimary}>{formatBRL(metrics.currentInvoice.openBalanceCents)}</strong>
                </span>
                <span className="text-emerald-600">
                  Disp.: <strong>{formatBRL(metrics.availableLimitCents)}</strong>
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Detalhe da Fatura Selecionada + Gráfico */}
      {selectedEntry && activeInvoice && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={`rounded-2xl border p-5 lg:col-span-7 ${theme.bgCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 dark:border-slate-800">
              <div>
                <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                  Fatura {selectedEntry.card.name} — {formatMonthYearBR(activeInvoice.month)}
                </h3>
                <p className={`text-xs ${theme.textSecondary}`}>
                  Fecha {formatDateBR(activeInvoice.closingDate)} • Vence {formatDateBR(activeInvoice.dueDate)}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSelectedMonth((m) => addMonthsToYYYYMM(m, -1))}
                  className={`rounded-lg border p-1.5 ${theme.border} ${theme.bgHover}`}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 text-xs font-semibold">{formatMonthYearBR(selectedMonth)}</span>
                <button
                  onClick={() => setSelectedMonth((m) => addMonthsToYYYYMM(m, 1))}
                  className={`rounded-lg border p-1.5 ${theme.border} ${theme.bgHover}`}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className={`text-xs ${theme.textMuted}`}>Saldo em Aberto da Fatura</p>
                <p className={`text-2xl font-bold tabular-nums ${theme.textPrimary}`}>
                  {formatBRL(activeInvoice.openBalanceCents)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={onNavigateInstallments}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
                >
                  Ver Parcelamentos
                </button>
                {activeInvoice.openBalanceCents > 0 && (
                  <button
                    onClick={openPayModal}
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500"
                  >
                    Pagar Fatura
                  </button>
                )}
              </div>
            </div>

            <div className={`mt-4 divide-y text-xs ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {activeInvoice.items.length === 0 ? (
                <p className={`py-8 text-center ${theme.textMuted}`}>
                  Nenhuma compra nesta fatura.
                </p>
              ) : (
                activeInvoice.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className={`font-medium ${theme.textPrimary}`}>{item.description}</p>
                      <p className={`text-[11px] ${theme.textMuted}`}>
                        {formatDateBR(item.date)} • {item.categoryName}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">{formatBRL(item.totalCents)}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`rounded-2xl border p-5 lg:col-span-5 ${theme.bgCard}`}>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
              Comprometimento Futuro (6 meses)
            </h3>
            <p className={`text-xs ${theme.textSecondary}`}>Total de faturas em aberto por mês</p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={futureChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: theme.chartAxis, fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tickFormatter={formatCompactBRL} tick={{ fill: theme.chartAxis, fontSize: 11 }} />
                  <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
                  <Bar dataKey="Comprometido" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <Modal isOpen={payModalOpen} onClose={() => setPayModalOpen(false)} title="Pagar Fatura do Cartão" subtitle="Debita a conta bancária sem gerar despesa duplicada." theme={theme} maxWidth="max-w-md">
        <form onSubmit={handleConfirmPay} className="space-y-4">
          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Conta de Pagamento</label>
            <select value={payAccountId} onChange={(e) => setPayAccountId(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}>
              {db.accounts.filter((a) => a.status === 'active').map((a) => (
                <option key={a.id} value={a.id}>{a.institution} • {a.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Valor (R$)</label>
              <input type="text" inputMode="decimal" value={payAmountStr} onChange={(e) => setPayAmountStr(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`} />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Data</label>
              <input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayModalOpen(false)} className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover}`}>Cancelar</button>
            <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500">Confirmar Pagamento</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// 8.7 MÓDULO: PARCELAMENTOS (ETAPA 4 — PROGRAMAÇÃO AUTOMÁTICA DE PARCELAS)
// ============================================================================

const InstallmentsView = ({ db, onCreateInstallmentPlan, onDeleteInstallmentPlan, theme, isDark }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [confirmDeletePlan, setConfirmDeletePlan] = useState(null);
  const [form, setForm] = useState({
    description: '',
    totalStr: '',
    purchaseDate: getTodayISO(),
    cardId: db.cards[0]?.id || '',
    categoryId: db.categories.find((c) => c.type === 'expense')?.id || '',
    installmentsCount: '6',
    notes: '',
  });
  const [error, setError] = useState('');

  const plans = useMemo(() => {
    const todayYm = getTodayISO().slice(0, 7);
    return (db.installmentPlans || []).map((plan) => {
      const items = (db.transactions || [])
        .filter((t) => t.installmentPlanId === plan.id)
        .sort((a, b) => (a.installmentNumber || 0) - (b.installmentNumber || 0));
      const paidItems = items.filter((i) => (i.invoiceMonth || i.period) <= todayYm);
      const futureItems = items.filter((i) => (i.invoiceMonth || i.period) > todayYm);
      const paidCents = paidItems.reduce((s, i) => s + (i.totalCents || 0), 0);
      const futureCents = futureItems.reduce((s, i) => s + (i.totalCents || 0), 0);
      const card = db.cards.find((c) => c.id === plan.cardId);
      return { ...plan, items, paidCount: paidItems.length, remainingCount: futureItems.length, paidCents, futureCents, cardName: card?.name || 'Cartão' };
    });
  }, [db.installmentPlans, db.transactions, db.cards]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const totalCents = parseBRLInputToCents(form.totalStr);
    const count = Number(form.installmentsCount);
    if (!form.description.trim() || !totalCents || totalCents <= 0 || !form.cardId || count < 2) {
      setError('Preencha descrição, cartão, valor válido e ao menos 2 parcelas.');
      return;
    }
    const cat = db.categories.find((c) => c.id === form.categoryId);
    onCreateInstallmentPlan({
      description: form.description.trim(),
      totalCents,
      purchaseDate: form.purchaseDate,
      cardId: form.cardId,
      categoryId: cat?.id || null,
      categoryName: cat?.name || 'Compras',
      installmentsCount: count,
      scope: 'individual',
      userSharePct: 100,
      essential: false,
      notes: form.notes.trim(),
    });
    setModalOpen(false);
    setForm((p) => ({ ...p, description: '', totalStr: '', notes: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className={`text-base font-semibold ${theme.textPrimary}`}>Compras Parceladas ({plans.length})</h2>
          <p className={`text-xs ${theme.textSecondary}`}>Parcelas vinculadas à compra original com divisão exata em centavos.</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-indigo-600">
          <Plus className="h-4 w-4" />
          Novo Parcelamento
        </button>
      </div>

      {plans.length === 0 ? (
        <div className={`rounded-2xl border p-10 text-center text-xs ${theme.bgCard} ${theme.textMuted}`}>
          Nenhum parcelamento cadastrado.
        </div>
      ) : (
        <div className="space-y-4">
          {plans.map((p) => {
            const pct = p.installmentsCount > 0 ? (p.paidCount / p.installmentsCount) * 100 : 0;
            const isExpanded = expandedId === p.id;
            return (
              <div key={p.id} className={`rounded-2xl border p-5 ${theme.bgCard}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>{p.description}</h3>
                    <p className={`text-xs ${theme.textSecondary}`}>
                      {p.cardName} • Compra em {formatDateBR(p.purchaseDate)} • {p.installmentsCount}x
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold tabular-nums ${theme.textPrimary}`}>{formatBRL(p.totalCents)}</span>
                    <button onClick={() => setExpandedId(isExpanded ? null : p.id)} className={`rounded-lg border px-2.5 py-1 text-xs ${theme.border} ${theme.bgHover}`}>
                      {isExpanded ? 'Ocultar' : 'Parcelas'}
                    </button>
                    <button onClick={() => setConfirmDeletePlan(p)} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div className="h-full rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap justify-between text-xs tabular-nums">
                  <span className={theme.textSecondary}>Pagas/Faturadas: <strong>{p.paidCount}/{p.installmentsCount}</strong> ({formatBRL(p.paidCents)})</span>
                  <span className="text-amber-600">Futuro comprometido: <strong>{formatBRL(p.futureCents)}</strong></span>
                </div>
                {isExpanded && (
                  <div className={`mt-4 divide-y border-t pt-2 text-xs ${isDark ? 'divide-slate-800 border-slate-800' : 'divide-slate-100 border-slate-100'}`}>
                    {p.items.map((it) => (
                      <div key={it.id} className="flex items-center justify-between py-1.5">
                        <span>Parcela {it.installmentNumber}/{p.installmentsCount} • Fatura {formatMonthYearBR(it.invoiceMonth || it.period)}</span>
                        <span className="font-semibold tabular-nums">{formatBRL(it.totalCents)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Novo Parcelamento no Cartão" theme={theme} maxWidth="max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" placeholder="Descrição da compra *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`} />
          <div className="grid grid-cols-2 gap-3">
            <input type="text" inputMode="decimal" placeholder="Valor total (R$) *" value={form.totalStr} onChange={(e) => setForm({ ...form, totalStr: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`} />
            <input type="number" min="2" max="48" placeholder="Parcelas" value={form.installmentsCount} onChange={(e) => setForm({ ...form, installmentsCount: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={form.cardId} onChange={(e) => setForm({ ...form, cardId: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}>
              {db.cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="date" value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`} />
          </div>
          {error && <p className="text-xs text-rose-500">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={`rounded-xl border px-4 py-2 text-xs ${theme.border}`}>Cancelar</button>
            <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-indigo-600">Gerar Parcelas</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={Boolean(confirmDeletePlan)} onClose={() => setConfirmDeletePlan(null)} onConfirm={() => confirmDeletePlan && onDeleteInstallmentPlan(confirmDeletePlan.id)} title="Excluir Parcelamento" message={`Excluir "${confirmDeletePlan?.description}" e todas as suas parcelas?`} confirmLabel="Excluir" theme={theme} />
    </div>
  );
};

// ============================================================================
// 8.8 MÓDULO: FINANÇAS COMPARTILHADAS (ETAPA 5 — RATEIOS E ACERTOS)
// ============================================================================

const SharedFinancesView = ({
  db,
  onCreateSharedExpense,
  onRegisterSettlement,
  onDeleteSettlement,
  onDeleteTx,
  onOpenParticipantsSettings,
  theme,
  isDark,
}) => {
  const [periodFilter, setPeriodFilter] = useState('all');
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [settleModal, setSettleModal] = useState(null); // { fromId, toId, amountCents }
  const [settleAccId, setSettleAccId] = useState(() => db.accounts.find((a) => a.status === 'active')?.id || '');
  const [settleNotes, setSettleNotes] = useState('');

  const [expForm, setExpForm] = useState({
    description: '',
    totalStr: '',
    date: getTodayISO(),
    categoryId: db.categories.find((c) => c.type === 'expense')?.id || '',
    paidByParticipantId: db.participants.find((p) => p.isOwner)?.id || db.participants[0]?.id || '',
    ownerPct: '50',
    accountId: db.accounts.find((a) => a.status === 'active')?.id || '',
    notes: '',
  });
  const [expError, setExpError] = useState('');

  const shared = useMemo(() => computeSharedFinances(db, periodFilter), [db, periodFilter]);
  const otherParticipants = shared.participantSummaries.filter((p) => p.participant.id !== shared.owner.id);

  const handleSubmitSharedExp = (e) => {
    e.preventDefault();
    setExpError('');
    const totalCents = parseBRLInputToCents(expForm.totalStr);
    if (!expForm.description.trim() || !totalCents || totalCents <= 0) {
      setExpError('Informe descrição e valor maior que zero.');
      return;
    }
    const pct = Math.min(100, Math.max(0, Number(expForm.ownerPct) || 50));
    const ownerCents = Math.round((totalCents * pct) / 100);
    const other = db.participants.find((p) => p.id !== shared.owner.id);
    const splits = [
      { participantId: shared.owner.id, pct, amountCents: ownerCents },
      ...(other ? [{ participantId: other.id, pct: 100 - pct, amountCents: totalCents - ownerCents }] : []),
    ];
    const payer = db.participants.find((p) => p.id === expForm.paidByParticipantId);
    const cat = db.categories.find((c) => c.id === expForm.categoryId);
    const paidByOwner = expForm.paidByParticipantId === shared.owner.id;

    onCreateSharedExpense({
      description: expForm.description.trim(),
      totalCents,
      userShareCents: ownerCents,
      date: expForm.date,
      categoryId: cat?.id || null,
      categoryName: cat?.name || 'Geral',
      paidByParticipantId: expForm.paidByParticipantId,
      payerName: payer?.name || 'Participante',
      paymentMethod: 'pix',
      accountId: paidByOwner ? expForm.accountId || null : null,
      cardId: null,
      splitMode: 'percentage',
      splits,
      essential: true,
      notes: expForm.notes.trim(),
    });
    setExpenseModalOpen(false);
    setExpForm((p) => ({ ...p, description: '', totalStr: '', notes: '' }));
  };

  const handleConfirmSettle = (e) => {
    e.preventDefault();
    if (!settleModal) return;
    onRegisterSettlement({
      fromParticipantId: settleModal.fromId,
      toParticipantId: settleModal.toId,
      amountCents: settleModal.amountCents,
      date: getTodayISO(),
      accountId: settleAccId || null,
      notes: settleNotes.trim(),
    });
    setSettleModal(null);
    setSettleNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="Total Gasto em Conjunto" value={formatBRL(shared.totalSharedSpentCents)} subtitle={`${shared.expenses.length} despesa(s)`} icon={Users} theme={theme} />
        <KpiCard title="Sua Cota Econômica" value={formatBRL(shared.ownerOwedCents)} subtitle={`Você pagou ${formatBRL(shared.ownerPaidCents)}`} icon={Scale} theme={theme} />
        <KpiCard title="A Receber" value={formatBRL(shared.totalReceivableCents)} subtitle="Reembolsos pendentes" icon={ArrowUpRight} tone="positive" theme={theme} />
        <KpiCard title="A Pagar" value={formatBRL(shared.totalPayableCents)} subtitle={`Saldo líquido: ${formatBRL(shared.netBalanceCents)}`} icon={ArrowDownRight} tone={shared.totalPayableCents > 0 ? 'negative' : 'neutral'} theme={theme} />
      </div>

      {/* Posição por Participante */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={`text-base font-semibold ${theme.textPrimary}`}>Posição por Participante</h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={onOpenParticipantsSettings} className={`rounded-xl border px-3 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}>
            Gerenciar Participantes
          </button>
          <button onClick={() => setExpenseModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white dark:bg-indigo-600">
            <Plus className="h-4 w-4" />
            Nova Despesa Conjunta
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {otherParticipants.map((entry) => {
          const bal = entry.balanceWithOwnerCents;
          return (
            <div key={entry.participant.id} className={`flex items-center justify-between gap-4 rounded-2xl border p-5 ${theme.bgCard}`}>
              <div>
                <p className={`text-sm font-semibold ${theme.textPrimary}`}>{entry.participant.name}</p>
                <p className={`mt-0.5 text-xs ${theme.textSecondary}`}>
                  Pagou {formatBRL(entry.totalPaidCents)} • Devia {formatBRL(entry.totalOwedCents)}
                </p>
                <p className={`mt-1 text-xs font-semibold ${bal > 0 ? 'text-emerald-600' : bal < 0 ? 'text-rose-600' : theme.textMuted}`}>
                  {bal > 0 ? `Deve ${formatBRL(bal)} para você` : bal < 0 ? `Você deve ${formatBRL(Math.abs(bal))}` : 'Contas quitadas'}
                </p>
              </div>
              {bal !== 0 && (
                <button
                  onClick={() =>
                    setSettleModal({
                      fromId: bal > 0 ? entry.participant.id : shared.owner.id,
                      toId: bal > 0 ? shared.owner.id : entry.participant.id,
                      amountCents: Math.abs(bal),
                      name: entry.participant.name,
                    })
                  }
                  className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500"
                >
                  Quitar {formatBRL(Math.abs(bal))}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Lista de Despesas Conjuntas e Acertos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className={`rounded-2xl border p-5 lg:col-span-7 ${theme.bgCard}`}>
          <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>Despesas Compartilhadas ({shared.expenses.length})</h3>
          <div className={`mt-3 divide-y text-xs ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
            {shared.expenses.map((ex) => (
              <div key={ex.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className={`font-medium ${theme.textPrimary}`}>{ex.description}</p>
                  <p className={theme.textMuted}>{formatDateBR(ex.date)} • Pago por {ex.payerName}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-semibold">{formatBRL(ex.totalCents)}</p>
                  <p className={`text-[10px] ${theme.textMuted}`}>Sua cota: {formatBRL(ex.ownerShareCents)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`rounded-2xl border p-5 lg:col-span-5 ${theme.bgCard}`}>
          <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>Histórico de Reembolsos ({shared.settlements.length})</h3>
          <div className={`mt-3 divide-y text-xs ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
            {shared.settlements.length === 0 ? (
              <p className={`py-6 text-center ${theme.textMuted}`}>Nenhum acerto registrado.</p>
            ) : (
              shared.settlements.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className={`font-medium ${theme.textPrimary}`}>{formatDateBR(s.date)}</p>
                    <p className={theme.textMuted}>{s.notes || 'Acerto entre participantes'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums text-emerald-600">{formatBRL(s.amountCents)}</span>
                    <button onClick={() => onDeleteSettlement(s.id)} className="rounded p-1 text-rose-500 hover:bg-rose-500/10">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal Nova Despesa Conjunta */}
      <Modal isOpen={expenseModalOpen} onClose={() => setExpenseModalOpen(false)} title="Nova Despesa Compartilhada" theme={theme} maxWidth="max-w-md">
        <form onSubmit={handleSubmitSharedExp} className="space-y-4">
          <input type="text" placeholder="Descrição *" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`} />
          <div className="grid grid-cols-2 gap-3">
            <input type="text" inputMode="decimal" placeholder="Valor total (R$) *" value={expForm.totalStr} onChange={(e) => setExpForm({ ...expForm, totalStr: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`} />
            <input type="date" value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={expForm.paidByParticipantId} onChange={(e) => setExpForm({ ...expForm, paidByParticipantId: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}>
              {db.participants.map((p) => <option key={p.id} value={p.id}>Pago por: {p.name}</option>)}
            </select>
            <input type="number" min="0" max="100" value={expForm.ownerPct} onChange={(e) => setExpForm({ ...expForm, ownerPct: e.target.value })} placeholder="Sua cota (%)" className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`} />
          </div>
          {expError && <p className="text-xs text-rose-500">{expError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExpenseModalOpen(false)} className={`rounded-xl border px-4 py-2 text-xs ${theme.border}`}>Cancelar</button>
            <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-indigo-600">Registrar</button>
          </div>
        </form>
      </Modal>

      {/* Modal Quitar Reembolso */}
      <Modal isOpen={Boolean(settleModal)} onClose={() => setSettleModal(null)} title="Registrar Reembolso / Acerto" subtitle="Abate o saldo pendente sem duplicar receitas ou despesas." theme={theme} maxWidth="max-w-sm">
        <form onSubmit={handleConfirmSettle} className="space-y-4">
          <p className={`text-xs ${theme.textSecondary}`}>
            Valor do acerto com <strong>{settleModal?.name}</strong>:{' '}
            <strong className={theme.textPrimary}>{formatBRL(settleModal?.amountCents || 0)}</strong>
          </p>
          <select value={settleAccId} onChange={(e) => setSettleAccId(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}>
            <option value="">Não movimentar conta bancária</option>
            {db.accounts.filter((a) => a.status === 'active').map((a) => (
              <option key={a.id} value={a.id}>{a.institution} • {a.name}</option>
            ))}
          </select>
          <input type="text" placeholder="Observação (opcional)" value={settleNotes} onChange={(e) => setSettleNotes(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSettleModal(null)} className={`rounded-xl border px-4 py-2 text-xs ${theme.border}`}>Cancelar</button>
            <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500">Confirmar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// 8.9 MÓDULO: RECORRÊNCIAS (ETAPA 6)
// ============================================================================

const RecurrencesView = ({ db, onSaveRecurrence, onToggleRecurrence, onDeleteRecurrence, onGenerateRecurrenceTx, theme, isDark }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    description: '',
    type: 'expense',
    amountStr: '',
    frequency: 'monthly',
    startDate: getTodayISO(),
    categoryId: db.categories.find((c) => c.type === 'expense')?.id || '',
    accountId: db.accounts.find((a) => a.status === 'active')?.id || '',
  });

  const recurrences = db.recurrences || [];
  const todayISO = getTodayISO();

  const handleSubmit = (e) => {
    e.preventDefault();
    const cents = parseBRLInputToCents(form.amountStr);
    if (!form.description.trim() || !cents || cents <= 0) return;
    onSaveRecurrence({
      id: generateId('rec'),
      description: form.description.trim(),
      type: form.type,
      amountCents: cents,
      frequency: form.frequency,
      startDate: form.startDate,
      endDate: '',
      categoryId: form.categoryId || null,
      subcategoryId: null,
      paymentMethod: 'pix',
      accountId: form.accountId || null,
      cardId: null,
      scope: 'individual',
      userSharePct: 100,
      essential: true,
      active: true,
      notes: '',
    });
    setModalOpen(false);
    setForm((p) => ({ ...p, description: '', amountStr: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className={`text-base font-semibold ${theme.textPrimary}`}>Receitas e Despesas Recorrentes ({recurrences.length})</h2>
          <p className={`text-xs ${theme.textSecondary}`}>Controle compromissos periódicos e gere lançamentos com trava anti-duplicidade.</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-indigo-600">
          <Plus className="h-4 w-4" />
          Nova Recorrência
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {recurrences.map((rec) => {
          const freqLabel = RECURRENCE_FREQUENCIES.find((f) => f.value === rec.frequency)?.label || rec.frequency;
          const nextOcc = generateRecurrenceOccurrences(rec, todayISO, addDaysISO(todayISO, 90))[0] || rec.startDate;
          return (
            <div key={rec.id} className={`rounded-2xl border p-5 ${theme.bgCard} ${!rec.active ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={`text-sm font-semibold ${theme.textPrimary}`}>{rec.description}</p>
                  <p className={`text-xs ${theme.textSecondary}`}>{freqLabel} • Próximo: {formatDateBR(nextOcc)}</p>
                </div>
                <span className={`text-sm font-bold tabular-nums ${rec.type === 'income' ? 'text-emerald-600' : theme.textPrimary}`}>
                  {rec.type === 'income' ? '+' : '-'}{formatBRL(rec.amountCents)}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  <button onClick={() => onToggleRecurrence(rec.id)} className={`rounded-lg border px-2.5 py-1 text-xs ${theme.border} ${theme.bgHover}`}>
                    {rec.active ? 'Pausar' : 'Reativar'}
                  </button>
                  <button onClick={() => onDeleteRecurrence(rec.id)} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {rec.active && (
                  <button onClick={() => onGenerateRecurrenceTx(rec, nextOcc)} className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-500">
                    Gerar Lançamento
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Nova Recorrência" theme={theme} maxWidth="max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" placeholder="Descrição *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`} />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={`rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}>
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
            </select>
            <input type="text" inputMode="decimal" placeholder="Valor (R$) *" value={form.amountStr} onChange={(e) => setForm({ ...form, amountStr: e.target.value })} className={`rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} className={`rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}>
              {RECURRENCE_FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
            <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={`rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={`rounded-xl border px-4 py-2 text-xs ${theme.border}`}>Cancelar</button>
            <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-indigo-600">Salvar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// 8.10 MÓDULO: ORÇAMENTO MENSAL (ETAPA 6)
// ============================================================================

const BudgetView = ({ db, onSaveBudget, onDeleteBudget, onCopyPreviousMonth, theme, isDark }) => {
  const [period, setPeriod] = useState(() => getTodayISO().slice(0, 7));
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    categoryId: db.categories.find((c) => c.type === 'expense')?.id || '',
    plannedStr: '',
  });

  const metrics = useMemo(() => computeBudgetMetrics(db, period), [db, period]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const plannedCents = parseBRLInputToCents(form.plannedStr);
    if (!form.categoryId || !plannedCents || plannedCents <= 0) return;
    onSaveBudget({
      id: generateId('bdg'),
      period,
      categoryId: form.categoryId,
      subcategoryId: null,
      plannedCents,
    });
    setModalOpen(false);
    setForm((p) => ({ ...p, plannedStr: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setPeriod((p) => addMonthsToYYYYMM(p, -1))} className={`rounded-xl border p-2 ${theme.border} ${theme.bgHover}`}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className={`text-sm font-semibold ${theme.textPrimary}`}>{formatMonthYearBR(period)}</span>
          <button onClick={() => setPeriod((p) => addMonthsToYYYYMM(p, 1))} className={`rounded-xl border p-2 ${theme.border} ${theme.bgHover}`}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onCopyPreviousMonth(period)} className={`rounded-xl border px-3 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}>
            Copiar Mês Anterior
          </button>
          <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white dark:bg-indigo-600">
            <Plus className="h-4 w-4" />
            Definir Limite
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard title="Orçamento Planejado" value={formatBRL(metrics.totalPlannedCents)} subtitle={`${metrics.items.length} categoria(s)`} icon={PieChartIcon} theme={theme} />
        <KpiCard title="Realizado no Mês" value={formatBRL(metrics.totalActualCents)} subtitle={`${formatPercent(metrics.totalPctUsed)} consumido`} icon={ArrowDownRight} tone={metrics.totalPctUsed > 100 ? 'negative' : 'neutral'} theme={theme} />
        <KpiCard title="Saldo Disponível" value={formatBRL(metrics.totalAvailableCents)} subtitle={`${metrics.alerts.length} alerta(s) ativo(s)`} icon={Scale} tone={metrics.totalAvailableCents >= 0 ? 'positive' : 'negative'} theme={theme} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {metrics.items.map((item) => (
          <div key={item.id} className={`rounded-2xl border p-4 ${theme.bgCard}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.categoryColor }} />
                <p className={`text-sm font-semibold ${theme.textPrimary}`}>{item.categoryName}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  item.alertLevel === 'exceeded' ? 'bg-rose-500/15 text-rose-600' : item.alertLevel !== 'ok' ? 'bg-amber-500/15 text-amber-600' : 'bg-emerald-500/15 text-emerald-600'
                }`}>
                  {item.statusLabel}
                </span>
                <button onClick={() => onDeleteBudget(item.id)} className="text-rose-500 hover:opacity-75"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full ${item.pctUsed > 100 ? 'bg-rose-500' : item.pctUsed >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                style={{ width: `${Math.min(100, item.pctUsed)}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs tabular-nums">
              <span className={theme.textSecondary}>{formatBRL(item.actualCents)} de {formatBRL(item.plannedCents)}</span>
              <span className="font-semibold">{formatPercent(item.pctUsed)}</span>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Definir Limite Orçamentário" theme={theme} maxWidth="max-w-sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}>
            {db.categories.filter((c) => c.type === 'expense').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input type="text" inputMode="decimal" placeholder="Limite mensal (R$)" value={form.plannedStr} onChange={(e) => setForm({ ...form, plannedStr: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={`rounded-xl border px-4 py-2 text-xs ${theme.border}`}>Cancelar</button>
            <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-indigo-600">Salvar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// 8.11 MÓDULO: FLUXO DE CAIXA PROJETADO (ETAPA 6)
// ============================================================================

const CashFlowView = ({ db, theme, isDark }) => {
  const [horizonDays, setHorizonDays] = useState(60);
  const [granularity, setGranularity] = useState('monthly');

  const cf = useMemo(() => computeCashFlowProjection(db, horizonDays, granularity), [db, horizonDays, granularity]);

  const chartData = useMemo(
    () =>
      cf.buckets.map((b) => ({
        name: b.label,
        Entradas: b.totalInCents,
        Saídas: b.totalOutCents,
        'Saldo Projetado': b.closingProjectedCents,
      })),
    [cf.buckets]
  );

  return (
    <div className="space-y-6">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${theme.bgCard}`}>
        <div className="flex flex-wrap gap-1.5">
          {[30, 60, 90, 365].map((d) => (
            <button key={d} onClick={() => setHorizonDays(d)} className={`rounded-xl px-3 py-1.5 text-xs font-medium ${horizonDays === d ? 'bg-slate-900 text-white dark:bg-indigo-600' : `${theme.bgSubtle} ${theme.textSecondary}`}`}>
              {d} dias
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'daily', label: 'Diária' },
            { id: 'weekly', label: 'Semanal' },
            { id: 'monthly', label: 'Mensal' },
            { id: 'annual', label: 'Anual' },
          ].map((g) => (
            <button key={g.id} onClick={() => setGranularity(g.id)} className={`rounded-xl px-3 py-1.5 text-xs font-medium ${granularity === g.id ? 'bg-indigo-600 text-white' : `${theme.bgSubtle} ${theme.textSecondary}`}`}>
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="Saldo Inicial Hoje" value={formatBRL(cf.initialBalanceCents)} subtitle="Contas ativas" icon={Wallet} theme={theme} />
        <KpiCard title="Entradas Previstas" value={formatBRL(cf.totalPlannedInCents + cf.totalRealizedInCents)} subtitle={`Horizonte de ${horizonDays} dias`} icon={ArrowUpRight} tone="positive" theme={theme} />
        <KpiCard title="Saídas Previstas" value={formatBRL(cf.totalPlannedOutCents + cf.totalRealizedOutCents)} subtitle="Faturas + recorrências sem duplicidade" icon={ArrowDownRight} tone="negative" theme={theme} />
        <KpiCard title="Saldo Final Projetado" value={formatBRL(cf.finalProjectedBalanceCents)} subtitle={`Mínimo no período: ${formatBRL(cf.minProjectedBalanceCents)}`} icon={TrendingUp} tone={cf.finalProjectedBalanceCents >= 0 ? 'accent' : 'negative'} theme={theme} />
      </div>

      <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
        <h3 className={`text-base font-semibold ${theme.textPrimary}`}>Projeção de Fluxo de Caixa</h3>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: theme.chartAxis, fontSize: 11 }} />
              <YAxis axisLine={false} tickLine={false} tickFormatter={formatCompactBRL} tick={{ fill: theme.chartAxis, fontSize: 11 }} />
              <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
              <Bar dataKey="Entradas" fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={26} />
              <Bar dataKey="Saídas" fill="#f43f5e" radius={[5, 5, 0, 0]} maxBarSize={26} />
              <Line type="monotone" dataKey="Saldo Projetado" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 8.13 MÓDULO: INVESTIMENTOS (ETAPA 7 — CARTEIRA, RENTABILIDADE E LIQUIDEZ)
// ============================================================================

const InvestmentsView = ({
  db,
  onSaveInvestment,
  onDeleteInvestment,
  onQuickUpdateBalance,
  theme,
  isDark,
}) => {
  const [classFilter, setClassFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingInv, setEditingInv] = useState(null);
  const [confirmDeleteInv, setConfirmDeleteInv] = useState(null);

  // Modal rápido de atualização de saldo ou novo aporte/resgate
  const [updateModalInv, setUpdateModalInv] = useState(null);
  const [updateForm, setUpdateForm] = useState({
    mode: 'balance', // 'balance' | 'aporte' | 'resgate'
    valueStr: '',
    date: getTodayISO(),
  });
  const [updateError, setUpdateError] = useState('');

  const [form, setForm] = useState({
    institution: '',
    asset: '',
    assetClass: 'tesouro',
    acquisitionDate: getTodayISO(),
    appliedStr: '',
    currentStr: '',
    quantity: '1',
    rate: '',
    indexer: 'CDI',
    maturityDate: '',
    liquidity: 'D+0',
    notes: '',
  });
  const [formError, setFormError] = useState('');

  const investments = db.investments || [];

  const summary = useMemo(() => {
    const applied = investments.reduce((s, i) => s + (Number(i.appliedCents) || 0), 0);
    const current = investments.reduce((s, i) => s + (Number(i.currentValueCents) || 0), 0);
    const profit = current - applied;
    const returnPct = applied > 0 ? (profit / applied) * 100 : 0;
    const immediateLiquidity = investments
      .filter((i) => i.liquidity === 'D+0' || i.liquidity === 'D+1')
      .reduce((s, i) => s + (Number(i.currentValueCents) || 0), 0);
    return { applied, current, profit, returnPct, immediateLiquidity };
  }, [investments]);

  const byClassData = useMemo(() => {
    const map = {};
    investments.forEach((inv) => {
      map[inv.assetClass] = (map[inv.assetClass] || 0) + (Number(inv.currentValueCents) || 0);
    });
    return Object.entries(map)
      .map(([cls, value]) => {
        const meta = INVESTMENT_CLASSES.find((c) => c.value === cls) || {
          label: cls,
          color: '#64748b',
        };
        return {
          name: meta.label,
          value,
          pct: summary.current > 0 ? (value / summary.current) * 100 : 0,
          color: meta.color,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [investments, summary.current]);

  const byInstitutionData = useMemo(() => {
    const map = {};
    investments.forEach((inv) => {
      const inst = inv.institution || 'Outros';
      map[inst] = (map[inst] || 0) + (Number(inv.currentValueCents) || 0);
    });
    return Object.entries(map)
      .map(([name, Saldo]) => ({ name, Saldo }))
      .sort((a, b) => b.Saldo - a.Saldo);
  }, [investments]);

  const byLiquidityData = useMemo(() => {
    const map = {};
    investments.forEach((inv) => {
      const liq = inv.liquidity || 'VENCIMENTO';
      map[liq] = (map[liq] || 0) + (Number(inv.currentValueCents) || 0);
    });
    return INVESTMENT_LIQUIDITY.map((l) => ({
      code: l.value,
      label: l.label,
      value: map[l.value] || 0,
      pct: summary.current > 0 ? ((map[l.value] || 0) / summary.current) * 100 : 0,
    })).filter((item) => item.value > 0);
  }, [investments, summary.current]);

  const filteredInvestments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return investments.filter((inv) => {
      if (classFilter !== 'all' && inv.assetClass !== classFilter) return false;
      if (q) {
        const hay = `${inv.asset} ${inv.institution} ${inv.rate || ''} ${inv.indexer || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [investments, classFilter, searchTerm]);

  const openModal = (inv = null) => {
    setEditingInv(inv);
    setFormError('');
    if (inv) {
      setForm({
        institution: inv.institution || '',
        asset: inv.asset || '',
        assetClass: inv.assetClass || 'tesouro',
        acquisitionDate: inv.acquisitionDate || getTodayISO(),
        appliedStr: formatCentsToInput(inv.appliedCents),
        currentStr: formatCentsToInput(inv.currentValueCents),
        quantity: String(inv.quantity ?? 1),
        rate: inv.rate || '',
        indexer: inv.indexer || 'CDI',
        maturityDate: inv.maturityDate || '',
        liquidity: inv.liquidity || 'D+0',
        notes: inv.notes || '',
      });
    } else {
      setForm({
        institution: '',
        asset: '',
        assetClass: 'tesouro',
        acquisitionDate: getTodayISO(),
        appliedStr: '',
        currentStr: '',
        quantity: '1',
        rate: '',
        indexer: 'CDI',
        maturityDate: '',
        liquidity: 'D+0',
        notes: '',
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.institution.trim() || !form.asset.trim()) {
      setFormError('Informe a instituição e o nome do ativo.');
      return;
    }
    const appliedCents = parseBRLInputToCents(form.appliedStr);
    if (appliedCents === null || appliedCents < 0) {
      setFormError('Informe um valor aplicado válido.');
      return;
    }
    const currentCents = form.currentStr.trim()
      ? parseBRLInputToCents(form.currentStr)
      : appliedCents;
    if (currentCents === null || currentCents < 0) {
      setFormError('Informe um saldo atualizado válido.');
      return;
    }

    onSaveInvestment({
      id: editingInv ? editingInv.id : generateId('inv'),
      institution: form.institution.trim(),
      asset: form.asset.trim(),
      assetClass: form.assetClass,
      acquisitionDate: form.acquisitionDate || getTodayISO(),
      appliedCents,
      currentValueCents: currentCents,
      quantity: Number(String(form.quantity).replace(',', '.')) || 1,
      rate: form.rate.trim(),
      indexer: form.indexer,
      maturityDate: form.maturityDate || '',
      liquidity: form.liquidity,
      lastUpdated: getTodayISO(),
      notes: form.notes.trim(),
    });
    setModalOpen(false);
  };

  const openQuickUpdate = (inv) => {
    setUpdateModalInv(inv);
    setUpdateError('');
    setUpdateForm({
      mode: 'balance',
      valueStr: formatCentsToInput(inv.currentValueCents),
      date: getTodayISO(),
    });
  };

  const handleConfirmQuickUpdate = (e) => {
    e.preventDefault();
    if (!updateModalInv) return;
    const cents = parseBRLInputToCents(updateForm.valueStr);
    if (cents === null || cents < 0) {
      setUpdateError('Informe um valor válido.');
      return;
    }
    if ((updateForm.mode === 'aporte' || updateForm.mode === 'resgate') && cents === 0) {
      setUpdateError('Informe um valor maior que zero.');
      return;
    }
    onQuickUpdateBalance(updateModalInv.id, updateForm.mode, cents, updateForm.date);
    setUpdateModalInv(null);
  };

  return (
    <div className="space-y-6">
      {/* Nota de transparência de rentabilidade */}
      <div
        className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
          isDark
            ? 'border-indigo-500/20 bg-indigo-500/10 text-indigo-200'
            : 'border-indigo-200/80 bg-indigo-50/70 text-indigo-900'
        }`}
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
        <span>
          <strong>Rentabilidade Real Auditável:</strong> O sistema não inventa cotações nem projeta
          rendimentos fictícios. Os rendimentos são calculados exclusivamente pela diferença entre o{' '}
          <strong>Saldo Atualizado</strong> informado por você e o <strong>Valor Aplicado</strong>{' '}
          (aportes separados de rendimentos).
        </span>
      </div>

      {/* KPIs da Carteira */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Saldo Atual da Carteira"
          value={formatBRL(summary.current)}
          subtitle={`${investments.length} ativo(s) em carteira`}
          icon={Briefcase}
          tone="accent"
          theme={theme}
        />
        <KpiCard
          title="Total Aplicado (Custo)"
          value={formatBRL(summary.applied)}
          subtitle="Soma líquida dos aportes"
          icon={Wallet}
          tone="neutral"
          theme={theme}
        />
        <KpiCard
          title="Rendimentos Acumulados"
          value={`${summary.profit >= 0 ? '+' : ''}${formatBRL(summary.profit)}`}
          subtitle={`Rentabilidade acumulada: ${formatPercent(summary.returnPct)}`}
          icon={TrendingUp}
          tone={summary.profit >= 0 ? 'positive' : 'negative'}
          theme={theme}
        />
        <KpiCard
          title="Liquidez Imediata (D+0/D+1)"
          value={formatBRL(summary.immediateLiquidity)}
          subtitle={
            summary.current > 0
              ? `${formatPercent((summary.immediateLiquidity / summary.current) * 100)} da carteira`
              : 'Sem ativos líquidos'
          }
          icon={Shield}
          tone="positive"
          theme={theme}
        />
      </div>

      {/* Gráficos de Distribuição: Classe, Instituição e Liquidez */}
      {investments.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Distribuição por Classe */}
          <div className={`rounded-2xl border p-5 lg:col-span-5 ${theme.bgCard}`}>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
              Distribuição por Classe
            </h3>
            <p className={`text-xs ${theme.textSecondary}`}>Alocação sobre o saldo atual</p>

            <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byClassData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={72}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {byClassData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-xs">
                {byClassData.map((c) => (
                  <div key={c.name} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className={`truncate ${theme.textPrimary}`}>{c.name}</span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatPercent(c.pct)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Distribuição por Instituição */}
          <div className={`rounded-2xl border p-5 lg:col-span-4 ${theme.bgCard}`}>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
              Concentração por Instituição
            </h3>
            <p className={`text-xs ${theme.textSecondary}`}>Exposição por corretora / banco</p>
            <div className="mt-4 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={byInstitutionData}
                  margin={{ top: 8, right: 8, left: -14, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: theme.chartAxis, fontSize: 10 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatCompactBRL}
                    tick={{ fill: theme.chartAxis, fontSize: 10 }}
                  />
                  <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
                  <Bar dataKey="Saldo" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Mapa de Liquidez */}
          <div className={`rounded-2xl border p-5 lg:col-span-3 ${theme.bgCard}`}>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>Liquidez da Carteira</h3>
            <p className={`text-xs ${theme.textSecondary}`}>Prazo de resgate</p>
            <div className="mt-4 space-y-3">
              {byLiquidityData.map((l) => (
                <div key={l.code}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className={`font-medium ${theme.textPrimary}`}>{l.label}</span>
                    <span className={`tabular-nums ${theme.textSecondary}`}>
                      {formatPercent(l.pct)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.max(4, l.pct)}%` }}
                    />
                  </div>
                  <p className={`mt-0.5 text-right text-[10px] tabular-nums ${theme.textMuted}`}>
                    {formatBRL(l.value)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Barra de Filtros + Botão Novo Ativo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className={`pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${theme.textMuted}`}
            />
            <input
              type="text"
              placeholder="Buscar ativo ou instituição..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`rounded-xl border py-2 pl-8 pr-3 text-xs outline-none ${theme.inputBg}`}
            />
          </div>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className={`rounded-xl border px-3 py-2 text-xs outline-none ${theme.inputBg}`}
          >
            <option value="all">Classe: Todas</option>
            {INVESTMENT_CLASSES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => openModal(null)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Novo Investimento
        </button>
      </div>

      {/* Tabela da Carteira */}
      <div className={`overflow-hidden rounded-2xl border ${theme.bgCard}`}>
        {filteredInvestments.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className={`mx-auto h-10 w-10 ${theme.textMuted}`} />
            <p className={`mt-3 text-sm font-medium ${theme.textPrimary}`}>
              Nenhum investimento encontrado
            </p>
            <p className={`mt-1 text-xs ${theme.textSecondary}`}>
              Cadastre seus ativos (Tesouro Direto, CDB, FIIs, Ações, ETFs) para acompanhar seu
              patrimônio.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead
                className={`border-b text-[11px] uppercase tracking-wider ${theme.border} ${theme.bgSubtle} ${theme.textSecondary}`}
              >
                <tr>
                  <th className="px-4 py-3 font-semibold">Ativo / Instituição</th>
                  <th className="px-4 py-3 font-semibold">Classe / Indexador</th>
                  <th className="px-4 py-3 font-semibold">Liquidez / Venc.</th>
                  <th className="px-4 py-3 text-right font-semibold">Aplicado</th>
                  <th className="px-4 py-3 text-right font-semibold">Saldo Atual</th>
                  <th className="px-4 py-3 text-right font-semibold">Rendimento</th>
                  <th className="px-4 py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {filteredInvestments.map((inv) => {
                  const clsMeta = INVESTMENT_CLASSES.find((c) => c.value === inv.assetClass) || {
                    label: inv.assetClass,
                    color: '#64748b',
                  };
                  const profit = (inv.currentValueCents || 0) - (inv.appliedCents || 0);
                  const retPct = inv.appliedCents > 0 ? (profit / inv.appliedCents) * 100 : 0;
                  const concentrationPct =
                    summary.current > 0 ? ((inv.currentValueCents || 0) / summary.current) * 100 : 0;

                  return (
                    <tr key={inv.id} className={theme.bgHover}>
                      <td className="px-4 py-3">
                        <p className={`font-semibold ${theme.textPrimary}`}>{inv.asset}</p>
                        <p className={`text-[11px] ${theme.textSecondary}`}>
                          {inv.institution} • Peso {formatPercent(concentrationPct)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-500/10 px-2 py-0.5 text-[11px] font-medium">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: clsMeta.color }}
                          />
                          {clsMeta.label}
                        </span>
                        <p className={`mt-0.5 text-[11px] ${theme.textMuted}`}>
                          {inv.rate || inv.indexer}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className={`font-medium ${theme.textPrimary}`}>{inv.liquidity}</p>
                        <p className={`text-[11px] ${theme.textMuted}`}>
                          {inv.maturityDate ? `Venc. ${formatDateBR(inv.maturityDate)}` : 'Sem venc.'}
                        </p>
                      </td>
                      <td className={`px-4 py-3 text-right tabular-nums ${theme.textSecondary}`}>
                        {formatBRL(inv.appliedCents)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <p className={`font-semibold ${theme.textPrimary}`}>
                          {formatBRL(inv.currentValueCents)}
                        </p>
                        <p className={`text-[10px] ${theme.textMuted}`}>
                          Atual. {formatDateBR(inv.lastUpdated)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <p
                          className={`font-semibold ${
                            profit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {profit >= 0 ? '+' : ''}
                          {formatBRL(profit)}
                        </p>
                        <p
                          className={`text-[10px] ${
                            profit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {profit >= 0 ? '+' : ''}
                          {formatPercent(retPct)}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openQuickUpdate(inv)}
                            className="rounded-lg bg-indigo-500/10 px-2 py-1 text-[11px] font-medium text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-400"
                            title="Atualizar saldo, aportar ou resgatar"
                          >
                            Atualizar
                          </button>
                          <button
                            onClick={() => openModal(inv)}
                            className={`rounded-lg p-1.5 ${theme.bgHover} ${theme.textSecondary}`}
                            title="Editar ativo"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteInv(inv)}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                            title="Excluir ativo"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Criar / Editar Investimento */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingInv ? 'Editar Investimento' : 'Novo Investimento'}
        subtitle="Informe o valor aplicado e o saldo atual conforme seu extrato na corretora."
        theme={theme}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Ativo *
              </label>
              <input
                type="text"
                placeholder="Ex: Tesouro Selic 2029, IVVB11, CDB Banco Inter..."
                value={form.asset}
                onChange={(e) => setForm({ ...form, asset: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Instituição / Corretora *
              </label>
              <input
                type="text"
                placeholder="Ex: BTG Pactual, XP, Itaú..."
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Classe</label>
              <select
                value={form.assetClass}
                onChange={(e) => setForm({ ...form, assetClass: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {INVESTMENT_CLASSES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Indexador
              </label>
              <select
                value={form.indexer}
                onChange={(e) => setForm({ ...form, indexer: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {INVESTMENT_INDEXERS.map((i) => (
                  <option key={i.value} value={i.value}>
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Liquidez
              </label>
              <select
                value={form.liquidity}
                onChange={(e) => setForm({ ...form, liquidity: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {INVESTMENT_LIQUIDITY.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Valor Aplicado (R$) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="10.000,00"
                value={form.appliedStr}
                onChange={(e) => setForm({ ...form, appliedStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Saldo Atualizado (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="Igual ao aplicado se vazio"
                value={form.currentStr}
                onChange={(e) => setForm({ ...form, currentStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Quantidade
              </label>
              <input
                type="text"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Taxa Contratada
              </label>
              <input
                type="text"
                placeholder="Ex: 110% CDI, IPCA + 6%"
                value={form.rate}
                onChange={(e) => setForm({ ...form, rate: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Data de Aquisição
              </label>
              <input
                type="date"
                value={form.acquisitionDate}
                onChange={(e) => setForm({ ...form, acquisitionDate: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Vencimento (opcional)
              </label>
              <input
                type="date"
                value={form.maturityDate}
                onChange={(e) => setForm({ ...form, maturityDate: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
            </div>
          </div>

          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Observações
            </label>
            <input
              type="text"
              placeholder="Objetivo do ativo, observações de IR ou carência..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
            />
          </div>

          {formError && <p className="text-xs text-rose-500">{formError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
            >
              Salvar Ativo
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Rápido: Atualizar Saldo / Aporte / Resgate */}
      <Modal
        isOpen={Boolean(updateModalInv)}
        onClose={() => setUpdateModalInv(null)}
        title="Atualizar Posição do Ativo"
        subtitle={updateModalInv ? `${updateModalInv.asset} (${updateModalInv.institution})` : ''}
        theme={theme}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmQuickUpdate} className="space-y-4">
          <div className={`grid grid-cols-3 gap-1 rounded-xl border p-1 ${theme.border} ${theme.bgSubtle}`}>
            {[
              { id: 'balance', label: 'Novo Saldo' },
              { id: 'aporte', label: '+ Aporte' },
              { id: 'resgate', label: '- Resgate' },
            ].map((m) => (
              <button
                type="button"
                key={m.id}
                onClick={() =>
                  setUpdateForm((prev) => ({
                    ...prev,
                    mode: m.id,
                    valueStr:
                      m.id === 'balance' && updateModalInv
                        ? formatCentsToInput(updateModalInv.currentValueCents)
                        : '',
                  }))
                }
                className={`rounded-lg py-1.5 text-xs font-medium transition ${
                  updateForm.mode === m.id
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : theme.textSecondary
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <p className={`text-xs ${theme.textSecondary}`}>
            {updateForm.mode === 'balance' &&
              'Atualiza apenas o Saldo Atual (registra rendimento/variação sem alterar o valor aplicado).'}
            {updateForm.mode === 'aporte' &&
              'Soma o valor informado tanto ao Valor Aplicado quanto ao Saldo Atual.'}
            {updateForm.mode === 'resgate' &&
              'Deduz o valor resgatado do Saldo Atual e ajusta proporcionalmente o Valor Aplicado.'}
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Valor (R$) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={updateForm.valueStr}
                onChange={(e) => setUpdateForm({ ...updateForm, valueStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Data</label>
              <input
                type="date"
                value={updateForm.date}
                onChange={(e) => setUpdateForm({ ...updateForm, date: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
            </div>
          </div>

          {updateError && <p className="text-xs text-rose-500">{updateError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUpdateModalInv(null)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            >
              Confirmar Atualização
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteInv)}
        onClose={() => setConfirmDeleteInv(null)}
        onConfirm={() => confirmDeleteInv && onDeleteInvestment(confirmDeleteInv.id)}
        title="Excluir Investimento"
        message={`Deseja excluir "${confirmDeleteInv?.asset}" da sua carteira?`}
        confirmLabel="Excluir"
        theme={theme}
      />
    </div>
  );
};

// ============================================================================
// 8.14 MÓDULO: PATRIMÔNIO LÍQUIDO (ETAPA 7 — ATIVOS, PASSIVOS E SNAPSHOTS)
// ============================================================================

const NetWorthView = ({
  db,
  onSaveOtherAsset,
  onDeleteOtherAsset,
  onSaveOtherLiability,
  onDeleteOtherLiability,
  onRecordSnapshot,
  onDeleteSnapshot,
  theme,
  isDark,
}) => {
  const nw = useMemo(() => computeNetWorthSummary(db), [db]);

  // Modais de Outros Bens (Ativos) e Outras Obrigações (Passivos)
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [assetForm, setAssetForm] = useState({
    name: '',
    category: 'real_estate',
    valueStr: '',
    acquisitionDate: getTodayISO(),
    notes: '',
  });
  const [assetError, setAssetError] = useState('');

  const [liaModalOpen, setLiaModalOpen] = useState(false);
  const [editingLia, setEditingLia] = useState(null);
  const [liaForm, setLiaForm] = useState({
    name: '',
    category: 'financing',
    balanceStr: '',
    dueDate: '',
    notes: '',
  });
  const [liaError, setLiaError] = useState('');

  const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'asset'|'liability'|'snapshot', item }

  // Série histórica de evolução patrimonial (snapshots + posição ao vivo do mês atual)
  const currentPeriod = getTodayISO().slice(0, 7);
  const evolutionData = useMemo(() => {
    const snaps = [...(db.netWorthSnapshots || [])].sort((a, b) => a.period.localeCompare(b.period));
    const hasCurrent = snaps.some((s) => s.period === currentPeriod);
    const series = snaps.map((s) => ({
      period: s.period,
      name: formatMonthYearBR(s.period),
      Ativos: s.assetsCents,
      Passivos: s.liabilitiesCents,
      'Patrimônio Líquido': s.netWorthCents,
    }));
    if (!hasCurrent) {
      series.push({
        period: currentPeriod,
        name: `${formatMonthYearBR(currentPeriod)} (Atual)`,
        Ativos: nw.totalAssetsCents,
        Passivos: nw.totalLiabilitiesCents,
        'Patrimônio Líquido': nw.netWorthCents,
      });
    }
    return series;
  }, [db.netWorthSnapshots, currentPeriod, nw]);

  const growthVsPrev = useMemo(() => {
    if (evolutionData.length < 2) return null;
    const prev = evolutionData[evolutionData.length - 2]['Patrimônio Líquido'];
    const curr = evolutionData[evolutionData.length - 1]['Patrimônio Líquido'];
    const diff = curr - prev;
    const pct = prev > 0 ? (diff / prev) * 100 : 0;
    return { diff, pct };
  }, [evolutionData]);

  const openAssetModal = (item = null) => {
    setEditingAsset(item);
    setAssetError('');
    if (item) {
      setAssetForm({
        name: item.name,
        category: item.category || 'other',
        valueStr: formatCentsToInput(item.valueCents),
        acquisitionDate: item.acquisitionDate || getTodayISO(),
        notes: item.notes || '',
      });
    } else {
      setAssetForm({
        name: '',
        category: 'real_estate',
        valueStr: '',
        acquisitionDate: getTodayISO(),
        notes: '',
      });
    }
    setAssetModalOpen(true);
  };

  const handleSubmitAsset = (e) => {
    e.preventDefault();
    setAssetError('');
    if (!assetForm.name.trim()) {
      setAssetError('Informe a descrição do bem.');
      return;
    }
    const cents = parseBRLInputToCents(assetForm.valueStr);
    if (cents === null || cents <= 0) {
      setAssetError('Informe um valor estimado maior que zero.');
      return;
    }
    onSaveOtherAsset({
      id: editingAsset ? editingAsset.id : generateId('ast'),
      name: assetForm.name.trim(),
      category: assetForm.category,
      valueCents: cents,
      acquisitionDate: assetForm.acquisitionDate || getTodayISO(),
      notes: assetForm.notes.trim(),
    });
    setAssetModalOpen(false);
  };

  const openLiaModal = (item = null) => {
    setEditingLia(item);
    setLiaError('');
    if (item) {
      setLiaForm({
        name: item.name,
        category: item.category || 'financing',
        balanceStr: formatCentsToInput(item.balanceCents),
        dueDate: item.dueDate || '',
        notes: item.notes || '',
      });
    } else {
      setLiaForm({
        name: '',
        category: 'financing',
        balanceStr: '',
        dueDate: '',
        notes: '',
      });
    }
    setLiaModalOpen(true);
  };

  const handleSubmitLia = (e) => {
    e.preventDefault();
    setLiaError('');
    if (!liaForm.name.trim()) {
      setLiaError('Informe a descrição da obrigação/dívida.');
      return;
    }
    const cents = parseBRLInputToCents(liaForm.balanceStr);
    if (cents === null || cents <= 0) {
      setLiaError('Informe o saldo devedor maior que zero.');
      return;
    }
    onSaveOtherLiability({
      id: editingLia ? editingLia.id : generateId('lia'),
      name: liaForm.name.trim(),
      category: liaForm.category,
      balanceCents: cents,
      dueDate: liaForm.dueDate || '',
      notes: liaForm.notes.trim(),
    });
    setLiaModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* KPIs Patrimoniais */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Patrimônio Líquido"
          value={formatBRL(nw.netWorthCents)}
          subtitle="Ativos Totais − Passivos Totais"
          icon={Shield}
          tone="accent"
          trend={
            growthVsPrev
              ? {
                  positive: growthVsPrev.diff >= 0,
                  label: `${growthVsPrev.diff >= 0 ? '+' : ''}${formatPercent(growthVsPrev.pct)}`,
                }
              : null
          }
          theme={theme}
        />
        <KpiCard
          title="Ativos Totais"
          value={formatBRL(nw.totalAssetsCents)}
          subtitle={`Liquidez imediata: ${formatBRL(nw.availableLiquidityCents)}`}
          icon={ArrowUpRight}
          tone="positive"
          theme={theme}
        />
        <KpiCard
          title="Passivos Totais"
          value={formatBRL(nw.totalLiabilitiesCents)}
          subtitle={`Cartões: ${formatBRL(nw.cardsLiabilityCents)}`}
          icon={ArrowDownRight}
          tone="negative"
          theme={theme}
        />
        <KpiCard
          title="Endividamento"
          value={formatPercent(nw.debtRatioPct)}
          subtitle="Passivos sobre Ativos Totais"
          icon={Scale}
          tone={nw.debtRatioPct > 40 ? 'negative' : 'positive'}
          theme={theme}
        />
      </div>

      {/* Gráfico de Evolução Patrimonial + Ação de Snapshot Mensal */}
      <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
              Evolução do Patrimônio Líquido
            </h3>
            <p className={`text-xs ${theme.textSecondary}`}>
              Histórico baseado nos fechamentos mensais (snapshots) registrados
            </p>
          </div>
          <button
            onClick={() => onRecordSnapshot(nw)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Registrar Snapshot ({formatMonthYearBR(currentPeriod)})
          </button>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={evolutionData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: theme.chartAxis, fontSize: 11 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={formatCompactBRL}
                tick={{ fill: theme.chartAxis, fontSize: 11 }}
              />
              <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
              <Area
                type="monotone"
                dataKey="Patrimônio Líquido"
                stroke="#4f46e5"
                strokeWidth={2.5}
                fill="url(#nwGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Balanço Patrimonial: Ativos vs Passivos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* COLUNA ATIVOS */}
        <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
          <div className="flex items-center justify-between gap-2 border-b pb-3 dark:border-slate-800">
            <div>
              <h3 className={`text-base font-semibold ${theme.textPrimary}`}>Ativos</h3>
              <p className={`text-xs ${theme.textSecondary}`}>
                Integrados automaticamente + Outros bens
              </p>
            </div>
            <button
              onClick={() => openAssetModal(null)}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              <Plus className="h-3.5 w-3.5 text-emerald-600" />
              Outro Bem
            </button>
          </div>

          <div className={`mt-3 divide-y text-xs ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
            <div className="flex items-center justify-between py-3">
              <div>
                <p className={`font-medium ${theme.textPrimary}`}>Contas Bancárias e Espécie</p>
                <p className={theme.textMuted}>Calculado automaticamente (contas ativas)</p>
              </div>
              <span className="font-semibold tabular-nums text-emerald-600">
                {formatBRL(nw.accountsBalanceCents)}
              </span>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className={`font-medium ${theme.textPrimary}`}>Carteira de Investimentos</p>
                <p className={theme.textMuted}>Saldo atualizado de {(db.investments || []).length} ativo(s)</p>
              </div>
              <span className="font-semibold tabular-nums text-emerald-600">
                {formatBRL(nw.investmentsCurrentCents)}
              </span>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className={`font-medium ${theme.textPrimary}`}>Valores a Receber (Compartilhado)</p>
                <p className={theme.textMuted}>Reembolsos pendentes de participantes</p>
              </div>
              <span className="font-semibold tabular-nums text-emerald-600">
                {formatBRL(nw.sharedReceivableCents)}
              </span>
            </div>

            {(db.otherAssets || []).map((ast) => {
              const catLabel =
                OTHER_ASSET_CATEGORIES.find((c) => c.value === ast.category)?.label || 'Bem';
              return (
                <div key={ast.id} className="flex items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className={`truncate font-medium ${theme.textPrimary}`}>{ast.name}</p>
                    <p className={theme.textMuted}>{catLabel}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`font-semibold tabular-nums ${theme.textPrimary}`}>
                      {formatBRL(ast.valueCents)}
                    </span>
                    <button
                      onClick={() => openAssetModal(ast)}
                      className={`rounded-lg p-1 ${theme.bgHover} ${theme.textSecondary}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setConfirmDelete({ type: 'asset', item: ast })}
                      className="rounded-lg p-1 text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className={`mt-4 flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold ${theme.bgSubtle}`}
          >
            <span className={theme.textPrimary}>Total de Ativos</span>
            <span className="tabular-nums text-emerald-600">{formatBRL(nw.totalAssetsCents)}</span>
          </div>
        </div>

        {/* COLUNA PASSIVOS */}
        <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
          <div className="flex items-center justify-between gap-2 border-b pb-3 dark:border-slate-800">
            <div>
              <h3 className={`text-base font-semibold ${theme.textPrimary}`}>Passivos</h3>
              <p className={`text-xs ${theme.textSecondary}`}>
                Faturas, parcelamentos e obrigações de longo prazo
              </p>
            </div>
            <button
              onClick={() => openLiaModal(null)}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              <Plus className="h-3.5 w-3.5 text-rose-500" />
              Obrigação
            </button>
          </div>

          <div className={`mt-3 divide-y text-xs ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
            <div className="flex items-center justify-between py-3">
              <div>
                <p className={`font-medium ${theme.textPrimary}`}>Faturas de Cartão em Aberto</p>
                <p className={theme.textMuted}>Fatura atual e eventuais atrasos (automático)</p>
              </div>
              <span className="font-semibold tabular-nums text-rose-600">
                {formatBRL(nw.cardsOpenInvoicesCents)}
              </span>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className={`font-medium ${theme.textPrimary}`}>Parcelamentos Futuros no Cartão</p>
                <p className={theme.textMuted}>Parcelas a vencer sem duplicar faturas atuais</p>
              </div>
              <span className="font-semibold tabular-nums text-rose-600">
                {formatBRL(nw.cardsFutureInstallmentsCents)}
              </span>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className={`font-medium ${theme.textPrimary}`}>Valores a Pagar (Compartilhado)</p>
                <p className={theme.textMuted}>Reembolsos devidos a outros participantes</p>
              </div>
              <span className="font-semibold tabular-nums text-rose-600">
                {formatBRL(nw.sharedPayableCents)}
              </span>
            </div>

            {(db.otherLiabilities || []).map((lia) => {
              const catLabel =
                OTHER_LIABILITY_CATEGORIES.find((c) => c.value === lia.category)?.label ||
                'Obrigação';
              return (
                <div key={lia.id} className="flex items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className={`truncate font-medium ${theme.textPrimary}`}>{lia.name}</p>
                    <p className={theme.textMuted}>
                      {catLabel}
                      {lia.dueDate ? ` • Até ${formatDateBR(lia.dueDate)}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-semibold tabular-nums text-rose-600">
                      {formatBRL(lia.balanceCents)}
                    </span>
                    <button
                      onClick={() => openLiaModal(lia)}
                      className={`rounded-lg p-1 ${theme.bgHover} ${theme.textSecondary}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setConfirmDelete({ type: 'liability', item: lia })}
                      className="rounded-lg p-1 text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className={`mt-4 flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold ${theme.bgSubtle}`}
          >
            <span className={theme.textPrimary}>Total de Passivos</span>
            <span className="tabular-nums text-rose-600">{formatBRL(nw.totalLiabilitiesCents)}</span>
          </div>
        </div>
      </div>

      {/* Histórico de Snapshots */}
      {(db.netWorthSnapshots || []).length > 0 && (
        <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
          <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>
            Fechamentos Patrimoniais Registrados ({db.netWorthSnapshots.length})
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className={`text-[11px] uppercase ${theme.textMuted}`}>
                <tr>
                  <th className="pb-2 font-semibold">Competência</th>
                  <th className="pb-2 font-semibold">Data</th>
                  <th className="pb-2 text-right font-semibold">Ativos</th>
                  <th className="pb-2 text-right font-semibold">Passivos</th>
                  <th className="pb-2 text-right font-semibold">Patrimônio Líquido</th>
                  <th className="pb-2 text-right font-semibold">Ação</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {[...db.netWorthSnapshots]
                  .sort((a, b) => b.period.localeCompare(a.period))
                  .map((s) => (
                    <tr key={s.id}>
                      <td className={`py-2 font-medium ${theme.textPrimary}`}>
                        {formatMonthYearBR(s.period)}
                      </td>
                      <td className={`py-2 tabular-nums ${theme.textSecondary}`}>
                        {formatDateBR(s.date)}
                      </td>
                      <td className="py-2 text-right tabular-nums text-emerald-600">
                        {formatBRL(s.assetsCents)}
                      </td>
                      <td className="py-2 text-right tabular-nums text-rose-600">
                        {formatBRL(s.liabilitiesCents)}
                      </td>
                      <td className={`py-2 text-right font-semibold tabular-nums ${theme.textPrimary}`}>
                        {formatBRL(s.netWorthCents)}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          onClick={() => setConfirmDelete({ type: 'snapshot', item: s })}
                          className="rounded-lg p-1 text-rose-500 hover:bg-rose-500/10"
                          title="Excluir snapshot"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Outro Bem (Ativo) */}
      <Modal
        isOpen={assetModalOpen}
        onClose={() => setAssetModalOpen(false)}
        title={editingAsset ? 'Editar Bem / Ativo' : 'Novo Bem / Ativo'}
        subtitle="Cadastre imóveis, veículos ou outros bens não contabilizados em contas ou investimentos."
        theme={theme}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmitAsset} className="space-y-4">
          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Descrição do Bem *
            </label>
            <input
              type="text"
              placeholder="Ex: Apartamento, Veículo, FGTS..."
              value={assetForm.name}
              onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Tipo</label>
              <select
                value={assetForm.category}
                onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {OTHER_ASSET_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Valor Estimado (R$) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={assetForm.valueStr}
                onChange={(e) => setAssetForm({ ...assetForm, valueStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>
          </div>
          {assetError && <p className="text-xs text-rose-500">{assetError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssetModalOpen(false)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-indigo-600"
            >
              Salvar Ativo
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Outra Obrigação (Passivo) */}
      <Modal
        isOpen={liaModalOpen}
        onClose={() => setLiaModalOpen(false)}
        title={editingLia ? 'Editar Obrigação / Passivo' : 'Nova Obrigação / Passivo'}
        subtitle="Cadastre financiamentos, empréstimos ou outras obrigações (não duplique faturas de cartão)."
        theme={theme}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmitLia} className="space-y-4">
          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Descrição *
            </label>
            <input
              type="text"
              placeholder="Ex: Financiamento Imobiliário, Empréstimo Consignado..."
              value={liaForm.name}
              onChange={(e) => setLiaForm({ ...liaForm, name: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Tipo</label>
              <select
                value={liaForm.category}
                onChange={(e) => setLiaForm({ ...liaForm, category: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {OTHER_LIABILITY_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Saldo Devedor (R$) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={liaForm.balanceStr}
                onChange={(e) => setLiaForm({ ...liaForm, balanceStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Prazo / Quitação Prevista (opcional)
            </label>
            <input
              type="date"
              value={liaForm.dueDate}
              onChange={(e) => setLiaForm({ ...liaForm, dueDate: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
            />
          </div>
          {liaError && <p className="text-xs text-rose-500">{liaError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLiaModalOpen(false)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-indigo-600"
            >
              Salvar Passivo
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'asset') onDeleteOtherAsset(confirmDelete.item.id);
          else if (confirmDelete.type === 'liability') onDeleteOtherLiability(confirmDelete.item.id);
          else if (confirmDelete.type === 'snapshot') onDeleteSnapshot(confirmDelete.item.id);
        }}
        title="Confirmar Exclusão"
        message="Deseja remover este registro do seu balanço patrimonial?"
        confirmLabel="Excluir"
        theme={theme}
      />
    </div>
  );
};

// ============================================================================
// 8.15 MÓDULO: METAS FINANCEIRAS (ETAPA 7 — OBJETIVOS, PROGRESSO E PROJEÇÕES)
// ============================================================================

const GoalsView = ({
  db,
  onSaveGoal,
  onDeleteGoal,
  onContributeGoal,
  theme,
  isDark,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [confirmDeleteGoal, setConfirmDeleteGoal] = useState(null);

  const [contribGoal, setContribGoal] = useState(null);
  const [contribStr, setContribStr] = useState('');
  const [contribError, setContribError] = useState('');

  const [form, setForm] = useState({
    title: '',
    type: 'emergency',
    targetStr: '',
    accumulatedStr: '0,00',
    deadline: addDaysISO(getTodayISO(), 365),
    monthlyContributionStr: '',
    priority: 'medium',
    status: 'in_progress',
    notes: '',
  });
  const [error, setError] = useState('');

  const goals = db.goals || [];
  const currentMonth = getTodayISO().slice(0, 7);

  const enrichedGoals = useMemo(() => {
    return goals.map((g) => {
      const target = Number(g.targetCents) || 0;
      const acc = Number(g.accumulatedCents) || 0;
      const monthly = Number(g.monthlyContributionCents) || 0;
      const remaining = Math.max(0, target - acc);
      const progressPct = target > 0 ? Math.min(100, (acc / target) * 100) : 0;
      const monthsNeeded = remaining === 0 ? 0 : monthly > 0 ? Math.ceil(remaining / monthly) : null;
      const estimatedCompletionMonth =
        monthsNeeded !== null ? addMonthsToYYYYMM(currentMonth, monthsNeeded) : null;
      const typeMeta = GOAL_TYPES.find((t) => t.value === g.type) || GOAL_TYPES[0];
      const priorityMeta = GOAL_PRIORITIES.find((p) => p.value === g.priority) || GOAL_PRIORITIES[1];

      return {
        ...g,
        remaining,
        progressPct,
        monthsNeeded,
        estimatedCompletionMonth,
        typeMeta,
        priorityMeta,
      };
    });
  }, [goals, currentMonth]);

  const kpis = useMemo(() => {
    const active = enrichedGoals.filter((g) => g.status === 'in_progress');
    const totalTarget = enrichedGoals.reduce((s, g) => s + (g.targetCents || 0), 0);
    const totalAccumulated = enrichedGoals.reduce((s, g) => s + (g.accumulatedCents || 0), 0);
    const totalMonthly = active.reduce((s, g) => s + (g.monthlyContributionCents || 0), 0);
    return {
      activeCount: active.length,
      totalTarget,
      totalAccumulated,
      overallPct: totalTarget > 0 ? (totalAccumulated / totalTarget) * 100 : 0,
      totalMonthly,
    };
  }, [enrichedGoals]);

  const openModal = (goal = null) => {
    setEditingGoal(goal);
    setError('');
    if (goal) {
      setForm({
        title: goal.title,
        type: goal.type || 'emergency',
        targetStr: formatCentsToInput(goal.targetCents),
        accumulatedStr: formatCentsToInput(goal.accumulatedCents),
        deadline: goal.deadline || '',
        monthlyContributionStr: formatCentsToInput(goal.monthlyContributionCents),
        priority: goal.priority || 'medium',
        status: goal.status || 'in_progress',
        notes: goal.notes || '',
      });
    } else {
      setForm({
        title: '',
        type: 'emergency',
        targetStr: '',
        accumulatedStr: '0,00',
        deadline: addDaysISO(getTodayISO(), 365),
        monthlyContributionStr: '',
        priority: 'medium',
        status: 'in_progress',
        notes: '',
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) {
      setError('Informe o nome do objetivo.');
      return;
    }
    const targetCents = parseBRLInputToCents(form.targetStr);
    if (targetCents === null || targetCents <= 0) {
      setError('Informe o valor desejado maior que zero.');
      return;
    }
    const accumulatedCents = parseBRLInputToCents(form.accumulatedStr) ?? 0;
    const monthlyContributionCents = parseBRLInputToCents(form.monthlyContributionStr) ?? 0;

    onSaveGoal({
      id: editingGoal ? editingGoal.id : generateId('gol'),
      title: form.title.trim(),
      type: form.type,
      targetCents,
      accumulatedCents: Math.max(0, accumulatedCents),
      deadline: form.deadline || '',
      monthlyContributionCents: Math.max(0, monthlyContributionCents),
      priority: form.priority,
      status: accumulatedCents >= targetCents ? 'completed' : form.status,
      notes: form.notes.trim(),
    });
    setModalOpen(false);
  };

  const handleConfirmContrib = (e) => {
    e.preventDefault();
    if (!contribGoal) return;
    const cents = parseBRLInputToCents(contribStr);
    if (cents === null || cents <= 0) {
      setContribError('Informe um valor maior que zero.');
      return;
    }
    onContributeGoal(contribGoal.id, cents);
    setContribGoal(null);
    setContribStr('');
  };

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Metas em Andamento"
          value={String(kpis.activeCount)}
          subtitle={`${goals.length} objetivo(s) cadastrado(s)`}
          icon={Target}
          tone="accent"
          theme={theme}
        />
        <KpiCard
          title="Total Acumulado"
          value={formatBRL(kpis.totalAccumulated)}
          subtitle={`${formatPercent(kpis.overallPct)} do valor-alvo total`}
          icon={PiggyBank}
          tone="positive"
          theme={theme}
        />
        <KpiCard
          title="Valor-Alvo Somado"
          value={formatBRL(kpis.totalTarget)}
          subtitle={`Faltam ${formatBRL(Math.max(0, kpis.totalTarget - kpis.totalAccumulated))}`}
          icon={Sparkles}
          tone="neutral"
          theme={theme}
        />
        <KpiCard
          title="Aporte Mensal Planejado"
          value={formatBRL(kpis.totalMonthly)}
          subtitle="Esforço mensal somado nas metas ativas"
          icon={Calendar}
          tone="neutral"
          theme={theme}
        />
      </div>

      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className={`text-base font-semibold ${theme.textPrimary}`}>
            Meus Objetivos Financeiros
          </h2>
          <p className={`text-xs ${theme.textSecondary}`}>
            Acompanhe progresso, prazo e previsão automática de conclusão conforme seu aporte mensal.
          </p>
        </div>
        <button
          onClick={() => openModal(null)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Nova Meta
        </button>
      </div>

      {/* Lista de Metas */}
      {enrichedGoals.length === 0 ? (
        <div className={`rounded-2xl border p-12 text-center ${theme.bgCard}`}>
          <Target className={`mx-auto h-10 w-10 ${theme.textMuted}`} />
          <p className={`mt-3 text-sm font-medium ${theme.textPrimary}`}>
            Nenhuma meta financeira cadastrada
          </p>
          <p className={`mt-1 text-xs ${theme.textSecondary}`}>
            Comece criando sua Reserva de Emergência ou um objetivo de viagem, imóvel ou
            independência financeira.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {enrichedGoals.map((goal) => {
            const isCompleted = goal.status === 'completed' || goal.progressPct >= 100;
            return (
              <div key={goal.id} className={`rounded-2xl border p-5 ${theme.bgCard}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: goal.typeMeta.color }}
                      />
                      <h3 className={`truncate text-base font-semibold ${theme.textPrimary}`}>
                        {goal.title}
                      </h3>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className={`rounded-md px-2 py-0.5 ${theme.bgSubtle} ${theme.textSecondary}`}>
                        {goal.typeMeta.label}
                      </span>
                      <span className={`rounded-md px-2 py-0.5 font-medium ${goal.priorityMeta.cls}`}>
                        Prioridade {goal.priorityMeta.label}
                      </span>
                      {isCompleted && (
                        <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-600">
                          Concluída
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openModal(goal)}
                      className={`rounded-lg p-1.5 ${theme.bgHover} ${theme.textSecondary}`}
                      title="Editar meta"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setConfirmDeleteGoal(goal)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                      title="Excluir meta"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Barra de Progresso */}
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs tabular-nums">
                    <span className={theme.textSecondary}>
                      <strong className={theme.textPrimary}>{formatBRL(goal.accumulatedCents)}</strong>{' '}
                      de {formatBRL(goal.targetCents)}
                    </span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {formatPercent(goal.progressPct)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(2, goal.progressPct)}%`,
                        backgroundColor: isCompleted ? '#10b981' : goal.typeMeta.color,
                      }}
                    />
                  </div>
                </div>

                {/* Projeções e Aporte */}
                <div className="mt-4 grid grid-cols-3 gap-2 text-[11px]">
                  <div className={`rounded-xl p-2.5 ${theme.bgSubtle}`}>
                    <p className={theme.textMuted}>Aporte Mensal</p>
                    <p className={`mt-0.5 font-semibold tabular-nums ${theme.textPrimary}`}>
                      {formatBRL(goal.monthlyContributionCents)}
                    </p>
                  </div>
                  <div className={`rounded-xl p-2.5 ${theme.bgSubtle}`}>
                    <p className={theme.textMuted}>Prazo Desejado</p>
                    <p className={`mt-0.5 font-semibold tabular-nums ${theme.textPrimary}`}>
                      {goal.deadline ? formatDateBR(goal.deadline) : 'Sem prazo'}
                    </p>
                  </div>
                  <div className={`rounded-xl p-2.5 ${theme.bgSubtle}`}>
                    <p className={theme.textMuted}>Previsão Real</p>
                    <p className={`mt-0.5 font-semibold ${theme.textPrimary}`}>
                      {isCompleted
                        ? 'Atingida'
                        : goal.estimatedCompletionMonth
                        ? `${formatMonthYearBR(goal.estimatedCompletionMonth)} (${goal.monthsNeeded}m)`
                        : 'Definir aporte'}
                    </p>
                  </div>
                </div>

                {!isCompleted && (
                  <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs dark:border-slate-800">
                    <span className={theme.textSecondary}>
                      Faltam <strong className={theme.textPrimary}>{formatBRL(goal.remaining)}</strong>
                    </span>
                    <button
                      onClick={() => {
                        setContribGoal(goal);
                        setContribError('');
                        setContribStr(formatCentsToInput(goal.monthlyContributionCents || 0));
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Registrar Aporte
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Criar / Editar Meta */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoal ? 'Editar Meta Financeira' : 'Nova Meta Financeira'}
        theme={theme}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Objetivo *
              </label>
              <input
                type="text"
                placeholder="Ex: Reserva de Emergência"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Categoria
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {GOAL_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Valor Desejado (R$) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="30.000,00"
                value={form.targetStr}
                onChange={(e) => setForm({ ...form, targetStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Já Acumulado (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={form.accumulatedStr}
                onChange={(e) => setForm({ ...form, accumulatedStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Aporte Mensal (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="1.000,00"
                value={form.monthlyContributionStr}
                onChange={(e) => setForm({ ...form, monthlyContributionStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Prazo</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Prioridade
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {GOAL_PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {GOAL_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && <p className="text-xs text-rose-500">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-indigo-600"
            >
              Salvar Meta
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Aporte Rápido na Meta */}
      <Modal
        isOpen={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title="Registrar Aporte na Meta"
        subtitle={contribGoal?.title || ''}
        theme={theme}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleConfirmContrib} className="space-y-4">
          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Valor do Aporte (R$) *
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="500,00"
              value={contribStr}
              onChange={(e) => setContribStr(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
            />
          </div>
          {contribError && <p className="text-xs text-rose-500">{contribError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setContribGoal(null)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500"
            >
              Somar à Meta
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteGoal)}
        onClose={() => setConfirmDeleteGoal(null)}
        onConfirm={() => confirmDeleteGoal && onDeleteGoal(confirmDeleteGoal.id)}
        title="Excluir Meta Financeira"
        message={`Deseja excluir a meta "${confirmDeleteGoal?.title}"?`}
        confirmLabel="Excluir"
        theme={theme}
      />
    </div>
  );
};

// ============================================================================
// 8.16 MÓDULO: RELATÓRIOS INTERATIVOS & INDICADORES FINANCEIROS (ETAPA 8)
// ============================================================================

const ReportsView = ({ db, onShowToast, theme, isDark }) => {
  const [activeTab, setActiveTab] = useState('indicators'); // indicators | breakdown | profile | wealth
  const [periodMode, setPeriodMode] = useState('last_6m'); // '2026-12' | 'last_3m' | 'last_6m' | 'year_2026' | 'all'
  const [scopeFilter, setScopeFilter] = useState('all');

  const availablePeriods = useMemo(() => {
    const set = new Set();
    (db.transactions || []).forEach((tx) => {
      if (tx.period) set.add(tx.period);
    });
    DEMO_PERIODS.forEach((p) => set.add(p.key));
    return Array.from(set).sort().reverse();
  }, [db.transactions]);

  const currentMonth = getTodayISO().slice(0, 7);

  // Filtra movimentações econômicas pelo período e escopo selecionados
  const filteredTransactions = useMemo(() => {
    const allowedMonths = new Set();
    if (periodMode === 'last_3m') {
      for (let i = 0; i < 3; i++) allowedMonths.add(addMonthsToYYYYMM(currentMonth, -i));
    } else if (periodMode === 'last_6m') {
      for (let i = 0; i < 6; i++) allowedMonths.add(addMonthsToYYYYMM(currentMonth, -i));
    }

    return (db.transactions || []).filter((tx) => {
      if (scopeFilter !== 'all' && tx.scope !== scopeFilter) return false;
      if (periodMode === 'all') return true;
      if (periodMode === 'year_2026') return (tx.period || '').startsWith('2026');
      if (periodMode === 'last_3m' || periodMode === 'last_6m') {
        return allowedMonths.has(tx.period);
      }
      return tx.period === periodMode;
    });
  }, [db.transactions, periodMode, scopeFilter, currentMonth]);

  // Indicadores financeiros completos (Seção 6)
  const analytics = useMemo(() => {
    const nw = computeNetWorthSummary(db);
    const shared = computeSharedFinances(db, 'all');
    const budgetCurrent = computeBudgetMetrics(db, currentMonth);

    const incomes = filteredTransactions.filter((t) => t.type === 'income');
    const expenses = filteredTransactions.filter((t) => t.type === 'expense');

    const totalIncomeCents = incomes.reduce((s, t) => s + (Number(t.userShareCents) || 0), 0);
    const totalExpenseCents = expenses.reduce((s, t) => s + (Number(t.userShareCents) || 0), 0);
    const netResultCents = totalIncomeCents - totalExpenseCents;
    const savingsRatePct = totalIncomeCents > 0 ? (netResultCents / totalIncomeCents) * 100 : 0;
    const incomeCommitmentPct =
      totalIncomeCents > 0 ? (totalExpenseCents / totalIncomeCents) * 100 : 0;

    const essentialExpenseCents = expenses
      .filter((t) => t.essential !== false)
      .reduce((s, t) => s + (Number(t.userShareCents) || 0), 0);
    const nonEssentialExpenseCents = Math.max(0, totalExpenseCents - essentialExpenseCents);
    const essentialPct =
      totalExpenseCents > 0 ? (essentialExpenseCents / totalExpenseCents) * 100 : 0;

    // Recorrentes (fixos) vs Extraordinários (variáveis)
    const recurrenceKeywords = (db.recurrences || []).map((r) =>
      r.description.toLowerCase().slice(0, 10)
    );
    let recurringExpenseCents = 0;
    let extraordinaryExpenseCents = 0;
    expenses.forEach((tx) => {
      const descLow = (tx.description || '').toLowerCase();
      const isRecurring =
        Boolean(tx.recurrenceId) ||
        tx.categoryId === 'cat_housing' ||
        recurrenceKeywords.some((kw) => kw && descLow.includes(kw));
      if (isRecurring) recurringExpenseCents += Number(tx.userShareCents) || 0;
      else extraordinaryExpenseCents += Number(tx.userShareCents) || 0;
    });

    // Individual vs Compartilhado
    const individualExpenseCents = expenses
      .filter((t) => t.scope !== 'shared')
      .reduce((s, t) => s + (Number(t.userShareCents) || 0), 0);
    const sharedExpenseCents = expenses
      .filter((t) => t.scope === 'shared')
      .reduce((s, t) => s + (Number(t.userShareCents) || 0), 0);

    // Média mensal de despesas essenciais para Reserva de Emergência (em meses)
    const distinctMonths = new Set(expenses.map((e) => e.period).filter(Boolean));
    const monthsCount = Math.max(1, distinctMonths.size);
    const avgMonthlyEssentialCents = essentialExpenseCents / monthsCount;
    const avgMonthlyTotalExpenseCents = totalExpenseCents / monthsCount;
    const emergencyFundMonths =
      avgMonthlyEssentialCents > 0
        ? nw.availableLiquidityCents / avgMonthlyEssentialCents
        : avgMonthlyTotalExpenseCents > 0
        ? nw.availableLiquidityCents / avgMonthlyTotalExpenseCents
        : 0;

    // Evolução Mensal (Receitas, Despesas, Resultado, Taxa de Poupança)
    const monthMap = {};
    filteredTransactions.forEach((tx) => {
      if (!tx.period || (tx.type !== 'income' && tx.type !== 'expense')) return;
      if (!monthMap[tx.period]) {
        monthMap[tx.period] = { period: tx.period, Receitas: 0, Despesas: 0 };
      }
      if (tx.type === 'income') monthMap[tx.period].Receitas += Number(tx.userShareCents) || 0;
      else monthMap[tx.period].Despesas += Number(tx.userShareCents) || 0;
    });

    const monthlySeries = Object.values(monthMap)
      .sort((a, b) => a.period.localeCompare(b.period))
      .map((m) => {
        const Resultado = m.Receitas - m.Despesas;
        const taxaPoupanca = m.Receitas > 0 ? Number(((Resultado / m.Receitas) * 100).toFixed(1)) : 0;
        return {
          ...m,
          name: formatMonthYearBR(m.period),
          Resultado,
          'Taxa de Poupança (%)': taxaPoupanca,
        };
      });

    // Despesas por Categoria
    const catMap = {};
    expenses.forEach((tx) => {
      const cat = db.categories.find((c) => c.id === tx.categoryId);
      const name = cat?.name || tx.categoryName || 'Outros';
      const color = cat?.color || '#64748b';
      if (!catMap[name]) catMap[name] = { name, value: 0, color, count: 0 };
      catMap[name].value += Number(tx.userShareCents) || 0;
      catMap[name].count += 1;
    });
    const expensesByCategory = Object.values(catMap)
      .map((c) => ({
        ...c,
        pct: totalExpenseCents > 0 ? (c.value / totalExpenseCents) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);

    // Despesas por Subcategoria
    const subMap = {};
    expenses.forEach((tx) => {
      const cat = db.categories.find((c) => c.id === tx.categoryId);
      const sub = (cat?.subcategories || []).find((s) => s.id === tx.subcategoryId);
      const label = sub ? `${cat.name} › ${sub.name}` : `${cat?.name || tx.categoryName || 'Outros'} › Geral`;
      const color = sub?.color || cat?.color || '#64748b';
      if (!subMap[label]) subMap[label] = { name: label, value: 0, color, count: 0 };
      subMap[label].value += Number(tx.userShareCents) || 0;
      subMap[label].count += 1;
    });
    const expensesBySubcategory = Object.values(subMap)
      .map((s) => ({
        ...s,
        pct: totalExpenseCents > 0 ? (s.value / totalExpenseCents) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);

    // Receitas por Fonte
    const incMap = {};
    incomes.forEach((tx) => {
      const cat = db.categories.find((c) => c.id === tx.categoryId);
      const name = cat?.name || tx.categoryName || 'Outras Receitas';
      const color = cat?.color || '#10b981';
      if (!incMap[name]) incMap[name] = { name, value: 0, color, count: 0 };
      incMap[name].value += Number(tx.userShareCents) || 0;
      incMap[name].count += 1;
    });
    const incomeBySource = Object.values(incMap)
      .map((i) => ({
        ...i,
        pct: totalIncomeCents > 0 ? (i.value / totalIncomeCents) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);

    // Resumo de Cartões
    const cardsSummary = (db.cards || []).map((card) => {
      const m = computeCardMetrics(card, db.transactions || []);
      return { card, metrics: m };
    });

    return {
      nw,
      shared,
      budgetCurrent,
      totalIncomeCents,
      totalExpenseCents,
      netResultCents,
      savingsRatePct,
      incomeCommitmentPct,
      essentialExpenseCents,
      nonEssentialExpenseCents,
      essentialPct,
      recurringExpenseCents,
      extraordinaryExpenseCents,
      individualExpenseCents,
      sharedExpenseCents,
      emergencyFundMonths,
      monthlySeries,
      expensesByCategory,
      expensesBySubcategory,
      incomeBySource,
      cardsSummary,
    };
  }, [db, filteredTransactions, currentMonth]);

  const periodLabel = useMemo(() => {
    if (periodMode === 'last_3m') return 'Últimos 3 meses';
    if (periodMode === 'last_6m') return 'Últimos 6 meses';
    if (periodMode === 'year_2026') return 'Ano de 2026';
    if (periodMode === 'all') return 'Todo o histórico';
    return formatMonthYearBR(periodMode);
  }, [periodMode]);

  // Exportação CSV do Relatório Analítico
  const handleExportReportCSV = () => {
    try {
      const lines = [
        ['Relatorio Financeiro - Vertice Financas', periodLabel].join(';'),
        ['Indicador', 'Valor'].join(';'),
        ['Receita Liquida', (analytics.totalIncomeCents / 100).toFixed(2).replace('.', ',')].join(';'),
        ['Despesas Totais', (analytics.totalExpenseCents / 100).toFixed(2).replace('.', ',')].join(';'),
        ['Resultado', (analytics.netResultCents / 100).toFixed(2).replace('.', ',')].join(';'),
        ['Taxa de Poupanca (%)', analytics.savingsRatePct.toFixed(1).replace('.', ',')].join(';'),
        ['Patrimonio Liquido', (analytics.nw.netWorthCents / 100).toFixed(2).replace('.', ',')].join(';'),
        ['Total Investido', (analytics.nw.investmentsCurrentCents / 100).toFixed(2).replace('.', ',')].join(';'),
        ['Liquidez Disponivel', (analytics.nw.availableLiquidityCents / 100).toFixed(2).replace('.', ',')].join(';'),
        '',
        ['Despesas por Categoria', 'Valor (BRL)', 'Participacao (%)', 'Qtd'].join(';'),
        ...analytics.expensesByCategory.map((c) =>
          [
            `"${c.name}"`,
            (c.value / 100).toFixed(2).replace('.', ','),
            c.pct.toFixed(1).replace('.', ','),
            c.count,
          ].join(';')
        ),
      ];
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vertice-relatorio-${getTodayISO()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onShowToast('Relatório exportado em CSV.');
    } catch {
      onShowToast('Erro ao exportar CSV.', 'error');
    }
  };

  // Exportação de Relatório HTML pronto para Salvar em PDF / Impressão
  const handleExportPrintableReport = () => {
    try {
      const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>Relatório Financeiro — Vértice Finanças (${periodLabel})</title>
<style>
  body { font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 24px 0 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
  .meta { color: #64748b; font-size: 12px; margin-bottom: 20px; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; }
  .card-label { font-size: 11px; color: #64748b; text-transform: uppercase; }
  .card-val { font-size: 18px; font-weight: 700; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
  th, td { text-align: left; padding: 8px; border-bottom: 1px solid #e2e8f0; }
  th { background: #f8fafc; font-weight: 600; }
  .right { text-align: right; }
  @media print { body { margin: 16px; } }
</style>
</head>
<body>
  <h1>Vértice Finanças — Relatório Gerencial</h1>
  <div class="meta">Período: ${periodLabel} • Escopo: ${scopeFilter === 'all' ? 'Consolidado' : scopeFilter} • Emitido em ${formatDateBR(getTodayISO())}</div>
  <div class="grid">
    <div class="card"><div class="card-label">Receita Líquida</div><div class="card-val">${formatBRL(analytics.totalIncomeCents)}</div></div>
    <div class="card"><div class="card-label">Despesas Totais</div><div class="card-val">${formatBRL(analytics.totalExpenseCents)}</div></div>
    <div class="card"><div class="card-label">Resultado</div><div class="card-val">${formatBRL(analytics.netResultCents)}</div></div>
    <div class="card"><div class="card-label">Taxa de Poupança</div><div class="card-val">${formatPercent(analytics.savingsRatePct)}</div></div>
    <div class="card"><div class="card-label">Patrimônio Líquido</div><div class="card-val">${formatBRL(analytics.nw.netWorthCents)}</div></div>
    <div class="card"><div class="card-label">Reserva de Emergência</div><div class="card-val">${analytics.emergencyFundMonths.toFixed(1).replace('.', ',')} meses</div></div>
  </div>
  <h2>Despesas por Categoria</h2>
  <table>
    <thead><tr><th>Categoria</th><th class="right">Lançamentos</th><th class="right">Participação</th><th class="right">Valor</th></tr></thead>
    <tbody>
      ${analytics.expensesByCategory
        .map(
          (c) =>
            `<tr><td>${c.name}</td><td class="right">${c.count}</td><td class="right">${formatPercent(c.pct)}</td><td class="right">${formatBRL(c.value)}</td></tr>`
        )
        .join('')}
    </tbody>
  </table>
  <h2>Carteira de Investimentos</h2>
  <p style="font-size:12px;">Aplicado: <strong>${formatBRL(analytics.nw.investmentsAppliedCents)}</strong> • Saldo Atual: <strong>${formatBRL(analytics.nw.investmentsCurrentCents)}</strong> • Rendimento: <strong>${formatBRL(analytics.nw.investmentsProfitCents)} (${formatPercent(analytics.nw.investmentsReturnPct)})</strong></p>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;
      const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vertice-relatorio-pdf-${getTodayISO()}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onShowToast('Relatório imprimível gerado! Abra o arquivo baixado para salvar em PDF.');
    } catch {
      onShowToast('Erro ao gerar relatório imprimível.', 'error');
    }
  };

  const reportTabs = [
    { id: 'indicators', label: 'Indicadores & Saúde' },
    { id: 'breakdown', label: 'Categorias & Evolução' },
    { id: 'profile', label: 'Perfil de Gastos' },
    { id: 'wealth', label: 'Cartões & Patrimônio' },
  ];

  return (
    <div className="space-y-6">
      {/* Barra de Controles, Filtros e Exportação */}
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${theme.bgCard}`}>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={periodMode}
            onChange={(e) => setPeriodMode(e.target.value)}
            className={`rounded-xl border px-3 py-2 text-xs font-medium outline-none ${theme.inputBg}`}
          >
            <option value="last_3m">Últimos 3 meses</option>
            <option value="last_6m">Últimos 6 meses</option>
            <option value="year_2026">Ano completo (2026)</option>
            <option value="all">Todo o histórico</option>
            <optgroup label="Mês específico">
              {availablePeriods.map((p) => (
                <option key={p} value={p}>
                  {formatMonthYearBR(p)}
                </option>
              ))}
            </optgroup>
          </select>

          <select
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
            className={`rounded-xl border px-3 py-2 text-xs font-medium outline-none ${theme.inputBg}`}
          >
            <option value="all">Escopo: Consolidado</option>
            <option value="individual">Apenas Individual</option>
            <option value="shared">Apenas Compartilhado</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportReportCSV}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            Exportar CSV
          </button>
          <button
            onClick={handleExportPrintableReport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            <Printer className="h-3.5 w-3.5" />
            Relatório PDF / Imprimir
          </button>
        </div>
      </div>

      {/* Abas dos Relatórios */}
      <div className={`flex flex-wrap gap-2 rounded-2xl border p-2 ${theme.bgCard}`}>
        {reportTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              activeTab === t.id
                ? isDark
                  ? 'bg-indigo-500/20 text-indigo-300'
                  : 'bg-slate-900 text-white'
                : `${theme.textSecondary} ${theme.bgHover}`
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ABA 1: INDICADORES FINANCEIROS COMPLETOS (SEÇÃO 6) */}
      {activeTab === 'indicators' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              title="Receita Líquida"
              value={formatBRL(analytics.totalIncomeCents)}
              subtitle={periodLabel}
              icon={ArrowUpRight}
              tone="positive"
              theme={theme}
            />
            <KpiCard
              title="Despesas Totais"
              value={formatBRL(analytics.totalExpenseCents)}
              subtitle={`Comprometimento: ${formatPercent(analytics.incomeCommitmentPct)}`}
              icon={ArrowDownRight}
              tone="negative"
              theme={theme}
            />
            <KpiCard
              title="Resultado do Período"
              value={formatBRL(analytics.netResultCents)}
              subtitle={`Taxa de poupança: ${formatPercent(analytics.savingsRatePct)}`}
              icon={Scale}
              tone={analytics.netResultCents >= 0 ? 'positive' : 'negative'}
              theme={theme}
            />
            <KpiCard
              title="Reserva de Emergência"
              value={`${analytics.emergencyFundMonths.toFixed(1).replace('.', ',')} meses`}
              subtitle={`Liquidez: ${formatBRL(analytics.nw.availableLiquidityCents)}`}
              icon={Shield}
              tone={analytics.emergencyFundMonths >= 6 ? 'positive' : 'accent'}
              theme={theme}
            />
          </div>

          {/* Matriz de Indicadores Complementares */}
          <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
              Painel Completo de Indicadores Financeiros
            </h3>
            <p className={`text-xs ${theme.textSecondary}`}>
              Cálculos dinâmicos integrando Resultado Econômico, Fluxo de Caixa e Patrimônio
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  label: 'Despesas Essenciais',
                  val: `${formatBRL(analytics.essentialExpenseCents)} (${formatPercent(analytics.essentialPct)})`,
                  hint: 'Ideal: até 50%–60% da renda',
                },
                {
                  label: 'Comprometimento da Renda',
                  val: formatPercent(analytics.incomeCommitmentPct),
                  hint: 'Despesas econômicas ÷ Receitas',
                },
                {
                  label: 'Orçamento Consumido (Mês Atual)',
                  val: formatPercent(analytics.budgetCurrent.totalPctUsed),
                  hint: `${formatBRL(analytics.budgetCurrent.totalActualCents)} de ${formatBRL(
                    analytics.budgetCurrent.totalPlannedCents
                  )}`,
                },
                {
                  label: 'Patrimônio Líquido',
                  val: formatBRL(analytics.nw.netWorthCents),
                  hint: `Endividamento: ${formatPercent(analytics.nw.debtRatioPct)}`,
                },
                {
                  label: 'Total Investido & Rentabilidade',
                  val: `${formatBRL(analytics.nw.investmentsCurrentCents)} (${formatPercent(
                    analytics.nw.investmentsReturnPct
                  )})`,
                  hint: `Rendimentos: ${formatBRL(analytics.nw.investmentsProfitCents)}`,
                },
                {
                  label: 'Compartilhado Pendente',
                  val: `Receber ${formatBRL(analytics.shared.totalReceivableCents)}`,
                  hint: `A pagar: ${formatBRL(analytics.shared.totalPayableCents)}`,
                },
              ].map((ind) => (
                <div key={ind.label} className={`rounded-xl border p-3.5 ${theme.border} ${theme.bgSubtle}`}>
                  <p className={`text-[11px] font-medium ${theme.textSecondary}`}>{ind.label}</p>
                  <p className={`mt-1 text-base font-bold tabular-nums ${theme.textPrimary}`}>
                    {ind.val}
                  </p>
                  <p className={`mt-0.5 text-[11px] ${theme.textMuted}`}>{ind.hint}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Gráfico Evolução da Taxa de Poupança */}
          <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
              Evolução da Taxa de Poupança (%)
            </h3>
            <p className={`text-xs ${theme.textSecondary}`}>
              Percentual da receita economizado mês a mês (meta recomendada: 20%)
            </p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={analytics.monthlySeries}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: theme.chartAxis, fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: theme.chartAxis, fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Taxa de Poupança']}
                    contentStyle={{
                      backgroundColor: theme.tooltipBg,
                      borderColor: theme.tooltipBorder,
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <ReferenceLine y={20} stroke="#10b981" strokeDasharray="4 4" />
                  <Bar
                    dataKey="Taxa de Poupança (%)"
                    fill="#4f46e5"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: CATEGORIAS, SUBCATEGORIAS, RECEITAS E EVOLUÇÃO MENSAL */}
      {activeTab === 'breakdown' && (
        <div className="space-y-6">
          {/* Evolução Mensal */}
          <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
              Evolução Mensal: Receitas, Despesas e Resultado
            </h3>
            <p className={`text-xs ${theme.textSecondary}`}>{periodLabel}</p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={analytics.monthlySeries}
                  margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: theme.chartAxis, fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatCompactBRL}
                    tick={{ fill: theme.chartAxis, fontSize: 11 }}
                  />
                  <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
                  <Bar dataKey="Receitas" fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="Despesas" fill="#f43f5e" radius={[5, 5, 0, 0]} maxBarSize={24} />
                  <Line
                    type="monotone"
                    dataKey="Resultado"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Despesas por Categoria */}
            <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
              <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                Despesas por Categoria
              </h3>
              <div className="mt-4 space-y-3">
                {analytics.expensesByCategory.length === 0 ? (
                  <p className={`py-6 text-center text-xs ${theme.textMuted}`}>
                    Sem despesas neste recorte.
                  </p>
                ) : (
                  analytics.expensesByCategory.map((c) => (
                    <div key={c.name}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          <span className={theme.textPrimary}>{c.name}</span>
                          <span className={theme.textMuted}>({c.count})</span>
                        </span>
                        <span className="tabular-nums">
                          <span className={`mr-2 ${theme.textSecondary}`}>
                            {formatPercent(c.pct)}
                          </span>
                          <strong className={theme.textPrimary}>{formatBRL(c.value)}</strong>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.max(2, c.pct)}%`, backgroundColor: c.color }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Despesas por Subcategoria + Receitas por Fonte */}
            <div className="space-y-6">
              <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
                <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                  Top Despesas por Subcategoria
                </h3>
                <div className={`mt-3 divide-y text-xs ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                  {analytics.expensesBySubcategory.slice(0, 6).map((s) => (
                    <div key={s.name} className="flex items-center justify-between py-2">
                      <span className={`truncate pr-2 ${theme.textPrimary}`}>{s.name}</span>
                      <span className="shrink-0 tabular-nums">
                        <span className={`mr-2 ${theme.textMuted}`}>{formatPercent(s.pct)}</span>
                        <strong className={theme.textPrimary}>{formatBRL(s.value)}</strong>
                      </span>
                    </div>
                  ))}
                  {analytics.expensesBySubcategory.length === 0 && (
                    <p className={`py-4 text-center ${theme.textMuted}`}>Sem dados.</p>
                  )}
                </div>
              </div>

              <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
                <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                  Receitas por Fonte
                </h3>
                <div className={`mt-3 divide-y text-xs ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                  {analytics.incomeBySource.map((inc) => (
                    <div key={inc.name} className="flex items-center justify-between py-2">
                      <span className="flex items-center gap-2 font-medium">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: inc.color }}
                        />
                        <span className={theme.textPrimary}>{inc.name}</span>
                      </span>
                      <span className="tabular-nums">
                        <span className={`mr-2 ${theme.textMuted}`}>{formatPercent(inc.pct)}</span>
                        <strong className="text-emerald-600">{formatBRL(inc.value)}</strong>
                      </span>
                    </div>
                  ))}
                  {analytics.incomeBySource.length === 0 && (
                    <p className={`py-4 text-center ${theme.textMuted}`}>
                      Sem receitas neste recorte.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: PERFIL DE GASTOS (ESSENCIAIS, RECORRENTES, COMPARTILHADOS) */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {[
            {
              title: 'Essenciais vs. Não Essenciais',
              subtitle: 'Qualidade e flexibilidade do orçamento',
              data: [
                { name: 'Essenciais', value: analytics.essentialExpenseCents, color: '#059669' },
                { name: 'Não Essenciais', value: analytics.nonEssentialExpenseCents, color: '#d97706' },
              ],
            },
            {
              title: 'Recorrentes vs. Extraordinários',
              subtitle: 'Comprometimento fixo vs. consumo variável',
              data: [
                { name: 'Recorrentes / Fixos', value: analytics.recurringExpenseCents, color: '#334155' },
                { name: 'Extraordinários / Variáveis', value: analytics.extraordinaryExpenseCents, color: '#4f46e5' },
              ],
            },
            {
              title: 'Individuais vs. Compartilhados',
              subtitle: 'Proporção da sua cota econômica',
              data: [
                { name: 'Individuais', value: analytics.individualExpenseCents, color: '#0891b2' },
                { name: 'Compartilhados (Sua cota)', value: analytics.sharedExpenseCents, color: '#7c3aed' },
              ],
            },
          ].map((block) => {
            const total = block.data.reduce((s, d) => s + d.value, 0);
            return (
              <div key={block.title} className={`rounded-2xl border p-5 ${theme.bgCard}`}>
                <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>{block.title}</h3>
                <p className={`text-xs ${theme.textSecondary}`}>{block.subtitle}</p>
                <div className="mt-3 h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={block.data}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={42}
                        outerRadius={70}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {block.data.map((d, idx) => (
                          <Cell key={idx} fill={d.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 space-y-2 text-xs">
                  {block.data.map((d) => (
                    <div key={d.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: d.color }}
                        />
                        <span className={theme.textPrimary}>{d.name}</span>
                      </span>
                      <span className="tabular-nums">
                        <span className={`mr-1.5 ${theme.textMuted}`}>
                          {formatPercent(total > 0 ? (d.value / total) * 100 : 0)}
                        </span>
                        <strong className={theme.textPrimary}>{formatBRL(d.value)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ABA 4: CARTÕES, INVESTIMENTOS E PATRIMÔNIO */}
      {activeTab === 'wealth' && (
        <div className="space-y-6">
          {/* Relatório de Cartões e Parcelamentos */}
          <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
              Cartões de Crédito & Comprometimento Futuro
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className={`border-b text-[11px] uppercase ${theme.border} ${theme.textMuted}`}>
                  <tr>
                    <th className="pb-2 font-semibold">Cartão</th>
                    <th className="pb-2 text-right font-semibold">Limite Total</th>
                    <th className="pb-2 text-right font-semibold">Fatura Atual</th>
                    <th className="pb-2 text-right font-semibold">Futuro Comprometido</th>
                    <th className="pb-2 text-right font-semibold">Limite Disponível</th>
                    <th className="pb-2 text-right font-semibold">Uso</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                  {analytics.cardsSummary.map(({ card, metrics }) => (
                    <tr key={card.id}>
                      <td className={`py-2.5 font-medium ${theme.textPrimary}`}>
                        {card.name}{' '}
                        <span className={`font-normal ${theme.textMuted}`}>({card.bank})</span>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{formatBRL(card.limitCents)}</td>
                      <td className="py-2.5 text-right tabular-nums">
                        {formatBRL(metrics.currentInvoice.openBalanceCents)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-amber-600">
                        {formatBRL(metrics.futureCommitmentsCents)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-emerald-600">
                        {formatBRL(metrics.availableLimitCents)}
                      </td>
                      <td className="py-2.5 text-right font-semibold tabular-nums">
                        {formatPercent(metrics.usagePct)}
                      </td>
                    </tr>
                  ))}
                  {analytics.cardsSummary.length === 0 && (
                    <tr>
                      <td colSpan={6} className={`py-6 text-center ${theme.textMuted}`}>
                        Nenhum cartão cadastrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Resumo Consolidado de Investimentos e Patrimônio */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
              <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                Síntese de Investimentos
              </h3>
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className={theme.textSecondary}>Total Aplicado (Custo)</span>
                  <strong className="tabular-nums">{formatBRL(analytics.nw.investmentsAppliedCents)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className={theme.textSecondary}>Saldo Atual da Carteira</span>
                  <strong className="tabular-nums text-indigo-600 dark:text-indigo-400">
                    {formatBRL(analytics.nw.investmentsCurrentCents)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className={theme.textSecondary}>Rendimento Acumulado</span>
                  <strong
                    className={`tabular-nums ${
                      analytics.nw.investmentsProfitCents >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {formatBRL(analytics.nw.investmentsProfitCents)} (
                    {formatPercent(analytics.nw.investmentsReturnPct)})
                  </strong>
                </div>
              </div>
            </div>

            <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
              <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                Balanço Patrimonial Consolidado
              </h3>
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className={theme.textSecondary}>Total de Ativos</span>
                  <strong className="tabular-nums text-emerald-600">
                    {formatBRL(analytics.nw.totalAssetsCents)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className={theme.textSecondary}>Total de Passivos</span>
                  <strong className="tabular-nums text-rose-600">
                    {formatBRL(analytics.nw.totalLiabilitiesCents)}
                  </strong>
                </div>
                <div className="flex justify-between border-t pt-2 dark:border-slate-800">
                  <span className={`font-semibold ${theme.textPrimary}`}>Patrimônio Líquido</span>
                  <strong className={`text-sm tabular-nums ${theme.textPrimary}`}>
                    {formatBRL(analytics.nw.netWorthCents)}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8.17 MÓDULO: SIMULADORES FINANCEIROS ISOLADOS (ETAPA 8)
// ============================================================================

const SimulatorsView = ({ db, theme, isDark }) => {
  const [activeSim, setActiveSim] = useState('budget'); // budget | investments | purchase | goals

  // --- 1. SIMULADOR DE ORÇAMENTO ---
  const baseRealMonth = useMemo(() => {
    const period = getTodayISO().slice(0, 7);
    const txs = (db.transactions || []).filter((t) => t.period === period);
    const income = txs
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + (Number(t.userShareCents) || 0), 0);
    const expenseCats = (db.categories || [])
      .filter((c) => c.type === 'expense')
      .map((cat) => {
        const spent = txs
          .filter((t) => t.type === 'expense' && t.categoryId === cat.id)
          .reduce((s, t) => s + (Number(t.userShareCents) || 0), 0);
        return { id: cat.id, name: cat.name, color: cat.color, realCents: spent };
      });
    return { income: income || 700000, expenseCats };
  }, [db.transactions, db.categories]);

  const [simIncomeReais, setSimIncomeReais] = useState(() => Math.round(baseRealMonth.income / 100));
  const [simExpensesMap, setSimExpensesMap] = useState(() => {
    const map = {};
    baseRealMonth.expenseCats.forEach((c) => {
      map[c.id] = Math.round(c.realCents / 100);
    });
    return map;
  });

  const resetBudgetSim = () => {
    setSimIncomeReais(Math.round(baseRealMonth.income / 100));
    const map = {};
    baseRealMonth.expenseCats.forEach((c) => {
      map[c.id] = Math.round(c.realCents / 100);
    });
    setSimExpensesMap(map);
  };

  const budgetSimResult = useMemo(() => {
    const simIncomeCents = Math.max(0, Number(simIncomeReais) || 0) * 100;
    const simTotalExpCents = baseRealMonth.expenseCats.reduce(
      (s, c) => s + Math.max(0, Number(simExpensesMap[c.id] ?? 0)) * 100,
      0
    );
    const realTotalExpCents = baseRealMonth.expenseCats.reduce((s, c) => s + c.realCents, 0);
    const simResultCents = simIncomeCents - simTotalExpCents;
    const realResultCents = baseRealMonth.income - realTotalExpCents;
    const simSavingsPct = simIncomeCents > 0 ? (simResultCents / simIncomeCents) * 100 : 0;
    const annualImpactCents = simResultCents * 12;

    const chartData = [
      { name: 'Real Atual', Receitas: baseRealMonth.income, Despesas: realTotalExpCents },
      { name: 'Simulado', Receitas: simIncomeCents, Despesas: simTotalExpCents },
    ];

    return {
      simIncomeCents,
      simTotalExpCents,
      simResultCents,
      realResultCents,
      diffMonthlyCents: simResultCents - realResultCents,
      simSavingsPct,
      annualImpactCents,
      chartData,
    };
  }, [simIncomeReais, simExpensesMap, baseRealMonth]);

  // --- 2. SIMULADOR DE INVESTIMENTOS (JUROS COMPOSTOS) ---
  const [invSim, setInvSim] = useState({
    initialStr: '10000,00',
    monthlyStr: '1200,00',
    annualRatePct: '10.5',
    years: 10,
  });

  const invSimResult = useMemo(() => {
    const initialCents = Math.max(0, parseBRLInputToCents(invSim.initialStr) || 0);
    const monthlyCents = Math.max(0, parseBRLInputToCents(invSim.monthlyStr) || 0);
    const annualRate = Math.max(0, Number(String(invSim.annualRatePct).replace(',', '.')) || 0) / 100;
    const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;
    const years = Math.max(1, Math.min(40, Number(invSim.years) || 1));

    let balance = initialCents;
    let totalInvested = initialCents;
    const yearlySeries = [
      {
        year: 0,
        name: 'Hoje',
        'Total Aportado': Math.round(totalInvested),
        Rendimentos: 0,
        'Patrimônio Total': Math.round(balance),
      },
    ];

    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) {
        balance = balance * (1 + monthlyRate) + monthlyCents;
        totalInvested += monthlyCents;
      }
      yearlySeries.push({
        year: y,
        name: `Ano ${y}`,
        'Total Aportado': Math.round(totalInvested),
        Rendimentos: Math.max(0, Math.round(balance - totalInvested)),
        'Patrimônio Total': Math.round(balance),
      });
    }

    const finalBalanceCents = Math.round(balance);
    const totalInvestedCents = Math.round(totalInvested);
    const totalProfitCents = Math.max(0, finalBalanceCents - totalInvestedCents);
    const estMonthlyPassiveCents = Math.round(finalBalanceCents * monthlyRate);

    return {
      finalBalanceCents,
      totalInvestedCents,
      totalProfitCents,
      estMonthlyPassiveCents,
      yearlySeries,
    };
  }, [invSim]);

  // --- 3. SIMULADOR DE COMPRAS (À VISTA VS PARCELADO + IMPACTO FATURAS) ---
  const [buySim, setBuySim] = useState({
    priceStr: '3600,00',
    cashDiscountPct: '5',
    installments: 6,
    monthlyInterestPct: '0',
    yieldAnnualPct: '10.5',
  });

  const buySimResult = useMemo(() => {
    const priceCents = Math.max(0, parseBRLInputToCents(buySim.priceStr) || 0);
    const discountPct = Math.max(0, Math.min(50, Number(String(buySim.cashDiscountPct).replace(',', '.')) || 0));
    const n = Math.max(2, Math.min(24, Number(buySim.installments) || 2));
    const iMonth = Math.max(0, Number(String(buySim.monthlyInterestPct).replace(',', '.')) || 0) / 100;
    const yieldAnnual = Math.max(0, Number(String(buySim.yieldAnnualPct).replace(',', '.')) || 0) / 100;
    const yieldMonthly = Math.pow(1 + yieldAnnual, 1 / 12) - 1;

    const cashPriceCents = Math.round(priceCents * (1 - discountPct / 100));

    // Valor da parcela (tabela Price se houver juros, senão divisão simples)
    const installmentCents =
      iMonth > 0
        ? Math.round((priceCents * (iMonth * Math.pow(1 + iMonth, n))) / (Math.pow(1 + iMonth, n) - 1))
        : Math.round(priceCents / n);
    const totalInstallmentNominalCents = installmentCents * n;

    // Valor presente das parcelas descontadas pela taxa de rendimento da aplicação
    let presentValueCents = 0;
    for (let k = 1; k <= n; k++) {
      presentValueCents += installmentCents / Math.pow(1 + yieldMonthly, k);
    }
    presentValueCents = Math.round(presentValueCents);

    const bestOption = cashPriceCents <= presentValueCents ? 'cash' : 'installment';
    const economicAdvantageCents = Math.abs(presentValueCents - cashPriceCents);

    // Impacto nas faturas futuras reais (próximos 6 a 12 meses)
    const horizonMonths = Math.min(12, Math.max(6, n));
    const baseMonth = getTodayISO().slice(0, 7);
    const existingByMonth = {};
    (db.cards || []).forEach((card) => {
      const m = computeCardMetrics(card, db.transactions || []);
      m.invoices.forEach((inv) => {
        existingByMonth[inv.month] = (existingByMonth[inv.month] || 0) + inv.openBalanceCents;
      });
    });

    const invoiceImpactSeries = Array.from({ length: horizonMonths }, (_, idx) => {
      const ym = addMonthsToYYYYMM(baseMonth, idx + 1);
      const existing = existingByMonth[ym] || 0;
      const added = idx < n ? installmentCents : 0;
      return {
        name: formatMonthYearBR(ym),
        'Faturas Já Previstas': existing,
        'Nova Compra Simulada': added,
      };
    });

    return {
      cashPriceCents,
      installmentCents,
      totalInstallmentNominalCents,
      presentValueCents,
      bestOption,
      economicAdvantageCents,
      invoiceImpactSeries,
    };
  }, [buySim, db.cards, db.transactions]);

  // --- 4. SIMULADOR DE METAS ---
  const [goalSim, setGoalSim] = useState({
    mode: 'calc_monthly', // 'calc_monthly' | 'calc_time'
    targetStr: '50000,00',
    currentStr: '10000,00',
    months: 24,
    monthlyStr: '1500,00',
    annualRatePct: '10.0',
  });

  const goalSimResult = useMemo(() => {
    const target = Math.max(0, parseBRLInputToCents(goalSim.targetStr) || 0);
    const current = Math.max(0, parseBRLInputToCents(goalSim.currentStr) || 0);
    const annualRate = Math.max(0, Number(String(goalSim.annualRatePct).replace(',', '.')) || 0) / 100;
    const r = Math.pow(1 + annualRate, 1 / 12) - 1;

    if (goalSim.mode === 'calc_monthly') {
      const n = Math.max(1, Math.min(480, Number(goalSim.months) || 1));
      const fvCurrent = current * Math.pow(1 + r, n);
      const neededFromContributions = Math.max(0, target - fvCurrent);
      const requiredMonthlyCents =
        neededFromContributions === 0
          ? 0
          : r > 0
          ? Math.ceil((neededFromContributions * r) / (Math.pow(1 + r, n) - 1))
          : Math.ceil(neededFromContributions / n);

      const series = [];
      let bal = current;
      const step = n > 24 ? Math.ceil(n / 12) : 1;
      for (let m = 0; m <= n; m++) {
        if (m % step === 0 || m === n) {
          series.push({ name: `Mês ${m}`, Acumulado: Math.round(bal) });
        }
        bal = bal * (1 + r) + requiredMonthlyCents;
      }

      return {
        requiredMonthlyCents,
        monthsNeeded: n,
        completionMonth: addMonthsToYYYYMM(getTodayISO().slice(0, 7), n),
        series,
        target,
      };
    }

    // Modo: calcular prazo dado o aporte mensal
    const monthly = Math.max(100, parseBRLInputToCents(goalSim.monthlyStr) || 100);
    let bal = current;
    let monthsNeeded = 0;
    const series = [{ name: 'Hoje', Acumulado: Math.round(bal) }];
    while (bal < target && monthsNeeded < 480) {
      bal = bal * (1 + r) + monthly;
      monthsNeeded += 1;
      if (monthsNeeded <= 24 || monthsNeeded % 6 === 0 || bal >= target) {
        series.push({ name: `Mês ${monthsNeeded}`, Acumulado: Math.round(bal) });
      }
    }

    return {
      requiredMonthlyCents: monthly,
      monthsNeeded,
      completionMonth: addMonthsToYYYYMM(getTodayISO().slice(0, 7), monthsNeeded),
      series,
      target,
    };
  }, [goalSim]);

  const simTabs = [
    { id: 'budget', label: 'Orçamento', icon: PieChartIcon },
    { id: 'investments', label: 'Investimentos', icon: TrendingUp },
    { id: 'purchase', label: 'À Vista vs. Parcelado', icon: CreditCard },
    { id: 'goals', label: 'Metas', icon: Target },
  ];

  return (
    <div className="space-y-6">
      {/* Aviso de Isolamento */}
      <div
        className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
          isDark
            ? 'border-indigo-500/20 bg-indigo-500/10 text-indigo-200'
            : 'border-indigo-200/80 bg-indigo-50/70 text-indigo-900'
        }`}
      >
        <Calculator className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
        <span>
          <strong>Simuladores Isolados:</strong> Teste cenários livremente. Nenhum valor alterado
          nesta tela modifica seus lançamentos, contas, orçamentos ou metas reais.
        </span>
      </div>

      {/* Navegação dos 4 Simuladores */}
      <div className={`flex flex-wrap gap-2 rounded-2xl border p-2 ${theme.bgCard}`}>
        {simTabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveSim(t.id)}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                activeSim === t.id
                  ? isDark
                    ? 'bg-indigo-500/20 text-indigo-300'
                    : 'bg-slate-900 text-white'
                  : `${theme.textSecondary} ${theme.bgHover}`
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* SIMULADOR 1: ORÇAMENTO */}
      {activeSim === 'budget' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={`space-y-4 rounded-2xl border p-5 lg:col-span-6 ${theme.bgCard}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                  Parâmetros do Cenário
                </h3>
                <p className={`text-xs ${theme.textSecondary}`}>
                  Ajuste receitas e despesas mensais para testar impactos
                </p>
              </div>
              <button
                onClick={resetBudgetSim}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${theme.border} ${theme.bgHover} ${theme.textSecondary}`}
              >
                <RotateCcw className="h-3 w-3" />
                Resetar
              </button>
            </div>

            <div className={`rounded-xl p-3.5 ${theme.bgSubtle}`}>
              <div className="flex items-center justify-between text-xs">
                <span className={`font-semibold ${theme.textPrimary}`}>Receita Mensal Simulada</span>
                <span className="font-bold tabular-nums text-emerald-600">
                  {formatBRL(simIncomeReais * 100)}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="30000"
                step="100"
                value={simIncomeReais}
                onChange={(e) => setSimIncomeReais(Number(e.target.value))}
                className="mt-2 w-full accent-emerald-600"
              />
            </div>

            <div className="space-y-3">
              {baseRealMonth.expenseCats.map((cat) => {
                const val = simExpensesMap[cat.id] ?? 0;
                return (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className={theme.textPrimary}>{cat.name}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] ${theme.textMuted}`}>
                          Real: {formatBRL(cat.realCents)}
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="50"
                          value={val}
                          onChange={(e) =>
                            setSimExpensesMap((prev) => ({
                              ...prev,
                              [cat.id]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className={`w-24 rounded-lg border px-2 py-1 text-right text-xs font-semibold tabular-nums outline-none ${theme.inputBg}`}
                        />
                      </div>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={Math.max(4000, Math.round((cat.realCents / 100) * 2))}
                      step="50"
                      value={val}
                      onChange={(e) =>
                        setSimExpensesMap((prev) => ({ ...prev, [cat.id]: Number(e.target.value) }))
                      }
                      className="w-full accent-indigo-600"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <KpiCard
                title="Resultado Mensal Simulado"
                value={formatBRL(budgetSimResult.simResultCents)}
                subtitle={`Diferença vs. real: ${
                  budgetSimResult.diffMonthlyCents >= 0 ? '+' : ''
                }${formatBRL(budgetSimResult.diffMonthlyCents)}`}
                icon={Scale}
                tone={budgetSimResult.simResultCents >= 0 ? 'positive' : 'negative'}
                theme={theme}
              />
              <KpiCard
                title="Taxa de Poupança Simulada"
                value={formatPercent(budgetSimResult.simSavingsPct)}
                subtitle={`Acúmulo em 12 meses: ${formatBRL(budgetSimResult.annualImpactCents)}`}
                icon={PiggyBank}
                tone={budgetSimResult.simSavingsPct >= 20 ? 'positive' : 'accent'}
                theme={theme}
              />
            </div>

            <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
              <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>
                Comparativo: Real Atual vs. Cenário Simulado
              </h3>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={budgetSimResult.chartData}
                    margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: theme.chartAxis, fontSize: 12 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={formatCompactBRL}
                      tick={{ fill: theme.chartAxis, fontSize: 11 }}
                    />
                    <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
                    <Bar dataKey="Receitas" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={40} />
                    <Bar dataKey="Despesas" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIMULADOR 2: INVESTIMENTOS (JUROS COMPOSTOS) */}
      {activeSim === 'investments' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={`space-y-4 rounded-2xl border p-5 lg:col-span-4 ${theme.bgCard}`}>
              <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                Parâmetros da Projeção
              </h3>
              <div>
                <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                  Capital Inicial (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={invSim.initialStr}
                  onChange={(e) => setInvSim({ ...invSim, initialStr: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                  Aporte Mensal (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={invSim.monthlyStr}
                  onChange={(e) => setInvSim({ ...invSim, monthlyStr: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                  Rentabilidade Estimada (% ao ano)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={invSim.annualRatePct}
                  onChange={(e) => setInvSim({ ...invSim, annualRatePct: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[
                    { label: 'Conservador 8%', val: '8.0' },
                    { label: 'CDI 10,5%', val: '10.5' },
                    { label: 'IPCA+ 12%', val: '12.0' },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setInvSim({ ...invSim, annualRatePct: p.val })}
                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-medium ${theme.border} ${theme.bgHover} ${theme.textSecondary}`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className={`font-medium ${theme.textPrimary}`}>Prazo</span>
                  <strong className="text-indigo-600 dark:text-indigo-400">
                    {invSim.years} ano(s) ({invSim.years * 12} meses)
                  </strong>
                </div>
                <input
                  type="range"
                  min="1"
                  max="35"
                  value={invSim.years}
                  onChange={(e) => setInvSim({ ...invSim, years: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="space-y-4 lg:col-span-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <KpiCard
                  title="Patrimônio Projetado"
                  value={formatBRL(invSimResult.finalBalanceCents)}
                  subtitle={`Em ${invSim.years} ano(s)`}
                  icon={Sparkles}
                  tone="accent"
                  theme={theme}
                />
                <KpiCard
                  title="Total Aportado"
                  value={formatBRL(invSimResult.totalInvestedCents)}
                  subtitle="Capital inicial + aportes"
                  icon={Wallet}
                  tone="neutral"
                  theme={theme}
                />
                <KpiCard
                  title="Total em Rendimentos"
                  value={formatBRL(invSimResult.totalProfitCents)}
                  subtitle={`Renda est.: ${formatBRL(invSimResult.estMonthlyPassiveCents)}/mês`}
                  icon={TrendingUp}
                  tone="positive"
                  theme={theme}
                />
              </div>

              <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
                <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>
                  Evolução Patrimonial (Aportes vs. Juros Compostos)
                </h3>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={invSimResult.yearlySeries}
                      margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: theme.chartAxis, fontSize: 11 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={formatCompactBRL}
                        tick={{ fill: theme.chartAxis, fontSize: 11 }}
                      />
                      <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
                      <Area
                        type="monotone"
                        dataKey="Total Aportado"
                        stackId="1"
                        stroke="#64748b"
                        fill="#64748b"
                        fillOpacity={0.25}
                      />
                      <Area
                        type="monotone"
                        dataKey="Rendimentos"
                        stackId="1"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.35}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIMULADOR 3: COMPRAS (À VISTA VS PARCELADO + IMPACTO NAS FATURAS) */}
      {activeSim === 'purchase' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={`space-y-4 rounded-2xl border p-5 lg:col-span-4 ${theme.bgCard}`}>
              <h3 className={`text-base font-semibold ${theme.textPrimary}`}>Dados da Compra</h3>
              <div>
                <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                  Valor do Produto / Serviço (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={buySim.priceStr}
                  onChange={(e) => setBuySim({ ...buySim, priceStr: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                    Desconto à Vista (%)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={buySim.cashDiscountPct}
                    onChange={(e) => setBuySim({ ...buySim, cashDiscountPct: e.target.value })}
                    className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                    Parcelas
                  </label>
                  <input
                    type="number"
                    min="2"
                    max="24"
                    value={buySim.installments}
                    onChange={(e) => setBuySim({ ...buySim, installments: Number(e.target.value) })}
                    className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                    Juros Parcela (% a.m.)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={buySim.monthlyInterestPct}
                    onChange={(e) => setBuySim({ ...buySim, monthlyInterestPct: e.target.value })}
                    className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                    Seu Rendimento (% a.a.)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={buySim.yieldAnnualPct}
                    onChange={(e) => setBuySim({ ...buySim, yieldAnnualPct: e.target.value })}
                    className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-8">
              {/* Veredito Comparativo */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div
                  className={`rounded-2xl border p-4 ${
                    buySimResult.bestOption === 'cash'
                      ? 'border-emerald-500 bg-emerald-500/5'
                      : theme.bgCard
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold uppercase ${theme.textSecondary}`}>
                      Pagamento à Vista
                    </span>
                    {buySimResult.bestOption === 'cash' && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                        Mais Vantajoso
                      </span>
                    )}
                  </div>
                  <p className={`mt-2 text-2xl font-bold tabular-nums ${theme.textPrimary}`}>
                    {formatBRL(buySimResult.cashPriceCents)}
                  </p>
                  <p className={`mt-1 text-xs ${theme.textSecondary}`}>
                    Economia imediata de {buySim.cashDiscountPct}% sobre o preço cheio
                  </p>
                </div>

                <div
                  className={`rounded-2xl border p-4 ${
                    buySimResult.bestOption === 'installment'
                      ? 'border-emerald-500 bg-emerald-500/5'
                      : theme.bgCard
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold uppercase ${theme.textSecondary}`}>
                      Parcelado ({buySim.installments}x)
                    </span>
                    {buySimResult.bestOption === 'installment' && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                        Mais Vantajoso
                      </span>
                    )}
                  </div>
                  <p className={`mt-2 text-2xl font-bold tabular-nums ${theme.textPrimary}`}>
                    {buySim.installments}x de {formatBRL(buySimResult.installmentCents)}
                  </p>
                  <p className={`mt-1 text-xs ${theme.textSecondary}`}>
                    Total nominal: {formatBRL(buySimResult.totalInstallmentNominalCents)} • Valor
                    presente: {formatBRL(buySimResult.presentValueCents)}
                  </p>
                </div>
              </div>

              <div className={`rounded-xl border px-4 py-3 text-xs ${theme.border} ${theme.bgSubtle}`}>
                <strong>Conclusão Financeira:</strong> Considerando o custo de oportunidade de{' '}
                {buySim.yieldAnnualPct}% a.a., pagar{' '}
                <strong>
                  {buySimResult.bestOption === 'cash' ? 'à vista' : `parcelado em ${buySim.installments}x`}
                </strong>{' '}
                gera uma vantagem econômica líquida estimada de{' '}
                <strong className="text-emerald-600">
                  {formatBRL(buySimResult.economicAdvantageCents)}
                </strong>
                .
              </div>

              {/* Impacto nas Faturas Futuras */}
              <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
                <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>
                  Impacto Projetado nas Faturas Futuras dos Seus Cartões
                </h3>
                <p className={`text-xs ${theme.textSecondary}`}>
                  Faturas já comprometidas somadas às novas parcelas simuladas
                </p>
                <div className="mt-4 h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={buySimResult.invoiceImpactSeries}
                      margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: theme.chartAxis, fontSize: 11 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={formatCompactBRL}
                        tick={{ fill: theme.chartAxis, fontSize: 11 }}
                      />
                      <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
                      <Bar
                        dataKey="Faturas Já Previstas"
                        stackId="inv"
                        fill="#64748b"
                        radius={[0, 0, 0, 0]}
                        maxBarSize={32}
                      />
                      <Bar
                        dataKey="Nova Compra Simulada"
                        stackId="inv"
                        fill="#4f46e5"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={32}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIMULADOR 4: METAS */}
      {activeSim === 'goals' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={`space-y-4 rounded-2xl border p-5 lg:col-span-4 ${theme.bgCard}`}>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>Simulador de Metas</h3>

            <div className={`grid grid-cols-2 gap-1 rounded-xl border p-1 ${theme.border} ${theme.bgSubtle}`}>
              <button
                type="button"
                onClick={() => setGoalSim({ ...goalSim, mode: 'calc_monthly' })}
                className={`rounded-lg py-1.5 text-xs font-medium ${
                  goalSim.mode === 'calc_monthly'
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : theme.textSecondary
                }`}
              >
                Calcular Aporte
              </button>
              <button
                type="button"
                onClick={() => setGoalSim({ ...goalSim, mode: 'calc_time' })}
                className={`rounded-lg py-1.5 text-xs font-medium ${
                  goalSim.mode === 'calc_time'
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : theme.textSecondary
                }`}
              >
                Calcular Prazo
              </button>
            </div>

            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Valor da Meta (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={goalSim.targetStr}
                onChange={(e) => setGoalSim({ ...goalSim, targetStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>

            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Valor Já Acumulado (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={goalSim.currentStr}
                onChange={(e) => setGoalSim({ ...goalSim, currentStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>

            {goalSim.mode === 'calc_monthly' ? (
              <div>
                <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                  Prazo Desejado (meses)
                </label>
                <input
                  type="number"
                  min="1"
                  max="360"
                  value={goalSim.months}
                  onChange={(e) => setGoalSim({ ...goalSim, months: Number(e.target.value) })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
                />
              </div>
            ) : (
              <div>
                <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                  Aporte Mensal Disponível (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={goalSim.monthlyStr}
                  onChange={(e) => setGoalSim({ ...goalSim, monthlyStr: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
                />
              </div>
            )}

            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Rentabilidade Estimada (% a.a.)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={goalSim.annualRatePct}
                onChange={(e) => setGoalSim({ ...goalSim, annualRatePct: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
              />
            </div>
          </div>

          <div className="space-y-4 lg:col-span-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <KpiCard
                title={
                  goalSim.mode === 'calc_monthly'
                    ? 'Aporte Mensal Necessário'
                    : 'Aporte Mensal Simulado'
                }
                value={formatBRL(goalSimResult.requiredMonthlyCents)}
                subtitle={`Rentabilidade considerada: ${goalSim.annualRatePct}% a.a.`}
                icon={PiggyBank}
                tone="accent"
                theme={theme}
              />
              <KpiCard
                title="Previsão de Conclusão"
                value={formatMonthYearBR(goalSimResult.completionMonth)}
                subtitle={`${goalSimResult.monthsNeeded} mês(es) (${(
                  goalSimResult.monthsNeeded / 12
                )
                  .toFixed(1)
                  .replace('.', ',')} ano(s))`}
                icon={Target}
                tone="positive"
                theme={theme}
              />
            </div>

            <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
              <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>
                Trajetória Projetada até a Meta
              </h3>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={goalSimResult.series}
                    margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.chartGrid} />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: theme.chartAxis, fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={formatCompactBRL}
                      tick={{ fill: theme.chartAxis, fontSize: 11 }}
                    />
                    <Tooltip content={<CustomChartTooltip isDark={isDark} />} />
                    <ReferenceLine
                      y={goalSimResult.target}
                      stroke="#10b981"
                      strokeDasharray="4 4"
                    />
                    <Area
                      type="monotone"
                      dataKey="Acumulado"
                      stroke="#4f46e5"
                      fill="#4f46e5"
                      fillOpacity={0.22}
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8.18 MÓDULO: IMPORTAÇÃO DE EXTRATOS CSV E OFX (ETAPA 9)
// ============================================================================

const SAMPLE_DEMO_CSV = `Data;Descricao;Valor
03/12/2026;Salário Mensal;7000,00
03/12/2026;IFOOD *Restaurante Central;-84,90
03/12/2026;UBER *Trip Centro;-32,50
02/12/2026;DROGASIL Filial 14;-67,40
02/12/2026;PIX RECEBIDO Consultoria Express;450,00
01/12/2026;Aluguel e Condomínio (Rateio 50/50 com Ana);-2400,00`;

const ImportStatementsView = ({
  db,
  onCommitImport,
  onNavigateReconciliation,
  theme,
  isDark,
}) => {
  const activeAccounts = useMemo(
    () => (db.accounts || []).filter((a) => a.status === 'active'),
    [db.accounts]
  );

  const [step, setStep] = useState(1); // 1: Upload & Conta | 2: Mapeamento CSV | 3: Revisão & Aprovação
  const [selectedAccountId, setSelectedAccountId] = useState(() => activeAccounts[0]?.id || '');
  const [fileName, setFileName] = useState('');
  const [fileFormat, setFileFormat] = useState(''); // 'csv' | 'ofx'
  const [parseError, setParseError] = useState('');

  // Estado intermediário CSV para mapeamento de colunas
  const [csvData, setCsvData] = useState(null); // { headers, rows, delimiter }
  const [colMap, setColMap] = useState({ dateIdx: 0, descIdx: 1, amountIdx: 2 });

  // Estado de revisão final (obrigatório antes de gravar na base central)
  const [reviewRows, setReviewRows] = useState([]);
  const [statementBalanceInfo, setStatementBalanceInfo] = useState(null); // { cents, date }

  const fileInputRef = useRef(null);

  // Detecta se uma linha importada é duplicada contra db.transactions
  const checkDuplicateAgainstBase = (date, absCents, description, externalId, accountId) => {
    const normDesc = String(description || '').trim().toLowerCase();
    return (db.transactions || []).some((tx) => {
      if (externalId && tx.externalId && tx.externalId === externalId) return true;
      if (tx.accountId !== accountId) return false;
      if (Number(tx.totalCents) !== absCents) return false;
      // Mesma data ou diferença de até 1 dia + descrição parecida ou igual
      const sameDate = tx.date === date;
      const closeDate =
        Math.abs(new Date(tx.date).getTime() - new Date(date).getTime()) <= 86400000;
      const txDesc = String(tx.description || '').trim().toLowerCase();
      if (sameDate && (txDesc === normDesc || txDesc.includes(normDesc.slice(0, 10)) || normDesc.includes(txDesc.slice(0, 10)))) {
        return true;
      }
      if (closeDate && txDesc === normDesc) return true;
      return false;
    });
  };

  // Monta as linhas de revisão normalizadas com sugestão de categoria e flag de duplicidade
  const buildReviewRows = (rawItems, accountId) => {
    const seenInFile = new Set();
    return rawItems.map((item, idx) => {
      const type = item.signedCents >= 0 ? 'income' : 'expense';
      const absCents = Math.abs(item.signedCents);
      const suggestedCat = suggestCategoryFromDescription(item.description, type, db.categories);

      const fileSig = `${item.date}|${item.signedCents}|${item.description.toLowerCase()}`;
      const dupInFile = seenInFile.has(fileSig);
      seenInFile.add(fileSig);

      const dupInBase = checkDuplicateAgainstBase(
        item.date,
        absCents,
        item.description,
        item.externalId,
        accountId
      );
      const isDuplicate = dupInBase || dupInFile;

      return {
        rowId: `imp_row_${idx}_${Date.now()}`,
        selected: !isDuplicate, // Duplicatas vêm desmarcadas por segurança
        isDuplicate,
        duplicateReason: dupInBase
          ? 'Já existe na base central'
          : dupInFile
          ? 'Duplicado no próprio arquivo'
          : '',
        date: item.date,
        description: item.description,
        type,
        amountCents: absCents,
        categoryId: suggestedCat?.id || '',
        scope: 'individual',
        essential: suggestedCat ? Boolean(suggestedCat.essentialDefault) : true,
        externalId: item.externalId || null,
      };
    });
  };

  const processFileContent = (name, text) => {
    setParseError('');
    if (!selectedAccountId) {
      setParseError('Selecione a conta bancária de destino antes de carregar o extrato.');
      return;
    }

    const lower = name.toLowerCase();
    const looksOFX = lower.endsWith('.ofx') || text.includes('<OFX>') || text.includes('<STMTTRN>');

    if (looksOFX) {
      const parsed = parseOFXText(text);
      if (parsed.items.length === 0) {
        setParseError('Nenhuma movimentação (<STMTTRN>) encontrada no arquivo OFX.');
        return;
      }
      setFileName(name);
      setFileFormat('ofx');
      setStatementBalanceInfo(
        parsed.statementBalanceCents !== null
          ? { cents: parsed.statementBalanceCents, date: parsed.statementBalanceDate || getTodayISO() }
          : null
      );
      setReviewRows(buildReviewRows(parsed.items, selectedAccountId));
      setStep(3);
      return;
    }

    // CSV
    const parsedCsv = parseCSVText(text);
    if (parsedCsv.headers.length < 2 || parsedCsv.rows.length === 0) {
      setParseError('Arquivo CSV vazio ou com menos de 2 colunas.');
      return;
    }

    // Auto-detecção das colunas Data, Descrição e Valor pelos nomes de cabeçalho
    const findCol = (keywords, fallback) => {
      const idx = parsedCsv.headers.findIndex((h) =>
        keywords.some((kw) => h.toLowerCase().includes(kw))
      );
      return idx >= 0 ? idx : Math.min(fallback, parsedCsv.headers.length - 1);
    };

    setFileName(name);
    setFileFormat('csv');
    setCsvData(parsedCsv);
    setStatementBalanceInfo(null);
    setColMap({
      dateIdx: findCol(['data', 'date', 'dt'], 0),
      descIdx: findCol(['desc', 'hist', 'memo', 'lanc', 'estab', 'nome'], 1),
      amountIdx: findCol(['valor', 'amount', 'vlr', 'quantia', 'preco'], 2),
    });
    setStep(2);
  };

  const handleFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      processFileContent(file.name, String(ev.target?.result || ''));
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleApplyCsvMapping = () => {
    if (!csvData) return;
    setParseError('');

    const rawItems = [];
    let skipped = 0;
    csvData.rows.forEach((cols) => {
      const rawDate = cols[colMap.dateIdx];
      const rawDesc = cols[colMap.descIdx];
      const rawAmt = cols[colMap.amountIdx];

      const date = normalizeImportedDate(rawDate);
      const signedCents = parseBRLInputToCents(rawAmt);
      if (!date || signedCents === null || signedCents === 0) {
        skipped += 1;
        return;
      }
      rawItems.push({
        date,
        description: (rawDesc || 'Lançamento importado').trim(),
        signedCents,
        externalId: null,
      });
    });

    if (rawItems.length === 0) {
      setParseError(
        `Nenhuma linha válida encontrada com esse mapeamento (${skipped} linha(s) ignorada(s)). Verifique se as colunas de Data e Valor estão corretas.`
      );
      return;
    }

    setReviewRows(buildReviewRows(rawItems, selectedAccountId));
    setStep(3);
  };

  const updateReviewRow = (rowId, patch) => {
    setReviewRows((prev) =>
      prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r))
    );
  };

  const selectedRows = reviewRows.filter((r) => r.selected);
  const duplicatesCount = reviewRows.filter((r) => r.isDuplicate).length;

  const handleApproveImport = () => {
    if (selectedRows.length === 0) return;
    onCommitImport({
      accountId: selectedAccountId,
      fileName,
      format: fileFormat,
      rows: selectedRows,
      totalParsed: reviewRows.length,
      duplicatesSkipped: reviewRows.length - selectedRows.length,
      statementBalanceInfo,
    });
    setStep(1);
    setCsvData(null);
    setReviewRows([]);
    setFileName('');
  };

  const selectedAccount = activeAccounts.find((a) => a.id === selectedAccountId);

  return (
    <div className="space-y-6">
      {/* Banner de Segurança: Revisão Obrigatória */}
      <div
        className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
          isDark
            ? 'border-indigo-500/20 bg-indigo-500/10 text-indigo-200'
            : 'border-indigo-200/80 bg-indigo-50/70 text-indigo-900'
        }`}
      >
        <Upload className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
        <span>
          <strong>Importação Segura em 3 Etapas:</strong> Nenhum extrato é gravado automaticamente.
          O sistema normaliza datas e valores BRL, identifica duplicidades, sugere categorias e exige
          sua revisão antes de integrar à base central.
        </span>
      </div>

      {/* Indicador de Etapas */}
      <div className={`flex flex-wrap items-center gap-3 rounded-2xl border p-4 text-xs ${theme.bgCard}`}>
        {[
          { num: 1, label: '1. Arquivo & Conta' },
          { num: 2, label: '2. Mapear Colunas (CSV)' },
          { num: 3, label: '3. Revisar & Aprovar' },
        ].map((st) => {
          const isCurrent = step === st.num;
          const isDone = step > st.num;
          return (
            <div
              key={st.num}
              className={`flex items-center gap-2 rounded-xl px-3 py-1.5 font-medium ${
                isCurrent
                  ? 'bg-slate-900 text-white dark:bg-indigo-600'
                  : isDone
                  ? 'bg-emerald-500/15 text-emerald-600'
                  : `${theme.bgSubtle} ${theme.textMuted}`
              }`}
            >
              {isDone && <Check className="h-3.5 w-3.5" />}
              <span>{st.label}</span>
            </div>
          );
        })}
      </div>

      {/* ETAPA 1: SELEÇÃO DE CONTA E ARQUIVO */}
      {step === 1 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={`space-y-4 rounded-2xl border p-6 lg:col-span-7 ${theme.bgCard}`}>
            <h2 className={`text-base font-semibold ${theme.textPrimary}`}>
              Selecionar Conta Bancária e Extrato
            </h2>

            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Conta Bancária de Destino *
              </label>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none ${theme.inputBg}`}
              >
                <option value="">Selecione a conta...</option>
                {activeAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.institution} • {acc.name}
                  </option>
                ))}
              </select>
            </div>

            <div
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center ${theme.border} ${theme.bgSubtle}`}
            >
              <Upload className={`h-9 w-9 ${theme.textMuted}`} />
              <p className={`mt-3 text-sm font-semibold ${theme.textPrimary}`}>
                Envie seu extrato bancário (.CSV ou .OFX)
              </p>
              <p className={`mt-1 max-w-md text-xs ${theme.textSecondary}`}>
                Compatível com extratos exportados por Itaú, Nubank, Bradesco, Santander, Banco do
                Brasil, Inter, BTG e C6.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                >
                  <Upload className="h-4 w-4" />
                  Escolher Arquivo (.csv / .ofx)
                </button>
                <button
                  type="button"
                  onClick={() => processFileContent('extrato-exemplo-dez2026.csv', SAMPLE_DEMO_CSV)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
                >
                  <Sparkles className="h-4 w-4 text-indigo-500" />
                  Testar com Extrato Exemplo
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.ofx,.txt,text/csv"
                onChange={handleFileSelected}
                className="hidden"
              />
            </div>

            {parseError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600">
                {parseError}
              </div>
            )}
          </div>

          {/* Histórico de Importações */}
          <div className={`rounded-2xl border p-6 lg:col-span-5 ${theme.bgCard}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                  Histórico de Importações
                </h3>
                <p className={`text-xs ${theme.textSecondary}`}>
                  Auditoria dos extratos integrados
                </p>
              </div>
              <button
                onClick={onNavigateReconciliation}
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Ir para Conciliação
              </button>
            </div>

            {(db.imports || []).length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Nenhum extrato importado ainda.
              </div>
            ) : (
              <div className={`mt-4 divide-y text-xs ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {(db.imports || []).slice(0, 8).map((imp) => {
                  const acc = db.accounts.find((a) => a.id === imp.accountId);
                  return (
                    <div key={imp.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`truncate font-semibold ${theme.textPrimary}`}>
                          {imp.fileName}
                        </p>
                        <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-600">
                          {imp.format}
                        </span>
                      </div>
                      <p className={`mt-0.5 ${theme.textSecondary}`}>
                        {acc ? `${acc.institution} • ${acc.name}` : 'Conta'} •{' '}
                        {formatDateBR(imp.importedAt.slice(0, 10))}
                      </p>
                      <p className={`mt-0.5 text-[11px] ${theme.textMuted}`}>
                        {imp.importedCount} importada(s) • {imp.duplicatesSkipped} ignorada(s)/duplicada(s)
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ETAPA 2: MAPEAMENTO DE COLUNAS CSV */}
      {step === 2 && csvData && (
        <div className={`space-y-5 rounded-2xl border p-6 ${theme.bgCard}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className={`text-base font-semibold ${theme.textPrimary}`}>
                Mapear Colunas do CSV — {fileName}
              </h2>
              <p className={`text-xs ${theme.textSecondary}`}>
                {csvData.rows.length} linha(s) detectada(s) • Delimitador &ldquo;
                {csvData.delimiter === '\t' ? 'TAB' : csvData.delimiter}&rdquo;
              </p>
            </div>
            <button
              onClick={() => setStep(1)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textSecondary}`}
            >
              Voltar
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Coluna de Data *
              </label>
              <select
                value={colMap.dateIdx}
                onChange={(e) => setColMap({ ...colMap, dateIdx: Number(e.target.value) })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {csvData.headers.map((h, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {h}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Coluna de Descrição *
              </label>
              <select
                value={colMap.descIdx}
                onChange={(e) => setColMap({ ...colMap, descIdx: Number(e.target.value) })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {csvData.headers.map((h, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {h}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Coluna de Valor (negativo = despesa) *
              </label>
              <select
                value={colMap.amountIdx}
                onChange={(e) => setColMap({ ...colMap, amountIdx: Number(e.target.value) })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {csvData.headers.map((h, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {h}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Prévia das 5 primeiras linhas */}
          <div>
            <p className={`mb-2 text-xs font-medium ${theme.textSecondary}`}>
              Prévia do arquivo (5 primeiras linhas):
            </p>
            <div className="overflow-x-auto rounded-xl border dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className={`${theme.bgSubtle} ${theme.textSecondary}`}>
                  <tr>
                    {csvData.headers.map((h, i) => (
                      <th key={i} className="px-3 py-2 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                  {csvData.rows.slice(0, 5).map((r, rIdx) => (
                    <tr key={rIdx}>
                      {csvData.headers.map((_, cIdx) => (
                        <td key={cIdx} className={`px-3 py-2 ${theme.textPrimary}`}>
                          {r[cIdx] || '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {parseError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600">
              {parseError}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              onClick={() => setStep(1)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              onClick={handleApplyCsvMapping}
              className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
            >
              Interpretar e Revisar Movimentações
            </button>
          </div>
        </div>
      )}

      {/* ETAPA 3: REVISÃO OBRIGATÓRIA ANTES DE INTEGRAR */}
      {step === 3 && (
        <div className="space-y-4">
          <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${theme.bgCard}`}>
            <div>
              <h2 className={`text-base font-semibold ${theme.textPrimary}`}>
                Revisão da Importação — {fileName}
              </h2>
              <p className={`text-xs ${theme.textSecondary}`}>
                Conta: <strong>{selectedAccount ? `${selectedAccount.institution} • ${selectedAccount.name}` : '-'}</strong> •{' '}
                {reviewRows.length} lida(s) • <strong>{selectedRows.length} selecionada(s)</strong> •{' '}
                <span className={duplicatesCount > 0 ? 'font-semibold text-amber-600' : ''}>
                  {duplicatesCount} possível(is) duplicidade(s)
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setStep(1)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
              >
                Descartar
              </button>
              <button
                onClick={handleApproveImport}
                disabled={selectedRows.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Aprovar e Integrar ({selectedRows.length})
              </button>
            </div>
          </div>

          <div className={`overflow-hidden rounded-2xl border ${theme.bgCard}`}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead
                  className={`border-b text-[11px] uppercase tracking-wider ${theme.border} ${theme.bgSubtle} ${theme.textSecondary}`}
                >
                  <tr>
                    <th className="px-3 py-3 text-center">Importar</th>
                    <th className="px-3 py-3">Data</th>
                    <th className="px-3 py-3">Descrição (editável)</th>
                    <th className="px-3 py-3">Tipo</th>
                    <th className="px-3 py-3">Categoria Sugerida</th>
                    <th className="px-3 py-3 text-right">Valor</th>
                    <th className="px-3 py-3">Validação</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                  {reviewRows.map((row) => {
                    const rowCats = db.categories.filter((c) => c.type === row.type);
                    return (
                      <tr
                        key={row.rowId}
                        className={
                          row.isDuplicate
                            ? isDark
                              ? 'bg-amber-500/5'
                              : 'bg-amber-50/70'
                            : theme.bgHover
                        }
                      >
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={row.selected}
                            onChange={(e) =>
                              updateReviewRow(row.rowId, { selected: e.target.checked })
                            }
                            className="h-4 w-4 rounded accent-indigo-600"
                          />
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                          {formatDateBR(row.date)}
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="text"
                            value={row.description}
                            onChange={(e) =>
                              updateReviewRow(row.rowId, { description: e.target.value })
                            }
                            className={`w-full min-w-[200px] rounded-lg border px-2 py-1 text-xs outline-none ${theme.inputBg}`}
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <select
                            value={row.type}
                            onChange={(e) => {
                              const nextType = e.target.value;
                              const nextCat = suggestCategoryFromDescription(
                                row.description,
                                nextType,
                                db.categories
                              );
                              updateReviewRow(row.rowId, {
                                type: nextType,
                                categoryId: nextCat?.id || '',
                              });
                            }}
                            className={`rounded-lg border px-2 py-1 text-xs outline-none ${theme.inputBg}`}
                          >
                            <option value="expense">Despesa</option>
                            <option value="income">Receita</option>
                          </select>
                        </td>
                        <td className="px-3 py-2.5">
                          <select
                            value={row.categoryId}
                            onChange={(e) =>
                              updateReviewRow(row.rowId, { categoryId: e.target.value })
                            }
                            className={`rounded-lg border px-2 py-1 text-xs outline-none ${theme.inputBg}`}
                          >
                            <option value="">Sem categoria</option>
                            {rowCats.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td
                          className={`whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums ${
                            row.type === 'income' ? 'text-emerald-600' : theme.textPrimary
                          }`}
                        >
                          {row.type === 'income' ? '+' : '-'}
                          {formatBRL(row.amountCents)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          {row.isDuplicate ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                              <AlertTriangle className="h-3 w-3" />
                              {row.duplicateReason}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                              <Check className="h-3 w-3" />
                              Novo
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8.19 MÓDULO: CONCILIAÇÃO BANCÁRIA (ETAPA 9)
// ============================================================================

const ReconciliationView = ({
  db,
  onSaveBankBalance,
  onToggleReconciledTx,
  onBulkReconcileAccount,
  onCreateAdjustment,
  onNavigateImport,
  theme,
  isDark,
}) => {
  const activeAccounts = useMemo(
    () => (db.accounts || []).filter((a) => a.status === 'active'),
    [db.accounts]
  );

  const [selectedAccountId, setSelectedAccountId] = useState(() => activeAccounts[0]?.id || '');
  const [filterMode, setFilterMode] = useState('all'); // all | pending | reconciled | duplicates

  const selectedAccount = activeAccounts.find((a) => a.id === selectedAccountId);
  const savedRecon = db.reconciliations?.[selectedAccountId] || null;

  const [bankBalanceInput, setBankBalanceInput] = useState(() =>
    savedRecon ? formatCentsToInput(savedRecon.bankBalanceCents) : ''
  );
  const [refDateInput, setRefDateInput] = useState(
    () => savedRecon?.referenceDate || getTodayISO()
  );

  useEffect(() => {
    const rec = db.reconciliations?.[selectedAccountId];
    setBankBalanceInput(rec ? formatCentsToInput(rec.bankBalanceCents) : '');
    setRefDateInput(rec?.referenceDate || getTodayISO());
  }, [selectedAccountId, db.reconciliations]);

  const registeredBalanceCents = useMemo(() => {
    if (!selectedAccount) return 0;
    return computeAccountCurrentBalance(selectedAccount, db.transactions || []);
  }, [selectedAccount, db.transactions]);

  const bankBalanceCents = useMemo(() => {
    const parsed = parseBRLInputToCents(bankBalanceInput);
    if (parsed !== null) return parsed;
    return savedRecon ? savedRecon.bankBalanceCents : null;
  }, [bankBalanceInput, savedRecon]);

  const differenceCents =
    bankBalanceCents !== null ? bankBalanceCents - registeredBalanceCents : null;

  const accountTransactions = useMemo(() => {
    if (!selectedAccountId) return [];
    return (db.transactions || [])
      .filter(
        (tx) =>
          tx.accountId === selectedAccountId ||
          (tx.type === 'transfer' && tx.toAccountId === selectedAccountId)
      )
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [db.transactions, selectedAccountId]);

  const duplicateIds = useMemo(
    () => detectDuplicateTransactionIds(accountTransactions),
    [accountTransactions]
  );

  const reconciledCount = accountTransactions.filter((t) => Boolean(t.reconciled)).length;
  const pendingCount = accountTransactions.length - reconciledCount;

  const visibleTransactions = useMemo(() => {
    return accountTransactions.filter((tx) => {
      if (filterMode === 'pending') return !tx.reconciled;
      if (filterMode === 'reconciled') return Boolean(tx.reconciled);
      if (filterMode === 'duplicates') return duplicateIds.has(tx.id);
      return true;
    });
  }, [accountTransactions, filterMode, duplicateIds]);

  const reconciliationStatus = useMemo(() => {
    if (bankBalanceCents === null) {
      return {
        label: 'Aguardando saldo bancário',
        tone: 'neutral',
        badge: 'bg-slate-500/15 text-slate-500',
      };
    }
    if (differenceCents === 0 && duplicateIds.size === 0) {
      return {
        label: 'Conta Conciliada',
        tone: 'positive',
        badge: 'bg-emerald-500/15 text-emerald-600',
      };
    }
    return {
      label: differenceCents !== 0 ? 'Divergência de Saldo' : 'Revisar Duplicidades',
      tone: 'negative',
      badge: 'bg-rose-500/15 text-rose-600',
    };
  }, [bankBalanceCents, differenceCents, duplicateIds.size]);

  const handleSaveBalanceSubmit = (e) => {
    e.preventDefault();
    if (!selectedAccountId) return;
    const cents = parseBRLInputToCents(bankBalanceInput);
    if (cents === null) return;
    onSaveBankBalance(selectedAccountId, cents, refDateInput || getTodayISO());
  };

  return (
    <div className="space-y-6">
      {/* Seletor de Conta e Entrada do Saldo Bancário */}
      <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className={`text-base font-semibold ${theme.textPrimary}`}>
                Conferência Bancária
              </h2>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${reconciliationStatus.badge}`}>
                {reconciliationStatus.label}
              </span>
            </div>
            <p className={`mt-0.5 text-xs ${theme.textSecondary}`}>
              Compare o saldo real informado pelo banco com o saldo calculado pelos seus lançamentos.
            </p>
          </div>
          <button
            onClick={onNavigateImport}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
          >
            <Upload className="h-3.5 w-3.5 text-indigo-500" />
            Importar Extrato
          </button>
        </div>

        <form
          onSubmit={handleSaveBalanceSubmit}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
        >
          <div className="sm:col-span-4">
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Conta Bancária
            </label>
            <select
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
            >
              {activeAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.institution} • {acc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Saldo no Banco (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="Ex: 6.850,00"
              value={bankBalanceInput}
              onChange={(e) => setBankBalanceInput(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums outline-none ${theme.inputBg}`}
            />
          </div>

          <div className="sm:col-span-3">
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Data de Referência
            </label>
            <input
              type="date"
              value={refDateInput}
              onChange={(e) => setRefDateInput(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
            />
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              Salvar Saldo
            </button>
          </div>
        </form>
      </div>

      {/* KPIs de Conciliação */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Saldo Bancário (Extrato)"
          value={bankBalanceCents !== null ? formatBRL(bankBalanceCents) : 'Não informado'}
          subtitle={savedRecon ? `Ref. ${formatDateBR(savedRecon.referenceDate)}` : 'Informe acima'}
          icon={Landmark}
          tone="neutral"
          theme={theme}
        />
        <KpiCard
          title="Saldo Registrado no Sistema"
          value={formatBRL(registeredBalanceCents)}
          subtitle={`${accountTransactions.length} movimentação(ões) na conta`}
          icon={Wallet}
          tone="accent"
          theme={theme}
        />
        <KpiCard
          title="Diferença (Banco − Sistema)"
          value={
            differenceCents !== null
              ? `${differenceCents > 0 ? '+' : ''}${formatBRL(differenceCents)}`
              : '-'
          }
          subtitle={
            differenceCents === 0
              ? 'Saldos batem exatamente'
              : differenceCents !== null
              ? 'Verifique lançamentos faltantes'
              : 'Informe o saldo do banco'
          }
          icon={Scale}
          tone={
            differenceCents === null
              ? 'neutral'
              : differenceCents === 0
              ? 'positive'
              : 'negative'
          }
          theme={theme}
        />
        <KpiCard
          title="Conferência de Itens"
          value={`${reconciledCount}/${accountTransactions.length}`}
          subtitle={`${pendingCount} pendente(s) • ${duplicateIds.size} duplicidade(s)`}
          icon={CheckCircle2}
          tone={pendingCount === 0 && duplicateIds.size === 0 ? 'positive' : 'neutral'}
          theme={theme}
        />
      </div>

      {/* Ação de Ajuste Automático se houver diferença */}
      {differenceCents !== null && differenceCents !== 0 && selectedAccount && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
            isDark
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
            <span>
              Existe uma divergência de{' '}
              <strong>
                {differenceCents > 0 ? '+' : ''}
                {formatBRL(differenceCents)}
              </strong>{' '}
              em <strong>{selectedAccount.name}</strong>. Revise os lançamentos abaixo ou registre um
              ajuste patrimonial de conciliação.
            </span>
          </div>
          <button
            onClick={() => onCreateAdjustment(selectedAccount, differenceCents, refDateInput)}
            className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-amber-500"
          >
            Lançar Ajuste de {formatBRL(differenceCents)}
          </button>
        </div>
      )}

      {/* Filtros + Tabela de Conferência */}
      <div className={`overflow-hidden rounded-2xl border ${theme.bgCard}`}>
        <div className={`flex flex-wrap items-center justify-between gap-3 border-b p-4 ${theme.border}`}>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: `Todos (${accountTransactions.length})` },
              { id: 'pending', label: `Não Conciliados (${pendingCount})` },
              { id: 'reconciled', label: `Conciliados (${reconciledCount})` },
              { id: 'duplicates', label: `Duplicidades (${duplicateIds.size})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterMode(f.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  filterMode === f.id
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : `${theme.bgSubtle} ${theme.textSecondary}`
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {pendingCount > 0 && selectedAccountId && (
            <button
              onClick={() => onBulkReconcileAccount(selectedAccountId)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
            >
              <Check className="h-3.5 w-3.5" />
              Marcar Todos como Conciliados
            </button>
          )}
        </div>

        {visibleTransactions.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Nenhuma movimentação encontrada para este filtro.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead
                className={`border-b text-[11px] uppercase tracking-wider ${theme.border} ${theme.bgSubtle} ${theme.textSecondary}`}
              >
                <tr>
                  <th className="px-4 py-3 text-center">Conferido</th>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Descrição</th>
                  <th className="px-4 py-3">Origem</th>
                  <th className="px-4 py-3 text-right">Impacto na Conta</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {visibleTransactions.map((tx) => {
                  const isDup = duplicateIds.has(tx.id);
                  const isInflow =
                    tx.type === 'income' ||
                    tx.type === 'redemption' ||
                    tx.type === 'refund' ||
                    tx.type === 'chargeback' ||
                    (tx.type === 'transfer' && tx.toAccountId === selectedAccountId) ||
                    (tx.type === 'adjustment' && tx.totalCents > 0);
                  const amount = Math.abs(Number(tx.totalCents) || 0);

                  return (
                    <tr key={tx.id} className={theme.bgHover}>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => onToggleReconciledTx(tx.id)}
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-lg border transition ${
                            tx.reconciled
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : `${theme.border} ${theme.bgSubtle}`
                          }`}
                          title={tx.reconciled ? 'Desmarcar conciliação' : 'Marcar como conciliado'}
                        >
                          {tx.reconciled && <Check className="h-3.5 w-3.5" />}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                        {formatDateBR(tx.date)}
                      </td>
                      <td className="px-4 py-3">
                        <p className={`font-medium ${theme.textPrimary}`}>{tx.description}</p>
                        <p className={`text-[11px] ${theme.textMuted}`}>
                          {tx.categoryName || tx.type}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${
                            tx.origin === 'import'
                              ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                              : `${theme.bgSubtle} ${theme.textSecondary}`
                          }`}
                        >
                          {tx.origin === 'import' ? 'Importado' : 'Manual'}
                        </span>
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums ${
                          isInflow ? 'text-emerald-600' : theme.textPrimary
                        }`}
                      >
                        {isInflow ? '+' : '-'}
                        {formatBRL(amount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {isDup ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600">
                            <AlertTriangle className="h-3 w-3" />
                            Possível duplicidade
                          </span>
                        ) : tx.reconciled ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                            <Check className="h-3 w-3" />
                            Conciliado
                          </span>
                        ) : (
                          <span className={`rounded-full px-2 py-0.5 text-[10px] ${theme.bgSubtle} ${theme.textMuted}`}>
                            Pendente
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 9. MÓDULO: CONTAS BANCÁRIAS (ETAPA 2)
// ============================================================================

const AccountsView = ({ db, onSaveAccount, onToggleStatus, onDeleteAccount, theme }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAcc, setEditingAcc] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [form, setForm] = useState({
    institution: '',
    name: '',
    type: 'checking',
    initialBalanceStr: '0,00',
    baseDate: getTodayISO(),
    status: 'active',
  });
  const [errors, setErrors] = useState({});

  const openModal = (acc = null) => {
    setEditingAcc(acc);
    setErrors({});
    if (acc) {
      setForm({
        institution: acc.institution,
        name: acc.name,
        type: acc.type,
        initialBalanceStr: formatCentsToInput(acc.initialBalanceCents),
        baseDate: acc.baseDate || getTodayISO(),
        status: acc.status || 'active',
      });
    } else {
      setForm({
        institution: '',
        name: '',
        type: 'checking',
        initialBalanceStr: '0,00',
        baseDate: getTodayISO(),
        status: 'active',
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.institution.trim()) errs.institution = 'Informe a instituição financeira.';
    if (!form.name.trim()) errs.name = 'Informe o nome da conta.';
    const cents = parseBRLInputToCents(form.initialBalanceStr);
    if (cents === null) errs.initialBalanceStr = 'Valor inválido. Use ex: 1.500,00';
    if (!form.baseDate) errs.baseDate = 'Informe a data-base do saldo inicial.';
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    onSaveAccount({
      id: editingAcc ? editingAcc.id : generateId('acc'),
      institution: form.institution.trim(),
      name: form.name.trim(),
      type: form.type,
      initialBalanceCents: cents,
      baseDate: form.baseDate,
      status: form.status,
    });
    setModalOpen(false);
  };

  const accountsWithBalance = useMemo(
    () =>
      db.accounts.map((acc) => ({
        ...acc,
        currentBalanceCents: computeAccountCurrentBalance(acc, db.transactions),
      })),
    [db.accounts, db.transactions]
  );

  const visibleAccounts = accountsWithBalance.filter((a) =>
    showArchived ? true : a.status === 'active'
  );

  const totalActiveBalance = accountsWithBalance
    .filter((a) => a.status === 'active')
    .reduce((sum, a) => sum + a.currentBalanceCents, 0);

  return (
    <div className="space-y-6">
      {/* Resumo e Ações */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className={`text-xs font-medium uppercase tracking-wider ${theme.textSecondary}`}>
            Saldo Consolidado (Contas Ativas)
          </p>
          <p className={`mt-1 text-2xl font-bold tabular-nums ${theme.textPrimary}`}>
            {formatBRL(totalActiveBalance)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className={`flex cursor-pointer items-center gap-2 text-xs ${theme.textSecondary}`}>
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="h-4 w-4 rounded accent-indigo-600"
            />
            Mostrar arquivadas
          </label>
          <button
            onClick={() => openModal(null)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            Nova Conta
          </button>
        </div>
      </div>

      {/* Lista de Contas */}
      {visibleAccounts.length === 0 ? (
        <div className={`rounded-2xl border p-12 text-center ${theme.bgCard}`}>
          <Landmark className={`mx-auto h-10 w-10 ${theme.textMuted}`} />
          <p className={`mt-3 text-sm font-medium ${theme.textPrimary}`}>
            Nenhuma conta bancária encontrada
          </p>
          <p className={`mt-1 text-xs ${theme.textSecondary}`}>
            Cadastre suas contas correntes, carteiras digitais ou dinheiro em espécie.
          </p>
          <button
            onClick={() => openModal(null)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
          >
            <Plus className="h-4 w-4" />
            Cadastrar Primeira Conta
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleAccounts.map((acc) => {
            const typeLabel =
              ACCOUNT_TYPES.find((t) => t.value === acc.type)?.label || acc.type;
            const isArchived = acc.status !== 'active';

            return (
              <div
                key={acc.id}
                className={`rounded-2xl border p-5 transition ${theme.bgCard} ${
                  isArchived ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600">
                      <Landmark className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-semibold ${theme.textPrimary}`}>
                        {acc.name}
                      </p>
                      <p className={`truncate text-xs ${theme.textSecondary}`}>
                        {acc.institution} • {typeLabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openModal(acc)}
                      className={`rounded-lg p-1.5 ${theme.bgHover} ${theme.textSecondary}`}
                      title="Editar conta"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => onToggleStatus(acc.id)}
                      className={`rounded-lg p-1.5 ${theme.bgHover} ${theme.textSecondary}`}
                      title={isArchived ? 'Reativar conta' : 'Arquivar conta'}
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setConfirmDelete(acc)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                      title="Excluir conta"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <p className={`text-[11px] ${theme.textMuted}`}>Saldo Atual</p>
                  <p
                    className={`mt-0.5 text-xl font-bold tabular-nums ${
                      acc.currentBalanceCents < 0 ? 'text-rose-600' : theme.textPrimary
                    }`}
                  >
                    {formatBRL(acc.currentBalanceCents)}
                  </p>
                </div>

                <div
                  className={`mt-4 flex items-center justify-between rounded-xl px-3 py-2 text-[11px] ${theme.bgSubtle}`}
                >
                  <span className={theme.textSecondary}>
                    Inicial: {formatBRL(acc.initialBalanceCents)}
                  </span>
                  <span className={theme.textMuted}>Base {formatDateBR(acc.baseDate)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Criar/Editar Conta */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAcc ? 'Editar Conta Bancária' : 'Nova Conta Bancária'}
        theme={theme}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Instituição *
              </label>
              <input
                type="text"
                placeholder="Ex: Itaú, Nubank, BTG..."
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              {errors.institution && (
                <p className="mt-1 text-xs text-rose-500">{errors.institution}</p>
              )}
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Nome da Conta *
              </label>
              <input
                type="text"
                placeholder="Ex: Conta Principal"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Tipo</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Saldo Inicial (R$) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={form.initialBalanceStr}
                onChange={(e) => setForm({ ...form, initialBalanceStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
              />
              {errors.initialBalanceStr && (
                <p className="mt-1 text-xs text-rose-500">{errors.initialBalanceStr}</p>
              )}
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Data-Base *
              </label>
              <input
                type="date"
                value={form.baseDate}
                onChange={(e) => setForm({ ...form, baseDate: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              {errors.baseDate && <p className="mt-1 text-xs text-rose-500">{errors.baseDate}</p>}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
            >
              Salvar Conta
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && onDeleteAccount(confirmDelete.id)}
        title="Excluir Conta Bancária"
        message={`Deseja excluir a conta "${confirmDelete?.name}"? Se houver movimentações ou cartões vinculados, a exclusão será bloqueada por segurança.`}
        confirmLabel="Excluir"
        theme={theme}
      />
    </div>
  );
};

// ============================================================================
// 10. MÓDULO: CADASTROS & BASE (CATEGORIAS, CARTÕES, PARTICIPANTES, BACKUP)
// ============================================================================

const SettingsView = ({
  db,
  initialTab,
  onSaveCategory,
  onDeleteCategory,
  onSaveCard,
  onDeleteCard,
  onSaveParticipant,
  onDeleteParticipant,
  onResetClean,
  onRestoreDemo,
  onExportBackup,
  onImportBackup,
  onRunRecurrencesAutomation,
  onRecordSnapshotAutomation,
  onClearAuditLogs,
  theme,
  isDark,
}) => {
  const [activeTab, setActiveTab] = useState(initialTab || 'categories');
  const fileInputRef = useRef(null);
  const [auditFilter, setAuditFilter] = useState('all');

  const integrityResults = useMemo(() => runFinancialIntegrityTests(db), [db]);
  const passedTestsCount = integrityResults.filter((r) => r.passed).length;

  const storageSizeKB = useMemo(() => {
    try {
      return (new Blob([JSON.stringify(db)]).size / 1024).toFixed(1);
    } catch {
      return '0.0';
    }
  }, [db]);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  // --- Estados Categorias ---
  const [catFilter, setCatFilter] = useState('expense');
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    type: 'expense',
    color: COLOR_SWATCHES[0],
    essentialDefault: true,
    subcategories: [],
    newSubName: '',
  });
  const [catError, setCatError] = useState('');
  const [confirmDeleteCat, setConfirmDeleteCat] = useState(null);

  // --- Estados Cartões ---
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState(null);
  const [cardForm, setCardForm] = useState({
    bank: '',
    name: '',
    limitStr: '5000,00',
    closingDay: '1',
    dueDay: '10',
    paymentAccountId: '',
    status: 'active',
  });
  const [cardErrors, setCardErrors] = useState({});
  const [confirmDeleteCard, setConfirmDeleteCard] = useState(null);

  // --- Estados Participantes ---
  const [prtModalOpen, setPrtModalOpen] = useState(false);
  const [editingPrt, setEditingPrt] = useState(null);
  const [prtForm, setPrtForm] = useState({
    name: '',
    role: 'partner',
    email: '',
    defaultSharePct: '50',
    color: COLOR_SWATCHES[2],
  });
  const [prtErrors, setPrtErrors] = useState({});
  const [confirmDeletePrt, setConfirmDeletePrt] = useState(null);

  // --- Estados Banco de Dados ---
  const [confirmCleanOpen, setConfirmCleanOpen] = useState(false);
  const [confirmDemoOpen, setConfirmDemoOpen] = useState(false);

  // Handlers Categorias
  const openCatModal = (cat = null) => {
    setEditingCat(cat);
    setCatError('');
    if (cat) {
      setCatForm({
        name: cat.name,
        type: cat.type,
        color: cat.color,
        essentialDefault: Boolean(cat.essentialDefault),
        subcategories: [...(cat.subcategories || [])],
        newSubName: '',
      });
    } else {
      setCatForm({
        name: '',
        type: catFilter,
        color: COLOR_SWATCHES[1],
        essentialDefault: true,
        subcategories: [],
        newSubName: '',
      });
    }
    setCatModalOpen(true);
  };

  const handleAddSubcategory = () => {
    const trimmed = catForm.newSubName.trim();
    if (!trimmed) return;
    setCatForm((prev) => ({
      ...prev,
      subcategories: [
        ...prev.subcategories,
        { id: generateId('sub'), name: trimmed, color: prev.color || COLOR_SWATCHES[0] },
      ],
      newSubName: '',
    }));
  };

  const handleSubmitCategory = (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) {
      setCatError('Informe o nome da categoria.');
      return;
    }
    onSaveCategory({
      id: editingCat ? editingCat.id : generateId('cat'),
      name: catForm.name.trim(),
      type: catForm.type,
      color: catForm.color,
      essentialDefault: catForm.essentialDefault,
      subcategories: catForm.subcategories,
      status: 'active',
    });
    setCatModalOpen(false);
  };

  // Handlers Cartões
  const openCardModal = (card = null) => {
    setEditingCard(card);
    setCardErrors({});
    if (card) {
      setCardForm({
        bank: card.bank,
        name: card.name,
        limitStr: formatCentsToInput(card.limitCents),
        closingDay: String(card.closingDay),
        dueDay: String(card.dueDay),
        paymentAccountId: card.paymentAccountId || '',
        status: card.status || 'active',
      });
    } else {
      setCardForm({
        bank: '',
        name: '',
        limitStr: '5000,00',
        closingDay: '1',
        dueDay: '10',
        paymentAccountId: db.accounts.find((a) => a.status === 'active')?.id || '',
        status: 'active',
      });
    }
    setCardModalOpen(true);
  };

  const handleSubmitCard = (e) => {
    e.preventDefault();
    const errs = {};
    if (!cardForm.bank.trim()) errs.bank = 'Informe o banco emissor.';
    if (!cardForm.name.trim()) errs.name = 'Informe o nome do cartão.';
    const limitCents = parseBRLInputToCents(cardForm.limitStr);
    if (limitCents === null || limitCents <= 0) errs.limitStr = 'Informe um limite maior que zero.';
    const closing = Number(cardForm.closingDay);
    const due = Number(cardForm.dueDay);
    if (!Number.isInteger(closing) || closing < 1 || closing > 31) {
      errs.closingDay = 'Dia entre 1 e 31.';
    }
    if (!Number.isInteger(due) || due < 1 || due > 31) {
      errs.dueDay = 'Dia entre 1 e 31.';
    }
    if (Object.keys(errs).length > 0) {
      setCardErrors(errs);
      return;
    }

    onSaveCard({
      id: editingCard ? editingCard.id : generateId('crd'),
      bank: cardForm.bank.trim(),
      name: cardForm.name.trim(),
      limitCents,
      closingDay: closing,
      dueDay: due,
      paymentAccountId: cardForm.paymentAccountId || null,
      status: cardForm.status,
    });
    setCardModalOpen(false);
  };

  // Handlers Participantes
  const openPrtModal = (prt = null) => {
    setEditingPrt(prt);
    setPrtErrors({});
    if (prt) {
      setPrtForm({
        name: prt.name,
        role: prt.role,
        email: prt.email || '',
        defaultSharePct: String(prt.defaultSharePct ?? 50),
        color: prt.color || COLOR_SWATCHES[2],
      });
    } else {
      setPrtForm({
        name: '',
        role: 'partner',
        email: '',
        defaultSharePct: '50',
        color: COLOR_SWATCHES[2],
      });
    }
    setPrtModalOpen(true);
  };

  const handleSubmitPrt = (e) => {
    e.preventDefault();
    const errs = {};
    if (!prtForm.name.trim()) errs.name = 'Informe o nome do participante.';
    const pct = Number(prtForm.defaultSharePct);
    if (Number.isNaN(pct) || pct < 0 || pct > 100) {
      errs.defaultSharePct = 'Percentual deve estar entre 0 e 100.';
    }
    if (Object.keys(errs).length > 0) {
      setPrtErrors(errs);
      return;
    }

    onSaveParticipant({
      id: editingPrt ? editingPrt.id : generateId('prt'),
      name: prtForm.name.trim(),
      role: editingPrt?.isOwner ? 'owner' : prtForm.role,
      email: prtForm.email.trim(),
      defaultSharePct: pct,
      isOwner: Boolean(editingPrt?.isOwner),
      color: prtForm.color,
      status: 'active',
    });
    setPrtModalOpen(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      onImportBackup(String(ev.target?.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const tabs = [
    { id: 'categories', label: 'Categorias', icon: FolderTree, count: db.categories.length },
    { id: 'cards', label: 'Cartões de Crédito', icon: CreditCard, count: db.cards.length },
    { id: 'participants', label: 'Participantes', icon: Users, count: db.participants.length },
    { id: 'automation', label: 'Automação & Testes', icon: ShieldCheck, count: `${passedTestsCount}/${integrityResults.length}` },
    { id: 'audit', label: 'Auditoria', icon: History, count: (db.auditLogs || []).length },
    { id: 'database', label: 'Banco de Dados & Backup', icon: Database, count: null },
  ];

  const filteredCategories = db.categories.filter((c) => c.type === catFilter);

  return (
    <div className="space-y-6">
      {/* Navegação por abas */}
      <div className={`flex flex-wrap gap-2 rounded-2xl border p-2 ${theme.bgCard}`}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                isActive
                  ? isDark
                    ? 'bg-indigo-500/20 text-indigo-300'
                    : 'bg-slate-900 text-white'
                  : `${theme.textSecondary} ${theme.bgHover}`
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : isDark
                      ? 'bg-slate-800 text-slate-400'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ABA 1: CATEGORIAS E SUBCATEGORIAS */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className={`inline-flex rounded-xl border p-1 ${theme.bgCard}`}>
              <button
                onClick={() => setCatFilter('expense')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  catFilter === 'expense'
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : theme.textSecondary
                }`}
              >
                Despesas ({db.categories.filter((c) => c.type === 'expense').length})
              </button>
              <button
                onClick={() => setCatFilter('income')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  catFilter === 'income'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : theme.textSecondary
                }`}
              >
                Receitas ({db.categories.filter((c) => c.type === 'income').length})
              </button>
            </div>

            <button
              onClick={() => openCatModal(null)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              Nova Categoria
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCategories.map((cat) => (
              <div key={cat.id} className={`rounded-2xl border p-4 ${theme.bgCard}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <div>
                      <p className={`text-sm font-semibold ${theme.textPrimary}`}>{cat.name}</p>
                      <p className={`text-[11px] ${theme.textSecondary}`}>
                        {cat.type === 'expense'
                          ? cat.essentialDefault
                            ? 'Essencial'
                            : 'Não essencial'
                          : 'Entrada'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openCatModal(cat)}
                      className={`rounded-lg p-1.5 ${theme.bgHover} ${theme.textSecondary}`}
                      title="Editar categoria"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setConfirmDeleteCat(cat)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                      title="Excluir categoria"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(cat.subcategories || []).length === 0 ? (
                    <span className={`text-[11px] italic ${theme.textMuted}`}>
                      Sem subcategorias
                    </span>
                  ) : (
                    cat.subcategories.map((sub) => (
                      <span
                        key={sub.id}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11px] ${theme.bgSubtle} ${theme.textSecondary}`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: sub.color || cat.color }}
                        />
                        {sub.name}
                      </span>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* ABA 4: AUTOMAÇÕES & VALIDAÇÃO DE INTEGRIDADE (ETAPA 10) */}
      {activeTab === 'automation' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>
                    Rotinas Automáticas (1 Clique)
                  </h3>
                  <p className={`text-xs ${theme.textSecondary}`}>
                    Execute fechamentos e lançamentos periódicos com segurança
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  onClick={onRunRecurrencesAutomation}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
                >
                  <div>
                    <p className="font-semibold">Gerar Recorrências Pendentes do Mês</p>
                    <p className={`mt-0.5 text-[11px] ${theme.textSecondary}`}>
                      Lança receitas e despesas recorrentes ainda não registradas neste mês (anti-duplicidade).
                    </p>
                  </div>
                  <Play className="h-4 w-4 shrink-0 text-indigo-500" />
                </button>

                <button
                  onClick={onRecordSnapshotAutomation}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
                >
                  <div>
                    <p className="font-semibold">Fechamento Patrimonial do Mês Atual</p>
                    <p className={`mt-0.5 text-[11px] ${theme.textSecondary}`}>
                      Grava snapshot atualizado de Ativos, Passivos e Patrimônio Líquido.
                    </p>
                  </div>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                </button>
              </div>
            </div>

            <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>
                      Saúde Contábil da Base
                    </h3>
                    <p className={`text-xs ${theme.textSecondary}`}>
                      Validação contínua das regras financeiras
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    passedTestsCount === integrityResults.length
                      ? 'bg-emerald-500/15 text-emerald-600'
                      : 'bg-amber-500/15 text-amber-600'
                  }`}
                >
                  {passedTestsCount}/{integrityResults.length} OK
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className={`rounded-xl p-3 ${theme.bgSubtle}`}>
                  <p className={theme.textMuted}>Lançamentos Auditados</p>
                  <p className={`mt-1 text-lg font-bold tabular-nums ${theme.textPrimary}`}>
                    {(db.transactions || []).length}
                  </p>
                </div>
                <div className={`rounded-xl p-3 ${theme.bgSubtle}`}>
                  <p className={theme.textMuted}>Uso de Armazenamento</p>
                  <p className={`mt-1 text-lg font-bold tabular-nums ${theme.textPrimary}`}>
                    {storageSizeKB} KB
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Lista detalhada dos 8 testes de integridade */}
          <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
            <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>
              Suite de Validação de Integridade Financeira
            </h3>
            <div className={`mt-3 divide-y text-xs ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {integrityResults.map((res) => (
                <div key={res.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className={`font-semibold ${theme.textPrimary}`}>{res.name}</p>
                    <p className={theme.textSecondary}>{res.detail}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      res.passed
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : 'bg-amber-500/15 text-amber-600'
                    }`}
                  >
                    {res.passed ? <Check className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                    {res.passed ? 'Aprovado' : 'Atenção'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABA 5: TRILHA DE AUDITORIA (ETAPA 10) */}
      {activeTab === 'audit' && (
        <div className={`rounded-2xl border p-5 ${theme.bgCard}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 dark:border-slate-800">
            <div>
              <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                Trilha de Auditoria do Sistema
              </h3>
              <p className={`text-xs ${theme.textSecondary}`}>
                Registro cronológico das últimas alterações financeiras e administrativas
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                className={`rounded-xl border px-3 py-1.5 text-xs outline-none ${theme.inputBg}`}
              >
                <option value="all">Módulo: Todos</option>
                {Array.from(new Set((db.auditLogs || []).map((l) => l.module))).map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>
              {(db.auditLogs || []).length > 0 && (
                <button
                  onClick={onClearAuditLogs}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium text-rose-500 ${theme.border} ${theme.bgHover}`}
                >
                  Limpar Log
                </button>
              )}
            </div>
          </div>

          <div className={`mt-3 divide-y text-xs ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
            {(db.auditLogs || [])
              .filter((l) => auditFilter === 'all' || l.module === auditFilter)
              .slice(0, 60)
              .map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                        {log.module}
                      </span>
                      <span className={`font-semibold ${theme.textPrimary}`}>{log.action}</span>
                    </div>
                    <p className={`mt-0.5 ${theme.textSecondary}`}>{log.details}</p>
                  </div>
                  <span className={`text-[11px] tabular-nums ${theme.textMuted}`}>
                    {formatDateBR(log.timestamp?.slice(0, 10))} {log.timestamp?.slice(11, 16)}
                  </span>
                </div>
              ))}
            {(db.auditLogs || []).length === 0 && (
              <p className={`py-8 text-center ${theme.textMuted}`}>
                Nenhum evento de auditoria registrado.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ABA 6: BANCO DE DADOS LOCAL & BACKUP */}
      {activeTab === 'database' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={`rounded-2xl border p-6 lg:col-span-7 ${theme.bgCard}`}>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                  Armazenamento Local & Integridade
                </h3>
                <p className={`text-xs ${theme.textSecondary}`}>
                  Esquema v{db.meta.version} • {storageSizeKB} KB em uso • Último backup:{' '}
                  {db.meta.lastBackupAt ? formatDateBR(db.meta.lastBackupAt.slice(0, 10)) : 'Nunca exportado'}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Contas', value: db.accounts.length },
                { label: 'Cartões', value: db.cards.length },
                { label: 'Categorias', value: db.categories.length },
                { label: 'Participantes', value: db.participants.length },
              ].map((stat) => (
                <div key={stat.label} className={`rounded-xl p-3 ${theme.bgSubtle}`}>
                  <p className={`text-[11px] ${theme.textSecondary}`}>{stat.label}</p>
                  <p className={`mt-1 text-lg font-semibold tabular-nums ${theme.textPrimary}`}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div
              className={`mt-5 rounded-xl border p-4 text-xs leading-relaxed ${theme.border} ${theme.bgSubtle} ${theme.textSecondary}`}
            >
              <strong className={theme.textPrimary}>Nota de Arquitetura:</strong> No ambiente
              Gemini Canvas, seus dados ficam persistidos localmente no navegador (
              <code>localStorage</code>) através de uma camada de repositório desacoplada. Isso
              permite testar e salvar alterações sem perder nada ao recarregar, mas{' '}
              <strong>não substitui um banco de dados em nuvem com autenticação</strong>. Use a
              exportação JSON regularmente para manter cópias de segurança.
            </div>
          </div>

          <div className={`space-y-4 rounded-2xl border p-6 lg:col-span-5 ${theme.bgCard}`}>
            <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
              Backup e Dados de Demonstração
            </h3>

            <div className="space-y-2.5">
              <button
                onClick={onExportBackup}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
              >
                <span className="flex items-center gap-2.5">
                  <Download className="h-4 w-4 text-indigo-500" />
                  Exportar Backup Completo (.json)
                </span>
                <ChevronRight className="h-4 w-4 opacity-50" />
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
              >
                <span className="flex items-center gap-2.5">
                  <Upload className="h-4 w-4 text-emerald-500" />
                  Importar Backup (.json)
                </span>
                <ChevronRight className="h-4 w-4 opacity-50" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />

              <hr className={`my-2 ${theme.border}`} />

              <button
                onClick={() => setConfirmCleanOpen(true)}
                className="flex w-full items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-left text-xs font-medium text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400"
              >
                <span className="flex items-center gap-2.5">
                  <Trash2 className="h-4 w-4" />
                  Remover Dados de Demonstração (Base Limpa)
                </span>
              </button>

              <button
                onClick={() => setConfirmDemoOpen(true)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-medium transition ${theme.border} ${theme.bgHover} ${theme.textSecondary}`}
              >
                <span className="flex items-center gap-2.5">
                  <RotateCcw className="h-4 w-4" />
                  Restaurar Dados de Demonstração
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CATEGORIA */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Editar Categoria' : 'Nova Categoria'}
        theme={theme}
      >
        <form onSubmit={handleSubmitCategory} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Nome da Categoria *
              </label>
              <input
                type="text"
                placeholder="Ex: Educação"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              {catError && <p className="mt-1 text-xs text-rose-500">{catError}</p>}
            </div>

            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>Tipo</label>
              <select
                value={catForm.type}
                onChange={(e) => setCatForm({ ...catForm, type: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              >
                <option value="expense">Despesa</option>
                <option value="income">Receita</option>
              </select>
            </div>
          </div>

          {catForm.type === 'expense' && (
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={catForm.essentialDefault}
                onChange={(e) => setCatForm({ ...catForm, essentialDefault: e.target.checked })}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              <span className={theme.textPrimary}>Classificar como despesa essencial por padrão</span>
            </label>
          )}

          <div>
            <label className={`mb-1.5 block text-xs font-medium ${theme.textPrimary}`}>
              Cor de Identificação
            </label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  type="button"
                  key={hex}
                  onClick={() => setCatForm({ ...catForm, color: hex })}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    catForm.color === hex ? 'scale-110 border-slate-900 dark:border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Selecionar cor ${hex}`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className={`mb-1.5 block text-xs font-medium ${theme.textPrimary}`}>
              Subcategorias
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Adicionar subcategoria..."
                value={catForm.newSubName}
                onChange={(e) => setCatForm({ ...catForm, newSubName: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubcategory();
                  }
                }}
                className={`flex-1 rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              <button
                type="button"
                onClick={handleAddSubcategory}
                className={`rounded-xl border px-3 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
              >
                Adicionar
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {catForm.subcategories.map((sub) => (
                <span
                  key={sub.id}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs ${theme.bgSubtle} ${theme.textPrimary}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const currentIdx = COLOR_SWATCHES.indexOf(sub.color || catForm.color);
                      const nextHex = COLOR_SWATCHES[(currentIdx + 1) % COLOR_SWATCHES.length];
                      setCatForm((prev) => ({
                        ...prev,
                        subcategories: prev.subcategories.map((s) =>
                          s.id === sub.id ? { ...s, color: nextHex } : s
                        ),
                      }));
                    }}
                    className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                    style={{ backgroundColor: sub.color || catForm.color }}
                    title="Clique para alternar a cor da subcategoria"
                  />
                  {sub.name}
                  <button
                    type="button"
                    onClick={() =>
                      setCatForm((prev) => ({
                        ...prev,
                        subcategories: prev.subcategories.filter((s) => s.id !== sub.id),
                      }))
                    }
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
            >
              Salvar Categoria
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL CARTÃO */}
      <Modal
        isOpen={cardModalOpen}
        onClose={() => setCardModalOpen(false)}
        title={editingCard ? 'Editar Cartão de Crédito' : 'Novo Cartão de Crédito'}
        theme={theme}
      >
        <form onSubmit={handleSubmitCard} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Banco Emissor *
              </label>
              <input
                type="text"
                placeholder="Ex: Nubank, Itaú..."
                value={cardForm.bank}
                onChange={(e) => setCardForm({ ...cardForm, bank: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              {cardErrors.bank && <p className="mt-1 text-xs text-rose-500">{cardErrors.bank}</p>}
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Nome do Cartão *
              </label>
              <input
                type="text"
                placeholder="Ex: Ultravioleta Black"
                value={cardForm.name}
                onChange={(e) => setCardForm({ ...cardForm, name: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              {cardErrors.name && <p className="mt-1 text-xs text-rose-500">{cardErrors.name}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Limite Total (R$) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={cardForm.limitStr}
                onChange={(e) => setCardForm({ ...cardForm, limitStr: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm tabular-nums outline-none ${theme.inputBg}`}
              />
              {cardErrors.limitStr && (
                <p className="mt-1 text-xs text-rose-500">{cardErrors.limitStr}</p>
              )}
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Dia Fechamento *
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={cardForm.closingDay}
                onChange={(e) => setCardForm({ ...cardForm, closingDay: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              {cardErrors.closingDay && (
                <p className="mt-1 text-xs text-rose-500">{cardErrors.closingDay}</p>
              )}
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Dia Vencimento *
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={cardForm.dueDay}
                onChange={(e) => setCardForm({ ...cardForm, dueDay: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              {cardErrors.dueDay && (
                <p className="mt-1 text-xs text-rose-500">{cardErrors.dueDay}</p>
              )}
            </div>
          </div>

          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
              Conta de Pagamento da Fatura
            </label>
            <select
              value={cardForm.paymentAccountId}
              onChange={(e) => setCardForm({ ...cardForm, paymentAccountId: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
            >
              <option value="">Selecionar depois...</option>
              {db.accounts
                .filter((a) => a.status === 'active')
                .map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.institution} • {acc.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCardModalOpen(false)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
            >
              Salvar Cartão
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL PARTICIPANTE */}
      <Modal
        isOpen={prtModalOpen}
        onClose={() => setPrtModalOpen(false)}
        title={editingPrt ? 'Editar Participante' : 'Novo Participante'}
        theme={theme}
      >
        <form onSubmit={handleSubmitPrt} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Nome *
              </label>
              <input
                type="text"
                placeholder="Ex: Ana Silva"
                value={prtForm.name}
                onChange={(e) => setPrtForm({ ...prtForm, name: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              {prtErrors.name && <p className="mt-1 text-xs text-rose-500">{prtErrors.name}</p>}
            </div>

            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Relacionamento
              </label>
              <select
                value={prtForm.role}
                disabled={Boolean(editingPrt?.isOwner)}
                onChange={(e) => setPrtForm({ ...prtForm, role: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none disabled:opacity-60 ${theme.inputBg}`}
              >
                {PARTICIPANT_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                E-mail (opcional)
              </label>
              <input
                type="email"
                placeholder="pessoa@exemplo.com"
                value={prtForm.email}
                onChange={(e) => setPrtForm({ ...prtForm, email: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
            </div>

            <div>
              <label className={`mb-1 block text-xs font-medium ${theme.textPrimary}`}>
                Rateio Padrão (%) *
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={prtForm.defaultSharePct}
                onChange={(e) => setPrtForm({ ...prtForm, defaultSharePct: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${theme.inputBg}`}
              />
              {prtErrors.defaultSharePct && (
                <p className="mt-1 text-xs text-rose-500">{prtErrors.defaultSharePct}</p>
              )}
            </div>
          </div>

          <div>
            <label className={`mb-1.5 block text-xs font-medium ${theme.textPrimary}`}>Cor</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  type="button"
                  key={hex}
                  onClick={() => setPrtForm({ ...prtForm, color: hex })}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    prtForm.color === hex ? 'scale-110 border-slate-900 dark:border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPrtModalOpen(false)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium ${theme.border} ${theme.bgHover} ${theme.textPrimary}`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
            >
              Salvar Participante
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirmações Seguras */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteCat)}
        onClose={() => setConfirmDeleteCat(null)}
        onConfirm={() => confirmDeleteCat && onDeleteCategory(confirmDeleteCat.id)}
        title="Excluir Categoria"
        message={`Deseja excluir a categoria "${confirmDeleteCat?.name}" e suas subcategorias?`}
        confirmLabel="Excluir"
        theme={theme}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteCard)}
        onClose={() => setConfirmDeleteCard(null)}
        onConfirm={() => confirmDeleteCard && onDeleteCard(confirmDeleteCard.id)}
        title="Excluir Cartão"
        message={`Deseja excluir o cartão "${confirmDeleteCard?.name}"?`}
        confirmLabel="Excluir"
        theme={theme}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmDeletePrt)}
        onClose={() => setConfirmDeletePrt(null)}
        onConfirm={() => confirmDeletePrt && onDeleteParticipant(confirmDeletePrt.id)}
        title="Excluir Participante"
        message={`Deseja remover "${confirmDeletePrt?.name}" da lista de participantes?`}
        confirmLabel="Remover"
        theme={theme}
      />

      <ConfirmDialog
        isOpen={confirmCleanOpen}
        onClose={() => setConfirmCleanOpen(false)}
        onConfirm={onResetClean}
        title="Remover Dados de Demonstração"
        message="Esta ação limpará todas as contas, cartões e movimentações fictícias, mantendo apenas o seu perfil titular e as categorias padrão para você começar sua base real do zero."
        confirmLabel="Iniciar Base Limpa"
        theme={theme}
      />

      <ConfirmDialog
        isOpen={confirmDemoOpen}
        onClose={() => setConfirmDemoOpen(false)}
        onConfirm={onRestoreDemo}
        title="Restaurar Dados de Demonstração"
        message="Isso substituirá a base atual pelos dados fictícios de demonstração do Vértice Finanças. Deseja continuar?"
        confirmLabel="Restaurar Demo"
        tone="warning"
        theme={theme}
      />
    </div>
  );
};

// ============================================================================
// 11. COMPONENTE PRINCIPAL (ORQUESTRAÇÃO DE ESTADO, PERSISTÊNCIA E LAYOUT)
// ============================================================================

function VerticeApp() {
  // Base de dados persistida no navegador
  const [db, setDb] = useState(() => DatabaseRepository.load());

  // Estados de navegação e interface
  const [activeModule, setActiveModule] = useState('dashboard');
  const [settingsTab, setSettingsTab] = useState('categories');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  // Filtros do Dashboard
  const [selectedPeriod, setSelectedPeriod] = useState('2026-12');
  const [scopeFilter, setScopeFilter] = useState('all');

  // Modais e notificações
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [toast, setToast] = useState(null);

  // Salva automaticamente sempre que a base muda
  useEffect(() => {
    DatabaseRepository.save(db);
  }, [db]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(window.__verticeToastTimer);
    window.__verticeToastTimer = window.setTimeout(() => setToast(null), 3500);
  };

  /**
   * Registra um evento na trilha de auditoria (mantém os 150 eventos mais recentes).
   */
  const appendAudit = (prevDb, module, action, details) => [
    {
      id: generateId('aud'),
      timestamp: new Date().toISOString(),
      module,
      action,
      details,
    },
    ...(prevDb.auditLogs || []).slice(0, 149),
  ];

  const theme = useMemo(() => getTheme(isDark), [isDark]);

  const dashboardPeriods = useMemo(() => {
    const map = new Map();
    DEMO_PERIODS.forEach((p) => map.set(p.key, p));
    (db.transactions || []).forEach((tx) => {
      if (tx.period && !map.has(tx.period)) {
        map.set(tx.period, {
          key: tx.period,
          label: formatMonthYearBR(tx.period),
          short: formatMonthYearBR(tx.period),
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.key.localeCompare(a.key));
  }, [db.transactions]);

  const activeModuleInfo = useMemo(() => {
    for (const group of NAVIGATION_GROUPS) {
      const found = group.items.find((item) => item.id === activeModule);
      if (found) return found;
    }
    return NAVIGATION_GROUPS[0].items[0];
  }, [activeModule]);

  // --- Operações de Escrita no Banco de Dados (Etapa 2) ---

  const handleSaveAccount = (accountData) => {
    setDb((prev) => {
      const exists = prev.accounts.some((a) => a.id === accountData.id);
      return {
        ...prev,
        accounts: exists
          ? prev.accounts.map((a) => (a.id === accountData.id ? accountData : a))
          : [...prev.accounts, accountData],
      };
    });
    showToast(`Conta "${accountData.name}" salva com sucesso.`);
  };

  const handleToggleAccountStatus = (accountId) => {
    setDb((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === accountId ? { ...a, status: a.status === 'active' ? 'archived' : 'active' } : a
      ),
    }));
    showToast('Status da conta atualizado.');
  };

  const handleDeleteAccount = (accountId) => {
    const hasTx = db.transactions.some((t) => t.accountId === accountId);
    const hasCards = db.cards.some((c) => c.paymentAccountId === accountId);
    if (hasTx || hasCards) {
      showToast(
        'Não é possível excluir conta com movimentações ou cartões vinculados. Use a opção Arquivar.',
        'error'
      );
      return;
    }
    setDb((prev) => ({
      ...prev,
      accounts: prev.accounts.filter((a) => a.id !== accountId),
    }));
    showToast('Conta excluída com sucesso.');
  };

  const handleSaveCategory = (catData) => {
    setDb((prev) => {
      const exists = prev.categories.some((c) => c.id === catData.id);
      return {
        ...prev,
        categories: exists
          ? prev.categories.map((c) => (c.id === catData.id ? catData : c))
          : [...prev.categories, catData],
      };
    });
    showToast(`Categoria "${catData.name}" salva.`);
  };

  const handleDeleteCategory = (catId) => {
    const inUse = db.transactions.some((t) => t.categoryId === catId);
    if (inUse) {
      showToast('Categoria vinculada a movimentações existentes não pode ser excluída.', 'error');
      return;
    }
    setDb((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== catId),
    }));
    showToast('Categoria excluída.');
  };

  const handleSaveCard = (cardData) => {
    setDb((prev) => {
      const exists = prev.cards.some((c) => c.id === cardData.id);
      return {
        ...prev,
        cards: exists
          ? prev.cards.map((c) => (c.id === cardData.id ? cardData : c))
          : [...prev.cards, cardData],
      };
    });
    showToast(`Cartão "${cardData.name}" salvo.`);
  };

  const handleDeleteCard = (cardId) => {
    const inUse = db.transactions.some((t) => t.cardId === cardId);
    if (inUse) {
      showToast('Cartão vinculado a compras existentes não pode ser excluído.', 'error');
      return;
    }
    setDb((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== cardId),
    }));
    showToast('Cartão removido.');
  };

  const handleSaveParticipant = (prtData) => {
    setDb((prev) => {
      const exists = prev.participants.some((p) => p.id === prtData.id);
      return {
        ...prev,
        participants: exists
          ? prev.participants.map((p) => (p.id === prtData.id ? prtData : p))
          : [...prev.participants, prtData],
      };
    });
    showToast(`Participante "${prtData.name}" salvo.`);
  };

  const handleDeleteParticipant = (prtId) => {
    setDb((prev) => ({
      ...prev,
      participants: prev.participants.filter((p) => p.id !== prtId || p.isOwner),
    }));
    showToast('Participante removido.');
  };

  // --- Operações de Lançamentos (Etapa 3) ---

  const handleOpenNewTx = () => {
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const handleEditTx = (tx) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const handleSaveTransaction = (txData) => {
    // Se for um NOVO lançamento de compra parcelada no cartão, gera plano + todas as parcelas
    const isNewCardInstallment =
      !editingTx &&
      txData.type === 'expense' &&
      txData.cardId &&
      txData.installmentType === 'installment' &&
      txData.installmentsCount > 1;

    if (isNewCardInstallment) {
      const sharePct =
        txData.scope === 'shared' && txData.totalCents > 0
          ? Math.round((txData.userShareCents / txData.totalCents) * 100)
          : 100;
      handleCreateInstallmentPlan({
        description: txData.description,
        totalCents: txData.totalCents,
        purchaseDate: txData.date,
        cardId: txData.cardId,
        categoryId: txData.categoryId,
        categoryName: txData.categoryName,
        subcategoryId: txData.subcategoryId,
        subcategoryName: txData.subcategoryName,
        installmentsCount: txData.installmentsCount,
        scope: txData.scope,
        userSharePct: sharePct,
        essential: txData.essential,
        notes: txData.notes,
        attachments: txData.attachments,
      });
      return;
    }

    setDb((prev) => {
      const exists = prev.transactions.some((t) => t.id === txData.id);
      return {
        ...prev,
        transactions: exists
          ? prev.transactions.map((t) => (t.id === txData.id ? txData : t))
          : [txData, ...prev.transactions],
        auditLogs: appendAudit(
          prev,
          'Lançamentos',
          exists ? 'Edição' : 'Inclusão',
          `${txData.description} (${formatBRL(txData.totalCents)})`
        ),
      };
    });
    showToast(
      editingTx
        ? `Lançamento "${txData.description}" atualizado.`
        : `Lançamento "${txData.description}" registrado.`
    );
  };

  // --- Operações de Cartões e Parcelamentos (Etapa 4) ---

  const handleCreateInstallmentPlan = (planInput) => {
    const card = db.cards.find((c) => c.id === planInput.cardId);
    if (!card) {
      showToast('Selecione um cartão válido para gerar o parcelamento.', 'error');
      return;
    }

    const planId = generateId('inst');
    const firstCycle = computeCardInvoiceCycle(planInput.purchaseDate, card.closingDay, card.dueDay);
    const totalParts = splitCentsIntoInstallments(planInput.totalCents, planInput.installmentsCount);
    const currentMonth = getTodayISO().slice(0, 7);

    const newPlan = {
      id: planId,
      description: planInput.description,
      totalCents: planInput.totalCents,
      purchaseDate: planInput.purchaseDate,
      cardId: card.id,
      categoryId: planInput.categoryId || null,
      categoryName: planInput.categoryName || 'Compras',
      subcategoryId: planInput.subcategoryId || null,
      subcategoryName: planInput.subcategoryName || null,
      installmentsCount: planInput.installmentsCount,
      firstInvoiceMonth: firstCycle.invoiceMonth,
      scope: planInput.scope || 'individual',
      userSharePct: planInput.userSharePct ?? 100,
      essential: Boolean(planInput.essential),
      notes: planInput.notes || '',
    };

    const generatedTransactions = totalParts.map((partCents, idx) => {
      const number = idx + 1;
      const invoiceMonth = addMonthsToYYYYMM(firstCycle.invoiceMonth, idx);
      const userShareCents =
        newPlan.scope === 'shared'
          ? Math.round((partCents * newPlan.userSharePct) / 100)
          : partCents;

      return {
        id: generateId('tx'),
        period: invoiceMonth,
        invoiceMonth,
        date: planInput.purchaseDate,
        dueDate: buildClampedISODate(invoiceMonth, card.dueDay),
        settlementDate: null,
        description: `${planInput.description} (Parcela ${number}/${planInput.installmentsCount})`,
        type: 'expense',
        categoryId: newPlan.categoryId,
        categoryName: newPlan.categoryName,
        subcategoryId: newPlan.subcategoryId,
        subcategoryName: newPlan.subcategoryName,
        accountId: null,
        toAccountId: null,
        cardId: card.id,
        accountOrCard: card.name,
        paymentMethod: 'credit_card',
        scope: newPlan.scope,
        essential: newPlan.essential,
        totalCents: partCents,
        userShareCents,
        installmentType: 'installment',
        installmentsCount: planInput.installmentsCount,
        installmentNumber: number,
        installmentPlanId: planId,
        status: invoiceMonth <= currentMonth ? 'liquidado' : 'agendado',
        origin: 'manual',
        notes: newPlan.notes,
        attachments: idx === 0 && Array.isArray(planInput.attachments) ? planInput.attachments : [],
      };
    });

    setDb((prev) => ({
      ...prev,
      installmentPlans: [newPlan, ...(prev.installmentPlans || [])],
      transactions: [...generatedTransactions, ...prev.transactions],
    }));

    showToast(
      `Parcelamento "${planInput.description}" (${planInput.installmentsCount}x) gerado nas faturas do ${card.name}.`
    );
  };

  const handleDeleteInstallmentPlan = (planId) => {
    setDb((prev) => ({
      ...prev,
      installmentPlans: (prev.installmentPlans || []).filter((p) => p.id !== planId),
      transactions: prev.transactions.filter((t) => t.installmentPlanId !== planId),
    }));
    showToast('Parcelamento e parcelas vinculadas excluídos.');
  };

  const handlePayCardInvoice = ({ card, invoiceMonth, accountId, amountCents, date }) => {
    const account = db.accounts.find((a) => a.id === accountId);
    const paymentTx = {
      id: generateId('tx'),
      date,
      period: date.slice(0, 7),
      invoiceMonth,
      dueDate: date,
      settlementDate: date,
      description: `Pagamento Fatura ${card.name} (${formatMonthYearBR(invoiceMonth)})`,
      type: 'invoice_payment',
      categoryId: null,
      categoryName: 'Pag. Fatura',
      subcategoryId: null,
      subcategoryName: null,
      accountId,
      toAccountId: null,
      cardId: card.id,
      accountOrCard: account ? `${account.institution} • ${account.name}` : 'Conta',
      paymentMethod: 'auto_debit',
      scope: 'individual',
      essential: true,
      totalCents: amountCents,
      userShareCents: amountCents,
      status: 'liquidado',
      origin: 'manual',
      notes: `Quitação da fatura ${formatMonthYearBR(invoiceMonth)} do cartão ${card.name}.`,
      attachments: [],
    };

    setDb((prev) => ({
      ...prev,
      transactions: [paymentTx, ...prev.transactions],
    }));
    showToast(
      `Pagamento de ${formatBRL(amountCents)} registrado para a fatura ${formatMonthYearBR(
        invoiceMonth
      )}.`
    );
  };

  // --- Operações de Finanças Compartilhadas (Etapa 5) ---

  const handleCreateSharedExpense = (input) => {
    const newTx = {
      id: generateId('tx'),
      date: input.date,
      period: input.date.slice(0, 7),
      dueDate: input.date,
      settlementDate: input.cardId ? null : input.date,
      description: input.description,
      type: 'expense',
      categoryId: input.categoryId,
      categoryName: input.categoryName,
      subcategoryId: null,
      subcategoryName: null,
      totalCents: input.totalCents,
      userShareCents: input.userShareCents,
      paymentMethod: input.paymentMethod,
      installmentType: 'single',
      installmentsCount: 1,
      accountId: input.accountId,
      toAccountId: null,
      cardId: input.cardId,
      scope: 'shared',
      paidByParticipantId: input.paidByParticipantId,
      splitMode: input.splitMode,
      splits: input.splits,
      essential: input.essential,
      status: 'liquidado',
      origin: 'manual',
      notes: input.notes,
      attachments: [],
    };

    if (newTx.cardId) {
      const cardObj = db.cards.find((c) => c.id === newTx.cardId);
      if (cardObj) {
        const cycle = computeCardInvoiceCycle(newTx.date, cardObj.closingDay, cardObj.dueDay);
        newTx.invoiceMonth = cycle.invoiceMonth;
        newTx.dueDate = cycle.dueDate;
      }
    }

    newTx.accountOrCard =
      newTx.accountId || newTx.cardId
        ? resolveTransactionSourceLabel(newTx, db.accounts, db.cards)
        : `Pago por ${input.payerName}`;

    setDb((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
    showToast(`Despesa compartilhada "${input.description}" registrada.`);
  };

  const handleRegisterSettlement = ({
    fromParticipantId,
    toParticipantId,
    amountCents,
    date,
    accountId,
    notes,
  }) => {
    const owner = db.participants.find((p) => p.isOwner) || db.participants[0];
    const fromPrt = db.participants.find((p) => p.id === fromParticipantId);
    const toPrt = db.participants.find((p) => p.id === toParticipantId);
    const acc = db.accounts.find((a) => a.id === accountId);

    let linkedTx = null;
    if (accountId && owner && (fromParticipantId === owner.id || toParticipantId === owner.id)) {
      const isReceiving = toParticipantId === owner.id;
      linkedTx = {
        id: generateId('tx'),
        date,
        period: date.slice(0, 7),
        dueDate: date,
        settlementDate: date,
        description: isReceiving
          ? `Reembolso recebido de ${fromPrt?.name || 'Participante'}`
          : `Acerto compartilhado pago para ${toPrt?.name || 'Participante'}`,
        type: isReceiving ? 'refund' : 'settlement_out',
        categoryId: null,
        categoryName: isReceiving ? 'Reembolso' : 'Acerto Pago',
        subcategoryId: null,
        subcategoryName: null,
        totalCents: amountCents,
        userShareCents: amountCents,
        paymentMethod: 'pix',
        accountId,
        toAccountId: null,
        cardId: null,
        accountOrCard: acc ? `${acc.institution} • ${acc.name}` : 'Conta',
        scope: 'shared',
        essential: true,
        status: 'liquidado',
        origin: 'manual',
        notes: notes || 'Acerto de finanças compartilhadas (sem impacto econômico).',
        attachments: [],
      };
    }

    const newSettlement = {
      id: generateId('stl'),
      date,
      period: date.slice(0, 7),
      fromParticipantId,
      toParticipantId,
      amountCents,
      accountId: accountId || null,
      linkedTxId: linkedTx ? linkedTx.id : null,
      notes: notes || '',
    };

    setDb((prev) => ({
      ...prev,
      sharedSettlements: [newSettlement, ...(prev.sharedSettlements || [])],
      transactions: linkedTx ? [linkedTx, ...prev.transactions] : prev.transactions,
    }));

    showToast(`Reembolso de ${formatBRL(amountCents)} registrado com sucesso.`);
  };

  const handleDeleteSettlement = (settlementId) => {
    setDb((prev) => {
      const target = (prev.sharedSettlements || []).find((s) => s.id === settlementId);
      return {
        ...prev,
        sharedSettlements: (prev.sharedSettlements || []).filter((s) => s.id !== settlementId),
        transactions: target?.linkedTxId
          ? prev.transactions.filter((t) => t.id !== target.linkedTxId)
          : prev.transactions,
      };
    });
    showToast('Acerto excluído e saldos recalculados.');
  };

  // --- Operações de Recorrências e Orçamento (Etapa 6) ---

  const handleSaveRecurrence = (recData) => {
    setDb((prev) => {
      const list = prev.recurrences || [];
      const exists = list.some((r) => r.id === recData.id);
      return {
        ...prev,
        recurrences: exists
          ? list.map((r) => (r.id === recData.id ? recData : r))
          : [recData, ...list],
      };
    });
    showToast(`Recorrência "${recData.description}" salva.`);
  };

  const handleToggleRecurrence = (recId) => {
    setDb((prev) => ({
      ...prev,
      recurrences: (prev.recurrences || []).map((r) =>
        r.id === recId ? { ...r, active: !r.active } : r
      ),
    }));
    showToast('Status da recorrência atualizado.');
  };

  const handleDeleteRecurrence = (recId) => {
    setDb((prev) => ({
      ...prev,
      recurrences: (prev.recurrences || []).filter((r) => r.id !== recId),
    }));
    showToast('Recorrência excluída.');
  };

  const handleGenerateRecurrenceTx = (rec, targetDateISO) => {
    const period = targetDateISO.slice(0, 7);
    const duplicate = db.transactions.some(
      (tx) => tx.recurrenceId === rec.id && tx.period === period
    );
    if (duplicate) {
      showToast('Este lançamento recorrente já foi gerado para esta competência.', 'error');
      return;
    }

    const cat = db.categories.find((c) => c.id === rec.categoryId);
    const userShareCents =
      rec.scope === 'shared'
        ? Math.round((rec.amountCents * (rec.userSharePct ?? 50)) / 100)
        : rec.amountCents;

    const newTx = {
      id: generateId('tx'),
      recurrenceId: rec.id,
      date: targetDateISO,
      period,
      dueDate: targetDateISO,
      settlementDate: targetDateISO <= getTodayISO() ? targetDateISO : null,
      description: rec.description,
      type: rec.type,
      categoryId: rec.categoryId || null,
      categoryName: cat?.name || 'Geral',
      subcategoryId: rec.subcategoryId || null,
      subcategoryName: null,
      totalCents: rec.amountCents,
      userShareCents,
      paymentMethod: rec.paymentMethod || 'pix',
      installmentType: 'single',
      installmentsCount: 1,
      accountId: rec.accountId || null,
      toAccountId: null,
      cardId: rec.cardId || null,
      scope: rec.scope || 'individual',
      essential: Boolean(rec.essential),
      status: targetDateISO <= getTodayISO() ? 'liquidado' : 'agendado',
      origin: 'manual',
      notes: rec.notes || 'Gerado automaticamente a partir de recorrência.',
      attachments: [],
    };

    if (newTx.cardId) {
      const cardObj = db.cards.find((c) => c.id === newTx.cardId);
      if (cardObj) {
        const cycle = computeCardInvoiceCycle(newTx.date, cardObj.closingDay, cardObj.dueDay);
        newTx.invoiceMonth = cycle.invoiceMonth;
        newTx.dueDate = cycle.dueDate;
      }
    }
    newTx.accountOrCard = resolveTransactionSourceLabel(newTx, db.accounts, db.cards);

    setDb((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
    showToast(`Lançamento "${rec.description}" gerado para ${formatDateBR(targetDateISO)}.`);
  };

  const handleSaveBudget = (budgetData) => {
    setDb((prev) => {
      const list = prev.budgets || [];
      const exists = list.some((b) => b.id === budgetData.id);
      return {
        ...prev,
        budgets: exists
          ? list.map((b) => (b.id === budgetData.id ? budgetData : b))
          : [...list, budgetData],
      };
    });
    showToast('Limite orçamentário salvo.');
  };

  const handleDeleteBudget = (budgetId) => {
    setDb((prev) => ({
      ...prev,
      budgets: (prev.budgets || []).filter((b) => b.id !== budgetId),
    }));
    showToast('Limite orçamentário removido.');
  };

  const handleCopyPreviousMonthBudgets = (targetPeriod) => {
    const prevPeriod = addMonthsToYYYYMM(targetPeriod, -1);
    const prevBudgets = (db.budgets || []).filter((b) => b.period === prevPeriod);
    if (prevBudgets.length === 0) {
      showToast(`Nenhum orçamento encontrado em ${formatMonthYearBR(prevPeriod)}.`, 'error');
      return;
    }

    const existingKeys = new Set(
      (db.budgets || [])
        .filter((b) => b.period === targetPeriod)
        .map((b) => `${b.categoryId}|${b.subcategoryId || ''}`)
    );

    const toAdd = prevBudgets
      .filter((b) => !existingKeys.has(`${b.categoryId}|${b.subcategoryId || ''}`))
      .map((b) => ({
        ...b,
        id: generateId('bdg'),
        period: targetPeriod,
      }));

    if (toAdd.length === 0) {
      showToast('Todas as categorias do mês anterior já possuem orçamento nesta competência.');
      return;
    }

    setDb((prev) => ({
      ...prev,
      budgets: [...(prev.budgets || []), ...toAdd],
    }));
    showToast(`${toAdd.length} limite(s) copiado(s) de ${formatMonthYearBR(prevPeriod)}.`);
  };

  // --- Operações de Investimentos, Patrimônio e Metas (Etapa 7) ---

  const handleSaveInvestment = (invData) => {
    setDb((prev) => {
      const list = prev.investments || [];
      const exists = list.some((i) => i.id === invData.id);
      const nextList = exists
        ? list.map((i) => (i.id === invData.id ? invData : i))
        : [invData, ...list];
      return {
        ...prev,
        investments: nextList,
        investmentsTotalCents: nextList.reduce((s, i) => s + (Number(i.currentValueCents) || 0), 0),
      };
    });
    showToast(`Ativo "${invData.asset}" salvo na carteira.`);
  };

  const handleDeleteInvestment = (invId) => {
    setDb((prev) => {
      const nextList = (prev.investments || []).filter((i) => i.id !== invId);
      return {
        ...prev,
        investments: nextList,
        investmentsTotalCents: nextList.reduce((s, i) => s + (Number(i.currentValueCents) || 0), 0),
      };
    });
    showToast('Ativo removido da carteira.');
  };

  const handleQuickUpdateInvestment = (invId, mode, amountCents, dateISO) => {
    setDb((prev) => {
      const nextList = (prev.investments || []).map((inv) => {
        if (inv.id !== invId) return inv;
        if (mode === 'balance') {
          return { ...inv, currentValueCents: amountCents, lastUpdated: dateISO };
        }
        if (mode === 'aporte') {
          return {
            ...inv,
            appliedCents: (inv.appliedCents || 0) + amountCents,
            currentValueCents: (inv.currentValueCents || 0) + amountCents,
            lastUpdated: dateISO,
          };
        }
        // resgate proporcional
        const ratio =
          inv.currentValueCents > 0 ? Math.min(1, amountCents / inv.currentValueCents) : 0;
        const appliedReduction = Math.round((inv.appliedCents || 0) * ratio);
        return {
          ...inv,
          appliedCents: Math.max(0, (inv.appliedCents || 0) - appliedReduction),
          currentValueCents: Math.max(0, (inv.currentValueCents || 0) - amountCents),
          lastUpdated: dateISO,
        };
      });
      return {
        ...prev,
        investments: nextList,
        investmentsTotalCents: nextList.reduce((s, i) => s + (Number(i.currentValueCents) || 0), 0),
      };
    });
    showToast('Posição do investimento atualizada.');
  };

  const handleSaveOtherAsset = (assetData) => {
    setDb((prev) => {
      const list = prev.otherAssets || [];
      const exists = list.some((a) => a.id === assetData.id);
      return {
        ...prev,
        otherAssets: exists
          ? list.map((a) => (a.id === assetData.id ? assetData : a))
          : [assetData, ...list],
      };
    });
    showToast(`Ativo "${assetData.name}" salvo no patrimônio.`);
  };

  const handleDeleteOtherAsset = (assetId) => {
    setDb((prev) => ({
      ...prev,
      otherAssets: (prev.otherAssets || []).filter((a) => a.id !== assetId),
    }));
    showToast('Ativo removido do patrimônio.');
  };

  const handleSaveOtherLiability = (liaData) => {
    setDb((prev) => {
      const list = prev.otherLiabilities || [];
      const exists = list.some((l) => l.id === liaData.id);
      return {
        ...prev,
        otherLiabilities: exists
          ? list.map((l) => (l.id === liaData.id ? liaData : l))
          : [liaData, ...list],
      };
    });
    showToast(`Obrigação "${liaData.name}" salva nos passivos.`);
  };

  const handleDeleteOtherLiability = (liaId) => {
    setDb((prev) => ({
      ...prev,
      otherLiabilities: (prev.otherLiabilities || []).filter((l) => l.id !== liaId),
    }));
    showToast('Obrigação removida dos passivos.');
  };

  const handleRecordNetWorthSnapshot = (nwSummary) => {
    const today = getTodayISO();
    const period = today.slice(0, 7);
    const snap = {
      id: `snp_${period.replace('-', '_')}`,
      period,
      date: today,
      assetsCents: nwSummary.totalAssetsCents,
      liabilitiesCents: nwSummary.totalLiabilitiesCents,
      netWorthCents: nwSummary.netWorthCents,
    };

    setDb((prev) => {
      const list = prev.netWorthSnapshots || [];
      const exists = list.some((s) => s.period === period);
      return {
        ...prev,
        netWorthSnapshots: exists
          ? list.map((s) => (s.period === period ? snap : s))
          : [...list, snap],
      };
    });
    showToast(`Snapshot patrimonial de ${formatMonthYearBR(period)} registrado.`);
  };

  const handleDeleteSnapshot = (snapId) => {
    setDb((prev) => ({
      ...prev,
      netWorthSnapshots: (prev.netWorthSnapshots || []).filter((s) => s.id !== snapId),
    }));
    showToast('Snapshot removido.');
  };

  const handleSaveGoal = (goalData) => {
    setDb((prev) => {
      const list = prev.goals || [];
      const exists = list.some((g) => g.id === goalData.id);
      return {
        ...prev,
        goals: exists
          ? list.map((g) => (g.id === goalData.id ? goalData : g))
          : [goalData, ...list],
      };
    });
    showToast(`Meta "${goalData.title}" salva.`);
  };

  const handleDeleteGoal = (goalId) => {
    setDb((prev) => ({
      ...prev,
      goals: (prev.goals || []).filter((g) => g.id !== goalId),
    }));
    showToast('Meta excluída.');
  };

  const handleContributeGoal = (goalId, amountCents) => {
    setDb((prev) => ({
      ...prev,
      goals: (prev.goals || []).map((g) => {
        if (g.id !== goalId) return g;
        const nextAcc = (g.accumulatedCents || 0) + amountCents;
        return {
          ...g,
          accumulatedCents: nextAcc,
          status: nextAcc >= g.targetCents ? 'completed' : g.status,
        };
      }),
    }));
    showToast(`Aporte de ${formatBRL(amountCents)} somado à meta.`);
  };

  // --- Operações de Importação de Extratos e Conciliação (Etapa 9) ---

  const handleCommitImportedTransactions = ({
    accountId,
    fileName,
    format,
    rows,
    totalParsed,
    duplicatesSkipped,
    statementBalanceInfo,
  }) => {
    const account = db.accounts.find((a) => a.id === accountId);
    const accLabel = account ? `${account.institution} • ${account.name}` : 'Conta';

    const newTxs = rows.map((r) => {
      const cat = db.categories.find((c) => c.id === r.categoryId);
      return {
        id: generateId('tx'),
        date: r.date,
        period: r.date.slice(0, 7),
        dueDate: r.date,
        settlementDate: r.date,
        description: r.description,
        type: r.type,
        categoryId: cat?.id || null,
        categoryName: cat?.name || (r.type === 'income' ? 'Receita' : 'Outros'),
        subcategoryId: null,
        subcategoryName: null,
        totalCents: r.amountCents,
        userShareCents: r.amountCents,
        paymentMethod: 'ted_doc',
        installmentType: 'single',
        installmentsCount: 1,
        accountId,
        toAccountId: null,
        cardId: null,
        accountOrCard: accLabel,
        scope: r.scope || 'individual',
        essential: Boolean(r.essential),
        status: 'liquidado',
        origin: 'import',
        externalId: r.externalId || null,
        reconciled: true,
        notes: `Importado de ${fileName}`,
        attachments: [],
      };
    });

    const importLog = {
      id: generateId('imp'),
      fileName,
      format,
      accountId,
      totalParsed,
      importedCount: newTxs.length,
      duplicatesSkipped,
      importedAt: new Date().toISOString(),
    };

    setDb((prev) => ({
      ...prev,
      transactions: [...newTxs, ...prev.transactions],
      imports: [importLog, ...(prev.imports || [])],
      reconciliations: statementBalanceInfo
        ? {
            ...(prev.reconciliations || {}),
            [accountId]: {
              bankBalanceCents: statementBalanceInfo.cents,
              referenceDate: statementBalanceInfo.date,
              updatedAt: new Date().toISOString(),
            },
          }
        : prev.reconciliations || {},
    }));

    showToast(`${newTxs.length} movimentação(ões) integrada(s) à conta ${accLabel}.`);
  };

  const handleSaveReconciliationBalance = (accountId, bankBalanceCents, referenceDate) => {
    setDb((prev) => ({
      ...prev,
      reconciliations: {
        ...(prev.reconciliations || {}),
        [accountId]: {
          bankBalanceCents,
          referenceDate,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
    showToast('Saldo bancário de referência atualizado.');
  };

  const handleToggleReconciledTx = (txId) => {
    setDb((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === txId ? { ...t, reconciled: !t.reconciled } : t
      ),
    }));
  };

  const handleBulkReconcileAccount = (accountId) => {
    setDb((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.accountId === accountId || (t.type === 'transfer' && t.toAccountId === accountId)
          ? { ...t, reconciled: true }
          : t
      ),
    }));
    showToast('Todas as movimentações da conta foram marcadas como conciliadas.');
  };

  const handleCreateReconciliationAdjustment = (account, diffCents, refDate) => {
    const date = refDate || getTodayISO();
    const adjTx = {
      id: generateId('tx'),
      date,
      period: date.slice(0, 7),
      dueDate: date,
      settlementDate: date,
      description: `Ajuste de Conciliação Bancária (${account.name})`,
      type: 'adjustment',
      categoryId: null,
      categoryName: 'Ajuste',
      subcategoryId: null,
      subcategoryName: null,
      totalCents: diffCents,
      userShareCents: diffCents,
      paymentMethod: 'ted_doc',
      accountId: account.id,
      toAccountId: null,
      cardId: null,
      accountOrCard: `${account.institution} • ${account.name}`,
      scope: 'individual',
      essential: true,
      status: 'liquidado',
      origin: 'manual',
      reconciled: true,
      notes: 'Ajuste patrimonial lançado para equalizar saldo registrado ao extrato bancário.',
      attachments: [],
    };

    setDb((prev) => ({
      ...prev,
      transactions: [adjTx, ...prev.transactions],
    }));
    showToast(`Ajuste de ${formatBRL(diffCents)} lançado. Conta conciliada!`);
  };

  const handleDuplicateTransaction = (tx) => {
    const today = getTodayISO();
    const copy = {
      ...tx,
      id: generateId('tx'),
      date: today,
      period: today.slice(0, 7),
      description: `${tx.description} (Cópia)`,
    };
    setDb((prev) => ({
      ...prev,
      transactions: [copy, ...prev.transactions],
    }));
    showToast(`Lançamento duplicado para ${formatDateBR(copy.date)}.`);
  };

  const handleDeleteTransaction = (txId) => {
    setDb((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== txId),
      auditLogs: appendAudit(prev, 'Lançamentos', 'Exclusão', `ID ${txId} removido da base.`),
    }));
    showToast('Lançamento excluído e saldos recalculados.');
  };

  // --- Automações e Auditoria (Etapa 10) ---

  const handleRunRecurrencesAutomation = () => {
    const currentMonth = getTodayISO().slice(0, 7);
    const monthStart = `${currentMonth}-01`;
    const monthEnd = buildClampedISODate(currentMonth, 31);

    let createdCount = 0;
    const generated = [];

    (db.recurrences || []).forEach((rec) => {
      if (!rec.active) return;
      const occs = generateRecurrenceOccurrences(rec, monthStart, monthEnd);
      if (occs.length === 0) return;

      const alreadyExists = (db.transactions || []).some(
        (tx) =>
          (tx.recurrenceId === rec.id && tx.period === currentMonth) ||
          (tx.period === currentMonth &&
            tx.type === rec.type &&
            tx.totalCents === rec.amountCents &&
            tx.description.toLowerCase().includes(rec.description.toLowerCase().slice(0, 12)))
      );
      if (alreadyExists) return;

      const targetDate = occs[0];
      const cat = db.categories.find((c) => c.id === rec.categoryId);
      const userShareCents =
        rec.scope === 'shared'
          ? Math.round((rec.amountCents * (rec.userSharePct ?? 50)) / 100)
          : rec.amountCents;

      const newTx = {
        id: generateId('tx'),
        recurrenceId: rec.id,
        date: targetDate,
        period: currentMonth,
        dueDate: targetDate,
        settlementDate: targetDate <= getTodayISO() ? targetDate : null,
        description: rec.description,
        type: rec.type,
        categoryId: rec.categoryId || null,
        categoryName: cat?.name || 'Geral',
        subcategoryId: rec.subcategoryId || null,
        subcategoryName: null,
        totalCents: rec.amountCents,
        userShareCents,
        paymentMethod: rec.paymentMethod || 'pix',
        installmentType: 'single',
        installmentsCount: 1,
        accountId: rec.accountId || null,
        toAccountId: null,
        cardId: rec.cardId || null,
        scope: rec.scope || 'individual',
        essential: Boolean(rec.essential),
        status: targetDate <= getTodayISO() ? 'liquidado' : 'agendado',
        origin: 'automation',
        notes: 'Gerado pela automação mensal de recorrências.',
        attachments: [],
      };
      newTx.accountOrCard = resolveTransactionSourceLabel(newTx, db.accounts, db.cards);
      generated.push(newTx);
      createdCount += 1;
    });

    if (createdCount === 0) {
      showToast(`Todas as recorrências ativas de ${formatMonthYearBR(currentMonth)} já estão lançadas.`);
      return;
    }

    setDb((prev) => ({
      ...prev,
      transactions: [...generated, ...prev.transactions],
      auditLogs: appendAudit(
        prev,
        'Automação',
        'Recorrências do Mês',
        `${createdCount} lançamento(s) gerado(s) para ${formatMonthYearBR(currentMonth)}.`
      ),
    }));
    showToast(`${createdCount} lançamento(s) recorrente(s) gerado(s) para ${formatMonthYearBR(currentMonth)}.`);
  };

  const handleClearAuditLogs = () => {
    setDb((prev) => ({ ...prev, auditLogs: [] }));
    showToast('Trilha de auditoria limpa.');
  };

  const handleExportTransactionsCsv = (list) => {
    try {
      const headers = [
        'ID',
        'Data',
        'Competencia',
        'Descricao',
        'Tipo',
        'Categoria',
        'Subcategoria',
        'Conta_Cartao',
        'Escopo',
        'Status',
        'Valor_Total_BRL',
        'Sua_Cota_BRL',
        'Observacoes',
      ];
      const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
      const rows = list.map((tx) =>
        [
          tx.id,
          formatDateBR(tx.date),
          tx.period,
          tx.description,
          TRANSACTION_TYPES.find((t) => t.value === tx.type)?.label || tx.type,
          tx.categoryName || '',
          tx.subcategoryName || '',
          resolveTransactionSourceLabel(tx, db.accounts, db.cards),
          tx.scope === 'shared' ? 'Compartilhado' : 'Individual',
          tx.status,
          (tx.totalCents / 100).toFixed(2).replace('.', ','),
          (tx.userShareCents / 100).toFixed(2).replace('.', ','),
          tx.notes || '',
        ]
          .map(escapeCsv)
          .join(';')
      );
      const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vertice-lancamentos-${getTodayISO()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`${list.length} lançamento(s) exportado(s) em CSV.`);
    } catch {
      showToast('Erro ao exportar CSV.', 'error');
    }
  };

  const handleResetClean = () => {
    setDb(createCleanDatabase());
    showToast('Dados de demonstração removidos. Base limpa pronta para uso.');
  };

  const handleRestoreDemo = () => {
    setDb(createDemoDatabase());
    showToast('Dados de demonstração restaurados.');
  };

  const handleExportBackup = () => {
    try {
      const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vertice-financas-backup-${getTodayISO()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDb((prev) => ({
        ...prev,
        meta: { ...prev.meta, lastBackupAt: new Date().toISOString() },
        auditLogs: appendAudit(prev, 'Backup', 'Exportação JSON', 'Backup completo exportado.'),
      }));
      showToast('Backup JSON exportado com sucesso.');
    } catch {
      showToast('Erro ao exportar backup.', 'error');
    }
  };

  const handleImportBackup = (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText);
      const err = DatabaseRepository.validateBackup(parsed);
      if (err) {
        showToast(err, 'error');
        return;
      }
      setDb(parsed);
      showToast('Backup restaurado com sucesso.');
    } catch {
      showToast('Não foi possível ler o arquivo JSON selecionado.', 'error');
    }
  };

  const handleSelectModule = (moduleId) => {
    setActiveModule(moduleId);
    setMobileMenuOpen(false);
  };

  const handleOpenSettingsTab = (tabId) => {
    setSettingsTab(tabId);
    setActiveModule('settings');
    setMobileMenuOpen(false);
  };

  // --- Renderização da Sidebar ---
  const renderSidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;

    return (
      <div className="flex h-full flex-col">
        <div className={`flex h-16 shrink-0 items-center justify-between border-b px-4 ${theme.border}`}>
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-indigo-600">
              <Building2 className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className={`truncate text-sm font-bold tracking-tight ${theme.textPrimary}`}>
                  Vértice
                </p>
                <p className={`truncate text-[11px] ${theme.textSecondary}`}>Gestão Patrimonial</p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              onClick={() => setMobileMenuOpen(false)}
              className={`rounded-lg p-1.5 ${theme.bgHover} ${theme.textSecondary}`}
              aria-label="Fechar menu"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className={`hidden rounded-lg p-1.5 transition lg:flex ${theme.bgHover} ${theme.textSecondary}`}
              title={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
              aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAVIGATION_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p
                  className={`mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider ${theme.textMuted}`}
                >
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelectModule(item.id)}
                      title={collapsed ? item.label : undefined}
                      className={`group flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-sm font-medium transition ${
                        isActive
                          ? isDark
                            ? 'bg-indigo-500/15 text-indigo-300'
                            : 'bg-slate-900 text-white'
                          : `${theme.textSecondary} ${theme.bgHover}`
                      } ${collapsed ? 'justify-center' : ''}`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive
                              ? isDark
                                ? 'text-indigo-400'
                                : 'text-white'
                              : theme.textSecondary
                          }`}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </div>

                      {!collapsed && !item.ready && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                            isActive
                              ? 'bg-white/15 text-white'
                              : isDark
                              ? 'bg-slate-800 text-slate-500'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          E{item.stage}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {!collapsed && (
          <div className={`border-t p-3 ${theme.border}`}>
            <div className={`rounded-xl p-3 text-xs ${theme.bgSubtle}`}>
              <p className={`truncate font-semibold ${theme.textPrimary}`}>
                {db.participants.length > 1
                  ? `${db.participants.length} Participantes`
                  : 'Perfil Individual'}
              </p>
              <p className={`mt-0.5 ${theme.textSecondary}`}>
                {db.meta.isDemo ? 'Demo' : 'Base Própria'} • BRL (R$)
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- Roteamento de Conteúdo Principal ---
  const renderMainContent = () => {
    switch (activeModule) {
      case 'home':
        return (
          <HomeView
            db={db}
            onNavigate={handleSelectModule}
            onOpenSettingsTab={handleOpenSettingsTab}
            onOpenNewTxModal={handleOpenNewTx}
            isDark={isDark}
            theme={theme}
          />
        );
      case 'dashboard':
        return (
          <DashboardView
            db={db}
            selectedPeriod={selectedPeriod}
            scopeFilter={scopeFilter}
            isDark={isDark}
            theme={theme}
          />
        );
      case 'transactions':
        return (
          <TransactionsView
            db={db}
            onOpenNew={handleOpenNewTx}
            onEditTx={handleEditTx}
            onDuplicateTx={handleDuplicateTransaction}
            onDeleteTx={handleDeleteTransaction}
            onExportCsv={handleExportTransactionsCsv}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'accounts':
        return (
          <AccountsView
            db={db}
            onSaveAccount={handleSaveAccount}
            onToggleStatus={handleToggleAccountStatus}
            onDeleteAccount={handleDeleteAccount}
            theme={theme}
          />
        );
      case 'cards':
        return (
          <CardsView
            db={db}
            onSaveCard={handleSaveCard}
            onDeleteCard={handleDeleteCard}
            onPayInvoice={handlePayCardInvoice}
            onOpenNewTx={handleOpenNewTx}
            onNavigateInstallments={() => handleSelectModule('installments')}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'installments':
        return (
          <InstallmentsView
            db={db}
            onCreateInstallmentPlan={handleCreateInstallmentPlan}
            onDeleteInstallmentPlan={handleDeleteInstallmentPlan}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'shared':
        return (
          <SharedFinancesView
            db={db}
            onCreateSharedExpense={handleCreateSharedExpense}
            onRegisterSettlement={handleRegisterSettlement}
            onDeleteSettlement={handleDeleteSettlement}
            onDeleteTx={handleDeleteTransaction}
            onOpenParticipantsSettings={() => handleOpenSettingsTab('participants')}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'recurrences':
        return (
          <RecurrencesView
            db={db}
            onSaveRecurrence={handleSaveRecurrence}
            onToggleRecurrence={handleToggleRecurrence}
            onDeleteRecurrence={handleDeleteRecurrence}
            onGenerateRecurrenceTx={handleGenerateRecurrenceTx}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'budget':
        return (
          <BudgetView
            db={db}
            onSaveBudget={handleSaveBudget}
            onDeleteBudget={handleDeleteBudget}
            onCopyPreviousMonth={handleCopyPreviousMonthBudgets}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'cashflow':
        return <CashFlowView db={db} theme={theme} isDark={isDark} />;
      case 'investments':
        return (
          <InvestmentsView
            db={db}
            onSaveInvestment={handleSaveInvestment}
            onDeleteInvestment={handleDeleteInvestment}
            onQuickUpdateBalance={handleQuickUpdateInvestment}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'networth':
        return (
          <NetWorthView
            db={db}
            onSaveOtherAsset={handleSaveOtherAsset}
            onDeleteOtherAsset={handleDeleteOtherAsset}
            onSaveOtherLiability={handleSaveOtherLiability}
            onDeleteOtherLiability={handleDeleteOtherLiability}
            onRecordSnapshot={handleRecordNetWorthSnapshot}
            onDeleteSnapshot={handleDeleteSnapshot}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'goals':
        return (
          <GoalsView
            db={db}
            onSaveGoal={handleSaveGoal}
            onDeleteGoal={handleDeleteGoal}
            onContributeGoal={handleContributeGoal}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'reports':
        return (
          <ReportsView
            db={db}
            onShowToast={showToast}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'simulators':
        return <SimulatorsView db={db} theme={theme} isDark={isDark} />;
      case 'import':
        return (
          <ImportStatementsView
            db={db}
            onCommitImport={handleCommitImportedTransactions}
            onNavigateReconciliation={() => handleSelectModule('reconciliation')}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'reconciliation':
        return (
          <ReconciliationView
            db={db}
            onSaveBankBalance={handleSaveReconciliationBalance}
            onToggleReconciledTx={handleToggleReconciledTx}
            onBulkReconcileAccount={handleBulkReconcileAccount}
            onCreateAdjustment={handleCreateReconciliationAdjustment}
            onNavigateImport={() => handleSelectModule('import')}
            theme={theme}
            isDark={isDark}
          />
        );
      case 'settings':
        return (
          <SettingsView
            db={db}
            initialTab={settingsTab}
            onSaveCategory={handleSaveCategory}
            onDeleteCategory={handleDeleteCategory}
            onSaveCard={handleSaveCard}
            onDeleteCard={handleDeleteCard}
            onSaveParticipant={handleSaveParticipant}
            onDeleteParticipant={handleDeleteParticipant}
            onResetClean={handleResetClean}
            onRestoreDemo={handleRestoreDemo}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onRunRecurrencesAutomation={handleRunRecurrencesAutomation}
            onRecordSnapshotAutomation={() => handleRecordNetWorthSnapshot(computeNetWorthSummary(db))}
            onClearAuditLogs={handleClearAuditLogs}
            theme={theme}
            isDark={isDark}
          />
        );
      default:
        return (
          <ModuleRoadmapPlaceholder
            moduleInfo={activeModuleInfo}
            theme={theme}
            onBackToDashboard={() => setActiveModule('dashboard')}
          />
        );
    }
  };

  return (
    <div className={`min-h-screen w-full transition-colors duration-200 ${theme.bgApp}`}>
      <div className="flex min-h-screen">
        {/* Sidebar Desktop */}
        <aside
          className={`sticky top-0 hidden h-screen shrink-0 border-r transition-all duration-200 lg:block ${
            sidebarCollapsed ? 'w-20' : 'w-64'
          } ${theme.bgSidebar}`}
        >
          {renderSidebarContent(false)}
        </aside>

        {/* Drawer Mobile */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className={`relative z-10 h-full w-72 max-w-[85vw] border-r ${theme.bgSidebar}`}>
              {renderSidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Área Principal */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${theme.bgHeader}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className={`rounded-xl p-2 lg:hidden ${theme.bgHover} ${theme.textPrimary}`}
                  aria-label="Abrir menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div>
                  <h1 className={`text-lg font-semibold tracking-tight ${theme.textPrimary}`}>
                    {activeModuleInfo.label}
                  </h1>
                  <p className={`hidden text-xs sm:block ${theme.textSecondary}`}>
                    Centro de controle financeiro pessoal e compartilhado
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                {activeModule === 'dashboard' && (
                  <>
                    <div className="relative flex items-center">
                      <Calendar
                        className={`pointer-events-none absolute left-3 h-3.5 w-3.5 ${theme.textSecondary}`}
                      />
                      <select
                        value={selectedPeriod}
                        onChange={(e) => setSelectedPeriod(e.target.value)}
                        aria-label="Selecionar período"
                        className={`rounded-xl border py-2 pl-8 pr-3 text-xs font-medium outline-none transition ${theme.inputBg}`}
                      >
                        {dashboardPeriods.slice(0, 12).map((p) => (
                          <option key={p.key} value={p.key}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="relative flex items-center">
                      <Filter
                        className={`pointer-events-none absolute left-3 h-3.5 w-3.5 ${theme.textSecondary}`}
                      />
                      <select
                        value={scopeFilter}
                        onChange={(e) => setScopeFilter(e.target.value)}
                        aria-label="Filtrar escopo"
                        className={`rounded-xl border py-2 pl-8 pr-3 text-xs font-medium outline-none transition ${theme.inputBg}`}
                      >
                        <option value="all">Visão: Consolidada</option>
                        <option value="individual">Apenas Individual</option>
                        <option value="shared">Apenas Compartilhado</option>
                      </select>
                    </div>
                  </>
                )}

                <button
                  onClick={() => setIsDark((prev) => !prev)}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${theme.border} ${theme.bgHover} ${theme.textSecondary}`}
                  title={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
                  aria-label="Alternar tema"
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>

                <button
                  onClick={handleOpenNewTx}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Novo Lançamento</span>
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{renderMainContent()}</main>
        </div>
      </div>

      <TransactionFormModal
        isOpen={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        editingTx={editingTx}
        db={db}
        onSave={handleSaveTransaction}
        onQuickSaveCategory={handleSaveCategory}
        onQuickSaveAccount={handleSaveAccount}
        theme={theme}
        isDark={isDark}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <VerticeApp />
    </AppErrorBoundary>
  );
}
