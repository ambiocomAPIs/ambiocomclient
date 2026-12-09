import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TablePagination, TextField, Tooltip, Typography
} from '@mui/material';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import TroubleshootOutlinedIcon from '@mui/icons-material/TroubleshootOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import OpenInFullRoundedIcon from '@mui/icons-material/OpenInFullRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import ModalInfoComparacion from './ModalInfoComparacion';

import { Doughnut, Pie, Line, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip as ChartTooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ChartTooltip, Legend);

const NAVY = '#23345c';

const TONES = {
  ok: '#98e4c0',
  fail: '#f7a29c',
  missing: '#b9c6d6',
  pending: '#f1ce86',
  soft: '#f5f8fc',
  outline: '#dbe4ef'
};

const GROUPS = [
  { key: 'Comercial', title: 'Control de ventas', description: 'Cantidad de referencia frente a lo despachado.', color: '#376b9d' },
  { key: 'Instrumentos', title: 'Control operacional', description: 'Concordancia de instrumentos y métodos.', color: '#715b98' },
  { key: 'Destino', title: 'Mermas y entregas', description: 'Cantidad reportada en destino frente al origen.', color: '#397e68' }
];

const PENDING_STATES = new Set(['EN PLANTA', 'EN CARGUE', 'APROBADO AMBIOCOM', 'EN TRANSITO', 'EN CLIENTE']);

const CATEGORIES = [
  { key: 'ok', label: 'Cumple' }, { key: 'fail', label: 'No cumple' },
  { key: 'missing', label: 'Sin datos' }, { key: 'pending', label: 'Pendiente recepción' }
];

const ARM_PAIRS = [
  {
    key: 'arm_fc',
    label: 'Flujómetro − volumen cliente',
    a: 'cliL',
    b: 'fluL',
    unit: 'L',
    group: 'Destino',
    clientField: 'cliL',
    sign: 1
  },
  {
    key: 'arm_fv',
    label: 'Volumen facturado − flujómetro',
    a: 'facL',
    b: 'fluL',
    unit: 'L',
    group: 'Comercial',
    sign: -1
  },
  {
    key: 'arm_mc',
    label: 'Báscula cliente − flujómetro másico',
    a: 'fluKg',
    b: 'cliKg',
    unit: 'kg',
    group: 'Destino',
    clientField: 'cliKg',
    sign: 1
  },
  {
    key: 'arm_fb',
    label: 'Báscula Ambiocom − flujómetro másico',
    a: 'fluKg',
    b: 'basKg',
    unit: 'kg',
    group: 'Instrumentos',
    sign: 1
  }
];

const totalOf = s => s.ok.length + s.fail.length + s.missing.length + s.pending.length;
const eligibleOf = s => totalOf(s) - s.pending.length;

const FIELD_LABELS = {
  facL: 'Programado / facturado', fluL: 'Flujómetro volumétrico',
  fluKg: 'Masa flujómetro', basKg: 'Masa báscula',
  graFluL: 'Gravimétrico flujómetro', graL: 'Gravimétrico báscula',
  cliL: 'Recibido cliente', cliKg: 'Masa recibida cliente'
};

const format = (n, d = 2) => n == null || !Number.isFinite(n)
  ? '—'
  : new Intl.NumberFormat('es-CO', { maximumFractionDigits: d }).format(n);
const signed = (n, d = 2) => n == null || !Number.isFinite(n)
  ? '—'
  : `${n > 0 ? '+' : ''}${format(n, d)}`;
const valid = n => typeof n === 'number' && Number.isFinite(n) && n > 0;

// Solo para trazabilidad: la regla de comparabilidad (n > 0) se conserva.
const measurementIssue = n => {
  if (n == null || n === '') return 'Medición ausente';
  if (typeof n !== 'number' || !Number.isFinite(n)) return 'Medición no numérica o no finita';
  if (n === 0) return 'Medición en cero';
  if (n < 0) return 'Medición negativa';
  return null;
};

function categoryTooltip(summary, key, group = null, base = null) {
  const category = CATEGORIES.find(c => c.key === key);

  if (!category) return '';

  const count = group ? group[key] : summary[key].length;
  const total = base ?? (group ? group.total : totalOf(summary));

  const reference = group
    ? group.referenceByCategory[key]
    : summary[key].reduce((acc, item) => {
      if (valid(item.a)) {
        acc.sum += item.a;
        acc.count++;
      }
      return acc;
    }, { sum: 0, count: 0 });

  const percentage = total ? count * 100 / total : 0;

  const referenceLabel =
    FIELD_LABELS[summary.pair.a] || summary.pair.a;

  const referenceValue = reference.count
    ? `${format(reference.sum, 2)} ${summary.pair.unit}`
    : 'Sin datos';

  return [
    `${category.label}: ${format(percentage, 1)}%`,
    `Despachos: ${count} de ${total}`,
    `${referenceLabel}: ${referenceValue}${reference.count < count
      ? ` (${reference.count}/${count} válidos)`
      : ''
    }`
  ];
}

function Donut({ summary, size = 150 }) {
  const total = totalOf(summary);
  const chartData = {
    labels: CATEGORIES.map(c => c.label),
    datasets: [{
      data: total ? CATEGORIES.map(c => summary[c.key].length) : [1],
      backgroundColor: total ? CATEGORIES.map(c => TONES[c.key]) : ['#e6ebf2'],
      borderColor: '#fff',
      borderWidth: 3,
      hoverOffset: 3
    }]
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '55%',
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: ctx => {
            if (!total) return 'Sin despachos';

            return categoryTooltip(
              summary,
              CATEGORIES[ctx.dataIndex].key
            );
          }
        }
      }
    }
  };
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <Doughnut data={chartData} options={options} />
      <Stack
        alignItems="center"
        justifyContent="center"
        sx={{ position: 'absolute', inset: '28%', pointerEvents: 'none' }}
      >
        <Typography sx={{ fontSize: size > 160 ? 24 : 16, fontWeight: 850, color: NAVY, lineHeight: 1.1 }}>
          {summary.ok.length + summary.fail.length ? `${format(summary.ok.length * 100 / (summary.ok.length + summary.fail.length), 1)}%` : '—'}
        </Typography>
        <Typography sx={{ fontSize: 10, color: '#667085', textAlign: 'center' }}>cumple</Typography>
      </Stack>
    </Box>
  );
}

function CountLegend({ summary }) {
  const items = CATEGORIES.filter(c => c.key !== 'pending' || summary.pair.group === 'Destino').map(c => ({ label: c.label, count: summary[c.key].length, color: TONES[c.key] }));
  return (
    <Stack spacing={0.65} sx={{ flex: '0 0 auto', minWidth: 115 }}>
      {items.map(item => (
        <Stack key={item.label} direction="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Stack direction="row" alignItems="center" gap={0.75}>
            <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.color, flexShrink: 0 }} />
            <Typography sx={{ fontSize: 11, color: '#526176' }}>{item.label}</Typography>
          </Stack>
          <Typography sx={{ fontSize: 14, fontWeight: 800, color: NAVY, fontVariantNumeric: 'tabular-nums' }}>
            {format(item.count, 0)}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}

function ComparisonCard({ summary, selected, onSelect, onOpenDetail }) {
  const comparable = summary.ok.length + summary.fail.length;
  return (
    <Paper
      component="div"
      role="button"
      tabIndex={0}
      variant="outlined"
      onClick={onSelect}
      onDoubleClick={onOpenDetail}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
      aria-pressed={selected}
      sx={{
        display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer',
        fontFamily: 'inherit', borderRadius: 1.5, p: 1.1, minWidth: 0,
        bgcolor: selected ? '#f3f7fd' : '#fff',
        borderColor: selected ? '#8daed6' : TONES.outline,
        boxShadow: selected ? '0 0 0 1px #8daed6' : 'none',
        transition: 'border-color .15s, background-color .15s',
        '&:hover': { borderColor: '#91b1d6', bgcolor: '#f8fbff' }
      }}
    >
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1}>
        <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: NAVY, minHeight: 0, lineHeight: 1.25 }}>
          {summary.pair.label} ({summary.pair.unit})
        </Typography>
        <Stack direction="row" alignItems="center" spacing={0.4} flexShrink={0}>
          {selected && <Chip size="small" label="Seleccionado" sx={{ height: 20, fontSize: 9.5, bgcolor: '#e4edf9', color: NAVY }} />}
          <Tooltip title="Ver los registros de esta gráfica (también con doble clic)">
            <IconButton
              size="small"
              aria-label={`Ver datos de ${summary.pair.label}`}
              onClick={event => {
                event.stopPropagation();
                onOpenDetail();
              }}
              onDoubleClick={event => event.stopPropagation()}
              sx={{ color: '#536d90', border: '1px solid #dce6f2', bgcolor: '#f7faff', '&:hover': { bgcolor: '#eaf2fd' } }}
            >
              <OpenInFullRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="center"
        gap={1.5}
        sx={{
          my: 0.3,
          width: '100%',
          flexWrap: 'wrap'
        }}
      >
        <Donut summary={summary} />
        <CountLegend summary={summary} />
      </Stack>
      <Divider sx={{ my: .55 }} />
      <Stack direction="row" justifyContent="space-between" gap={1}>
        <Typography sx={{ fontSize: 12, color: '#667085' }}>
          Cobertura: <strong>{eligibleOf(summary) ? format(comparable * 100 / eligibleOf(summary), 1) : '—'} %</strong>
        </Typography>
        <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#526176' }}>
          {comparable} de {eligibleOf(summary)} elegibles
        </Typography>
      </Stack>
      <Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={0.5} sx={{ mt: 0.5 }}>
        <Typography sx={{ fontSize: 12, color: '#53657c' }}>Δ neta: <strong>{comparable ? signed(summary.sumB - summary.sumA) : '—'} {summary.pair.unit}</strong></Typography>
        <Typography sx={{ fontSize: 12, color: '#53657c' }}>Δ absoluta: <strong>{comparable ? format(summary.positiveDiff - summary.negativeDiff) : '—'} {summary.pair.unit}</strong></Typography>
      </Stack>
      {summary.pair.key === 'gg' && <Typography sx={{ mt: 0.5, fontSize: 10, color: '#667085' }}>Equivalente a masa vs. masa cuando existe densidad.</Typography>}
    </Paper>
  );
}

// Resumen compacto ubicado como quinto elemento de la fila de indicadores.
// Solo presenta las clasificaciones existentes; no modifica sus cálculos.
function MiniPieDetalle({ summary }) {
  if (!summary) return null;

  const total = totalOf(summary);

  const data = {
    labels: CATEGORIES.map(c => c.label),
    datasets: [{
      data: total ? CATEGORIES.map(c => summary[c.key].length) : [1],
      backgroundColor: total
        ? CATEGORIES.map(c => TONES[c.key])
        : ['#e6ebf2'],
      borderColor: '#fff',
      borderWidth: 1.5,
      hoverOffset: 2,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: ctx => total
            ? categoryTooltip(
              summary,
              CATEGORIES[ctx.dataIndex].key
            )
            : 'Sin despachos',
        },
      },
    },
  };

  return (
    <Paper
      variant="outlined"
      aria-label="Distribución de resultados de la comparación"
      sx={{
        width: '100%',
        height: '100%',
        minWidth: 0,
        px: 1.1,
        py: 0.8,
        borderRadius: 1.7,
        bgcolor: '#fff',
        borderColor: '#dce6f0',
      }}
    >
      <Typography sx={{ color: NAVY, fontSize: 10, fontWeight: 800, mb: 0.5 }}>
        Distribución de resultados
      </Typography>
      <Stack direction="row" alignItems="center" spacing={1}>
        <Box sx={{ width: 62, height: 62, flexShrink: 0 }}>
          <Pie data={data} options={options} />
        </Box>
        <Stack spacing={0.25} sx={{ minWidth: 0, flex: 1 }}>
          {CATEGORIES.filter(c => c.key !== 'pending' || summary.pair.group === 'Destino').map(c => ({ label: c.label, count: summary[c.key].length, color: TONES[c.key] })).map(item => (
            <Stack key={item.label} direction="row" alignItems="center" spacing={0.45}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: item.color, flexShrink: 0 }} />
              <Typography sx={{ color: '#526176', fontSize: 9, whiteSpace: 'nowrap' }}>
                {item.label}: <strong>{item.count}</strong>
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Stack>
    </Paper>
  );
}

