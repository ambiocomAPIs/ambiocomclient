import React from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Paper, Stack, Typography
} from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

import { useDiagnosticColors } from './diagnosticoTheme';

const NAVY = '#23345c';

export default function ModalInfoComparacion({ open, onClose }) {
  const { paint, mode } = useDiagnosticColors();
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="comparacion-info-title">
      <DialogTitle id="comparacion-info-title" sx={{ color: paint(NAVY, 'text'), fontWeight: 850, bgcolor: paint("#f8fafc", 'fill') }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <InfoOutlinedIcon sx={{ color: paint("#175cd3", 'text') }} />
          <span>Guía del diagnóstico integral</span>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.7}>
          <Typography fontSize={13}>Selecciona una dona para cambiar la comparación de la trazabilidad al final del informe. Usa el ícono de detalle o el doble clic para consultar sus registros de inmediato.</Typography>
          <Stack spacing={0.8}>
            {[
              ['Control de ventas', 'Contrasta la cantidad programada/facturada con las mediciones del despacho.', paint("#376b9d", 'auto')],
              ['Control operacional', 'Compara instrumentos y métodos; permite detectar tendencias por brazo de despacho.', paint("#715b98", 'auto')],
              ['Mermas y entregas', 'Contrasta lo recibido en destino con la cantidad de referencia y las mediciones de origen.', paint("#397e68", 'auto')]
            ].map(([title, description, color]) => (
              <Box key={title} sx={{ borderLeft: `3px solid ${color}`, bgcolor: paint("#f5f8fc", 'fill'), p: 1.1, borderRadius: 1 }}>
                <Typography fontSize={12.5} fontWeight={850} color={color}>{title}</Typography>
                <Typography fontSize={12}>{description}</Typography>
              </Box>
            ))}
          </Stack>
          <Typography fontSize={13}><strong>Tolerancia ± (%):</strong> cada categoría tiene un umbral independiente. Se conserva el último valor válido ante una entrada incorrecta. La comparación se calcula respecto de la primera medición (A):</Typography>
          <Paper variant="outlined" sx={{ bgcolor: paint("#f4f7fb", 'fill'), p: 1.4, borderRadius: 1.5 }}>
            <Typography fontSize={13} fontWeight={800} textAlign="center" color={paint(NAVY, 'text')}>Diferencia = B − A</Typography>
            <Typography fontSize={13} fontWeight={800} textAlign="center" color={paint(NAVY, 'text')}>Diferencia (%) = ((B − A) / A) × 100</Typography>
          </Paper>
          <Typography fontSize={13}><strong>Ejemplo:</strong> flujómetro 32.000 kg (A) y báscula 31.920 kg (B). La diferencia es −80 kg (−0,25 %); queda fuera de una tolerancia de ±0,2 %.</Typography>
          <Typography fontSize={13} fontWeight={850} color={paint(NAVY, 'text')}>Lectura de las donas</Typography>
          <Stack spacing={0.6}>
            {[
              [paint("#98e4c0", 'auto'), 'Cumple', 'Ambas mediciones válidas y desviación dentro del límite.'],
              [paint("#f7a29c", 'auto'), 'No cumple', 'Ambas mediciones válidas y desviación fuera del límite.'],
              [paint("#b9c6d6", 'auto'), 'Sin datos', 'Falta alguna medición válida en un registro elegible.'],
              [paint("#f1ce86", 'auto'), 'Pendiente recepción', 'Falta una medición válida del cliente y el estado operativo indica que aún está pendiente.']
            ].map(([color, label, description]) => <Stack key={label} direction="row" alignItems="flex-start" spacing={1}>
              <Box sx={{ width: 10, height: 10, mt: 0.55, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
              <Typography fontSize={12}><strong>{label}:</strong> {description}</Typography>
            </Stack>)}
          </Stack>
          <Typography fontSize={12.5}><strong>Centro:</strong> porcentaje de cumplimiento entre pares completos. <strong>Segmentos:</strong> distribución sobre todos los registros filtrados. <strong>Cobertura:</strong> pares completos divididos por los registros elegibles, excluyendo pendientes.</Typography>
          <Typography fontSize={13} fontWeight={850} color={paint(NAVY, 'text')}>Diferencias acumuladas</Typography>
          <Typography fontSize={12.5}>Los valores positivos representan excesos de B frente a A; los negativos, faltantes. La diferencia neta suma ambos signos; la absoluta suma sus magnitudes sin compensarlos. La desviación ponderada es 100 × Σ(B − A) / ΣA. Se utilizan exclusivamente pares completos, dentro y fuera de tolerancia.</Typography>
          <Typography fontSize={13} fontWeight={850} color={paint(NAVY, 'text')}>Análisis por agrupación, brazo y tendencias</Typography>
          <Stack spacing={0.8}>
            {[
              ['01 · Diagnóstico integral', 'Tres columnas con donas, cobertura y diferencias acumuladas. Las tolerancias siguen siendo independientes.'],
              ['02 · Cliente y transportadora', 'Ranking de clientes junto a barras divergentes de faltantes y excedentes; ranking de transportadoras junto a barras apiladas de cumplimiento. El selector común cambia la comparación de recepción, no los filtros.'],
              ['03 · Control por recurso', 'Brazos: báscula − flujómetro en kg. Placas y conductores: referencia de recepción seleccionada. La banda central de la gráfica por brazo representa la tolerancia; rojo indica magnitud fuera del umbral, cualquiera sea el signo. El cruce placa × conductor está en el detalle desplegable.'],
              ['04 · Tendencias y patrones', 'Tendencia por fecha registrada (Δ ponderada y Δ absoluta no negativa), incumplimiento por producto sobre pares comparables, matriz cliente × destino y distribución por estado logístico. Las tablas completas quedan en un detalle desplegable.']
            ].map(([title, description]) => <Box key={title} sx={{ bgcolor: paint("#f5f8fc", 'fill'), p: 1, borderRadius: 1 }}><Typography fontSize={12} fontWeight={850} color={paint(NAVY, 'text')}>{title}</Typography><Typography fontSize={12}>{description}</Typography></Box>)}
          </Stack>
          <Typography fontSize={12.5}>Los rankings se ordenan inicialmente por desviación absoluta. Puedes cambiar el orden y mostrar más columnas sin alterar los registros. Las gráficas de ranking muestran hasta ocho grupos; las tablas tienen paginación. Los faltantes y excedentes incluyen diferencias dentro y fuera de tolerancia. Los colores de Δ ponderada no sustituyen el conteo de incumplimientos individuales. Un grupo con pocos pares o baja cobertura no permite atribuir responsabilidad.</Typography>
          <Alert severity="info" sx={{ '& .MuiAlert-message': { fontSize: 12 } }}>
            El umbral es exploratorio, no certifica la calibración ni demuestra pérdidas físicas. Verificar la fuente de volumen programado/facturado, la procedencia del peso del cliente y la equivalencia de temperatura de los volúmenes y densidades. No ajustar instrumentos únicamente por una diferencia estadística.
          </Alert>
        </Stack>
      </DialogContent>
      <DialogActions><Button onClick={onClose} variant="contained" sx={{ bgcolor: paint(NAVY, 'fill'), ...(mode === 'dark' ? { color: '#fff' } : {}), textTransform: 'none' }}>Entendido</Button></DialogActions>
    </Dialog>
  );
}
