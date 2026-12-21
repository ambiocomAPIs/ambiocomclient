import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TablePagination, TextField, Tooltip, Typography,
  Switch
} from '@mui/material';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import TroubleshootOutlinedIcon from '@mui/icons-material/TroubleshootOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import OpenInFullRoundedIcon from '@mui/icons-material/OpenInFullRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import FactoryOutlinedIcon from '@mui/icons-material/FactoryOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import ModalInfoComparacion from './ModalInfoComparacion';

import { Doughnut as BaseDoughnut, Pie as BasePie, Line as BaseLine, Bar as BaseBar } from 'react-chartjs-2';
import { ThemeProvider, useTheme } from '@mui/material/styles';
import { createDiagnosticTheme, useDiagnosticColors, useDiagnosticChartOptions } from './diagnosticoTheme';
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
  const { paint } = useDiagnosticColors();
  const TONES = diagnosticTones(paint);
  const total = totalOf(summary);
  const chartData = {
    labels: CATEGORIES.map(c => c.label),
    datasets: [{
      data: total ? CATEGORIES.map(c => summary[c.key].length) : [1],
      backgroundColor: total ? CATEGORIES.map(c => TONES[c.key]) : [paint("#e6ebf2", 'fill')],
      borderColor: paint("#fff", 'chartBorder'),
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
        <Typography sx={{ fontSize: size > 160 ? 26 : 18, fontWeight: 850, color: paint(NAVY, 'text'), lineHeight: 1.1 }}>
          {summary.ok.length + summary.fail.length ? `${format(summary.ok.length * 100 / (summary.ok.length + summary.fail.length), 1)}%` : '—'}
        </Typography>
        <Typography sx={{ fontSize: 12, color: paint("#667085", 'text'), textAlign: 'center' }}>cumple</Typography>
      </Stack>
    </Box>
  );
}

function CountLegend({ summary }) {
  const { paint } = useDiagnosticColors();
  const TONES = diagnosticTones(paint);
  const items = CATEGORIES.filter(c => c.key !== 'pending' || summary.pair.group === 'Destino').map(c => ({ label: c.label, count: summary[c.key].length, color: TONES[c.key] }));
  return (
    <Stack spacing={0.65} sx={{ flex: '0 0 auto', minWidth: 115 }}>
      {items.map(item => (
        <Stack key={item.label} direction="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Stack direction="row" alignItems="center" gap={0.75}>
            <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.color, flexShrink: 0 }} />
            <Typography sx={{ fontSize: 13, color: paint("#526176", 'text') }}>{item.label}</Typography>
          </Stack>
          <Typography sx={{ fontSize: 15, fontWeight: 800, color: paint(NAVY, 'text'), fontVariantNumeric: 'tabular-nums' }}>
            {format(item.count, 0)}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}

function ComparisonCard({ summary, selected, onSelect, onOpenDetail }) {
  const { paint } = useDiagnosticColors();
  const TONES = diagnosticTones(paint);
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
        bgcolor: selected ? paint("#f3f7fd", 'fill') : paint("#fff", 'fill'),
        borderColor: selected ? paint("#8daed6", 'border') : TONES.outline,
        boxShadow: selected ? paint("0 0 0 1px #8daed6", 'border') : 'none',
        transition: 'border-color .15s, background-color .15s',
        '&:hover': { borderColor: paint("#91b1d6", 'border'), bgcolor: paint("#f8fbff", 'fill') }
      }}
    >
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1}>
        <Typography sx={{ fontSize: 14, fontWeight: 800, color: paint(NAVY, 'text'), minHeight: 0, lineHeight: 1.25 }}>
          {summary.pair.label} ({summary.pair.unit})
        </Typography>
        <Stack direction="row" alignItems="center" spacing={0.4} flexShrink={0}>
          {selected && <Chip size="small" label="Seleccionado" sx={{ height: 20, fontSize: 11, bgcolor: paint("#e4edf9", 'fill'), color: paint(NAVY, 'text') }} />}
          <Tooltip title="Ver los registros de esta gráfica (también con doble clic)">
            <IconButton
              size="small"
              aria-label={`Ver datos de ${summary.pair.label}`}
              onClick={event => {
                event.stopPropagation();
                onOpenDetail();
              }}
              onDoubleClick={event => event.stopPropagation()}
              sx={{ color: paint("#536d90", 'text'), border: paint("1px solid #dce6f2", 'border'), bgcolor: paint("#f7faff", 'fill'), '&:hover': { bgcolor: paint("#eaf2fd", 'fill') } }}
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
        <Typography sx={{ fontSize: 13.5, color: paint("#667085", 'text') }}>
          Cobertura: <strong>{eligibleOf(summary) ? format(comparable * 100 / eligibleOf(summary), 1) : '—'} %</strong>
        </Typography>
        <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: paint("#526176", 'text') }}>
          {comparable} de {eligibleOf(summary)} elegibles
        </Typography>
      </Stack>
      <Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={0.5} sx={{ mt: 0.5 }}>
        <Typography sx={{ fontSize: 13.5, color: paint("#53657c", 'text') }}>Δ neta: <strong>{comparable ? signed(summary.sumB - summary.sumA) : '—'} {summary.pair.unit}</strong></Typography>
        <Typography sx={{ fontSize: 13.5, color: paint("#53657c", 'text') }}>Δ absoluta: <strong>{comparable ? format(summary.positiveDiff - summary.negativeDiff) : '—'} {summary.pair.unit}</strong></Typography>
      </Stack>
      {summary.pair.key === 'gg' && <Typography sx={{ mt: 0.5, fontSize: 12, color: paint("#667085", 'text') }}>Equivalente a masa vs. masa cuando existe densidad.</Typography>}
    </Paper>
  );
}