function ComparisonDetailDialog({ open, summary, tolerance, onClose, onInspect }) {

  const [category, setCategory] = useState('all');
  const [detailPage, setDetailPage] = useState(0);
  const [detailPageSize, setDetailPageSize] = useState(25);
  const [query, setQuery] = useState('');

  // Restablecer filtros al abrir una comparación distinta, sin desmontar el Dialog.
  useEffect(() => {
    if (!open) return;
    setCategory('all');
    setDetailPage(0);
    setQuery('');
  }, [open, summary?.pair.key]);

  const fullCount = summary ? totalOf(summary) : 0;
  const comparable = summary ? summary.ok.length + summary.fail.length : 0;
  const eligible = summary ? eligibleOf(summary) : 0;
  const coverage = eligible ? comparable * 100 / eligible : null;
  const complianceComparable = comparable ? summary.ok.length * 100 / comparable : null;

  const labels = Object.fromEntries(CATEGORIES.map(c => [c.key, c.label]));
  const tones = {
    ok: { bg: '#eaf6ef', color: '#347158', border: '#c5e2d2', dot: TONES.ok },
    fail: { bg: '#fbf0ee', color: '#99584f', border: '#ebcfc9', dot: TONES.fail },
    missing: { bg: '#eff3f8', color: '#5b7089', border: '#d9e1eb', dot: TONES.missing },
    pending: { bg: '#fff6e5', color: '#886226', border: '#efdab0', dot: TONES.pending }
  };
  const entries = useMemo(() => {
    if (!summary) return [];
    const all = [
      ...summary.ok.map(item => ({ ...item, category: 'ok' })),
      ...summary.fail.map(item => ({ ...item, category: 'fail' })),
      ...summary.missing.map(item => ({ ...item, category: 'missing' })),
      ...summary.pending.map(item => ({ ...item, category: 'pending' }))
    ];
    const term = query.trim().toLocaleUpperCase('es-CO');
    return all.filter(item => {
      if (category !== 'all' && item.category !== category) return false;
      if (!term) return true;
      const ident = item.row.ident || {};
      return [ident.fecha, ident.tiquete, ident.placa, ident.cliente, ident.factura]
        .some(value => String(value ?? '').toLocaleUpperCase('es-CO').includes(term));
    }).sort((a, b) => {
      if (category === 'fail') return Math.abs(b.percentage) - Math.abs(a.percentage);
      return String(b.row.ident?.fecha || '').localeCompare(String(a.row.ident?.fecha || ''));
    });
  }, [summary, category, query]);

  const handleCategory = next => { setCategory(next); setDetailPage(0); };
  const page = Math.min(detailPage, Math.max(0, Math.ceil(entries.length / detailPageSize) - 1));
  const visibleEntries = entries.slice(page * detailPageSize, (page + 1) * detailPageSize);
  const firstLabel = summary ? (FIELD_LABELS[summary.pair.a] || summary.pair.a) : '';
  const secondLabel = summary ? (FIELD_LABELS[summary.pair.b] || summary.pair.b) : '';
  const unit = summary?.pair.unit || '';

  const kpis = summary ? [
    { name: 'Despachos evaluados', value: format(fullCount, 0), detail: `${eligible} elegibles · ${summary.pending.length} pendientes`, color: NAVY, bg: '#f5f8fc', border: '#dce6f0' },
    { name: 'Cumplen tolerancia', value: format(summary.ok.length, 0), detail: `${complianceComparable == null ? '—' : format(complianceComparable, 1) + ' %'} comparables`, color: '#36755b', bg: '#f0f8f3', border: '#d2e8d9' },
    { name: 'Fuera de tolerancia', value: format(summary.fail.length, 0), detail: `Fuera de ±${format(tolerance, 3)} %`, color: '#9a5b51', bg: '#fcf4f2', border: '#efd8d3' },
    { name: 'Sin datos comparables', value: format(summary.missing.length, 0), detail: `Cobertura elegible: ${coverage == null ? '—' : format(coverage, 1) + ' %'}`, color: '#5b7089', bg: '#f2f5f9', border: '#dee5ed' }
  ] : [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      scroll="paper"
      PaperProps={{ sx: { borderRadius: { xs: 1.5, md: 3 }, overflow: 'hidden', boxShadow: '0 24px 75px rgba(28,45,77,.22)', maxWidth: 1180 } }}
    >
      <DialogTitle sx={{ px: { xs: 2, md: 3 }, py: 2.1, bgcolor: '#f8fafc', borderBottom: '1px solid #dfe7f1' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ minWidth: 0 }}>
            <Box sx={{ width: 42, height: 42, display: 'grid', placeItems: 'center', borderRadius: 2, flexShrink: 0, bgcolor: '#e6eef9', color: NAVY }}>
              <TroubleshootOutlinedIcon sx={{ fontSize: 23 }} />
            </Box>
            <Box sx={{ minWidth: 0 }}>

              <Typography sx={{ fontSize: 10, letterSpacing: 1.3, fontWeight: 850, color: '#7086a3', mb: 0.4 }}>
                AUDITORÍA DE MEDICIONES · DETALLE DE COMPARACIÓN
              </Typography>
              <Typography sx={{ fontSize: { xs: 17, md: 20 }, fontWeight: 850, color: NAVY, lineHeight: 1.25 }}>
                {summary?.pair.label || 'Detalle de comparación'}
              </Typography>

            </Box>
          </Stack>
          <Stack direction="row" alignItems="flex-start" spacing={1.2} sx={{ flexShrink: 0 }}>
            <Tooltip title="Cerrar detalle">
              <IconButton onClick={onClose} aria-label="Cerrar datos de la gráfica" sx={{ border: '1px solid #dde5ef', bgcolor: '#fff', flexShrink: 0, '&:hover': { bgcolor: '#eff3f8' } }}>
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ p: { xs: 1.5, md: 3 }, bgcolor: '#f7f9fc' }}>
        {summary && (
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(2, minmax(0, 1fr))',
                  sm: 'repeat(2, minmax(0, 1fr))',
                  md: 'repeat(5, minmax(0, 1fr))',
                },
                gap: 1.1,
                alignItems: 'stretch',
              }}
            >
              {kpis.map(kpi => (
                <Paper
                  key={kpi.name}
                  variant="outlined"
                  sx={{
                    p: { xs: 1.3, md: 1.15 },
                    borderRadius: 2,
                    bgcolor: kpi.bg,
                    borderColor: kpi.border,
                    minWidth: 0,
                  }}
                >
                  <Typography sx={{ fontSize: 10, color: '#586981', fontWeight: 700 }}>
                    {kpi.name}
                  </Typography>
                  <Typography sx={{ mt: 0.45, color: kpi.color, fontSize: { xs: 22, md: 23 }, lineHeight: 1.1, fontWeight: 850, fontVariantNumeric: 'tabular-nums' }}>
                    {kpi.value}
                  </Typography>
                  <Typography sx={{ fontSize: 10, mt: 0.55, color: '#697b90' }}>
                    {kpi.detail}
                  </Typography>
                </Paper>
              ))}
              <Box sx={{ minWidth: 0, gridColumn: { xs: '1 / -1', md: 'auto' } }}>
                <MiniPieDetalle summary={summary} />
              </Box>
            </Box>
            <Paper variant="outlined" sx={{ borderRadius: 2, px: 2, py: 1.5, borderColor: '#dfe7f1', bgcolor: '#fff' }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" gap={1.2} sx={{ mb: 1.1 }}>
                <Box>
                  <Typography sx={{ fontSize: 12.5, color: NAVY, fontWeight: 800 }}>Distribución de resultados</Typography>
                  <Typography sx={{ fontSize: 10.5, color: '#718096' }}>Clasificación de los {format(fullCount, 0)} despachos que componen la gráfica</Typography>
                </Box>
                <Chip size="small" variant="outlined" label={`Tolerancia de análisis: ±${format(tolerance, 3)} %`} sx={{ borderColor: '#d7e1ee', bgcolor: '#f7f9fc', color: NAVY, fontWeight: 750 }} />
              </Stack>
              <Box sx={{ height: 9, borderRadius: 5, display: 'flex', bgcolor: '#e9eef4', overflow: 'hidden' }}>
                {fullCount > 0 && [
                  { count: summary.ok.length, color: TONES.ok },
                  { count: summary.fail.length, color: TONES.fail },
                  { count: summary.missing.length, color: TONES.missing },
                  { count: summary.pending.length, color: TONES.pending }
                ].map((part, index) => (
                  <Box key={index} sx={{ width: `${part.count * 100 / fullCount}%`, bgcolor: part.color, transition: 'width .2s' }} />
                ))}
              </Box>
              <Stack direction="row" gap={2} flexWrap="wrap" sx={{ mt: 1.1 }}>
                {[
                  { label: 'Cumple', count: summary.ok.length, color: TONES.ok },
                  { label: 'No cumple', count: summary.fail.length, color: TONES.fail },
                  { label: 'Sin datos', count: summary.missing.length, color: TONES.missing },
                  ...(summary.pair.group === 'Destino' ? [{ label: 'Pendiente recepción', count: summary.pending.length, color: TONES.pending }] : [])
                ].map(item => (
                  <Stack key={item.label} direction="row" spacing={0.65} alignItems="center">
                    <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.color }} />
                    <Typography sx={{ color: '#65768a', fontSize: 11 }}>{item.label} <strong>{format(item.count, 0)}</strong></Typography>
                  </Stack>
                ))}
              </Stack>
            </Paper>
            <Paper variant="outlined" sx={{ borderRadius: 2, borderColor: '#dfe7f1', bgcolor: '#fff', overflow: 'hidden' }}>
              <Box sx={{ px: 2, pt: 1.8, pb: 1.5, borderBottom: '1px solid #edf1f6' }}>
                <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={1.3}>
                  <Box>
                    <Typography sx={{ fontSize: 14, fontWeight: 850, color: NAVY }}>Trazabilidad de los despachos</Typography>
                  </Box>
                  <TextField
                    size="small"
                    value={query}
                    onChange={event => { setQuery(event.target.value); setDetailPage(0); }}
                    placeholder="Buscar tiquete, placa o cliente"
                    inputProps={{ 'aria-label': 'Buscar registros del gráfico' }}
                    sx={{ width: { xs: '100%', md: 265 }, '& .MuiOutlinedInput-root': { bgcolor: '#fafcfe', fontSize: 12 } }}
                  />
                </Stack>
                <Stack direction="row" flexWrap="wrap" gap={0.8} sx={{ mt: 1.5 }}>
                  {[
                    { key: 'all', label: 'Todos', count: fullCount },
                    { key: 'ok', label: 'Cumple', count: summary.ok.length },
                    { key: 'fail', label: 'No cumple', count: summary.fail.length },
                    { key: 'missing', label: 'Sin datos', count: summary.missing.length },
                    ...(summary.pair.group === 'Destino' ? [{ key: 'pending', label: 'Pendiente recepción', count: summary.pending.length }] : [])
                  ].map(option => {
                    const active = category === option.key;
                    const tone = tones[option.key];
                    return (
                      <Button
                        key={option.key}
                        size="small"
                        variant={active ? 'contained' : 'outlined'}
                        onClick={() => handleCategory(option.key)}
                        sx={{
                          textTransform: 'none', borderRadius: 1.5, fontSize: 11,
                          px: 1.4, fontWeight: 750, minHeight: 31,
                          bgcolor: active ? (tone?.color || NAVY) : '#fff',
                          borderColor: tone?.border || '#d8e2ef',
                          color: active ? '#fff' : (tone?.color || NAVY),
                          '&:hover': { bgcolor: active ? (tone?.color || '#344d7c') : (tone?.bg || '#f3f7fc') }
                        }}
                      >
                        {option.label} · {format(option.count, 0)}
                      </Button>
                    );
                  })}
                </Stack>
              </Box>
              <TableContainer sx={{ maxHeight: '43vh' }}>
                <Table size="small" stickyHeader sx={{ minWidth: 920, '& .MuiTableCell-root': { borderColor: '#edf1f6' } }}>
                  <TableHead>
                    <TableRow>
                      {['Fecha', 'Tiquete', `${firstLabel} (${unit})`, `${secondLabel} (${unit})`, `Δ (${unit})`, 'Δ (%)', ...(summary.pair.key === 'fgf' ? ['Dens. flujómetro (kg/L)', 'Dens. lab (kg/L)'] : []), 'Evaluación', ...(onInspect ? ['Detalle'] : [])].map((label, index) => (
                        <TableCell key={label} align={index >= 2 && index <= (summary.pair.key === 'fgf' ? 7 : 5) ? 'right' : 'left'} sx={{ color: '#465b76', fontWeight: 850, fontSize: 10.5, bgcolor: '#edf3fa', whiteSpace: 'nowrap', height: 42, borderBottom: '2px solid #d4dfed !important' }}>
                          {label}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visibleEntries.map((item, index) => (
                      <TableRow key={item.row.id} hover sx={{ bgcolor: index % 2 ? '#fbfcfe' : '#fff', '&:hover': { bgcolor: '#f1f6fc !important' } }}>
                        <TableCell sx={{ fontSize: 11.5, whiteSpace: 'nowrap', color: '#607187' }}>{item.row.ident?.fecha || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 11.5, fontWeight: 800, color: NAVY, whiteSpace: 'nowrap' }}>{item.row.ident?.tiquete || '—'}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 11.5, fontVariantNumeric: 'tabular-nums' }}>{valid(item.a) ? format(item.a) : '—'}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 11.5, fontVariantNumeric: 'tabular-nums' }}>{valid(item.b) ? format(item.b) : '—'}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 11.5, color: '#435571', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{item.diff == null ? '—' : signed(item.diff)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 11.5, fontVariantNumeric: 'tabular-nums', fontWeight: 850, color: item.category === 'fail' ? '#a26156' : '#4b617a' }}>
                          {item.percentage == null ? '—' : `${signed(item.percentage, 3)} %`}
                        </TableCell>
                        {summary.pair.key === 'fgf' && <>
                          <TableCell align="right" sx={{ fontSize: 11.5 }}>{valid(item.row.v?.fluKg) && valid(item.row.v?.fluL) ? format(item.row.v.fluKg / item.row.v.fluL, 5) : '—'}</TableCell>
                          <TableCell align="right" sx={{ fontSize: 11.5 }}>{format(item.row.v?.density, 5)}</TableCell>
                        </>}
                        <TableCell>
                          <Tooltip
                            title={item.category === 'missing'
                              ? `Primera: ${measurementIssue(item.a) || 'válida'} · Segunda: ${measurementIssue(item.b) || 'válida'}`
                              : item.category === 'pending' ? 'Recepción aún no registrada; estado operativo pendiente.' : ''}
                          >
                            <Chip size="small" label={labels[item.category]} sx={{ height: 23, border: `1px solid ${tones[item.category].border}`, borderRadius: 1.2, fontSize: 10, fontWeight: 800, bgcolor: tones[item.category].bg, color: tones[item.category].color }} />
                          </Tooltip>
                        </TableCell>
                        {onInspect && (
                          <TableCell>
                            <Tooltip title="Abrir detalle original del despacho">
                              <IconButton size="small" onClick={() => { onClose(); onInspect(item.row); }} aria-label="Ver despacho" sx={{ color: '#56789d', border: '1px solid #e0e8f2', borderRadius: 1.2, bgcolor: '#f7faff' }}>
                                <VisibilityOutlinedIcon sx={{ fontSize: 17 }} />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                    {!visibleEntries.length && (
                      <TableRow><TableCell colSpan={(onInspect ? 8 : 7) + (summary.pair.key === 'fgf' ? 2 : 0)} align="center" sx={{ py: 4, fontSize: 12, color: '#708097' }}>No hay despachos para los filtros aplicados.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination
                component="div"
                count={entries.length}
                page={page}
                rowsPerPage={detailPageSize}
                onPageChange={(_, nextPage) => setDetailPage(nextPage)}
                onRowsPerPageChange={event => { setDetailPageSize(Number(event.target.value)); setDetailPage(0); }}
                rowsPerPageOptions={[10, 25, 50, 100]}
                labelRowsPerPage="Filas por página"
                sx={{ borderTop: '1px solid #e8edf4', '.MuiTablePagination-toolbar': { minHeight: 48 } }}
              />
            </Paper>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ borderTop: '1px solid #dfe7f1', px: 3, py: 1.4, bgcolor: '#fafbfd' }}>
        <Typography sx={{ mr: 'auto', fontSize: 10.5, color: '#79899e' }}>Conciliación de despachos · Coclí</Typography>
        <Button onClick={onClose} variant="contained" sx={{ textTransform: 'none', bgcolor: NAVY, px: 3, borderRadius: 1.5, '&:hover': { bgcolor: '#344d7c' } }}>Cerrar detalle</Button>
      </DialogActions>
    </Dialog>
  );
}

