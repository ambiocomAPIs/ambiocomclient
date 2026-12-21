import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  Alert,
  CircularProgress,
} from "@mui/material";

import DownloadIcon from "@mui/icons-material/Download";
import DateRangeIcon from "@mui/icons-material/DateRange";

import {
  exportAnalisisAguaRangoExcel,
} from "./ExportAnalisisAguaRangoExcel";

function formatDate(fecha) {
  const [year, month, day] = fecha.split("-");
  return `${day}-${month}-${year}`;
}

export default function ModalReporteAnalisisAgua({
  open,
  onClose,
  apiUrl,
  requestApi,
  analysisColumns,
  getSampleCode,
  getPermittedRuleBySampleCode,
}) {
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const rangoValido =
    fechaInicio &&
    fechaFin &&
    fechaInicio <= fechaFin;

  const handleClose = () => {
    if (loading) return;
    setError("");
    onClose();
  };

  const handleGenerate = async () => {
    if (!rangoValido) return;

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        fechaInicio: formatDate(fechaInicio),
        fechaFin: formatDate(fechaFin),
      });

      const json = await requestApi(
        `${apiUrl}/rango?${params.toString()}`
      );

      if (!json.ok || !Array.isArray(json.data)) {
        throw new Error("Respuesta inválida del servidor.");
      }

      if (!json.data.length) {
        setError(
          "No existen registros para el periodo seleccionado."
        );
        return;
      }

      await exportAnalisisAguaRangoExcel({
        registros: json.data,
        fechaInicio,
        fechaFin,
        analysisColumns,
        getSampleCode,
        getPermittedRuleBySampleCode,
      });

      onClose();
    } catch (error) {
      setError(
        error.message || "No fue posible generar el reporte."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
          }}
        >
          <DateRangeIcon color="success" />

          <Typography variant="h6" fontWeight={600}>
            Reporte histórico de análisis de agua
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mb: 3 }}
        >
          Selecciona el periodo que deseas exportar.
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "1fr 1fr",
            },
            gap: 2,
            mb: 3,
          }}
        >
          <TextField
            label="Fecha inicial"
            type="date"
            size="small"
            fullWidth
            value={fechaInicio}
            disabled={loading}
            onChange={(e) => {
              setFechaInicio(e.target.value);
              setError("");
            }}
            InputLabelProps={{ shrink: true }}
            inputProps={{ max: fechaFin || undefined }}
          />

          <TextField
            label="Fecha final"
            type="date"
            size="small"
            fullWidth
            value={fechaFin}
            disabled={loading}
            onChange={(e) => {
              setFechaFin(e.target.value);
              setError("");
            }}
            InputLabelProps={{ shrink: true }}
            inputProps={{ min: fechaInicio }}
          />
        </Box>

        <Alert severity="info">
          El reporte incluirá los análisis del periodo
          seleccionado y resaltará en rojo los resultados
          fuera de especificación.
        </Alert>

        {error && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button
          onClick={handleClose}
          disabled={loading}
        >
          Cancelar
        </Button>

        <Button
          variant="contained"
          color="success"
          onClick={handleGenerate}
          disabled={!rangoValido || loading}
          startIcon={
            loading ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              <DownloadIcon />
            )
          }
        >
          {loading ? "Generando..." : "Generar Excel"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}