// Resumen compacto ubicado como quinto elemento de la fila de indicadores.
// Solo presenta las clasificaciones existentes; no modifica sus cálculos.
function MiniPieDetalle({ summary }) {
  const { paint } = useDiagnosticColors();
  const TONES = diagnosticTones(paint);
  if (!summary) return null;

  const total = totalOf(summary);

  const data = {
    labels: CATEGORIES.map(c => c.label),
    datasets: [{
      data: total ? CATEGORIES.map(c => summary[c.key].length) : [1],
      backgroundColor: total
        ? CATEGORIES.map(c => TONES[c.key])
        : [paint("#e6ebf2", 'fill')],
      borderColor: paint("#fff", 'chartBorder'),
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
        bgcolor: paint("#fff", 'fill'),
        borderColor: paint("#dce6f0", 'border'),
      }}
    >
      <Typography sx={{ color: paint(NAVY, 'text'), fontSize: 12, fontWeight: 800, mb: 0.5 }}>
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
              <Typography sx={{ color: paint("#526176", 'text'), fontSize: 11, whiteSpace: 'nowrap' }}>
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
  const { paint, mode } = useDiagnosticColors();
  const TONES = diagnosticTones(paint);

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
    ok: { bg: paint("#eaf6ef", 'fill'), color: paint("#347158", 'text'), border: paint("#c5e2d2", 'border'), dot: TONES.ok },
    fail: { bg: paint("#fbf0ee", 'fill'), color: paint("#99584f", 'text'), border: paint("#ebcfc9", 'border'), dot: TONES.fail },
    missing: { bg: paint("#eff3f8", 'fill'), color: paint("#5b7089", 'text'), border: paint("#d9e1eb", 'border'), dot: TONES.missing },
    pending: { bg: paint("#fff6e5", 'fill'), color: paint("#886226", 'text'), border: paint("#efdab0", 'border'), dot: TONES.pending }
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
    { name: 'Despachos evaluados', value: format(fullCount, 0), detail: `${eligible} elegibles · ${summary.pending.length} pendientes`, color: paint(NAVY, 'text'), bg: paint("#f5f8fc", 'fill'), border: paint("#dce6f0", 'border') },
    { name: 'Cumplen tolerancia', value: format(summary.ok.length, 0), detail: `${complianceComparable == null ? '—' : format(complianceComparable, 1) + ' %'} comparables`, color: paint("#36755b", 'text'), bg: paint("#f0f8f3", 'fill'), border: paint("#d2e8d9", 'border') },
    { name: 'Fuera de tolerancia', value: format(summary.fail.length, 0), detail: `Fuera de ±${format(tolerance, 3)} %`, color: paint("#9a5b51", 'text'), bg: paint("#fcf4f2", 'fill'), border: paint("#efd8d3", 'border') },
    { name: 'Sin datos comparables', value: format(summary.missing.length, 0), detail: `Cobertura elegible: ${coverage == null ? '—' : format(coverage, 1) + ' %'}`, color: paint("#5b7089", 'text'), bg: paint("#f2f5f9", 'fill'), border: paint("#dee5ed", 'border') }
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
      <DialogTitle sx={{ px: { xs: 2, md: 3 }, py: 2.1, bgcolor: paint("#f8fafc", 'fill'), borderBottom: paint("1px solid #dfe7f1", 'border') }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ minWidth: 0 }}>
            <Box sx={{ width: 42, height: 42, display: 'grid', placeItems: 'center', borderRadius: 2, flexShrink: 0, bgcolor: paint("#e6eef9", 'fill'), color: paint(NAVY, 'text') }}>
              <TroubleshootOutlinedIcon sx={{ fontSize: 23 }} />
            </Box>
            <Box sx={{ minWidth: 0 }}>

              <Typography sx={{ fontSize: 12, letterSpacing: 1.3, fontWeight: 850, color: paint("#7086a3", 'text'), mb: 0.4 }}>
                AUDITORÍA DE MEDICIONES · DETALLE DE COMPARACIÓN
              </Typography>
              <Typography sx={{ fontSize: { xs: 18, md: 22 }, fontWeight: 850, color: paint(NAVY, 'text'), lineHeight: 1.25 }}>
                {summary?.pair.label || 'Detalle de comparación'}
              </Typography>

            </Box>
          </Stack>
          <Stack direction="row" alignItems="flex-start" spacing={1.2} sx={{ flexShrink: 0 }}>
            <Tooltip title="Cerrar detalle">
              <IconButton onClick={onClose} aria-label="Cerrar datos de la gráfica" sx={{ border: paint("1px solid #dde5ef", 'border'), bgcolor: paint("#fff", 'fill'), flexShrink: 0, '&:hover': { bgcolor: paint("#eff3f8", 'fill') } }}>
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ p: { xs: 1.5, md: 3 }, bgcolor: paint("#f7f9fc", 'fill') }}>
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
                  <Typography sx={{ fontSize: 12, color: paint("#586981", 'text'), fontWeight: 700 }}>
                    {kpi.name}
                  </Typography>
                  <Typography sx={{ mt: 0.45, color: kpi.color, fontSize: { xs: 24, md: 25 }, lineHeight: 1.1, fontWeight: 850, fontVariantNumeric: 'tabular-nums' }}>
                    {kpi.value}
                  </Typography>
                  <Typography sx={{ fontSize: 12, mt: 0.55, color: paint("#697b90", 'text') }}>
                    {kpi.detail}
                  </Typography>
                </Paper>
              ))}
              <Box sx={{ minWidth: 0, gridColumn: { xs: '1 / -1', md: 'auto' } }}>
                <MiniPieDetalle summary={summary} />
              </Box>
            </Box>
            <Paper variant="outlined" sx={{ borderRadius: 2, px: 2, py: 1.5, borderColor: paint("#dfe7f1", 'border'), bgcolor: paint("#fff", 'fill') }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" gap={1.2} sx={{ mb: 1.1 }}>
                <Box>
                  <Typography sx={{ fontSize: 14, color: paint(NAVY, 'text'), fontWeight: 800 }}>Distribución de resultados</Typography>
                  <Typography sx={{ fontSize: 12, color: paint("#718096", 'text') }}>Clasificación de los {format(fullCount, 0)} despachos que componen la gráfica</Typography>
                </Box>
                <Chip size="small" variant="outlined" label={`Tolerancia de análisis: ±${format(tolerance, 3)} %`} sx={{ borderColor: paint("#d7e1ee", 'border'), bgcolor: paint("#f7f9fc", 'fill'), color: paint(NAVY, 'text'), fontWeight: 750 }} />
              </Stack>
              <Box sx={{ height: 9, borderRadius: 5, display: 'flex', bgcolor: paint("#e9eef4", 'fill'), overflow: 'hidden' }}>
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
                    <Typography sx={{ color: paint("#65768a", 'text'), fontSize: 13 }}>{item.label} <strong>{format(item.count, 0)}</strong></Typography>
                  </Stack>
                ))}
              </Stack>
            </Paper>
            <Paper variant="outlined" sx={{ borderRadius: 2, borderColor: paint("#dfe7f1", 'border'), bgcolor: paint("#fff", 'fill'), overflow: 'hidden' }}>
              <Box sx={{ px: 2, pt: 1.8, pb: 1.5, borderBottom: paint("1px solid #edf1f6", 'border') }}>
                <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={1.3}>
                  <Box>
                    <Typography sx={{ fontSize: 15, fontWeight: 850, color: paint(NAVY, 'text') }}>Trazabilidad de los despachos</Typography>
                  </Box>
                  <TextField
                    size="small"
                    value={query}
                    onChange={event => { setQuery(event.target.value); setDetailPage(0); }}
                    placeholder="Buscar tiquete, placa o cliente"
                    inputProps={{ 'aria-label': 'Buscar registros del gráfico' }}
                    sx={{ width: { xs: '100%', md: 265 }, '& .MuiOutlinedInput-root': { bgcolor: paint("#fafcfe", 'fill'), fontSize: 13.5 } }}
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
                          textTransform: 'none', borderRadius: 1.5, fontSize: 13,
                          px: 1.4, fontWeight: 750, minHeight: 31,
                          bgcolor: active ? (tone?.color || paint(NAVY, 'fill')) : paint("#fff", 'fill'),
                          borderColor: tone?.border || paint("#d8e2ef", 'border'),
                          color: active ? (mode === 'dark' && tone ? '#101827' : '#fff') : (tone?.color || paint(NAVY, 'text')),
                          '&:hover': { bgcolor: active ? (tone?.color || paint("#344d7c", 'fill')) : (tone?.bg || paint("#f3f7fc", 'fill')) }
                        }}
                      >
                        {option.label} · {format(option.count, 0)}
                      </Button>
                    );
                  })}
                </Stack>
              </Box>
              <TableContainer sx={{ maxHeight: '43vh' }}>
                <Table size="small" stickyHeader sx={{ minWidth: 920, '& .MuiTableCell-root': { borderColor: paint("#edf1f6", 'border') } }}>
                  <TableHead>
                    <TableRow>
                      {['Fecha', 'Tiquete', `${firstLabel} (${unit})`, `${secondLabel} (${unit})`, `Δ (${unit})`, 'Δ (%)', ...(summary.pair.key === 'fgf' ? ['Dens. flujómetro (kg/L)', 'Dens. lab (kg/L)'] : []), 'Evaluación', ...(onInspect ? ['Detalle'] : [])].map((label, index) => (
                        <TableCell key={label} align={index >= 2 && index <= (summary.pair.key === 'fgf' ? 7 : 5) ? 'right' : 'left'} sx={{ color: paint("#465b76", 'text'), fontWeight: 850, fontSize: 12, bgcolor: paint("#edf3fa", 'fill'), whiteSpace: 'nowrap', height: 42, borderBottom: paint("2px solid #d4dfed !important", 'border') }}>
                          {label}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visibleEntries.map((item, index) => (
                      <TableRow key={item.row.id} hover sx={{ bgcolor: index % 2 ? paint("#fbfcfe", 'fill') : paint("#fff", 'fill'), '&:hover': { bgcolor: paint("#f1f6fc !important", 'fill') } }}>
                        <TableCell sx={{ fontSize: 13, whiteSpace: 'nowrap', color: paint("#607187", 'text') }}>{item.row.ident?.fecha || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 13, fontWeight: 800, color: paint(NAVY, 'text'), whiteSpace: 'nowrap' }}>{item.row.ident?.tiquete || '—'}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>{valid(item.a) ? format(item.a) : '—'}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>{valid(item.b) ? format(item.b) : '—'}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 13, color: paint("#435571", 'text'), fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{item.diff == null ? '—' : signed(item.diff)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 13, fontVariantNumeric: 'tabular-nums', fontWeight: 850, color: item.category === 'fail' ? paint("#a26156", 'text') : paint("#4b617a", 'text') }}>
                          {item.percentage == null ? '—' : `${signed(item.percentage, 3)} %`}
                        </TableCell>
                        {summary.pair.key === 'fgf' && <>
                          <TableCell align="right" sx={{ fontSize: 13 }}>{valid(item.row.v?.fluKg) && valid(item.row.v?.fluL) ? format(item.row.v.fluKg / item.row.v.fluL, 5) : '—'}</TableCell>
                          <TableCell align="right" sx={{ fontSize: 13 }}>{format(item.row.v?.density, 5)}</TableCell>
                        </>}
                        <TableCell>
                          <Tooltip
                            title={item.category === 'missing'
                              ? `Primera: ${measurementIssue(item.a) || 'válida'} · Segunda: ${measurementIssue(item.b) || 'válida'}`
                              : item.category === 'pending' ? 'Recepción aún no registrada; estado operativo pendiente.' : ''}
                          >
                            <Chip size="small" label={labels[item.category]} sx={{ height: 23, border: `1px solid ${tones[item.category].border}`, borderRadius: 1.2, fontSize: 12, fontWeight: 800, bgcolor: tones[item.category].bg, color: tones[item.category].color }} />
                          </Tooltip>
                        </TableCell>
                        {onInspect && (
                          <TableCell>
                            <Tooltip title="Abrir detalle original del despacho">
                              <IconButton size="small" onClick={() => { onClose(); onInspect(item.row); }} aria-label="Ver despacho" sx={{ color: paint("#56789d", 'text'), border: paint("1px solid #e0e8f2", 'border'), borderRadius: 1.2, bgcolor: paint("#f7faff", 'fill') }}>
                                <VisibilityOutlinedIcon sx={{ fontSize: 17 }} />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                    {!visibleEntries.length && (
                      <TableRow><TableCell colSpan={(onInspect ? 8 : 7) + (summary.pair.key === 'fgf' ? 2 : 0)} align="center" sx={{ py: 4, fontSize: 13.5, color: paint("#708097", 'text') }}>No hay despachos para los filtros aplicados.</TableCell></TableRow>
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
                sx={{ borderTop: paint("1px solid #e8edf4", 'border'), '.MuiTablePagination-toolbar': { minHeight: 48 } }}
              />
            </Paper>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ borderTop: paint("1px solid #dfe7f1", 'border'), px: 3, py: 1.4, bgcolor: paint("#fafbfd", 'fill') }}>
        <Typography sx={{ mr: 'auto', fontSize: 12, color: paint("#79899e", 'text') }}>Conciliación de despachos · Coclí</Typography>
        <Button onClick={onClose} variant="contained" sx={{ textTransform: 'none', bgcolor: paint(NAVY, 'fill'), ...(mode === 'dark' ? { color: '#fff' } : {}), px: 3, borderRadius: 1.5, '&:hover': { bgcolor: paint("#344d7c", 'fill') } }}>Cerrar detalle</Button>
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
  fontSize: 13,
  fontWeight: 800,
  color: NAVY,
  bgcolor: '#eaf0f8',
  whiteSpace: 'nowrap',
  py: 1,
  px: 1,
  borderBottom: '2px solid #dbe4ef'
};

const groupCell = {
  fontSize: 13,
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
  const { paint } = useDiagnosticColors();
  const { panelSx, panelHeader } = diagnosticStyles(paint);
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
          bgcolor: paint("#f5f8fc", 'fill'),
          px: 1.8,
          py: 1.2
        }}
      >
        <Typography
          sx={{
            fontSize: 15,
            fontWeight: 850,
            color: paint(NAVY, 'text')
          }}
        >
          {title}
        </Typography>

        {description && (
          <Typography
            sx={{
              fontSize: 13,
              color: paint("#667085", 'text'),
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
  const { paint } = useDiagnosticColors();
  const TONES = diagnosticTones(paint);
  const { groupHead, groupCell } = diagnosticStyles(paint);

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
      { label: `${negativeLabel} (${unit})`, data: top.map(g => g.negative), backgroundColor: paint("#de938c", 'fill'), stack: 'delta' },
      { label: `${positiveLabel} (${unit})`, data: top.map(g => g.positive), backgroundColor: paint("#78a8d6", 'fill'), stack: 'delta' }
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
          color: paint("#526176", 'text'),
          font: {
            size: 12,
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
          if (chart === 'stacked') return paint("#344054", 'text');

          return ctx.datasetIndex === 0
            ? paint("#99584f", 'text')
            : paint("#376b9d", 'text');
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
          size: 12,
          weight: '600',
          lineHeight: 1.15
        }
      },

      tooltip: {
        backgroundColor: paint("#23345c", 'fill'),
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
          color: paint("#edf1f6", 'text')
        },

        border: {
          display: false
        },

        ticks: {
          color: paint("#667085", 'text'),
          font: { size: 12 },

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
          color: paint("#465b76", 'text'),
          font: {
            size: 12,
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
        <TextField select size="small" label="Ordenar por" value={sort} onChange={e => { setSort(e.target.value); setPage(0); }} sx={{ minWidth: 180, '& .MuiInputBase-root': { fontSize: 13 } }}>
          {[
            ['absolute', 'Desviación absoluta'], ['negative', 'Mayor diferencia negativa'], ['positive', 'Mayor diferencia positiva'], ['pct', 'Magnitud Δ ponderada'], ['fail', 'Cantidad fuera de tolerancia'], ['rate', '% fuera de tolerancia'], ['total', 'Cantidad de despachos'], ['name', 'Nombre']
          ].map(([value, label]) => <MenuItem key={value} value={value} sx={{ fontSize: 13.5 }}>{label}</MenuItem>)}
        </TextField>
        <Button size="small" onClick={() => setExpanded(v => !v)} sx={{ textTransform: 'none', color: paint(color, 'text'), fontSize: 13 }}>{expanded ? 'Vista compacta' : 'Más columnas'}</Button>
      </Stack>
      <TableContainer
        sx={{
          border: paint("1px solid #e2e8f0", 'border'),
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
            bgcolor: paint("#c3cfe0", 'fill'),
            borderRadius: 8
          },

          '&::-webkit-scrollbar-track': {
            bgcolor: paint("#f5f7fa", 'fill')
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
                    bgcolor: paint("#f7f9fc", 'fill')
                  },

                  '&:hover': {
                    bgcolor: paint("#edf3fc !important", 'fill')
                  },

                  '& .MuiTableCell-root': {
                    borderBottom: paint("1px solid #edf1f6", 'border')
                  }
                }}
              >
                <TableCell sx={{ ...groupCell, px: .7, fontWeight: 750, color: paint(NAVY, 'text'), whiteSpace: 'normal', minWidth: 94, overflowWrap: 'anywhere' }}>{g.name}</TableCell>
                <TableCell align="right" sx={groupCell}>{g.total}</TableCell>
                <TableCell align="right" sx={groupCell}><Tooltip title={`${g.ok} cumplen · ${g.count} pares · ${g.missing} sin datos · ${g.pending} pendientes`}><Box component="span" sx={{ px: .55, py: .3, borderRadius: .7, bgcolor: g.compliance == null ? paint("#f1f5f9", 'fill') : g.fail ? paint("#f0f4fa", 'fill') : paint("#edf6f0", 'fill'), color: g.compliance == null ? paint("#667085", 'text') : g.fail ? paint("#526579", 'text') : paint("#347158", 'text'), fontWeight: 750 }}>{format(g.compliance, 1)}</Box></Tooltip></TableCell>
                <TableCell align="right" sx={groupCell}>{g.fail}</TableCell>
                <TableCell align="right" sx={{ ...groupCell, color: paint("#99584f", 'text') }}>{signed(g.count ? g.negative : null)}</TableCell>
                <TableCell align="right" sx={{ ...groupCell, color: paint("#376b9d", 'text') }}>{signed(g.count ? g.positive : null)}</TableCell>
                <TableCell align="right" sx={groupCell}><Box component="span" sx={{ px: .6, py: .3, borderRadius: .5, fontWeight: 800, bgcolor: g.pct == null ? paint("#f1f5f9", 'fill') : Math.abs(g.pct) > summary.tolerance ? paint("#fbefed", 'fill') : paint("#edf6f0", 'fill'), color: g.pct == null ? paint("#667085", 'text') : Math.abs(g.pct) > summary.tolerance ? paint("#99584f", 'text') : paint("#347158", 'text') }}>{signed(g.pct, 3)}</Box></TableCell>
                {expanded && [g.count, g.missing, ...(isDestination ? [g.pending] : []), format(g.coverage, 1), signed(g.net), format(g.absolute)].map((v, i) => <TableCell key={i} align="right" sx={groupCell}>{v}</TableCell>)}
              </TableRow>
            ))}
            {!ordered.length && <TableRow><TableCell colSpan={tableHeaders.length} sx={{ p: 2, color: paint("#667085", 'text'), fontSize: 13.5 }}>Sin registros.</TableCell></TableRow>}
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
          borderTop: paint("1px solid #e8edf4", 'border'),

          '& .MuiTablePagination-toolbar': {
            minHeight: 42,
            pl: 0,
            flexWrap: 'wrap'
          },

          '& .MuiTablePagination-displayedRows, & .MuiTablePagination-selectLabel': {
            fontSize: 13,
            color: paint("#526176", 'text')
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
                  color: paint("#b9c6d6", 'text')
                }}
              />

              <Typography
                sx={{
                  fontSize: 13.5,
                  color: paint("#667085", 'text')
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

function TrendAndMatrix({ summary, groups, onInspect }) {
  const { paint, mode } = useDiagnosticColors();
  const { groupHead, groupCell, panelSx } = diagnosticStyles(paint);

  const unit = summary.pair.unit;
  const [selectedClient, setSelectedClient] = useState(null);

  const comparableClients = groups.cliente.filter(
    g => g.count > 0 && g.name !== 'SIN REGISTRO'
  );

  const complianceClients = [...comparableClients]
    .sort((a, b) =>
      b.fail / b.count - a.fail / a.count ||
      b.count - a.count ||
      a.name.localeCompare(b.name, 'es')
    )
    .slice(0, 10);

  const impactClients = [...comparableClients]
    .sort((a, b) =>
      a.negative - b.negative ||
      b.absolute - a.absolute ||
      b.count - a.count
    )
    .slice(0, 10);

  const clients = [...groups.cliente]
    .filter(g => g.count)
    .sort((a, b) => b.absolute - a.absolute)
    .slice(0, 8);

  const destinations = [...groups.destino]
    .filter(g => g.count)
    .sort((a, b) => b.absolute - a.absolute)
    .slice(0, 8);

  const matrix = new Map(
    groups.clientDestination.map(g => [g.id, g])
  );

  const clientDetailSummary = useMemo(() => {
    if (!selectedClient) return null;

    const matchesClient = item =>
      (
        String(item.row.ident?.cliente ?? '')
          .trim()
          .toLocaleUpperCase('es-CO') || 'SIN REGISTRO'
      ) === selectedClient;

    const result = {
      ...summary,
      pair: {
        ...summary.pair,
        label: `${summary.pair.label} · ${selectedClient}`
      },
      ok: summary.ok.filter(matchesClient),
      fail: summary.fail.filter(matchesClient),
      missing: summary.missing.filter(matchesClient),
      pending: summary.pending.filter(matchesClient),
      sumA: 0,
      sumB: 0,
      positiveDiff: 0,
      negativeDiff: 0
    };

    [...result.ok, ...result.fail].forEach(item => {
      result.sumA += item.a;
      result.sumB += item.b;
      result.positiveDiff += Math.max(0, item.diff);
      result.negativeDiff += Math.min(0, item.diff);
    });

    return result;
  }, [summary, selectedClient]);

  const clientLabel = name =>
    name.length > 30 ? `${name.slice(0, 27)}...` : name;

  const clientChartTooltip = g => [
    `Despachos totales: ${g.total}`,
    `Despachos comparables: ${g.count}`,
    `Cumplen: ${g.ok}`,
    `No cumplen: ${g.fail}`,
    `Incumplimiento: ${format(100 * g.fail / g.count, 2)}%`,
    `Sin datos: ${g.missing}`,
    `Pendientes: ${g.pending}`,
    `Cobertura: ${format(g.coverage, 1)}%`,
    '',
    `Facturado comparable: ${format(g.sumA, 2)} ${unit}`,
    `Recibido comparable: ${format(g.sumA + g.net, 2)} ${unit}`,
    `Faltantes: ${signed(g.negative, 2)} ${unit}`,
    `Excedentes: ${signed(g.positive, 2)} ${unit}`,
    `Despachos con faltantes: ${g.negativeCount}`,
    `Despachos con excedentes: ${g.positiveCount}`,
    `Faltante respecto a lo facturado: ${format(100 * Math.abs(g.negative) / g.sumA, 3)}%`,
    `Balance neto: ${signed(g.net, 2)} ${unit}`,
    `Desviación ponderada: ${signed(g.pct, 3)}%`,
    '',
    'Clic para consultar los despachos'
  ];

  const states = [...groups.estado].sort((a, b) => b.total - a.total);
  const stateTotal = states.reduce((n, g) => n + g.total, 0);

  // Configuración visual de los estados logísticos
  const stateStyles = {
    'EN TRANSITO': {
      label: 'En tránsito',
      color: paint("#D4A017", 'text'),
      text: paint("#8A6700", 'text'),
      bg: paint("#FFF7DB", 'fill'),
      Icon: LocalShippingOutlinedIcon
    },
    'SIN REGISTRO': {
      label: 'Sin registro',
      color: paint("#64748B", 'text'),
      text: paint("#475467", 'text'),
      bg: paint("#F1F5F9", 'fill'),
      Icon: HelpOutlineIcon
    },
    'APROBADO POR EL CLIENTE': {
      label: 'Aprobado por el cliente',
      color: paint("#16A34A", 'text'),
      text: paint("#166534", 'text'),
      bg: paint("#EAF8EF", 'fill'),
      Icon: CheckCircleOutlineIcon
    },
    'APROBADO CON OBSERVACIONES': {
      label: 'Aprobado con observaciones',
      color: paint("#F59E0B", 'text'),
      text: paint("#92400E", 'text'),
      bg: paint("#FFF4DB", 'fill'),
      Icon: ErrorOutlineIcon
    },
    'APROBADO AMBIOCOM': {
      label: 'Aprobado Ambiocom',
      color: paint("#06B6D4", 'text'),
      text: paint("#0E7490", 'text'),
      bg: paint("#E6FAFD", 'fill'),
      Icon: CheckCircleOutlineIcon
    },
    'EN PLANTA': {
      label: 'En planta',
      color: paint("#3B82F6", 'text'),
      text: paint("#1D4ED8", 'text'),
      bg: paint("#EAF2FF", 'fill'),
      Icon: FactoryOutlinedIcon
    },
    'EN CARGUE': {
      label: 'En cargue',
      color: paint("#8B5CF6", 'text'),
      text: paint("#6D28D9", 'text'),
      bg: paint("#F3EEFF", 'fill'),
      Icon: LocalShippingOutlinedIcon
    },
    'EN CLIENTE': {
      label: 'En cliente',
      color: paint("#EC4899", 'text'),
      text: paint("#BE185D", 'text'),
      bg: paint("#FDECF5", 'fill'),
      Icon: LocationOnOutlinedIcon
    },
    'RECHAZADO POR CLIENTE': {
      label: 'Rechazado por cliente',
      color: paint("#EF4444", 'text'),
      text: paint("#B91C1C", 'text'),
      bg: paint("#FEECEC", 'fill'),
      Icon: ErrorOutlineIcon
    },
    'RECHAZADO AMBIOCOM': {
      label: 'Rechazado Ambiocom',
      color: paint("#DC2626", 'text'),
      text: paint("#991B1B", 'text'),
      bg: paint("#FDEAEA", 'fill'),
      Icon: ErrorOutlineIcon
    }
  };

  // Configuración predeterminada para estados desconocidos
  const getStateStyle = name =>
    stateStyles[
    name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    ] || {
      label: name,
      color: paint("#94a3b8", 'text'),
      text: paint("#526176", 'text'),
      bg: paint("#eef2f6", 'fill'),
      Icon: HelpOutlineIcon
    };

  // Datos de la gráfica de dona
  const stateChart = {
    labels: states.map(g => getStateStyle(g.name).label),
    datasets: [{
      data: states.map(g => g.total),
      backgroundColor: states.map(g => getStateStyle(g.name).color),
      borderColor: paint("#fff", 'chartBorder'),
      borderWidth: 2,
      hoverOffset: 4
    }]
  };

  return <Box sx={twoCols}>
    <DashboardPanel
      title="Cumplimiento de entregas por cliente"
      description={`Despachos dentro y fuera de la tolerancia de ±${format(summary.tolerance, 3)}% · Top 10`}
      sx={{
        height: 480,
        boxSizing: 'border-box'
      }}
      bodySx={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {complianceClients.length ? (
        <Box sx={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          width: '100%'
        }}>
          <Bar
            data={{
              labels: complianceClients.map(g => [
                clientLabel(g.name),
                `${g.fail} de ${g.count} incumplen`
              ]),
              datasets: [
                {
                  label: 'Cumple',
                  data: complianceClients.map(
                    g => 100 * g.ok / g.count
                  ),
                  backgroundColor: paint("#98e4c0", 'fill'),
                  borderRadius: 4,
                  borderSkipped: false,
                  stack: 'compliance'
                },
                {
                  label: 'No cumple',
                  data: complianceClients.map(
                    g => 100 * g.fail / g.count
                  ),
                  backgroundColor: paint("#f7a29c", 'fill'),
                  borderRadius: 4,
                  borderSkipped: false,
                  stack: 'compliance'
                }
              ]
            }}
            options={{
              indexAxis: 'y',
              responsive: true,
              maintainAspectRatio: false,
              animation: false,

              onClick: (_, elements) => {
                if (!elements.length) return;

                const g = complianceClients[elements[0].index];

                if (g) setSelectedClient(g.name);
              },

              onHover: (event, elements) => {
                if (event.native?.target) {
                  event.native.target.style.cursor =
                    elements.length ? 'pointer' : 'default';
                }
              },

              datasets: {
                bar: {
                  barPercentage: 0.85,
                  categoryPercentage: 0.85,
                  maxBarThickness: 34
                }
              },

              plugins: {
                legend: {
                  position: 'bottom',
                  labels: {
                    usePointStyle: true,
                    pointStyle: 'circle',
                    padding: 18,
                    font: {
                      size: 13,
                      weight: '600'
                    }
                  }
                },

                datalabels: {
                  display: ctx =>
                    ctx.dataset.data[ctx.dataIndex] >= 12,

                  formatter: value =>
                    `${format(value, 1)}%`,

                  color: '#172435',
                  anchor: 'center',
                  align: 'center',

                  font: {
                    size: 13,
                    weight: 'bold'
                  }
                },

                tooltip: {
                  mode: 'index',
                  axis: 'y',
                  intersect: true,
                  padding: 13,
                  cornerRadius: 8,

                  callbacks: {
                    title: items =>
                      complianceClients[
                        items[0]?.dataIndex
                      ]?.name || '',

                    label: () => '',

                    afterBody: items => {
                      const g = complianceClients[
                        items[0]?.dataIndex
                      ];

                      return g ? clientChartTooltip(g) : [];
                    }
                  }
                }
              },

              scales: {
                x: {
                  stacked: true,
                  min: 0,
                  max: 100,

                  ticks: {
                    stepSize: 20,
                    callback: value => `${value}%`,
                    font: {
                      size: 12
                    }
                  }
                },

                y: {
                  stacked: true,

                  grid: {
                    display: false
                  },

                  ticks: {
                    autoSkip: false,
                    font: {
                      size: 12,
                      weight: '600'
                    }
                  }
                }
              }
            }}
          />
        </Box>
      ) : (
        <Typography fontSize={13.5} color="text.secondary">
          No hay despachos comparables por cliente.
        </Typography>
      )}
    </DashboardPanel>

    <DashboardPanel
      title="Faltantes y excedentes acumulados por cliente"
      description="Diferencias entre volumen recibido y facturado · Ordenado por mayor faltante acumulado · Top 10"
      sx={{
        height: 480,
        boxSizing: 'border-box'
      }}
      bodySx={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {impactClients.length ? (
        <Box sx={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          width: '100%'
        }}>
          <Bar
            data={{
              labels: impactClients.map(g => clientLabel(g.name)),

              datasets: [
                {
                  label: `Faltantes (${unit})`,
                  data: impactClients.map(g => g.negative),
                  backgroundColor: paint("#de938c", 'fill'),
                  borderRadius: 4,
                  borderSkipped: false,
                  stack: 'impact'
                },
                {
                  label: `Excedentes (${unit})`,
                  data: impactClients.map(g => g.positive),
                  backgroundColor: paint("#78a8d6", 'fill'),
                  borderRadius: 4,
                  borderSkipped: false,
                  stack: 'impact'
                }
              ]
            }}

            options={{
              indexAxis: 'y',
              responsive: true,
              maintainAspectRatio: false,
              animation: false,

              layout: {
                padding: {
                  left: 8,
                  right: 8,
                  top: 5
                }
              },

              onClick: (_, elements) => {
                if (!elements.length) return;

                const g = impactClients[elements[0].index];

                if (g) setSelectedClient(g.name);
              },

              onHover: (event, elements) => {
                if (event.native?.target) {
                  event.native.target.style.cursor =
                    elements.length ? 'pointer' : 'default';
                }
              },

              datasets: {
                bar: {
                  barPercentage: 0.85,
                  categoryPercentage: 0.85,
                  maxBarThickness: 34
                }
              },

              plugins: {
                legend: {
                  position: 'bottom',

                  labels: {
                    usePointStyle: true,
                    pointStyle: 'circle',
                    padding: 18,

                    font: {
                      size: 13,
                      weight: '600'
                    }
                  }
                },

                datalabels: {
                  display: ctx =>
                    ctx.dataset.data[ctx.dataIndex] !== 0,

                  formatter: value =>
                    `${signed(value, 2)} ${unit}`,

                  color: ctx =>
                    ctx.datasetIndex === 0
                      ? paint("#99584f", 'text')
                      : paint("#376b9d", 'text'),

                  anchor: ctx =>
                    ctx.datasetIndex === 0 ? 'start' : 'end',

                  align: ctx =>
                    ctx.datasetIndex === 0 ? 'left' : 'right',

                  offset: 5,
                  clamp: true,
                  clip: false,

                  font: {
                    size: 12,
                    weight: 'bold'
                  }
                },
                tooltip: {
                  mode: 'index',
                  axis: 'y',
                  intersect: true,
                  padding: 13,
                  cornerRadius: 8,

                  callbacks: {
                    title: items =>
                      impactClients[
                        items[0]?.dataIndex
                      ]?.name || '',

                    label: () => '',

                    afterBody: items => {
                      const g = impactClients[
                        items[0]?.dataIndex
                      ];

                      return g ? clientChartTooltip(g) : [];
                    }
                  }
                }
              },

              scales: {
                x: {
                  stacked: true,
                  beginAtZero: true,
                  grace: '25%',

                  title: {
                    display: true,
                    text: `Diferencias acumuladas (${unit})`
                  },

                  grid: {
                    color: ctx =>
                      Number(ctx.tick?.value) === 0
                        ? paint("#9fb3ca", 'border')
                        : paint("#edf1f6", 'border'),

                    lineWidth: ctx =>
                      Number(ctx.tick?.value) === 0 ? 1.5 : 1,

                    drawTicks: false,
                    z: -1
                  },

                  border: {
                    display: false,

                    dash: ctx =>
                      Number(ctx.tick?.value) === 0
                        ? [4, 4]
                        : []
                  },

                  ticks: {
                    callback: value => format(value, 0),

                    font: {
                      size: 12
                    },

                    color: value =>
                      Number(value.tick?.value) === 0
                        ? paint(NAVY, 'text')
                        : paint("#667085", 'text')
                  }
                },
                y: {
                  stacked: true,

                  grid: {
                    display: false
                  },

                  ticks: {
                    autoSkip: false,

                    font: {
                      size: 12,
                      weight: '600'
                    }
                  }
                }
              }
            }}
          />
        </Box>
      ) : (
        <Typography fontSize={13.5} color="text.secondary">
          No hay diferencias comparables por cliente.
        </Typography>
      )}
    </DashboardPanel>

    <ComparisonDetailDialog
      key={selectedClient || 'client-detail'}
      open={Boolean(clientDetailSummary)}
      summary={clientDetailSummary}
      tolerance={summary.tolerance}
      onClose={() => setSelectedClient(null)}
      onInspect={onInspect}
    />

    <Paper
      variant="outlined"
      sx={{
        ...panelSx,
        p: 1.4,
        gridColumn: '1 / -1'
      }}
    >
      <Typography sx={{ fontSize: 16, fontWeight: 850, color: paint(NAVY, 'text') }}>Matriz cliente × destino</Typography>
      <Typography sx={{ fontSize: 13, color: paint("#667085", 'text'), mb: 1.2 }}>Hasta 8 clientes y 8 destinos con mayor desviación absoluta acumulada. Cada celda muestra Δ ponderada (%) y número de pares. Rojo: magnitud fuera del límite; verde: dentro; gris: sin pares.</Typography>
      <TableContainer><Table size="small"><TableHead><TableRow><TableCell sx={groupHead}>Cliente / destino</TableCell>{destinations.map(g => <TableCell key={g.id} align="center" sx={groupHead}>{g.name}</TableCell>)}</TableRow></TableHead>
        <TableBody>{clients.map(client => <TableRow key={client.id}><TableCell sx={{ ...groupCell, fontWeight: 750 }}>{client.name}</TableCell>{destinations.map(dest => {
          const g = matrix.get(JSON.stringify([client.name, dest.name]));
          const pct = g?.pct ?? null;
          const outside = pct != null && Math.abs(pct) > summary.tolerance;
          return <TableCell key={dest.id} align="center" sx={{ ...groupCell, bgcolor: pct == null ? paint("#f1f5f9", 'fill') : outside ? paint("#fbefed", 'fill') : paint("#edf6f0", 'fill') }}><Typography fontSize={13} fontWeight={800} color={pct == null ? paint("#667085", 'text') : outside ? paint("#99584f", 'text') : paint("#347158", 'text')}>{pct == null ? '—' : `${signed(pct, 3)} %`}</Typography><Typography fontSize={12} color={paint("#667085", 'text')}>{g?.count ?? 0} pares</Typography></TableCell>;
        })}</TableRow>)}</TableBody>
      </Table></TableContainer>
      {(!clients.length || !destinations.length) && <Typography sx={{ fontSize: 13.5, color: paint("#667085", 'text'), py: 1 }}>Sin pares comparables para construir la matriz.</Typography>}
    </Paper>
    {/* <DashboardPanel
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
    </DashboardPanel> */}

    <Paper
      variant="outlined"
      sx={{
        ...panelSx,
        gridColumn: '1 / -1',
        borderRadius: 2.4,
        boxShadow: '0 3px 14px rgba(35,52,92,.07)'
      }}
    >
      {/* Encabezado corporativo */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={2}
        sx={{
          px: 2,
          py: 1.4,
          bgcolor: paint(NAVY, 'fill'),
          color: paint("#fff", 'text')
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.3}
          sx={{ minWidth: 0 }}
        >
          <Box
            sx={{
              width: 39,
              height: 39,
              borderRadius: 1.5,
              display: 'grid',
              placeItems: 'center',
              bgcolor: 'rgba(255,255,255,.12)',
              flexShrink: 0
            }}
          >
            <LocalShippingOutlinedIcon sx={{ fontSize: 23 }} />
          </Box>

          <Box>
            <Typography
              sx={{
                fontSize: 18,
                fontWeight: 850,
                lineHeight: 1.25
              }}
            >
              Estado del vehículo
            </Typography>

            <Typography
              sx={{
                fontSize: 13,
                color: paint("#c5d3e9", 'text'),
                mt: .3
              }}
            >
              Distribución logística de todos los despachos de la comparación
            </Typography>
          </Box>
        </Stack>

        <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
          <Typography
            sx={{
              fontSize: 26,
              fontWeight: 850,
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            {format(stateTotal, 0)}
          </Typography>

          <Typography
            sx={{
              fontSize: 12,
              color: paint("#c5d3e9", 'text'),
              mt: .3
            }}
          >
            Despachos totales
          </Typography>
        </Box>
      </Stack>

      {/* Contenido principal */}
      <Box sx={{ p: 1.7, bgcolor: paint("#f8fafc", 'fill') }}>
        {/* Barra consolidada de distribución logística */}
        {stateTotal > 0 && (
          <Stack
            direction="row"
            sx={{
              width: '100%',
              height: 25,
              borderRadius: 1.2,
              overflow: 'hidden',
              bgcolor: paint("#E9EEF5", 'fill'),
              mb: 1.8,
              boxShadow: '0 2px 5px rgba(35,52,92,.08)'
            }}
          >
            {states.map(g => {
              const cfg = getStateStyle(g.name);

              const participation =
                100 * g.total / stateTotal;

              return (
                <Tooltip
                  key={g.id}
                  arrow
                  title={`${cfg.label}: ${format(g.total, 0)} despachos · ${format(participation, 1)} %`}
                >
                  <Box
                    sx={{
                      width: `${participation}%`,
                      height: '100%',
                      bgcolor: cfg.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      minWidth: 0,
                      flexShrink: 0,
                      transition: 'width .25s ease',
                      cursor: 'default',
                      '&:hover': {
                        filter: 'brightness(1.1)'
                      }
                    }}
                  >
                    {participation >= 6 && (
                      <Typography
                        sx={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: (mode === 'dark' ? '#101827' : '#fff'),
                          whiteSpace: 'nowrap',
                          textShadow: '0 1px 2px rgba(0,0,0,.35)'
                        }}
                      >
                        {format(participation, 1)} %
                      </Typography>
                    )}
                  </Box>
                </Tooltip>
              );
            })}
          </Stack>
        )}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              md: 'minmax(180px, 24%) minmax(0, 1fr)'
            },
            gap: 2,
            alignItems: 'center'
          }}
        >

          {/* Gráfica de distribución */}
          <Stack
            alignItems="center"
            justifyContent="center"
            spacing={.8}
            sx={{ py: 1, minWidth: 0 }}
          >
            <Box
              sx={{
                position: 'relative',
                width: 155,
                height: 155
              }}
            >
              {stateTotal > 0 ? (
                <Doughnut
                  aria-label="Distribución de despachos por estado logístico"
                  data={stateChart}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    cutout: '62%',
                    plugins: {
                      legend: {
                        display: false
                      },
                      tooltip: {
                        backgroundColor: paint(NAVY, 'fill'),
                        padding: 10,
                        callbacks: {
                          label: ctx =>
                            `${format(ctx.raw, 0)} despachos · ${format(
                              ctx.raw * 100 / stateTotal, 1
                            )} %`
                        }
                      }
                    }
                  }}
                />
              ) : (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 4,
                    border: paint("19px solid #e4e9f1", 'border'),
                    borderRadius: '50%'
                  }}
                />
              )}

              {/* Total en el centro de la dona */}
              <Stack
                alignItems="center"
                justifyContent="center"
                sx={{
                  position: 'absolute',
                  inset: '27%',
                  pointerEvents: 'none'
                }}
              >
                <Typography
                  sx={{
                    fontSize: 40,
                    fontWeight: 850,
                    color: paint(NAVY, 'text'),
                    lineHeight: 1
                  }}
                >
                  {format(stateTotal, 0)}
                </Typography>

                <Typography
                  sx={{
                    fontSize: 11,
                    color: paint("#667085", 'text'),
                    fontWeight: 650,
                    letterSpacing: .4,
                    mt: .4
                  }}
                >
                  DESPACHOS
                </Typography>
              </Stack>
            </Box>

            <Typography
              sx={{
                color: paint("#667085", 'text'),
                fontSize: 13,
                fontWeight: 600
              }}
            >
              Distribución por estado
            </Typography>
          </Stack>

          {/* Tabla de estados */}
          <TableContainer
            sx={{
              maxHeight: 340,
              border: paint("1px solid #dce4ef", 'border'),
              borderRadius: 1.7,
              bgcolor: paint("#fff", 'fill')
            }}
          >
            <Table
              stickyHeader
              size="small"
              aria-label="Estados del vehículo"
              sx={{
                width: '100%',
                tableLayout: 'fixed'
              }}
            >
              <colgroup>
                <col style={{ width: '28%' }} />
                <col style={{ width: '60%' }} />
                <col style={{ width: '12%' }} />
              </colgroup>
              <TableHead>
                <TableRow>
                  {[
                    'Estado logístico',
                    'Participación',
                    'Δ ponderada (%)'
                  ].map((label, i) => (
                    <TableCell
                      key={label}
                      align={i === 2 ? 'right' : 'left'}
                      sx={{
                        ...groupHead,
                        bgcolor: paint("#edf2f8", 'fill'),
                        fontSize: 13,
                        py: 1.1
                      }}
                    >
                      {label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {states.map(g => {
                  const cfg = getStateStyle(g.name);
                  const StateIcon = cfg.Icon;

                  const participation = stateTotal
                    ? 100 * g.total / stateTotal
                    : 0;

                  const deltaColor =
                    g.pct == null
                      ? paint("#8491a3", 'text')
                      : g.pct < 0
                        ? paint("#a34d47", 'text')
                        : g.pct > 0
                          ? paint("#376b9d", 'text')
                          : paint(NAVY, 'text');

                  return (
                    <TableRow
                      key={g.id}
                      hover
                      sx={{
                        '&:nth-of-type(even)': {
                          bgcolor: paint("#fafbfd", 'fill')
                        },
                        '&:hover': {
                          bgcolor: paint("#edf3fa !important", 'fill')
                        },
                        '& .MuiTableCell-root': {
                          borderColor: paint("#e8edf4", 'border')
                        }
                      }}
                    >

                      {/* Estado + conteo integrado */}
                      <TableCell
                        sx={{
                          ...groupCell,
                          py: .95,
                          whiteSpace: 'normal',
                        }}
                      >
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={1}
                          sx={{ minWidth: 0 }}
                        >
                          <Box
                            sx={{
                              width: 29,
                              height: 29,
                              display: 'grid',
                              placeItems: 'center',
                              borderRadius: 1.2,
                              bgcolor: cfg.bg,
                              color: cfg.text,
                              flexShrink: 0
                            }}
                          >
                            <StateIcon sx={{ fontSize: 17 }} />
                          </Box>

                          <Typography
                            sx={{
                              fontSize: 13.5,
                              fontWeight: 700,
                              color: paint(NAVY, 'text'),
                              minWidth: 0,
                              flex: 1
                            }}
                          >
                            {cfg.label}
                          </Typography>

                          <Box
                            sx={{
                              minWidth: 32,
                              height: 32,
                              px: 1,
                              borderRadius: '999px',
                              display: 'grid',
                              placeItems: 'center',
                              bgcolor: cfg.bg,
                              color: cfg.text,
                              fontSize: 14,
                              fontWeight: 850,
                              fontVariantNumeric: 'tabular-nums',
                              flexShrink: 0,
                              border: `1px solid ${cfg.color}22`
                            }}
                          >
                            {format(g.total, 0)}
                          </Box>
                        </Stack>
                      </TableCell>

                      {/* Participación y barra de progreso */}
                      <TableCell
                        sx={{
                          ...groupCell,
                        }}
                      >
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={1.2}
                          sx={{ width: '100%' }}
                        >
                          <Typography
                            sx={{
                              fontSize: 13.5,
                              fontWeight: 700,
                              color: paint("#435570", 'text'),
                              width: 56,
                              flexShrink: 0
                            }}
                          >
                            {stateTotal
                              ? `${format(participation, 1)} %`
                              : '—'}
                          </Typography>

                          <Box
                            sx={{
                              flex: 1,
                              height: 12,
                              bgcolor: paint("#E9EEF5", 'fill'),
                              borderRadius: 999,
                              overflow: 'hidden'
                            }}
                          >
                            <Box
                              sx={{
                                height: '100%',
                                width: `${participation}%`,
                                bgcolor: cfg.color,
                                borderRadius: 999
                              }}
                            />
                          </Box>
                        </Stack>
                      </TableCell>
                      {/* Desviación ponderada */}
                      <TableCell
                        align="right"
                        sx={{
                          ...groupCell,
                          fontSize: 13.5,
                          fontWeight: 750,
                          color: deltaColor
                        }}
                      >
                        <Tooltip
                          title={
                            g.pct == null
                              ? 'Sin pares comparables'
                              : `${g.count} pares comparables · El signo no indica cumplimiento de tolerancia`
                          }
                        >
                          <Box component="span">
                            {g.pct == null
                              ? '—'
                              : `${signed(g.pct, 3)} %`}
                          </Box>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {!states.length && (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      align="center"
                      sx={{
                        ...groupCell,
                        py: 3
                      }}
                    >
                      Sin registros.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        {/* Nota informativa inferior */}
        <Divider
          sx={{
            mt: 1.4,
            mb: 1,
            borderColor: paint("#dce4ef", 'border')
          }}
        />

        <Stack
          direction="row"
          alignItems="center"
          spacing={.7}
        >
          <InfoOutlinedIcon
            sx={{
              fontSize: 15,
              color: paint("#718096", 'text')
            }}
          />

          <Typography
            sx={{
              fontSize: 12,
              color: paint("#667085", 'text')
            }}
          >
            {states.length} estados agrupados · Participación sobre todos
            los despachos. Δ ponderada calculada únicamente sobre pares
            comparables.
          </Typography>
        </Stack>
      </Box>
    </Paper>
  </Box>;
}

function ModalDiagnosticoMermasContent({
  open,
  onClose,
  rows = [],
  pairs = [],
  pairAudit = {},
  desde,
  hasta,
  onInspect,
  appearance,
  onAppearanceChange
}) {
  const { paint } = useDiagnosticColors();
  const TONES = diagnosticTones(paint);
  const GROUPS = diagnosticGroups(paint);
  const { panelSx } = diagnosticStyles(paint);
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
      <DialogTitle sx={{ px: { xs: 2, md: 3 }, py: 1.2, bgcolor: paint("#fafbfd", 'fill'), borderBottom: paint("1px solid #e1e8f1", 'border') }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" gap={2}>
          <Stack direction="row" alignItems="center" gap={1}>
            <TroubleshootOutlinedIcon sx={{ color: paint(NAVY, 'text') }} />
            <Box>
              <Typography sx={{ fontSize: 22, fontWeight: 850, color: paint(NAVY, 'text') }}>Diagnóstico integral de mermas en los despachos</Typography>
              <Typography sx={{ fontSize: 13, color: paint("#667085", 'text') }}>
                {desde} a {hasta} · {format(rows.length, 0)} despachos filtrados · todas las comparaciones
              </Typography>
            </Box>
          </Stack>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1.5}
            flexShrink={0}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.7}
              sx={{
                px: 1.2,
                py: 0.45,
                borderRadius: '30px',
                bgcolor: appearance === 'dark'
                  ? '#182334'
                  : '#F1F5F9',
                border: '1px solid',
                borderColor: appearance === 'dark'
                  ? '#334155'
                  : '#DBE4EF',
                transition: 'background-color .25s, border-color .25s'
              }}
            >
              <Tooltip title="Modo oscuro">
                <IconButton
                  size="small"
                  aria-label="Activar modo oscuro"
                  onClick={() => onAppearanceChange('dark')}
                  sx={{
                    p: 0.4,
                    color: appearance === 'dark'
                      ? '#93C5FD'
                      : '#94A3B8',
                    transition: 'color .25s'
                  }}
                >
                  <DarkModeRoundedIcon sx={{ fontSize: 19 }} />
                </IconButton>
              </Tooltip>

              <Switch
                checked={appearance === 'light'}
                onChange={(_, checked) =>
                  onAppearanceChange(checked ? 'light' : 'dark')
                }
                inputProps={{
                  'aria-label': 'Activar modo claro'
                }}
                sx={{
                  width: 44,
                  height: 24,
                  p: 0,

                  '& .MuiSwitch-switchBase': {
                    p: '3px',
                    color: '#93C5FD',
                    transitionDuration: '250ms',

                    '&.Mui-checked': {
                      transform: 'translateX(20px)',
                      color: '#FFFFFF',

                      '& + .MuiSwitch-track': {
                        bgcolor: '#94A3B8',
                        opacity: 1,
                        border: 0
                      }
                    },

                    '&.Mui-focusVisible .MuiSwitch-thumb': {
                      outline: '2px solid #60A5FA',
                      outlineOffset: '2px'
                    }
                  },

                  '& .MuiSwitch-thumb': {
                    width: 18,
                    height: 18,
                    boxShadow: '0 1px 4px rgba(0,0,0,.22)'
                  },

                  '& .MuiSwitch-track': {
                    borderRadius: 12,
                    bgcolor: '#334155',
                    opacity: 1,
                    transition: 'background-color .25s'
                  }
                }}
              />

              <Tooltip title="Modo claro">
                <IconButton
                  size="small"
                  aria-label="Activar modo claro"
                  onClick={() => onAppearanceChange('light')}
                  sx={{
                    p: 0.4,
                    color: appearance === 'light'
                      ? '#D97706'
                      : '#64748B',
                    transition: 'color .25s'
                  }}
                >
                  <LightModeRoundedIcon sx={{ fontSize: 20 }} />
                </IconButton>
              </Tooltip>
            </Stack>

            <Divider
              orientation="vertical"
              flexItem
              sx={{
                borderColor: appearance === 'dark'
                  ? '#334155'
                  : '#DBE4EF'
              }}
            />

            <IconButton
              onClick={onClose}
              aria-label="Cerrar diagnóstico"
              sx={{
                ...(appearance === 'dark' && {
                  color: '#ffffff'
                })
              }}
            >
              <CloseRoundedIcon />
            </IconButton>

          </Stack>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ bgcolor: paint("#f3f6fb", 'fill'), px: { xs: 1.25, md: 2 }, py: 1.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={1.5} sx={{ mt: 1, mb: 1.5 }}>
          <Box>
            {/* <Typography sx={{ fontSize: 14, fontWeight: 800, color: NAVY }}>Comparaciones por propósito</Typography> */}
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Typography sx={{ fontSize: 18, fontWeight: 800, color: paint(NAVY, 'text') }}>
                01 · Diagnóstico integral por propósito
              </Typography>

              <Tooltip title="Información sobre las comparaciones">
                <IconButton
                  size="small"
                  aria-label="Información sobre las comparaciones"
                  onClick={() => setInfoOpen(true)}
                  sx={{ color: paint("#536d90", 'text') }}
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
          <Chip variant="outlined" label={`${rows.length} despachos analizados`} sx={{ bgcolor: paint("#fff", 'fill') }} />
          <Chip variant="outlined" label={`${summaries.length} comparaciones`} sx={{ bgcolor: paint("#fff", 'fill') }} />
          <Chip variant="outlined" label={`${countAbove} comparaciones con incumplimientos`} sx={{ bgcolor: paint("#fff4f1", 'fill'), borderColor: paint("#e5c6c0", 'border'), color: paint("#8f554d", 'text') }} />
          <Chip variant="outlined" label={`${countMissing} comparaciones con datos faltantes`} sx={{ bgcolor: paint("#f1f5f9", 'fill'), borderColor: paint("#cdd7e3", 'border'), color: paint("#526579", 'text') }} />
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5, alignItems: 'start' }}>
          {GROUPS.map(group => {
            const groupSummaries = summaries.filter(s => s.pair.group === group.key);
            const input = toleranceText[group.key];
            const parsed = Number(String(input).replace(',', '.'));
            const invalid = !String(input).trim() || !Number.isFinite(parsed) || parsed < 0;
            return <Paper key={group.key} variant="outlined" sx={{ p: .8, borderRadius: 2, bgcolor: paint("#eef3fa", 'fill'), borderColor: paint("#dbe4ef", 'border'), minWidth: 0 }}>
              <Box sx={{ borderTop: `3px solid ${group.color}`, borderRadius: 1, bgcolor: paint("#eaf1fc", 'fill'), p: 1, mb: .8 }}>
                <Typography sx={{ color: group.color, fontSize: 15, fontWeight: 850 }}>{group.title}</Typography>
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
                {!groupSummaries.length && <Typography sx={{ fontSize: 13, p: 1, color: paint("#667085", 'text') }}>Sin comparaciones disponibles.</Typography>}
              </Stack>
            </Paper>;
          })}
        </Box>
        {!summaries.length && <Alert severity="info">No se recibieron definiciones de comparación.</Alert>}
        <Stack spacing={1.5} sx={{ mt: 3 }}>
          <Box sx={{ borderBottom: paint("2px solid #397e68", 'border'), pb: 1 }}>
            <Typography sx={{ fontSize: 20, color: paint(NAVY, 'text'), fontWeight: 850 }}>02 · Mermas por cliente y transportadora</Typography>
            {/* <Typography sx={{ fontSize: 12, color: '#667085' }}>Los siguientes bloques son independientes de la dona seleccionada arriba y utilizan los mismos despachos filtrados en el módulo principal.</Typography> */}
          </Box>
          {deliverySummary && deliveryGroups ? <>
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, borderColor: TONES.outline }}>

              <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} justifyContent="space-between" gap={1.5}>
                <Box>
                  <Typography sx={{ fontSize: 14, fontWeight: 850, color: paint(NAVY, 'text') }}>Comparación de referencia para todos los análisis de destino</Typography>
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
                <Chip size="small" label={`Faltantes: ${deliverySummary.sumA ? signed(deliverySummary.negativeDiff) : '—'} ${deliverySummary.pair.unit}`} sx={{ bgcolor: paint("#fbefed", 'fill'), color: paint("#99584f", 'text') }} />
                <Chip size="small" label={`Excedentes: ${deliverySummary.sumA ? signed(deliverySummary.positiveDiff) : '—'} ${deliverySummary.pair.unit}`} sx={{ bgcolor: paint("#edf3fa", 'fill'), color: paint("#376b9d", 'text') }} />
              </Stack>
            </Paper>

            {armSummary && (
              <Paper
                variant="outlined"
                sx={{
                  borderRadius: 2,
                  borderColor: paint("#d9e4f2", 'border'),
                  overflow: 'hidden',
                  bgcolor: paint("#fff", 'fill')
                }}
              >
                {/* Encabezado */}
                <Box
                  sx={{
                    px: 2,
                    py: 1,
                    background: paint("linear-gradient(110deg, #e7effc 0%, #d2e1f8 100%)", 'fill'),
                    borderBottom: paint("1px solid #d5e0ef", 'border')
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
                        color: paint("#1f5fbf", 'text'),
                        display: 'flex',
                        mt: 0.15
                      }}>
                        <InsightsOutlinedIcon sx={{ fontSize: 22 }} />
                      </Box>

                      <Box>
                        <Typography sx={{
                          color: paint(NAVY, 'text'),
                          fontSize: 20,
                          fontWeight: 850,
                          lineHeight: 1.2
                        }}>
                          Desviación por brazo de despacho
                        </Typography>

                        <Typography sx={{
                          fontSize: 15,
                          color: paint("#5f6f86", 'text'),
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
                            bgcolor: paint("#ffffff", 'fill'),
                            fontSize: 14
                          },
                          '& .MuiInputLabel-root': {
                            fontSize: 13.5
                          }
                        }}
                      >
                        {ARM_PAIRS.map(pair => (
                          <MenuItem
                            key={pair.key}
                            value={pair.key}
                            sx={{ fontSize: 13.5 }}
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
                              bgcolor: paint("#ffffff", 'fill'),
                              fontSize: 14
                            },
                            '& .MuiInputLabel-root': {
                              fontSize: 13.5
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
                    sx={{ mb: 1, '& .MuiAlert-message': { fontSize: 13.5 } }}
                  >
                    La masa recibida por el cliente no está habilitada
                    en el módulo principal. Los registros sin esta
                    medición no se evalúan.
                  </Alert>
                )}

                <Box sx={{ px: 2, pt: 1, pb: 1 }}>
                  <Box
                    sx={{
                      border: paint("1px solid #cbd8e8", 'border'),
                      borderRadius: '5px',
                      background: paint("linear-gradient(135deg, #f8faff 0%, #edf3fb 100%)", 'fill'),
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
                              color: paint("#244d91", 'text'),
                              fontSize: 14,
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
                                fontSize: 15,
                                fontWeight: 850,
                                color: paint(NAVY, 'text'),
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
                          borderBottom: paint("1px solid #aebdce", 'border'),

                          '&::after': {
                            content: '""',
                            position: 'absolute',
                            left: 'calc(100% + 70px)',
                            width: '380px',
                            top: '-1px',
                            bottom: '-1px',
                            boxSizing: 'border-box',
                            borderTop: '1px solid rgba(155, 173, 194, 0.35)',
                            borderBottom: paint("1px solid #aebdce", 'border'),
                            borderLeft: paint("1px solid #cbd8e8", 'border'),
                            borderRight: paint("1px solid #cbd8e8", 'border'),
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
                              borderLeft: paint("2px dashed #315ca8", 'border'),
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
                                    color: paint("#23345c", 'text'),
                                    fontSize: 14,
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
                                        bgcolor: paint(NAVY, 'fill')
                                      }
                                    },
                                    arrow: {
                                      sx: {
                                        color: paint(NAVY, 'tooltip')
                                      }
                                    }
                                  }}
                                  title={
                                    <Box sx={{ p: 0.5, fontSize: 13.5, lineHeight: 1.7 }}>

                                      <Typography sx={{ fontSize: 14, fontWeight: 800 }}>
                                        {g.name === 'SIN REGISTRO'
                                          ? 'Sin registro'
                                          : /^\d+$/.test(g.name)
                                            ? `Brazo ${g.name}`
                                            : g.name}
                                      </Typography>

                                      <Divider sx={{ my: 0.6, borderColor: paint("#ffffff40", 'border') }} />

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

                                      <Divider sx={{ my: 0.6, borderColor: paint("#ffffff40", 'border') }} />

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
                                              ? paint("linear-gradient(180deg, #65c354 0%, #4ba63c 100%)", 'fill')
                                              : paint("linear-gradient(180deg, #fa8181 0%, #ec6267 100%)", 'fill'),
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
                                            color: paint("#182334", 'text'),
                                            fontSize: 14,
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
                                          fontSize: 13.5,
                                          fontWeight: 650,
                                          color: paint("#8993a0", 'text'),
                                          whiteSpace: 'nowrap'
                                        }}
                                      >
                                        <Box
                                          component="span"
                                          sx={{
                                            width: 16,
                                            height: 13,
                                            bgcolor: paint("#b8bec4", 'fill'),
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
                                    borderLeft: paint("1px solid #cbd8e8", 'border'),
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
                                      fontSize: 13.5,
                                      fontWeight: 750,
                                      color: paint(NAVY, 'text')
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
                                        fontSize: 13.5,
                                        fontWeight: 650,
                                        color: paint("#526579", 'text')
                                      }}
                                    >
                                      {format(g.count, 0)}
                                    </Typography>
                                  </Tooltip>

                                  {/* Despachos fuera de tolerancia */}
                                  <Typography
                                    sx={{
                                      fontSize: 14,
                                      fontWeight: 850,
                                      color: g.fail > 0 ? paint("#b42318", 'text') : paint("#347158", 'text')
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
                                        ? paint("#e2e7ed", 'fill')
                                        : failPct > 0
                                          ? paint("#fbe3e1", 'fill')
                                          : paint("#dceee0", 'fill')
                                    }}
                                  >
                                    <Typography
                                      sx={{
                                        fontSize: 13.5,
                                        fontWeight: 800,
                                        color: failPct == null
                                          ? paint("#667085", 'text')
                                          : failPct > 0
                                            ? paint("#b42318", 'text')
                                            : paint("#347158", 'text')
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
                                fontSize: 13.5,
                                color: paint("#667085", 'text')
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
                            bgcolor: paint("#263238", 'fill'),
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
                              fontSize: 13,
                              fontWeight: i === 5 ? 850 : 550,
                              color: paint("#344563", 'text'),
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
                          color: paint("#344563", 'text'),
                          fontSize: 15,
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
                      background: paint("linear-gradient(110deg, #edf3fc 0%, #e0eafb 100%)", 'fill'),
                      border: paint("1px solid #dce5f2", 'border')
                    }}
                  >
                    <Stack
                      direction={{ xs: 'column', md: 'row' }}
                      spacing={{ xs: 1, md: 3 }}
                      alignItems={{ xs: 'flex-start', md: 'center' }}
                    >
                      <Typography sx={{ fontSize: 18, fontWeight: 800, color: paint(NAVY, 'text') }}>
                        Leyenda:
                      </Typography>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 18, height: 12, borderRadius: 0.7, bgcolor: paint("#55b946", 'fill') }} />
                        <Typography sx={{ fontSize: 15, color: paint("#44566f", 'text') }}>
                          Dentro de tolerancia ({armIsMass
                            ? `|Δ promedio| ≤ ${format(armToleranceKg)} kg`
                            : `|Δ| ≤ ${format(armLimit, 3)} %`})
                        </Typography>
                      </Stack>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 18, height: 12, borderRadius: 0.7, bgcolor: paint("#ef6c6c", 'fill') }} />
                        <Typography sx={{ fontSize: 15, color: paint("#44566f", 'text') }}>
                          Fuera de tolerancia ({armIsMass
                            ? `|Δ promedio| > ${format(armToleranceKg)} kg`
                            : `|Δ| > ${format(armLimit, 3)} %`})
                        </Typography>
                      </Stack>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 18, height: 12, borderRadius: 0.7, bgcolor: paint("#b8b8b8", 'fill') }} />
                        <Typography sx={{ fontSize: 15, color: paint("#44566f", 'text') }}>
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

          <Box sx={{ borderBottom: paint("2px solid #715b98", 'border'), pb: 1, pt: 1 }}>
            <Typography sx={{ fontSize: 20, color: paint(NAVY, 'text'), fontWeight: 850 }}>03 · Control operacional por recurso</Typography>
            <Typography sx={{ fontSize: 13.5, color: paint("#667085", 'text') }}>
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
            ].map(([label, value]) => <Paper key={label} variant="outlined" sx={{ p: 1.2, bgcolor: paint("#f0f5fc", 'fill'), borderColor: TONES.outline, borderRadius: 1.5 }}><Typography fontSize={13} color={paint("#526579", 'text')}>{label}</Typography><Typography sx={{ color: paint(NAVY, 'text'), fontSize: 22, fontWeight: 850 }}>{value}</Typography></Paper>)}
          </Box>


          {deliverySummary && deliveryGroups && <Box sx={twoCols}>
            {DIMENSIONS.slice(2, 4).map(dimension => <GroupAnalysis key={`${deliverySummary.pair.key}-${dimension.field}`} summary={deliverySummary} dimension={dimension} groups={deliveryGroups[dimension.field]} />)}
          </Box>}
          <Box component="details" sx={{ ...panelSx, border: paint("1px solid #dbe4ef", 'border'), p: 1.2 }}>
            <Typography component="summary" sx={{ cursor: 'pointer', fontSize: 13.5, fontWeight: 800, color: paint(NAVY, 'text') }}>Consultar detalle por brazo y cruce placa × conductor</Typography>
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
                  color={paint("#715b98", 'text')}
                />
              )}
              {deliverySummary && deliveryGroups && <GroupAnalysis summary={deliverySummary} dimension={{ singular: 'placa × conductor', description: 'Cruce de recepción; no identifica por sí solo una causa.' }} groups={deliveryGroups.plateDriver} />}
            </Stack>
          </Box>
          {deliverySummary && deliveryGroups && <>
            <Box sx={{ borderBottom: paint("2px solid #376b9d", 'border'), pb: 1, pt: 1 }}>
              <Typography sx={{ fontSize: 20, color: paint(NAVY, 'text'), fontWeight: 850 }}>04 · Cumplimiento y desviaciones por cliente</Typography>
              <Typography sx={{
                fontSize: 13.5,
                color: paint("#667085", 'text')
              }}>
                Evaluación del cumplimiento de las entregas y las
                diferencias volumétricas reportadas por los clientes
                frente al volumen programado / facturado.
              </Typography>
            </Box>
            <TrendAndMatrix
              summary={deliverySummary}
              groups={deliveryGroups}
              onInspect={onInspect}
            />
            <Box component="details" sx={{ ...panelSx, border: paint("1px solid #dbe4ef", 'border'), p: 1.2 }}>
              <Typography component="summary" sx={{ cursor: 'pointer', fontSize: 13.5, fontWeight: 800, color: paint(NAVY, 'text') }}>Consultar tablas completas por producto, destino y estado</Typography>
              <Stack spacing={1.2} sx={{ mt: 1 }}>{DIMENSIONS.slice(4).map(dimension => <GroupAnalysis key={`${deliverySummary.pair.key}-${dimension.field}`} summary={deliverySummary} dimension={dimension} groups={deliveryGroups[dimension.field]} />)}</Stack>
            </Box>
          </>}
        </Stack>

        <Box component="details" sx={{ mt: 2, ...panelSx, border: paint("1px solid #dbe4ef", 'border'), p: 1.2 }}>
          <Typography component="summary" sx={{ cursor: 'pointer', color: paint(NAVY, 'text'), fontSize: 14, fontWeight: 850 }}>Trazabilidad individual · {selected?.pair.label || 'Sin comparación'}</Typography>
          {selected && (
            <Paper variant="outlined" sx={{ mt: 2, p: { xs: 1.4, md: 2 }, borderRadius: 2, borderColor: TONES.outline }}>
              <Typography sx={{ fontSize: 16, fontWeight: 850, color: paint(NAVY, 'text') }}>{selected.pair.label}</Typography>
              <Typography sx={{ fontSize: 13, color: paint("#667085", 'text'), mt: 0.25 }}>
                Diferencia = segunda − primera. Unidad: {selected.pair.unit}. Tolerancia de esta categoría: ±{format(selected.tolerance, 3)} %.
              </Typography>
              <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mt: 1.2, mb: 1.2 }}>
                <Button size="small" variant={status === 'fail' ? 'contained' : 'outlined'} onClick={() => chooseStatus('fail')}
                  sx={{ bgcolor: status === 'fail' ? paint("#a9675f", 'fill') : 'transparent', '&:hover': { bgcolor: status === 'fail' ? paint("#95574f", 'fill') : paint("#faf2f0", 'fill') }, color: status === 'fail' ? paint("#fff", 'text') : paint("#92554d", 'text'), borderColor: paint("#ddb7b0", 'border'), textTransform: 'none' }}>
                  No cumple ({selected.fail.length})
                </Button>
                <Button size="small" variant={status === 'ok' ? 'contained' : 'outlined'} onClick={() => chooseStatus('ok')}
                  sx={{ bgcolor: status === 'ok' ? paint("#548d76", 'fill') : 'transparent', '&:hover': { bgcolor: status === 'ok' ? paint("#467963", 'fill') : paint("#f0f8f3", 'fill') }, color: status === 'ok' ? paint("#fff", 'text') : paint("#467963", 'text'), borderColor: paint("#b6d5c3", 'border'), textTransform: 'none' }}>
                  Cumple ({selected.ok.length})
                </Button>
                <Button size="small" variant={status === 'missing' ? 'contained' : 'outlined'} onClick={() => chooseStatus('missing')}
                  sx={{ bgcolor: status === 'missing' ? paint("#71869f", 'fill') : 'transparent', '&:hover': { bgcolor: status === 'missing' ? paint("#5e7289", 'fill') : paint("#f2f6fa", 'fill') }, color: status === 'missing' ? paint("#fff", 'text') : paint("#5d7189", 'text'), borderColor: paint("#c1cfdd", 'border'), textTransform: 'none' }}>
                  Sin datos ({selected.missing.length})
                </Button>
                {selected.pair.group === 'Destino' && <Button size="small" variant={status === 'pending' ? 'contained' : 'outlined'} onClick={() => chooseStatus('pending')} sx={{ textTransform: 'none', color: status === 'pending' ? paint("#fff", 'text') : paint("#886226", 'text'), bgcolor: status === 'pending' ? paint("#a77d3e", 'fill') : 'transparent', borderColor: paint("#efdab0", 'border') }}>Pendiente recepción ({selected.pending.length})</Button>}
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
                    bgcolor: paint("#edf6f0", 'fill'),
                    color: paint("#347158", 'text'),
                    borderColor: paint("#c5e2d2", 'border')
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
                    bgcolor: paint("#fbefed", 'fill'),
                    color: paint("#99584f", 'text'),
                    borderColor: paint("#ebcfc9", 'border')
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
                    bgcolor: paint("#f9f2e8", 'fill'),
                    color: paint("#83653f", 'text'),
                    borderColor: paint("#dfc9a8", 'border')
                  }}
                />
                <Tooltip title="El total neto puede ocultar diferencias positivas y negativas que se compensan; el cumplimiento se cuenta por despacho.">
                  <Typography sx={{ fontSize: 13, color: paint("#667085", 'text'), alignSelf: 'center', cursor: 'help' }}>¿Por qué puede diferir del donut?</Typography>
                </Tooltip>
              </Stack>
              {selected.pair.key === 'fgf' && <Alert severity="info" sx={{ mb: 1.2, '& .MuiAlert-message': { fontSize: 13 } }}>Densidad implícita = masa / volumen del flujómetro. Se muestra junto a la densidad de laboratorio por despacho. Comparar únicamente a la misma temperatura de referencia; no es una prueba independiente de esta comparación.</Alert>}
              <TableContainer sx={{ maxHeight: 390, border: paint("1px solid #e5eaf1", 'border'), borderRadius: 1.5 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      {['Fecha', 'Tiquete', 'Placa', 'Cliente', `${FIELD_LABELS[selected.pair.a] || selected.pair.a} (${selected.pair.unit})`, `${FIELD_LABELS[selected.pair.b] || selected.pair.b} (${selected.pair.unit})`, `Δ (${selected.pair.unit})`, 'Δ (%)', ...(selected.pair.key === 'fgf' ? ['Dens. flujómetro (kg/L)', 'Dens. lab (kg/L)'] : []), 'Revisar'].map(label => (
                        <TableCell key={label} sx={{ fontSize: 13, fontWeight: 800, bgcolor: paint("#f2f6fb", 'fill'), whiteSpace: 'nowrap' }}>{label}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visible.map(item => (
                      <TableRow key={item.row.id} hover>
                        <TableCell sx={{ fontSize: 13 }}>{item.row.ident?.fecha || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{item.row.ident?.tiquete || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{item.row.ident?.placa || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 13, minWidth: 150 }}>{item.row.ident?.cliente || '—'}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 13 }}>{item.hasA === false ? '—' : format(item.a)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 13 }}>{item.hasB === false ? '—' : format(item.b)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 13 }}>{item.diff == null ? '—' : signed(item.diff)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 13, fontWeight: 750 }}>{item.percentage == null ? '—' : `${signed(item.percentage, 3)} %`}</TableCell>
                        {selected.pair.key === 'fgf' && <>
                          <TableCell align="right" sx={{ fontSize: 13 }}>{valid(item.row.v?.fluKg) && valid(item.row.v?.fluL) ? format(item.row.v.fluKg / item.row.v.fluL, 5) : '—'}</TableCell>
                          <TableCell align="right" sx={{ fontSize: 13 }}>{format(item.row.v?.density, 5)}</TableCell>
                        </>}
                        <TableCell>
                          <Tooltip title="Abrir las mediciones originales del despacho">
                            <span><IconButton size="small" disabled={!onInspect} onClick={() => onInspect?.(item.row)}><VisibilityOutlinedIcon fontSize="small" /></IconButton></span>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                    {!visible.length && <TableRow><TableCell colSpan={selected.pair.key === 'fgf' ? 11 : 9} sx={{ py: 3, textAlign: 'center', fontSize: 13.5, color: paint("#667085", 'text') }}>No hay despachos en esta categoría.</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </TableContainer>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1 }}>
                <Typography sx={{ fontSize: 13, color: paint("#667085", 'text') }}>{selectedItems.length ? `${currentPage * pageSize + 1}–${Math.min((currentPage + 1) * pageSize, selectedItems.length)} de ${selectedItems.length}` : '0 registros'}</Typography>
                <Stack direction="row" gap={1}>
                  <Button size="small" disabled={currentPage === 0} onClick={() => setPage(x => x - 1)}>Anterior</Button>
                  <Button size="small" disabled={currentPage >= pageCount - 1} onClick={() => setPage(x => x + 1)}>Siguiente</Button>
                </Stack>
              </Stack>
              {status === 'pending' && <Alert severity="info" variant="outlined" sx={{ mt: 1.3, fontSize: 13.5 }}>Despachos con recepción sin registrar y estado operativo pendiente. No se incluyen en la cobertura elegible ni en el cumplimiento.</Alert>}
              {status === 'missing' && <Alert severity="info" variant="outlined" sx={{ mt: 1.3, fontSize: 13.5 }}>“Sin datos” incluye los despachos donde falta una o las dos mediciones, o sus valores no son válidos. No se consideran incumplimientos ni se sustituyen por cero.</Alert>}
            </Paper>
          )}
        </Box>
        <Typography sx={{ fontSize: 13, color: paint("#667085", 'text'), mt: 1.6 }}>
          Clasificación: cumple cuando |100 × (segunda − primera) / primera| ≤ tolerancia; no cumple cuando la supera; sin datos cuando falta alguna medición válida.
          Los segmentos de las donas utilizan todos los despachos filtrados; el centro usa solo pares completos. La cobertura excluye pendientes de recepción. Las sumatorias utilizan exclusivamente pares completos. Programado/facturado procede de volumen_despachar; verificar contra la factura real. Comparar volúmenes a igual temperatura de referencia.
          El umbral es exploratorio: debe contrastarse con tolerancias aprobadas para cada instrumento y tipo de comparación. No se infieren pérdidas físicas a partir de estas diferencias.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ borderTop: paint("1px solid #e1e8f1", 'border'), px: 3 }}>
        <Button
          onClick={onClose}
          sx={{
            ...(appearance === 'dark' && {
              color: '#FFFFFF'
            })
          }}
        >
          Cerrar diagnóstico
        </Button>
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