// Agrupa resultados ya clasificados: no vuelve a comparar mediciones ni aplica tolerancias.
function groupResults(summary, fields) {
  if (!summary) return [];
  const map = new Map();
  CATEGORIES.forEach(({ key }) => summary[key].forEach(item => {
    const names = fields.map(field => String(item.row.ident?.[field] ?? '').trim().toLocaleUpperCase('es-CO') || 'SIN REGISTRO');
    const id = JSON.stringify(names);
    const g = map.get(id) || {
      id,
      names,
      name: names.join(' · '),
      ok: 0,
      fail: 0,
      missing: 0,
      pending: 0,
      sumA: 0,
      positive: 0,
      negative: 0,
      sumDiff: 0,
      positiveCount: 0,
      negativeCount: 0,
      zeroCount: 0,
      referenceByCategory: {
        ok: { sum: 0, count: 0 },
        fail: { sum: 0, count: 0 },
        missing: { sum: 0, count: 0 },
        pending: { sum: 0, count: 0 }
      }
    };
    g[key]++;

    if (valid(item.a)) {
      g.referenceByCategory[key].sum += item.a;
      g.referenceByCategory[key].count++;
    }

    if (key === 'ok' || key === 'fail') {
      g.sumA += item.a;
      g.sumDiff += item.diff;
      g.positive += Math.max(0, item.diff);
      g.negative += Math.min(0, item.diff);

      if (item.diff > 0) {
        g.positiveCount++;
      } else if (item.diff < 0) {
        g.negativeCount++;
      } else {
        g.zeroCount++;
      }
    }

    map.set(id, g);

  }));
  return [...map.values()].map(g => {
    const count = g.ok + g.fail;
    const eligible = count + g.missing;
    const total = eligible + g.pending;
    return {
      ...g, count, total, coverage: eligible ? count * 100 / eligible : null,
      compliance: count ? g.ok * 100 / count : null,
      net: count ? g.positive + g.negative : null,
      absolute: count ? g.positive - g.negative : null,
      pct: g.sumA ? 100 * (g.positive + g.negative) / g.sumA : null
    };
  });
}

const DIMENSIONS = [
  { field: 'cliente', title: 'Clientes', singular: 'cliente', description: 'Identifica diferencias recurrentes en los puntos de recepción.' },
  { field: 'transportadora', title: 'Transportadoras', singular: 'transportadora', description: 'Compara el comportamiento de las entregas por empresa de transporte.' },
  { field: 'placa', title: 'Vehículos / placas', singular: 'placa', description: 'Detecta vehículos con diferencias recurrentes en la recepción.' },
  { field: 'conductor', title: 'Conductores', singular: 'conductor', description: 'Prioriza revisiones de despachos; no atribuye responsabilidad al conductor.' },
  { field: 'producto', title: 'Productos', singular: 'producto', description: 'Contrasta las diferencias de recepción entre tipos de alcohol.' },
  { field: 'destino', title: 'Destinos', singular: 'destino', description: 'Identifica ciudades o destinos que concentran diferencias.' },
  { field: 'estado', title: 'Estados del vehículo', singular: 'estado', description: 'Distingue los resultados de recepción, pendientes y falta de información.' }
];

const groupHead = {
  fontSize: 11,
  fontWeight: 800,
  color: NAVY,
  bgcolor: '#eaf0f8',
  whiteSpace: 'nowrap',
  py: 1,
  px: 1,
  borderBottom: '2px solid #dbe4ef'
};

const groupCell = {
  fontSize: 11.5,
  whiteSpace: 'nowrap',
  py: 0.8,
  px: 1,
  fontVariantNumeric: 'tabular-nums',
  color: '#435570'
};

// Presentación común: tabla compacta y, según el bloque, gráfica especializada.
const panelSx = { borderRadius: 2, borderColor: TONES.outline, overflow: 'hidden', minWidth: 0, bgcolor: '#fff' };
const panelHeader = { px: 1.5, py: 1, bgcolor: '#eaf1fc', borderBottom: '1px solid #dbe4ef' };
const twoCols = { display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 1.4, alignItems: 'start' };

function DashboardPanel({
  title,
  description,
  children,
  sx,
  bodySx
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        ...panelSx,
        display: 'flex',
        flexDirection: 'column',
        ...sx
      }}
    >
      <Box
        sx={{
          ...panelHeader,
          flexShrink: 0,
          bgcolor: '#f5f8fc',
          px: 1.8,
          py: 1.2
        }}
      >
        <Typography
          sx={{
            fontSize: 14,
            fontWeight: 850,
            color: NAVY
          }}
        >
          {title}
        </Typography>

        {description && (
          <Typography
            sx={{
              fontSize: 11,
              color: '#667085',
              mt: 0.2
            }}
          >
            {description}
          </Typography>
        )}
      </Box>

      <Box
        sx={{
          p: 1.4,
          minWidth: 0,
          ...bodySx
        }}
      >
        {children}
      </Box>
    </Paper>
  );
}

const GROUP_PANEL_HEIGHT = 400;