function diagnosticTones(paint) {
  return Object.fromEntries(Object.entries(TONES).map(([key, value]) => [key, paint(value, key === 'outline' ? 'border' : 'fill')]));
}

function diagnosticGroups(paint) {
  return GROUPS.map(group => ({ ...group, color: paint(group.color, 'text') }));
}

function diagnosticStyles(paint) {
  return {
    groupHead: { ...groupHead, color: paint(groupHead.color, 'text'), bgcolor: paint(groupHead.bgcolor, 'fill'), borderBottom: paint(groupHead.borderBottom, 'border') },
    groupCell: { ...groupCell, color: paint(groupCell.color, 'text') },
    panelSx: { ...panelSx, bgcolor: paint(panelSx.bgcolor, 'fill'), borderColor: paint(panelSx.borderColor, 'border') },
    panelHeader: { ...panelHeader, bgcolor: paint(panelHeader.bgcolor, 'fill'), borderBottom: paint(panelHeader.borderBottom, 'border') }
  };
}

function readableChartOptions(options = {}) {
  const plugins = options.plugins || {};
  const font = (value, minimum) => ({
    ...value,
    size: Math.max(value?.size ?? minimum, minimum)
  });
  const legend = plugins.legend || {};
  const tooltip = plugins.tooltip || {};
  const datalabels = plugins.datalabels || {};

  return {
    ...options,
    font: font(options.font, 13),
    ...(options.scales ? {
      scales: Object.fromEntries(Object.entries(options.scales).map(([key, axis]) => [key, {
        ...axis,
        ticks: { ...axis.ticks, font: font(axis.ticks?.font, 12) },
        title: { ...axis.title, font: font(axis.title?.font, 13) }
      }]))
    } : {}),
    plugins: {
      ...plugins,
      legend: plugins.legend === false ? false : {
        ...legend,
        labels: { ...legend.labels, font: font(legend.labels?.font, 12) }
      },
      tooltip: plugins.tooltip === false ? false : {
        ...tooltip,
        titleFont: font(tooltip.titleFont, 13),
        bodyFont: font(tooltip.bodyFont, 13),
        footerFont: font(tooltip.footerFont, 13)
      },
      datalabels: plugins.datalabels === false ? false : {
        ...datalabels,
        font: font(datalabels.font, 12)
      }
    }
  };
}

function Doughnut({ options, ...props }) {
  return <BaseDoughnut {...props} options={readableChartOptions(useDiagnosticChartOptions(options, false))} />;
}

function Pie({ options, ...props }) {
  return <BasePie {...props} options={readableChartOptions(useDiagnosticChartOptions(options, false))} />;
}

function Line({ options, ...props }) {
  return <BaseLine {...props} options={readableChartOptions(useDiagnosticChartOptions(options, true))} />;
}

function Bar({ options, ...props }) {
  return <BaseBar {...props} options={readableChartOptions(useDiagnosticChartOptions(options, true))} />;
}

export default function ModalDiagnosticoMermas(props) {
  const [appearance, setAppearance] = useState('dark');
  const parentTheme = useTheme();
  const theme = useMemo(() => createDiagnosticTheme(parentTheme, appearance), [parentTheme, appearance]);
  return (
    <ThemeProvider theme={theme}>
      <ModalDiagnosticoMermasContent {...props} appearance={appearance} onAppearanceChange={setAppearance} />
    </ThemeProvider>
  );
}