function GroupAnalysis({ summary, dimension, groups, chart = null, color = '#376b9d' }) {

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(5);
  const [sort, setSort] = useState('absolute');
  const [expanded, setExpanded] = useState(false);

  const ordered = useMemo(() => [...groups].sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name, 'es', { numeric: true });
    if (sort !== 'total' && Boolean(a.count) !== Boolean(b.count)) return b.count - a.count;
    const score = g => sort === 'pct' ? Math.abs(g.pct ?? 0) : sort === 'negative' ? -g.negative : sort === 'positive' ? g.positive : sort === 'rate' ? (100 - (g.compliance ?? 100)) : (g[sort] ?? 0);
    return score(b) - score(a) || b.count - a.count || a.name.localeCompare(b.name, 'es');
  }), [groups, sort]);

  const current = Math.min(page, Math.max(0, Math.ceil(ordered.length / size) - 1));
  const top = ordered.filter(g => chart === 'stacked' ? g.total : g.count).slice(0, 8);
  const unit = summary.pair.unit;
  const isDestination = summary.pair.group === 'Destino';
  const negativeLabel =
    isDestination && !dimension.comparisonLabel
      ? 'Faltante'
      : 'Δ negativa';

  const positiveLabel =
    isDestination && !dimension.comparisonLabel
      ? 'Excedente'
      : 'Δ positiva';
  const labels = top.map(g => g.name.length > 34 ? `${g.name.slice(0, 31)}…` : g.name);

  const chartData = {
    labels, datasets: chart === 'stacked' ? CATEGORIES.map(({ key, label }) => ({ label, data: top.map(g => g.total ? 100 * g[key] / g.total : 0), backgroundColor: TONES[key], stack: 'estado' })) : [
      { label: `${negativeLabel} (${unit})`, data: top.map(g => g.negative), backgroundColor: '#de938c', stack: 'delta' },
      { label: `${positiveLabel} (${unit})`, data: top.map(g => g.positive), backgroundColor: '#78a8d6', stack: 'delta' }
    ]
  };

  const chartOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    animation: false,

    datasets: {
      bar: {
        barPercentage: 0.8,
        categoryPercentage: 0.85,
        maxBarThickness: 26,
        borderRadius: 4,
        borderSkipped: false
      }
    },

    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          pointStyle: 'circle',
          boxWidth: 8,
          padding: 16,
          color: '#526176',
          font: {
            size: 10,
            weight: '500'
          }
        }
      },

      datalabels: {
        display: ctx => {
          const value = Number(
            ctx.dataset.data[ctx.dataIndex]
          );

          if (chart === 'stacked') {
            return value >= 10;
          }

          return Number.isFinite(value) && value !== 0;
        },

        formatter: (value, ctx) => {
          if (chart === 'stacked') {
            return `${format(value, 1)}%`;
          }

          const g = top[ctx.dataIndex];

          if (!g) return '';

          const count = ctx.datasetIndex === 0
            ? g.negativeCount
            : g.positiveCount;

          return [
            `${signed(value, 2)} ${unit}`,
            `${count} desp.`
          ];
        },

        color: ctx => {
          if (chart === 'stacked') return '#344054';

          return ctx.datasetIndex === 0
            ? '#99584f'
            : '#376b9d';
        },

        anchor: ctx => {
          if (chart === 'stacked') return 'center';

          return ctx.datasetIndex === 0
            ? 'start'
            : 'end';
        },

        align: ctx => {
          if (chart === 'stacked') return 'center';

          return ctx.datasetIndex === 0
            ? 'left'
            : 'right';
        },

        offset: ctx => chart === 'stacked' ? 0 : 5,

        textAlign: 'center',
        clamp: true,
        clip: false,
        padding: 2,

        font: {
          size: 10,
          weight: '600',
          lineHeight: 1.15
        }
      },

      tooltip: {
        backgroundColor: '#23345c',
        padding: 12,
        cornerRadius: 6,

        callbacks: {
          title: items =>
            top[items[0]?.dataIndex]?.name || '',

          label: ctx => {
            if (chart === 'stacked') {
              const g = top[ctx.dataIndex];
              const category = CATEGORIES[ctx.datasetIndex];

              if (!g || !category) return '';

              return categoryTooltip(
                summary,
                category.key,
                g
              );
            }

            return `${ctx.dataset.label}: ${format(
              ctx.parsed.x, 2
            )}`;
          }
        }
      }
    },

    scales: {
      x: {
        stacked: true,

        ...(chart === 'stacked'
          ? { min: 0, max: 100 }
          : { grace: '20%' }),

        grid: {
          color: '#edf1f6'
        },

        border: {
          display: false
        },

        ticks: {
          color: '#667085',
          font: { size: 10 },

          ...(chart === 'stacked'
            ? { stepSize: 20 }
            : {}),

          callback: v =>
            `${format(v, 0)}${chart === 'stacked' ? '%' : ''}`
        }
      },

      y: {
        stacked: true,

        ticks: {
          color: '#465b76',
          font: {
            size: 10,
            weight: '600'
          }
        },

        grid: {
          display: false
        },

        border: {
          display: false
        }
      }
    }
  };

  const tableHeaders = [dimension.singular, 'Desp.', 'Cumple %', 'Fuera', `${negativeLabel} (${unit})`, `${positiveLabel} (${unit})`, 'Δ pond. %', ...(expanded ? ['Pares', 'Sin datos', ...(isDestination ? ['Pend.'] : []), 'Cobertura %', `Δ neta (${unit})`, `Δ abs. (${unit})`] : [])];
  return <Box sx={
    chart
      ? { ...twoCols, alignItems: 'stretch' }
      : { minWidth: 0 }
  }>

    <DashboardPanel
      title={`Ranking por ${dimension.singular} · ${dimension.comparisonLabel || 'ΔV = Vcliente − Vfacturado'}`}
      description={dimension.description}
      sx={chart ? {
        height: GROUP_PANEL_HEIGHT,
        boxSizing: 'border-box'
      } : undefined}
      bodySx={chart ? {
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      } : undefined}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap" sx={{ mb: 1, flexShrink: 0 }}>
        <TextField select size="small" label="Ordenar por" value={sort} onChange={e => { setSort(e.target.value); setPage(0); }} sx={{ minWidth: 180, '& .MuiInputBase-root': { fontSize: 11 } }}>
          {[
            ['absolute', 'Desviación absoluta'], ['negative', 'Mayor diferencia negativa'], ['positive', 'Mayor diferencia positiva'], ['pct', 'Magnitud Δ ponderada'], ['fail', 'Cantidad fuera de tolerancia'], ['rate', '% fuera de tolerancia'], ['total', 'Cantidad de despachos'], ['name', 'Nombre']
          ].map(([value, label]) => <MenuItem key={value} value={value} sx={{ fontSize: 12 }}>{label}</MenuItem>)}
        </TextField>
        <Button size="small" onClick={() => setExpanded(v => !v)} sx={{ textTransform: 'none', color, fontSize: 11 }}>{expanded ? 'Vista compacta' : 'Más columnas'}</Button>
      </Stack>
      <TableContainer
        sx={{
          border: '1px solid #e2e8f0',
          borderRadius: 1.5,

          ...(chart
            ? {
              flex: 1,
              minHeight: 0
            }
            : {
              maxHeight: 380
            }),

          overflow: 'auto',

          '&::-webkit-scrollbar': {
            width: 6,
            height: 6
          },

          '&::-webkit-scrollbar-thumb': {
            bgcolor: '#c3cfe0',
            borderRadius: 8
          },

          '&::-webkit-scrollbar-track': {
            bgcolor: '#f5f7fa'
          }
        }}
      >
        <Table size="small" stickyHeader aria-label={`Ranking por ${dimension.singular} · ΔV = Vcliente − Vfacturado`}>
          <TableHead><TableRow>{tableHeaders.map((label, i) => <TableCell key={label} align={i ? 'right' : 'left'} sx={{ ...groupHead, px: .7, py: .8 }}>{label}</TableCell>)}</TableRow></TableHead>
          <TableBody>
            {ordered.slice(current * size, (current + 1) * size).map(g => (
              <TableRow
                key={g.id}
                hover
                sx={{
                  height: 34,

                  '&:nth-of-type(even)': {
                    bgcolor: '#f7f9fc'
                  },

                  '&:hover': {
                    bgcolor: '#edf3fc !important'
                  },

                  '& .MuiTableCell-root': {
                    borderBottom: '1px solid #edf1f6'
                  }
                }}
              >
                <TableCell sx={{ ...groupCell, px: .7, fontWeight: 750, color: NAVY, whiteSpace: 'normal', minWidth: 94, overflowWrap: 'anywhere' }}>{g.name}</TableCell>
                <TableCell align="right" sx={groupCell}>{g.total}</TableCell>
                <TableCell align="right" sx={groupCell}><Tooltip title={`${g.ok} cumplen · ${g.count} pares · ${g.missing} sin datos · ${g.pending} pendientes`}><Box component="span" sx={{ px: .55, py: .3, borderRadius: .7, bgcolor: g.compliance == null ? '#f1f5f9' : g.fail ? '#f0f4fa' : '#edf6f0', color: g.compliance == null ? '#667085' : g.fail ? '#526579' : '#347158', fontWeight: 750 }}>{format(g.compliance, 1)}</Box></Tooltip></TableCell>
                <TableCell align="right" sx={groupCell}>{g.fail}</TableCell>
                <TableCell align="right" sx={{ ...groupCell, color: '#99584f' }}>{signed(g.count ? g.negative : null)}</TableCell>
                <TableCell align="right" sx={{ ...groupCell, color: '#376b9d' }}>{signed(g.count ? g.positive : null)}</TableCell>
                <TableCell align="right" sx={groupCell}><Box component="span" sx={{ px: .6, py: .3, borderRadius: .5, fontWeight: 800, bgcolor: g.pct == null ? '#f1f5f9' : Math.abs(g.pct) > summary.tolerance ? '#fbefed' : '#edf6f0', color: g.pct == null ? '#667085' : Math.abs(g.pct) > summary.tolerance ? '#99584f' : '#347158' }}>{signed(g.pct, 3)}</Box></TableCell>
                {expanded && [g.count, g.missing, ...(isDestination ? [g.pending] : []), format(g.coverage, 1), signed(g.net), format(g.absolute)].map((v, i) => <TableCell key={i} align="right" sx={groupCell}>{v}</TableCell>)}
              </TableRow>
            ))}
            {!ordered.length && <TableRow><TableCell colSpan={tableHeaders.length} sx={{ p: 2, color: '#667085', fontSize: 12 }}>Sin registros.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={ordered.length}
        page={current}
        rowsPerPage={size}
        onPageChange={(_, p) => setPage(p)}
        onRowsPerPageChange={e => {
          setSize(Number(e.target.value));
          setPage(0);
        }}
        rowsPerPageOptions={[5, 10, 25, 50]}
        labelRowsPerPage="Filas"
        sx={{
          flexShrink: 0,
          mt: 'auto',
          borderTop: '1px solid #e8edf4',

          '& .MuiTablePagination-toolbar': {
            minHeight: 42,
            pl: 0,
            flexWrap: 'wrap'
          },

          '& .MuiTablePagination-displayedRows, & .MuiTablePagination-selectLabel': {
            fontSize: 11,
            color: '#526176'
          }
        }}
      />
    </DashboardPanel>
    {
      chart && (
        <DashboardPanel
          title={
            chart === 'stacked'
              ? `Distribución del cumplimiento por ${dimension.singular} · ΔV = Vcliente − Vfacturado`
              : `Top diferencias por ${dimension.singular} · ΔV = Vcliente − Vfacturado`
          }
          description={
            `Top ${top.length} según el orden del ranking · ${chart === 'stacked'
              ? 'Participación sobre todos los registros'
              : `Diferencias acumuladas (${unit})`
            }`
          }
          sx={{
            height: GROUP_PANEL_HEIGHT,
            boxSizing: 'border-box'
          }}
          bodySx={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {top.length ? (
            <Box
              sx={{
                position: 'relative',
                flex: 1,
                minHeight: 0,
                minWidth: 0
              }}
            >
              <Bar
                data={chartData}
                options={chartOptions}
              />
            </Box>
          ) : (
            <Stack
              sx={{ flex: 1 }}
              alignItems="center"
              justifyContent="center"
              spacing={1}
            >
              <InsightsOutlinedIcon
                sx={{
                  fontSize: 36,
                  color: '#b9c6d6'
                }}
              />

              <Typography
                sx={{
                  fontSize: 12,
                  color: '#667085'
                }}
              >
                Sin datos para graficar
              </Typography>
            </Stack>
          )}
        </DashboardPanel>
      )
    }
  </Box >;
}

function TrendAndMatrix({ summary, groups }) {
  const unit = summary.pair.unit;
  const days = [...groups.fecha].filter(g => /^\d{4}-\d{2}-\d{2}$/.test(g.name)).sort((a, b) => a.name.localeCompare(b.name));
  const undated = groups.fecha.filter(g => !/^\d{4}-\d{2}-\d{2}$/.test(g.name)).reduce((n, g) => n + g.total, 0);
  const clients = [...groups.cliente].filter(g => g.count).sort((a, b) => b.absolute - a.absolute).slice(0, 8);
  const destinations = [...groups.destino].filter(g => g.count).sort((a, b) => b.absolute - a.absolute).slice(0, 8);
  const matrix = new Map(groups.clientDestination.map(g => [g.id, g]));
  const chart = {
    labels: days.map(g => g.name), datasets: [
      { label: 'Δ ponderada (%)', data: days.map(g => g.pct), borderColor: '#376b9d', backgroundColor: '#376b9d', yAxisID: 'pct', tension: 0, spanGaps: false, pointRadius: days.length > 45 ? 0 : 2 },
      { label: `Δ absoluta (${unit})`, data: days.map(g => g.absolute), borderColor: '#b58a54', backgroundColor: '#b58a54', yAxisID: 'abs', tension: 0, spanGaps: false, pointRadius: days.length > 45 ? 0 : 2 }
    ]
  };
  const products = [...groups.producto].filter(g => g.count).sort((a, b) => b.fail / b.count - a.fail / a.count || b.count - a.count).slice(0, 10);
  const states = [...groups.estado].sort((a, b) => b.total - a.total);
  const stateTotal = states.reduce((n, g) => n + g.total, 0);
  const stateColors = ['#80bca1', '#e3bd74', '#84a9d7', '#e39991', '#b4a7d5', '#91bbc1', '#c4cbd6'];
  return <Box sx={twoCols}>
    <Paper variant="outlined" sx={{ ...panelSx, p: 1.4 }}>
      <Typography sx={{ fontSize: 15, fontWeight: 850, color: NAVY }}>Tendencia diaria de diferencias</Typography>
      <Typography sx={{ fontSize: 11, color: '#667085', mb: 1.3 }}>Por fecha registrada del despacho. Eje izquierdo: desviación neta ponderada. Eje derecho: magnitud absoluta sin compensaciones. No se imputan días sin registros.</Typography>
      {days.length ? <Box sx={{ height: 250 }}><Line data={chart} options={{ responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom' } }, scales: { x: { ticks: { maxTicksLimit: 12 } }, pct: { position: 'left', title: { display: true, text: 'Δ ponderada (%)' }, ticks: { callback: v => `${format(v, 2)} %` } }, abs: { position: 'right', min: 0, grid: { drawOnChartArea: false }, title: { display: true, text: `Δ absoluta (${unit})` } } } }} /></Box> : <Typography sx={{ fontSize: 12, color: '#667085', py: 2 }}>No hay fechas con formato YYYY-MM-DD para construir la tendencia.</Typography>}
      {!!undated && <Typography sx={{ fontSize: 11, color: '#99584f', mt: 1 }}>{undated} registros sin fecha en formato YYYY-MM-DD no se grafican; permanecen en los demás análisis.</Typography>}
    </Paper>
    <DashboardPanel title="Incumplimiento por producto" description="Porcentaje fuera de tolerancia entre pares comparables · Top 10">
      {products.length ?
        <Box sx={{ height: 250 }}>
          <Bar data={{
            labels: products.map(g => g.name),
            datasets: [{ label: 'No cumple (%)', data: products.map(g => 100 * g.fail / g.count), backgroundColor: '#76a4d5', borderRadius: 3 }]
          }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              animation: false,
              plugins: {
                legend: { display: false },
                tooltip: {
                  backgroundColor: '#23345c',
                  padding: 12,
                  cornerRadius: 6,

                  callbacks: {
                    label: ctx => {
                      const g = products[ctx.dataIndex];

                      return categoryTooltip(
                        summary,
                        'fail',
                        g,
                        g.count
                      );
                    }
                  }
                }
              },
              scales: { y: { beginAtZero: true, suggestedMax: 5, ticks: { callback: v => `${v}%` } }, x: { ticks: { font: { size: 10 } } } }
            }}
          />
        </Box>
        :
        <Typography fontSize={12} color="text.secondary">Sin pares por producto.</Typography>}
    </DashboardPanel>
    <Paper
      variant="outlined"
      sx={{
        ...panelSx,
        p: 1.4,
        gridColumn: '1 / -1'
      }}
    >
      <Typography sx={{ fontSize: 15, fontWeight: 850, color: NAVY }}>Matriz cliente × destino</Typography>
      <Typography sx={{ fontSize: 11, color: '#667085', mb: 1.2 }}>Hasta 8 clientes y 8 destinos con mayor desviación absoluta acumulada. Cada celda muestra Δ ponderada (%) y número de pares. Rojo: magnitud fuera del límite; verde: dentro; gris: sin pares.</Typography>
      <TableContainer><Table size="small"><TableHead><TableRow><TableCell sx={groupHead}>Cliente / destino</TableCell>{destinations.map(g => <TableCell key={g.id} align="center" sx={groupHead}>{g.name}</TableCell>)}</TableRow></TableHead>
        <TableBody>{clients.map(client => <TableRow key={client.id}><TableCell sx={{ ...groupCell, fontWeight: 750 }}>{client.name}</TableCell>{destinations.map(dest => {
          const g = matrix.get(JSON.stringify([client.name, dest.name]));
          const pct = g?.pct ?? null;
          const outside = pct != null && Math.abs(pct) > summary.tolerance;
          return <TableCell key={dest.id} align="center" sx={{ ...groupCell, bgcolor: pct == null ? '#f1f5f9' : outside ? '#fbefed' : '#edf6f0' }}><Typography fontSize={11} fontWeight={800} color={pct == null ? '#667085' : outside ? '#99584f' : '#347158'}>{pct == null ? '—' : `${signed(pct, 3)} %`}</Typography><Typography fontSize={10} color="#667085">{g?.count ?? 0} pares</Typography></TableCell>;
        })}</TableRow>)}</TableBody>
      </Table></TableContainer>
      {(!clients.length || !destinations.length) && <Typography sx={{ fontSize: 12, color: '#667085', py: 1 }}>Sin pares comparables para construir la matriz.</Typography>}
    </Paper>
    <DashboardPanel
      title="Estado del vehículo"
      description="Distribución logística de todos los despachos de la comparación"
      sx={{ gridColumn: '1 / -1' }}
    >
      <Stack direction="row" sx={{ height: 24, borderRadius: 1, overflow: 'hidden', mb: 1.2 }}>
        {states.map((g, i) => <Tooltip key={g.id} title={`${g.name}: ${g.total} despachos`}><Box sx={{ width: `${stateTotal ? 100 * g.total / stateTotal : 0}%`, bgcolor: stateColors[i % stateColors.length] }} /></Tooltip>)}
      </Stack>
      <TableContainer sx={{ maxHeight: 300 }}><Table stickyHeader size="small"><TableHead><TableRow>{['Estado', 'Desp.', 'Participación', 'Δ pond. %'].map((v, i) => <TableCell key={v} align={i ? 'right' : 'left'} sx={groupHead}>{v}</TableCell>)}</TableRow></TableHead><TableBody>
        {states.map((g, i) => <TableRow key={g.id}><TableCell sx={{ ...groupCell, whiteSpace: 'normal' }}><Stack direction="row" alignItems="center" gap={.7}><Box sx={{ width: 9, height: 9, bgcolor: stateColors[i % stateColors.length], borderRadius: '50%', flexShrink: 0 }} />{g.name}</Stack></TableCell><TableCell align="right" sx={groupCell}>{g.total}</TableCell><TableCell align="right" sx={groupCell}>{stateTotal ? format(100 * g.total / stateTotal, 1) : '—'} %</TableCell><TableCell align="right" sx={groupCell}>{signed(g.pct, 3)}</TableCell></TableRow>)}
        {!states.length && <TableRow><TableCell colSpan={4} sx={groupCell}>Sin registros.</TableCell></TableRow>}
      </TableBody></Table></TableContainer>
    </DashboardPanel>
  </Box>;
}

export default function ModalDiagnosticoMermas({
  open,
  onClose,
  rows = [],
  pairs = [],
  pairAudit = {},
  desde,
  hasta,
  onInspect
}) {
  const [toleranceText, setToleranceText] = useState(() => Object.fromEntries(GROUPS.map(g => [g.key, '0.2'])));
  const [tolerances, setTolerances] = useState(() => Object.fromEntries(GROUPS.map(g => [g.key, 0.2])));
  const [armToleranceText, setArmToleranceText] = useState('0.2');
  const [armKey, setArmKey] = useState('arm_fc');
  const [armTolerance, setArmTolerance] = useState(0.2);
  const [armToleranceKg, setArmToleranceKg] = useState(30);
  const [armToleranceKgText, setArmToleranceKgText] = useState('30');
  const [selectedKey, setSelectedKey] = useState('fb');
  const [detailKey, setDetailKey] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [status, setStatus] = useState('fail');
  const [page, setPage] = useState(0);
  const summaries = useMemo(() => pairs.map(pair => {

    const tolerance = tolerances[pair.group] ?? 0.2;
    const result = { pair, tolerance, ok: [], fail: [], missing: [], pending: [], sumA: 0, sumB: 0, positiveDiff: 0, negativeDiff: 0 };
    rows.forEach(row => {
      const a = row.v?.[pair.a];
      const b = row.v?.[pair.b];
      const hasA = valid(a);
      const hasB = valid(b);

      if (!hasA || !hasB) {
        const state = String(row.ident?.estado ?? '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const pending = pair.group === 'Destino' && !hasB && PENDING_STATES.has(state);
        result[pending ? 'pending' : 'missing'].push({ row, a, b, hasA, hasB });
        return;
      }
      const diff = b - a;
      const percentage = diff * 100 / a;
      const item = { row, a, b, diff, percentage };
      result.sumA += a;
      result.sumB += b;
      result.positiveDiff += Math.max(0, diff);
      result.negativeDiff += Math.min(0, diff);
      const limit = a * (tolerance / 100);
      const epsilon = tolerance === 0
        ? 0
        : Number.EPSILON * Math.max(a, b) * 4;

      (Math.abs(diff) <= limit + epsilon
        ? result.ok
        : result.fail).push(item);

    });
    return result;
  }), [rows, pairs, tolerances]);

  const selected = summaries.find(s => s.pair.key === selectedKey) || summaries[0];
  const detailSummary = summaries.find(s => s.pair.key === detailKey) || null;
  const selectedItems = selected ? [...(selected[status] || [])] : [];
  if (status === 'fail') selectedItems.sort((a, b) => Math.abs(b.percentage) - Math.abs(a.percentage));
  else selectedItems.sort((a, b) => String(b.row.ident?.fecha || '').localeCompare(String(a.row.ident?.fecha || '')));
  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(selectedItems.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = selectedItems.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const comparable = selected
    ? selected.ok.length + selected.fail.length
    : 0;

  const audit = pairAudit[selected?.pair.key] || (selected ? { count: selected.ok.length + selected.fail.length, positiveDiff: selected.positiveDiff, negativeDiff: selected.negativeDiff, absoluteDiff: selected.positiveDiff - selected.negativeDiff } : null);

  const net = comparable > 0
    ? selected.sumB - selected.sumA
    : null;

  const netPct = comparable > 0 && selected.sumA > 0
    ? net * 100 / selected.sumA
    : null;
  const countAbove = summaries.filter(s => s.fail.length > 0).length;
  const countMissing = summaries.filter(s => s.missing.length > 0).length;

  // Comparación independiente seleccionada por brazo.
  const armPair = ARM_PAIRS.find(
    p => p.key === armKey
  ) || ARM_PAIRS[0];

  const armIsMass = armPair.unit === 'kg';

  const armClientKgEnabled = pairs.some(
    p => p.key === 'bc'
  );

  // Evaluación independiente por brazo.
  const armSummary = useMemo(() => {
    const pair = armPair;
    const tolerance = armTolerance;

    const result = {
      pair,
      tolerance,
      ok: [],
      fail: [],
      missing: [],
      pending: [],
      sumA: 0,
      sumB: 0,
      positiveDiff: 0,
      negativeDiff: 0
    };

    rows.forEach(row => {
      const a = row.v?.[pair.a];
      const b = row.v?.[pair.b];

      const hasA = valid(a);
      const hasB = valid(b);

      if (!hasA || !hasB) {
        const state = String(row.ident?.estado ?? '')
          .trim()
          .toUpperCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');

        const pending =
          pair.group === 'Destino' &&
          (pair.clientField !== 'cliKg' || armClientKgEnabled) &&
          !valid(row.v?.[pair.clientField]) &&
          PENDING_STATES.has(state);

        result[pending ? 'pending' : 'missing'].push({
          row,
          a,
          b,
          hasA,
          hasB
        });

        return;
      }

      const diff = (b - a) * pair.sign;
      const percentage = diff * 100 / a;

      const item = {
        row,
        a,
        b,
        diff,
        percentage
      };

      result.sumA += a;
      result.sumB += b;
      result.positiveDiff += Math.max(0, diff);
      result.negativeDiff += Math.min(0, diff);

      const limit = a * (tolerance / 100);

      const epsilon = tolerance === 0
        ? 0
        : Number.EPSILON * Math.max(a, b) * 4;

      (Math.abs(diff) <= limit + epsilon
        ? result.ok
        : result.fail
      ).push(item);
    });

    return result;
  }, [rows, armPair, armTolerance, armClientKgEnabled]);

  const armStats = useMemo(() =>
    groupResults(armSummary, ['brazo'])
      .map(g => ({
        ...g,
        diff: g.count ? g.sumDiff : null,
        pct: g.sumA ? 100 * g.sumDiff / g.sumA : null
      }))
      .sort((a, b) =>
        a.name.localeCompare(b.name, 'es', {
          numeric: true
        })
      ),
    [armSummary]
  );

  const armGraphStats = useMemo(() => {
    if (!armIsMass) return armStats;

    const result = {
      ...armSummary,
      ok: [],
      fail: []
    };

    [...armSummary.ok, ...armSummary.fail].forEach(item => {
      const complies = Math.abs(item.diff) <= armToleranceKg;

      result[complies ? 'ok' : 'fail'].push(item);
    });

    return groupResults(result, ['brazo'])
      .map(g => ({
        ...g,
        diff: g.count ? g.sumDiff : null,
        pct: g.sumA ? 100 * g.sumDiff / g.sumA : null
      }))
      .sort((a, b) =>
        a.name.localeCompare(b.name, 'es', { numeric: true })
      );
  }, [armIsMass, armStats, armSummary, armToleranceKg]);

  const armLimit = armTolerance;
  const armScale = armStats.reduce(
    (max, g) => Math.max(max, Math.abs(g.pct ?? 0)),
    Math.max(armLimit, 0.01)
  ) * 1.15;

  const deliverySummary = summaries.find(s => s.pair.key === 'vc');

  const deliveryGroups = useMemo(() => {
    if (!open || !deliverySummary) return null;
    return {
      ...Object.fromEntries(DIMENSIONS.map(({ field }) => [field, groupResults(deliverySummary, [field])])),
      fecha: groupResults(deliverySummary, ['fecha']),
      clientDestination: groupResults(deliverySummary, ['cliente', 'destino']),
      plateDriver: groupResults(deliverySummary, ['placa', 'conductor'])
    };
  }, [open, deliverySummary]);

  const choose = (key) => {
    setSelectedKey(key);
    setStatus('fail');
    setPage(0);
  };
  const chooseStatus = next => {
    setStatus(next);
    setPage(0);
  };

  return (
    <Dialog open={open} onClose={onClose} fullScreen scroll="paper">
      <DialogTitle sx={{ px: { xs: 2, md: 3 }, py: 1.2, bgcolor: '#fafbfd', borderBottom: '1px solid #e1e8f1' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" gap={2}>
          <Stack direction="row" alignItems="center" gap={1}>
            <TroubleshootOutlinedIcon sx={{ color: NAVY }} />
            <Box>
              <Typography sx={{ fontSize: 20, fontWeight: 850, color: NAVY }}>Diagnóstico integral de mermas en los despachos</Typography>
              <Typography sx={{ fontSize: 11, color: '#667085' }}>
                {desde} a {hasta} · {format(rows.length, 0)} despachos filtrados · todas las comparaciones
              </Typography>
            </Box>
          </Stack>
          <IconButton onClick={onClose} aria-label="Cerrar diagnóstico"><CloseRoundedIcon /></IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ bgcolor: '#f3f6fb', px: { xs: 1.25, md: 2 }, py: 1.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={1.5} sx={{ mt: 1, mb: 1.5 }}>
          <Box>
            {/* <Typography sx={{ fontSize: 14, fontWeight: 800, color: NAVY }}>Comparaciones por propósito</Typography> */}
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Typography sx={{ fontSize: 16, fontWeight: 800, color: NAVY }}>
                01 · Diagnóstico integral por propósito
              </Typography>

              <Tooltip title="Información sobre las comparaciones">
                <IconButton
                  size="small"
                  aria-label="Información sobre las comparaciones"
                  onClick={() => setInfoOpen(true)}
                  sx={{ color: '#536d90' }}
                >
                  <InfoOutlinedIcon sx={{ fontSize: 19 }} />
                </IconButton>
              </Tooltip>
            </Stack>
            {/* <Typography sx={{ fontSize: 11, color: '#667085' }}>
              Cada despacho se clasifica una sola vez por comparación. Doble clic o ícono superior derecho para ver los datos de cada gráfica.
            </Typography> */}
          </Box>
          {/* <Typography sx={{ fontSize: 11, color: '#667085', maxWidth: 420 }}>
            Selecciona una dona para cambiar la trazabilidad al final, o usa su ícono para abrir el detalle. Desplázate para consultar los cuatro bloques de análisis.
          </Typography> */}
        </Stack>

        <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1.5 }}>
          <Chip variant="outlined" label={`${rows.length} despachos analizados`} sx={{ bgcolor: '#fff' }} />
          <Chip variant="outlined" label={`${summaries.length} comparaciones`} sx={{ bgcolor: '#fff' }} />
          <Chip variant="outlined" label={`${countAbove} comparaciones con incumplimientos`} sx={{ bgcolor: '#fff4f1', borderColor: '#e5c6c0', color: '#8f554d' }} />
          <Chip variant="outlined" label={`${countMissing} comparaciones con datos faltantes`} sx={{ bgcolor: '#f1f5f9', borderColor: '#cdd7e3', color: '#526579' }} />
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5, alignItems: 'start' }}>
          {GROUPS.map(group => {
            const groupSummaries = summaries.filter(s => s.pair.group === group.key);
            const input = toleranceText[group.key];
            const parsed = Number(String(input).replace(',', '.'));
            const invalid = !String(input).trim() || !Number.isFinite(parsed) || parsed < 0;
            return <Paper key={group.key} variant="outlined" sx={{ p: .8, borderRadius: 2, bgcolor: '#eef3fa', borderColor: '#dbe4ef', minWidth: 0 }}>
              <Box sx={{ borderTop: `3px solid ${group.color}`, borderRadius: 1, bgcolor: '#eaf1fc', p: 1, mb: .8 }}>
                <Typography sx={{ color: group.color, fontSize: 14, fontWeight: 850 }}>{group.title}</Typography>
                {/* <Typography sx={{ fontSize: 11, color: '#667085', minHeight: 24 }}>{group.description}</Typography> */}
                <TextField fullWidth size="small" label="Tolerancia ± (%)" value={input} error={invalid}
                  // helperText={invalid ? `Se conserva ±${tolerances[group.key]} %` : `${groupSummaries.length} comparaciones · umbral exploratorio`}
                  onChange={e => {
                    const value = e.target.value;
                    const n = Number(value.replace(',', '.'));
                    setToleranceText(prev => ({ ...prev, [group.key]: value }));
                    if (value.trim() && Number.isFinite(n) && n >= 0) setTolerances(prev => ({ ...prev, [group.key]: n }));
                    setPage(0);
                  }} sx={{ mt: 1 }} />
              </Box>
              <Stack spacing={1}>
                {groupSummaries.map(summary => <ComparisonCard key={summary.pair.key} summary={summary}
                  selected={selected?.pair.key === summary.pair.key} onSelect={() => choose(summary.pair.key)} onOpenDetail={() => setDetailKey(summary.pair.key)} />)}
                {!groupSummaries.length && <Typography sx={{ fontSize: 11, p: 1, color: '#667085' }}>Sin comparaciones disponibles.</Typography>}
              </Stack>
            </Paper>;
          })}
        </Box>
        {!summaries.length && <Alert severity="info">No se recibieron definiciones de comparación.</Alert>}
        <Stack spacing={1.5} sx={{ mt: 3 }}>
          <Box sx={{ borderBottom: '2px solid #397e68', pb: 1 }}>
            <Typography sx={{ fontSize: 18, color: NAVY, fontWeight: 850 }}>02 · Mermas por cliente y transportadora</Typography>
            {/* <Typography sx={{ fontSize: 12, color: '#667085' }}>Los siguientes bloques son independientes de la dona seleccionada arriba y utilizan los mismos despachos filtrados en el módulo principal.</Typography> */}
          </Box>
          {deliverySummary && deliveryGroups ? <>
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, borderColor: TONES.outline }}>

              <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} justifyContent="space-between" gap={1.5}>
                <Box>
                  <Typography sx={{ fontSize: 13, fontWeight: 850, color: NAVY }}>Comparación de referencia para todos los análisis de destino</Typography>
                  {/* <Typography sx={{ fontSize: 11, color: '#667085' }}>Cambiar la comparación no filtra despachos ni modifica las fórmulas. Tolerancia vigente: ±{format(deliverySummary.tolerance, 3)} %.</Typography> */}
                </Box>
                {/* <TextField select size="small" label="Comparación" value={deliverySummary.pair.key} onChange={e => setDeliveryKey(e.target.value)} sx={{ width: { xs: '100%', md: 385 }, '& .MuiInputBase-root': { fontSize: 12 } }}>
                  {deliverySummaries.map(s => <MenuItem key={s.pair.key} value={s.pair.key} sx={{ fontSize: 12 }}>{s.pair.label} ({s.pair.unit})</MenuItem>)}
                </TextField> */}
              </Stack>
              <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1.3 }}>
                <Chip size="small" label={`${totalOf(deliverySummary)} despachos`} />
                <Chip size="small" label={`${deliverySummary.ok.length + deliverySummary.fail.length} pares`} />
                <Chip size="small" label={`${deliverySummary.pending.length} pendientes`} />
                <Chip size="small" label={`Faltantes: ${deliverySummary.sumA ? signed(deliverySummary.negativeDiff) : '—'} ${deliverySummary.pair.unit}`} sx={{ bgcolor: '#fbefed', color: '#99584f' }} />
                <Chip size="small" label={`Excedentes: ${deliverySummary.sumA ? signed(deliverySummary.positiveDiff) : '—'} ${deliverySummary.pair.unit}`} sx={{ bgcolor: '#edf3fa', color: '#376b9d' }} />
              </Stack>
            </Paper>

            {armSummary && (
              <Paper
                variant="outlined"
                sx={{
                  borderRadius: 2,
                  borderColor: '#d9e4f2',
                  overflow: 'hidden',
                  bgcolor: '#fff'
                }}
              >
                {/* Encabezado */}
                <Box
                  sx={{
                    px: 2,
                    py: 1,
                    background: 'linear-gradient(110deg, #e7effc 0%, #d2e1f8 100%)',
                    borderBottom: '1px solid #d5e0ef'
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    alignItems={{ xs: 'stretch', md: 'center' }}
                    justifyContent="space-between"
                    gap={1.5}
                  >
                    {/* Título y descripción */}
                    <Stack
                      direction="row"
                      spacing={1}
                      alignItems="flex-start"
                    >
                      <Box sx={{
                        color: '#1f5fbf',
                        display: 'flex',
                        mt: 0.15
                      }}>
                        <InsightsOutlinedIcon sx={{ fontSize: 22 }} />
                      </Box>

                      <Box>
                        <Typography sx={{
                          color: NAVY,
                          fontSize: 18,
                          fontWeight: 850,
                          lineHeight: 1.2
                        }}>
                          Desviación por brazo de despacho
                        </Typography>

                        <Typography sx={{
                          fontSize: 14,
                          color: '#5f6f86',
                          mt: 0.2
                        }}>
                          {armSummary.pair.label} ({armSummary.pair.unit})
                          {' · Referencia: '}
                          {FIELD_LABELS[armSummary.pair.a] || armSummary.pair.a}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      gap={1.2}
                      alignItems={{ xs: 'stretch', sm: 'center' }}
                      sx={{ flexShrink: 0 }}
                    >
                      <TextField
                        select
                        size="small"
                        label="Comparación por brazo"
                        value={armKey}
                        onChange={e => setArmKey(e.target.value)}
                        sx={{
                          width: { xs: '100%', sm: 320 },
                          '& .MuiOutlinedInput-root': {
                            bgcolor: '#ffffff',
                            fontSize: 13
                          },
                          '& .MuiInputLabel-root': {
                            fontSize: 12
                          }
                        }}
                      >
                        {ARM_PAIRS.map(pair => (
                          <MenuItem
                            key={pair.key}
                            value={pair.key}
                            sx={{ fontSize: 12 }}
                          >
                            {pair.label} ({pair.unit})
                          </MenuItem>
                        ))}
                      </TextField>

                      {/* Tolerancia independiente */}
                      <Tooltip
                        arrow
                        title={armIsMass
                          ? 'Tolerancia en kg por despacho.'
                          : 'Tolerancia porcentual sobre la medición de referencia.'
                        }
                      >
                        <TextField
                          size="small"
                          label={armIsMass ? 'Tolerancia ± (kg)' : 'Tolerancia ± (%)'}
                          value={armIsMass ? armToleranceKgText : armToleranceText}
                          onChange={e => {
                            const value = e.target.value;

                            if (!/^\d*[.,]?\d*$/.test(value)) return;

                            armIsMass
                              ? setArmToleranceKgText(value)
                              : setArmToleranceText(value);

                            const n = Number(value.replace(',', '.'));

                            if (
                              value.trim() &&
                              Number.isFinite(n) &&
                              n >= 0
                            ) {
                              armIsMass
                                ? setArmToleranceKg(n)
                                : setArmTolerance(n);
                            }
                          }}
                          onBlur={() => {
                            armIsMass
                              ? setArmToleranceKgText(String(armToleranceKg))
                              : setArmToleranceText(String(armTolerance));
                          }}
                          inputProps={{
                            inputMode: 'decimal',
                            style: {
                              textAlign: 'center',
                              fontWeight: 750
                            }
                          }}
                          sx={{
                            width: { xs: '100%', md: 150 },
                            flexShrink: 0,
                            '& .MuiOutlinedInput-root': {
                              bgcolor: '#ffffff',
                              fontSize: 13
                            },
                            '& .MuiInputLabel-root': {
                              fontSize: 12
                            }
                          }}
                        />
                      </Tooltip>
                    </Stack>
                  </Stack>
                </Box>

                {/* Área gráfica */}
                {armKey === 'arm_mc' && !armClientKgEnabled && (
                  <Alert
                    severity="info"
                    sx={{ mb: 1, '& .MuiAlert-message': { fontSize: 12 } }}
                  >
                    La masa recibida por el cliente no está habilitada
                    en el módulo principal. Los registros sin esta
                    medición no se evalúan.
                  </Alert>
                )}

                <Box sx={{ px: 2, pt: 1, pb: 1 }}>
                  <Box
                    sx={{
                      border: '1px solid #cbd8e8',
                      borderRadius: '5px',
                      background: 'linear-gradient(135deg, #f8faff 0%, #edf3fb 100%)',
                      px: 2,
                      pt: 1.2,
                      pb: 1.3,
                      overflowX: 'auto'
                    }}
                  >
                    <Box sx={{ minWidth: 1320, pl: '165px', pr: '455px' }}>

                      {/* Límites superiores de tolerancia */}
                      <Box sx={{ position: 'relative', height: 30 }}>
                        {(armIsMass ? [] : [-armLimit, armLimit]).map((v, i) => (
                          <Typography
                            key={`limit-${i}`}
                            sx={{
                              position: 'absolute',
                              left: `${50 + (v / armScale) * 50}%`,
                              transform: 'translateX(-50%)',
                              color: '#244d91',
                              fontSize: 13,
                              fontWeight: 900,
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {signed(v, 3)} %
                          </Typography>
                        ))}

                        {/* Encabezados de cumplimiento */}
                        <Box
                          sx={{
                            position: 'absolute',
                            left: 'calc(100% + 70px)',
                            width: '380px',
                            top: 0,
                            display: 'grid',
                            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                            alignItems: 'center',
                            textAlign: 'center'
                          }}
                        >
                          {['Total', 'Evaluados', 'No cumple', '% fuera'].map(label => (
                            <Typography
                              key={label}
                              sx={{
                                fontSize: 14,
                                fontWeight: 850,
                                color: NAVY,
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {label}
                            </Typography>
                          ))}
                        </Box>

                      </Box>

                      {/* Zona de trazado */}
                      <Box
                        sx={{
                          position: 'relative',
                          borderTop: '1px solid rgba(155, 173, 194, 0.35)',
                          borderBottom: '1px solid #aebdce',

                          '&::after': {
                            content: '""',
                            position: 'absolute',
                            left: 'calc(100% + 70px)',
                            width: '380px',
                            top: '-1px',
                            bottom: '-1px',
                            boxSizing: 'border-box',
                            borderTop: '1px solid rgba(155, 173, 194, 0.35)',
                            borderBottom: '1px solid #aebdce',
                            borderLeft: '1px solid #cbd8e8',
                            borderRight: '1px solid #cbd8e8',
                            pointerEvents: 'none'
                          }
                        }}
                      >

                        {/* Banda de tolerancia */}
                        <Box
                          sx={{
                            display: armIsMass ? 'none' : 'block',
                            position: 'absolute',
                            left: `${50 - (armLimit / armScale) * 50}%`,
                            width: `${(armLimit / armScale) * 100}%`,
                            top: 0,
                            bottom: 0,
                            bgcolor: 'rgba(124, 195, 145, 0.13)',
                            zIndex: 0
                          }}
                        />

                        {/* Cuadrícula vertical */}
                        {Array.from({ length: 11 }, (_, i) => (
                          <Box
                            key={`grid-${i}`}
                            sx={{
                              position: 'absolute',
                              left: `${i * 10}%`,
                              top: 0,
                              bottom: 0,
                              borderLeft: '1px solid rgba(155, 173, 194, 0.30)',
                              zIndex: 0
                            }}
                          />
                        ))}

                        {/* Líneas punteadas de tolerancia */}
                        {(armIsMass ? [] : [-armLimit, armLimit]).map((v, i) => (
                          <Box
                            key={`tol-${i}`}
                            sx={{
                              position: 'absolute',
                              left: `${50 + (v / armScale) * 50}%`,
                              top: 0,
                              bottom: 0,
                              borderLeft: '2px dashed #315ca8',
                              zIndex: 1
                            }}
                          />
                        ))}

                        {/* Barras y etiquetas */}
                        <Stack spacing={0} sx={{ position: 'relative', zIndex: 2 }}>
                          {armGraphStats.map((g) => {

                            const hasData = g.pct != null;
                            const within = hasData && (
                              armIsMass
                                ? Math.abs(g.diff / g.count) <= armToleranceKg
                                : Math.abs(g.pct) <= armLimit
                            );

                            const failPct = g.count
                              ? (g.fail * 100) / g.count
                              : null;

                            const leftPct = hasData
                              ? 50 + (Math.min(0, g.pct) / armScale) * 50
                              : 50;

                            const widthPct = hasData
                              ? (Math.abs(g.pct) / armScale) * 50
                              : 0;

                            return (
                              <Box
                                key={g.name}
                                sx={{
                                  position: 'relative',
                                  height: 38,
                                  display: 'flex',
                                  alignItems: 'center',
                                  borderBottom: '1px solid rgba(155, 173, 194, 0.25)',
                                  '&:last-child': { borderBottom: 'none' }
                                }}
                              >

                                {/* Nombre del brazo */}
                                <Typography
                                  sx={{
                                    position: 'absolute',
                                    right: 'calc(100% + 60px)',
                                    width: '110px',
                                    textAlign: 'right',
                                    color: '#23345c',
                                    fontSize: 13,
                                    fontWeight: 750,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                  }}
                                  title={g.name}
                                >
                                  {g.name === 'SIN REGISTRO'
                                    ? 'Sin registro'
                                    : /^\d+$/.test(g.name)
                                      ? `Brazo ${g.name}`
                                      : g.name}
                                </Typography>

                                <Tooltip
                                  arrow
                                  placement="bottom"
                                  slotProps={{
                                    tooltip: {
                                      sx: {
                                        bgcolor: NAVY
                                      }
                                    },
                                    arrow: {
                                      sx: {
                                        color: NAVY
                                      }
                                    }
                                  }}
                                  title={
                                    <Box sx={{ p: 0.5, fontSize: 12, lineHeight: 1.7 }}>

                                      <Typography sx={{ fontSize: 13, fontWeight: 800 }}>
                                        {g.name === 'SIN REGISTRO'
                                          ? 'Sin registro'
                                          : /^\d+$/.test(g.name)
                                            ? `Brazo ${g.name}`
                                            : g.name}
                                      </Typography>

                                      <Divider sx={{ my: 0.6, borderColor: '#ffffff40' }} />

                                      <div>  Desviación ponderada: {hasData ? `${signed(g.pct, 3)} %` : 'Sin datos'}</div>
                                      <div>
                                        {FIELD_LABELS[armSummary.pair.a] || armSummary.pair.a}: {
                                          hasData
                                            ? `${format(g.sumA, 2)} ${armSummary.pair.unit}`
                                            : 'Sin datos'
                                        }
                                      </div>
                                      <div>
                                        {FIELD_LABELS[armSummary.pair.b] || armSummary.pair.b}: {
                                          hasData
                                            ? `${format(
                                              g.sumA + g.diff * armSummary.pair.sign, 2
                                            )} ${armSummary.pair.unit}`
                                            : 'Sin datos'
                                        }
                                      </div>
                                      <div>
                                        Diferencia neta: {
                                          hasData
                                            ? `${signed(g.diff, 2)} ${armSummary.pair.unit}`
                                            : 'Sin datos'
                                        }
                                      </div>

                                      <Divider sx={{ my: 0.6, borderColor: '#ffffff40' }} />

                                      <div>Despachos evaluados: {g.count} de {g.total}</div>
                                      <div>Cumplen: {g.ok}</div>
                                      <div> No cumplen: {g.fail} {failPct != null ? ` (${format(failPct, 1)} %)` : ''} </div>
                                      <div>Sin datos: {g.missing}</div>
                                      {armSummary.pair.group === 'Destino' && (
                                        <div>Pendientes de recepción: {g.pending}</div>
                                      )}
                                    </Box>
                                  }
                                >
                                  <Box
                                    sx={{
                                      position: 'absolute',
                                      inset: 0,
                                      display: 'flex',
                                      alignItems: 'center',
                                      cursor: 'help'
                                    }}
                                  >

                                    {hasData ? (
                                      <>
                                        {/* Barra divergente */}
                                        <Box
                                          sx={{
                                            position: 'absolute',
                                            left: `${leftPct}%`,
                                            width: `${widthPct}%`,
                                            height: 22,
                                            background: within
                                              ? 'linear-gradient(180deg, #65c354 0%, #4ba63c 100%)'
                                              : 'linear-gradient(180deg, #fa8181 0%, #ec6267 100%)',
                                            borderRadius: g.pct < 0
                                              ? '4px 0 0 4px'
                                              : '0 4px 4px 0'
                                          }}
                                        />

                                        {/* Valor porcentual */}
                                        <Typography
                                          sx={{
                                            position: 'absolute',
                                            left: g.pct < 0
                                              ? `calc(${leftPct}% - 8px)`
                                              : `calc(${leftPct + widthPct}% + 8px)`,
                                            transform: g.pct < 0
                                              ? 'translateX(-100%)'
                                              : 'none',
                                            color: '#182334',
                                            fontSize: 13,
                                            fontWeight: 900,
                                            fontVariantNumeric: 'tabular-nums',
                                            whiteSpace: 'nowrap'
                                          }}
                                        >
                                          {signed(g.pct, 3)} %
                                        </Typography>
                                      </>
                                    ) : (
                                      <Typography
                                        sx={{
                                          position: 'absolute',
                                          left: 'calc(50% + 10px)',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: 0.8,
                                          fontSize: 12,
                                          fontWeight: 650,
                                          color: '#8993a0',
                                          whiteSpace: 'nowrap'
                                        }}
                                      >
                                        <Box
                                          component="span"
                                          sx={{
                                            width: 16,
                                            height: 13,
                                            bgcolor: '#b8bec4',
                                            borderRadius: '3px'
                                          }}
                                        />
                                        Sin datos
                                      </Typography>
                                    )}
                                  </Box>
                                </Tooltip>
                                {/* Indicadores de cumplimiento por brazo */}
                                <Box
                                  sx={{
                                    position: 'absolute',
                                    left: 'calc(100% + 70px)',
                                    width: '380px',
                                    top: 0,
                                    bottom: 0,
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                                    alignItems: 'center',
                                    textAlign: 'center',
                                    borderLeft: '1px solid #cbd8e8',
                                    borderBottom: '1px solid rgba(155, 173, 194, 0.25)',
                                    '& > *:not(:last-child)': {
                                      borderRight: '1px solid rgba(155, 173, 194, 0.25)',
                                      height: '100%',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center'
                                    }
                                  }}
                                >
                                  {/* Total de despachos */}
                                  <Typography
                                    sx={{
                                      fontSize: 12,
                                      fontWeight: 750,
                                      color: NAVY
                                    }}
                                  >
                                    {format(g.total, 0)}
                                  </Typography>

                                  {/* Despachos comparables */}
                                  <Tooltip
                                    title={`${g.missing} despachos sin datos comparables${armSummary.pair.group === 'Destino'
                                      ? ` · ${g.pending} pendientes de recepción`
                                      : ''
                                      }`}
                                  >
                                    <Typography
                                      sx={{
                                        fontSize: 12,
                                        fontWeight: 650,
                                        color: '#526579'
                                      }}
                                    >
                                      {format(g.count, 0)}
                                    </Typography>
                                  </Tooltip>

                                  {/* Despachos fuera de tolerancia */}
                                  <Typography
                                    sx={{
                                      fontSize: 13,
                                      fontWeight: 850,
                                      color: g.fail > 0 ? '#b42318' : '#347158'
                                    }}
                                  >
                                    {format(g.fail, 0)}
                                  </Typography>

                                  {/* Porcentaje de incumplimiento */}
                                  <Box
                                    sx={{
                                      mx: 1,
                                      py: 0.45,
                                      borderRadius: '5px',
                                      bgcolor: failPct == null
                                        ? '#e2e7ed'
                                        : failPct > 0
                                          ? '#fbe3e1'
                                          : '#dceee0'
                                    }}
                                  >
                                    <Typography
                                      sx={{
                                        fontSize: 12,
                                        fontWeight: 800,
                                        color: failPct == null
                                          ? '#667085'
                                          : failPct > 0
                                            ? '#b42318'
                                            : '#347158'
                                      }}
                                    >
                                      {failPct == null ? '—' : `${format(failPct, 1)} %`}
                                    </Typography>
                                  </Box>
                                </Box>
                              </Box>
                            );
                          })}

                          {!armStats.length && (
                            <Typography
                              sx={{
                                py: 3,
                                textAlign: 'center',
                                fontSize: 12,
                                color: '#667085'
                              }}
                            >
                              Sin despachos para analizar.
                            </Typography>
                          )}
                        </Stack>

                        {/* Eje central cero */}
                        <Box
                          sx={{
                            position: 'absolute',
                            left: '50%',
                            top: 0,
                            bottom: 0,
                            width: '2px',
                            bgcolor: '#263238',
                            transform: 'translateX(-50%)',
                            zIndex: 4,
                            pointerEvents: 'none'
                          }}
                        />
                      </Box>

                      {/* Escala horizontal */}
                      <Box sx={{ position: 'relative', height: 28, mt: 0.9 }}>
                        {Array.from({ length: 11 }, (_, i) => (
                          <Typography
                            key={`tick-${i}`}
                            sx={{
                              position: 'absolute',
                              left: `${i * 10}%`,
                              transform: 'translateX(-50%)',
                              fontSize: 11.5,
                              fontWeight: i === 5 ? 850 : 550,
                              color: '#344563',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {format(armScale * (i - 5) / 5, 3)} %
                          </Typography>
                        ))}
                      </Box>

                      {/* Título del eje horizontal */}
                      <Typography
                        sx={{
                          textAlign: 'center',
                          color: '#344563',
                          fontSize: 14,
                          fontWeight: 700,
                          mt: 0.2
                        }}
                      >
                        Δ porcentual ponderada (%)
                      </Typography>

                    </Box>
                  </Box>

                  {/* Leyenda */}
                  <Box
                    sx={{
                      mt: 1,
                      px: 1.5,
                      py: 0.9,
                      borderRadius: '5px',
                      background: 'linear-gradient(110deg, #edf3fc 0%, #e0eafb 100%)',
                      border: '1px solid #dce5f2'
                    }}
                  >
                    <Stack
                      direction={{ xs: 'column', md: 'row' }}
                      spacing={{ xs: 1, md: 3 }}
                      alignItems={{ xs: 'flex-start', md: 'center' }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 800, color: NAVY }}>
                        Leyenda:
                      </Typography>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 18, height: 12, borderRadius: 0.7, bgcolor: '#55b946' }} />
                        <Typography sx={{ fontSize: 14, color: '#44566f' }}>
                          Dentro de tolerancia ({armIsMass
                            ? `|Δ promedio| ≤ ${format(armToleranceKg)} kg`
                            : `|Δ| ≤ ${format(armLimit, 3)} %`})
                        </Typography>
                      </Stack>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 18, height: 12, borderRadius: 0.7, bgcolor: '#ef6c6c' }} />
                        <Typography sx={{ fontSize: 14, color: '#44566f' }}>
                          Fuera de tolerancia ({armIsMass
                            ? `|Δ promedio| > ${format(armToleranceKg)} kg`
                            : `|Δ| > ${format(armLimit, 3)} %`})
                        </Typography>
                      </Stack>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 18, height: 12, borderRadius: 0.7, bgcolor: '#b8b8b8' }} />
                        <Typography sx={{ fontSize: 14, color: '#44566f' }}>
                          Sin datos
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>
                </Box>
              </Paper>
            )}

            <GroupAnalysis key={`${deliverySummary.pair.key}-cliente`} summary={deliverySummary} dimension={DIMENSIONS[0]} groups={deliveryGroups.cliente} chart="diverging" />
            <GroupAnalysis key={`${deliverySummary.pair.key}-transportadora`} summary={deliverySummary} dimension={DIMENSIONS[1]} groups={deliveryGroups.transportadora} chart="stacked" />
          </> : <Alert severity="info">No hay comparaciones de recepción disponibles.</Alert>}

          <Box sx={{ borderBottom: '2px solid #715b98', pb: 1, pt: 1 }}>
            <Typography sx={{ fontSize: 18, color: NAVY, fontWeight: 850 }}>03 · Control operacional por recurso</Typography>
            <Typography sx={{ fontSize: 12, color: '#667085' }}>
              Brazo: comparación seleccionada en su gráfica.
              Placas y conductores: comparación de recepción seleccionada arriba.
            </Typography>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0,1fr))', lg: 'repeat(4, minmax(0,1fr))' }, gap: 1 }}>
            {[
              ['Placas registradas', deliveryGroups ? deliveryGroups.placa.filter(g => g.name !== 'SIN REGISTRO').length : '—'],
              ['Conductores registrados', deliveryGroups ? deliveryGroups.conductor.filter(g => g.name !== 'SIN REGISTRO').length : '—'],
              ['Brazos con registros', armStats.filter(g => g.name !== 'SIN REGISTRO').length],
              ['Brazos con Δ ponderada fuera', armSummary ? armStats.filter(g => g.name !== 'SIN REGISTRO' && g.pct != null && Math.abs(g.pct) > armLimit).length : '—']
            ].map(([label, value]) => <Paper key={label} variant="outlined" sx={{ p: 1.2, bgcolor: '#f0f5fc', borderColor: TONES.outline, borderRadius: 1.5 }}><Typography fontSize={11} color="#526579">{label}</Typography><Typography sx={{ color: NAVY, fontSize: 21, fontWeight: 850 }}>{value}</Typography></Paper>)}
          </Box>


          {deliverySummary && deliveryGroups && <Box sx={twoCols}>
            {DIMENSIONS.slice(2, 4).map(dimension => <GroupAnalysis key={`${deliverySummary.pair.key}-${dimension.field}`} summary={deliverySummary} dimension={dimension} groups={deliveryGroups[dimension.field]} />)}
          </Box>}
          <Box component="details" sx={{ ...panelSx, border: '1px solid #dbe4ef', p: 1.2 }}>
            <Typography component="summary" sx={{ cursor: 'pointer', fontSize: 12, fontWeight: 800, color: NAVY }}>Consultar detalle por brazo y cruce placa × conductor</Typography>
            <Stack spacing={1.2} sx={{ mt: 1 }}>
              {armSummary && (
                <GroupAnalysis
                  summary={armSummary}
                  dimension={{
                    singular: 'brazo de despacho',
                    description: `Comparación por brazo: ${armSummary.pair.label} (${armSummary.pair.unit}).`,
                    comparisonLabel: armSummary.pair.label
                  }}
                  groups={armStats}
                  color="#715b98"
                />
              )}
              {deliverySummary && deliveryGroups && <GroupAnalysis summary={deliverySummary} dimension={{ singular: 'placa × conductor', description: 'Cruce de recepción; no identifica por sí solo una causa.' }} groups={deliveryGroups.plateDriver} />}
            </Stack>
          </Box>
          {deliverySummary && deliveryGroups && <>
            <Box sx={{ borderBottom: '2px solid #376b9d', pb: 1, pt: 1 }}>
              <Typography sx={{ fontSize: 18, color: NAVY, fontWeight: 850 }}>04 · Explorador de mermas y tendencias</Typography>
              <Typography sx={{ fontSize: 12, color: '#667085' }}>Misma comparación de recepción: {deliverySummary.pair.label} ({deliverySummary.pair.unit}).</Typography>
            </Box>
            <TrendAndMatrix summary={deliverySummary} groups={deliveryGroups} />
            <Box component="details" sx={{ ...panelSx, border: '1px solid #dbe4ef', p: 1.2 }}>
              <Typography component="summary" sx={{ cursor: 'pointer', fontSize: 12, fontWeight: 800, color: NAVY }}>Consultar tablas completas por producto, destino y estado</Typography>
              <Stack spacing={1.2} sx={{ mt: 1 }}>{DIMENSIONS.slice(4).map(dimension => <GroupAnalysis key={`${deliverySummary.pair.key}-${dimension.field}`} summary={deliverySummary} dimension={dimension} groups={deliveryGroups[dimension.field]} />)}</Stack>
            </Box>
          </>}
        </Stack>

        <Box component="details" sx={{ mt: 2, ...panelSx, border: '1px solid #dbe4ef', p: 1.2 }}>
          <Typography component="summary" sx={{ cursor: 'pointer', color: NAVY, fontSize: 13, fontWeight: 850 }}>Trazabilidad individual · {selected?.pair.label || 'Sin comparación'}</Typography>
          {selected && (
            <Paper variant="outlined" sx={{ mt: 2, p: { xs: 1.4, md: 2 }, borderRadius: 2, borderColor: TONES.outline }}>
              <Typography sx={{ fontSize: 15, fontWeight: 850, color: NAVY }}>{selected.pair.label}</Typography>
              <Typography sx={{ fontSize: 11, color: '#667085', mt: 0.25 }}>
                Diferencia = segunda − primera. Unidad: {selected.pair.unit}. Tolerancia de esta categoría: ±{format(selected.tolerance, 3)} %.
              </Typography>
              <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mt: 1.2, mb: 1.2 }}>
                <Button size="small" variant={status === 'fail' ? 'contained' : 'outlined'} onClick={() => chooseStatus('fail')}
                  sx={{ bgcolor: status === 'fail' ? '#a9675f' : 'transparent', '&:hover': { bgcolor: status === 'fail' ? '#95574f' : '#faf2f0' }, color: status === 'fail' ? '#fff' : '#92554d', borderColor: '#ddb7b0', textTransform: 'none' }}>
                  No cumple ({selected.fail.length})
                </Button>
                <Button size="small" variant={status === 'ok' ? 'contained' : 'outlined'} onClick={() => chooseStatus('ok')}
                  sx={{ bgcolor: status === 'ok' ? '#548d76' : 'transparent', '&:hover': { bgcolor: status === 'ok' ? '#467963' : '#f0f8f3' }, color: status === 'ok' ? '#fff' : '#467963', borderColor: '#b6d5c3', textTransform: 'none' }}>
                  Cumple ({selected.ok.length})
                </Button>
                <Button size="small" variant={status === 'missing' ? 'contained' : 'outlined'} onClick={() => chooseStatus('missing')}
                  sx={{ bgcolor: status === 'missing' ? '#71869f' : 'transparent', '&:hover': { bgcolor: status === 'missing' ? '#5e7289' : '#f2f6fa' }, color: status === 'missing' ? '#fff' : '#5d7189', borderColor: '#c1cfdd', textTransform: 'none' }}>
                  Sin datos ({selected.missing.length})
                </Button>
                {selected.pair.group === 'Destino' && <Button size="small" variant={status === 'pending' ? 'contained' : 'outlined'} onClick={() => chooseStatus('pending')} sx={{ textTransform: 'none', color: status === 'pending' ? '#fff' : '#886226', bgcolor: status === 'pending' ? '#a77d3e' : 'transparent', borderColor: '#efdab0' }}>Pendiente recepción ({selected.pending.length})</Button>}
              </Stack>
              <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 1.3 }}>
                <Chip size="small" variant="outlined" label={`Cobertura: ${eligibleOf(selected) ? format(comparable * 100 / eligibleOf(selected), 1) : '—'} %`} />
                <Chip size="small" variant="outlined" label={`Diferencia neta comparable: ${signed(net)} ${selected.pair.unit}`} />
                <Chip size="small" variant="outlined" label={`Diferencia neta ponderada: ${netPct == null ? '—' : `${signed(netPct, 3)} %`}`} />
                <Chip
                  size="small"
                  variant="outlined"
                  label={`Diferencias positivas: ${audit?.count
                    ? `${signed(audit.positiveDiff)} ${selected.pair.unit}`
                    : '—'
                    }`}
                  sx={{
                    bgcolor: '#edf6f0',
                    color: '#347158',
                    borderColor: '#c5e2d2'
                  }}
                />

                <Chip
                  size="small"
                  variant="outlined"
                  label={`Diferencias negativas: ${audit?.count
                    ? `${signed(audit.negativeDiff)} ${selected.pair.unit}`
                    : '—'
                    }`}
                  sx={{
                    bgcolor: '#fbefed',
                    color: '#99584f',
                    borderColor: '#ebcfc9'
                  }}
                />

                <Chip
                  size="small"
                  variant="outlined"
                  label={`Desviación absoluta: ${audit?.count
                    ? `${format(audit.absoluteDiff)} ${selected.pair.unit}`
                    : '—'
                    }`}
                  sx={{
                    bgcolor: '#f9f2e8',
                    color: '#83653f',
                    borderColor: '#dfc9a8'
                  }}
                />
                <Tooltip title="El total neto puede ocultar diferencias positivas y negativas que se compensan; el cumplimiento se cuenta por despacho.">
                  <Typography sx={{ fontSize: 11, color: '#667085', alignSelf: 'center', cursor: 'help' }}>¿Por qué puede diferir del donut?</Typography>
                </Tooltip>
              </Stack>
              {selected.pair.key === 'fgf' && <Alert severity="info" sx={{ mb: 1.2, '& .MuiAlert-message': { fontSize: 11 } }}>Densidad implícita = masa / volumen del flujómetro. Se muestra junto a la densidad de laboratorio por despacho. Comparar únicamente a la misma temperatura de referencia; no es una prueba independiente de esta comparación.</Alert>}
              <TableContainer sx={{ maxHeight: 390, border: '1px solid #e5eaf1', borderRadius: 1.5 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      {['Fecha', 'Tiquete', 'Placa', 'Cliente', `${FIELD_LABELS[selected.pair.a] || selected.pair.a} (${selected.pair.unit})`, `${FIELD_LABELS[selected.pair.b] || selected.pair.b} (${selected.pair.unit})`, `Δ (${selected.pair.unit})`, 'Δ (%)', ...(selected.pair.key === 'fgf' ? ['Dens. flujómetro (kg/L)', 'Dens. lab (kg/L)'] : []), 'Revisar'].map(label => (
                        <TableCell key={label} sx={{ fontSize: 11, fontWeight: 800, bgcolor: '#f2f6fb', whiteSpace: 'nowrap' }}>{label}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visible.map(item => (
                      <TableRow key={item.row.id} hover>
                        <TableCell sx={{ fontSize: 11 }}>{item.row.ident?.fecha || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 11 }}>{item.row.ident?.tiquete || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 11 }}>{item.row.ident?.placa || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 11, minWidth: 150 }}>{item.row.ident?.cliente || '—'}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 11 }}>{item.hasA === false ? '—' : format(item.a)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 11 }}>{item.hasB === false ? '—' : format(item.b)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 11 }}>{item.diff == null ? '—' : signed(item.diff)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 11, fontWeight: 750 }}>{item.percentage == null ? '—' : `${signed(item.percentage, 3)} %`}</TableCell>
                        {selected.pair.key === 'fgf' && <>
                          <TableCell align="right" sx={{ fontSize: 11 }}>{valid(item.row.v?.fluKg) && valid(item.row.v?.fluL) ? format(item.row.v.fluKg / item.row.v.fluL, 5) : '—'}</TableCell>
                          <TableCell align="right" sx={{ fontSize: 11 }}>{format(item.row.v?.density, 5)}</TableCell>
                        </>}
                        <TableCell>
                          <Tooltip title="Abrir las mediciones originales del despacho">
                            <span><IconButton size="small" disabled={!onInspect} onClick={() => onInspect?.(item.row)}><VisibilityOutlinedIcon fontSize="small" /></IconButton></span>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                    {!visible.length && <TableRow><TableCell colSpan={selected.pair.key === 'fgf' ? 11 : 9} sx={{ py: 3, textAlign: 'center', fontSize: 12, color: '#667085' }}>No hay despachos en esta categoría.</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </TableContainer>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1 }}>
                <Typography sx={{ fontSize: 11, color: '#667085' }}>{selectedItems.length ? `${currentPage * pageSize + 1}–${Math.min((currentPage + 1) * pageSize, selectedItems.length)} de ${selectedItems.length}` : '0 registros'}</Typography>
                <Stack direction="row" gap={1}>
                  <Button size="small" disabled={currentPage === 0} onClick={() => setPage(x => x - 1)}>Anterior</Button>
                  <Button size="small" disabled={currentPage >= pageCount - 1} onClick={() => setPage(x => x + 1)}>Siguiente</Button>
                </Stack>
              </Stack>
              {status === 'pending' && <Alert severity="info" variant="outlined" sx={{ mt: 1.3, fontSize: 12 }}>Despachos con recepción sin registrar y estado operativo pendiente. No se incluyen en la cobertura elegible ni en el cumplimiento.</Alert>}
              {status === 'missing' && <Alert severity="info" variant="outlined" sx={{ mt: 1.3, fontSize: 12 }}>“Sin datos” incluye los despachos donde falta una o las dos mediciones, o sus valores no son válidos. No se consideran incumplimientos ni se sustituyen por cero.</Alert>}
            </Paper>
          )}
        </Box>
        <Typography sx={{ fontSize: 11, color: '#667085', mt: 1.6 }}>
          Clasificación: cumple cuando |100 × (segunda − primera) / primera| ≤ tolerancia; no cumple cuando la supera; sin datos cuando falta alguna medición válida.
          Los segmentos de las donas utilizan todos los despachos filtrados; el centro usa solo pares completos. La cobertura excluye pendientes de recepción. Las sumatorias utilizan exclusivamente pares completos. Programado/facturado procede de volumen_despachar; verificar contra la factura real. Comparar volúmenes a igual temperatura de referencia.
          El umbral es exploratorio: debe contrastarse con tolerancias aprobadas para cada instrumento y tipo de comparación. No se infieren pérdidas físicas a partir de estas diferencias.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ borderTop: '1px solid #e1e8f1', px: 3 }}>
        <Button onClick={onClose}>Cerrar diagnóstico</Button>
      </DialogActions>

      <ModalInfoComparacion
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
      />

      <ComparisonDetailDialog
        open={Boolean(detailSummary)}
        summary={detailSummary}
        tolerance={detailSummary?.tolerance ?? 0.2}
        onClose={() => setDetailKey(null)}
        onInspect={onInspect}
      />
    </Dialog>
  );
}
