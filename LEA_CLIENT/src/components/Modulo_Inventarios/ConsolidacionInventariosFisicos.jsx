import React, { useState, useMemo, useEffect } from "react";

import {
  Box,
  Paper,
  Typography,
  Stack,
  TextField,
  Button,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Switch,
  FormControlLabel,
  CircularProgress,
  Alert,
  Chip,
  InputAdornment,
  Divider,
  Tooltip,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  LinearProgress,
  SvgIcon,
} from "@mui/material";

import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SearchIcon from "@mui/icons-material/Search";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import WaterDropOutlinedIcon from "@mui/icons-material/WaterDropOutlined";
import StorageOutlinedIcon from "@mui/icons-material/StorageOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";

import { useTanques } from "../../utils/Context/TanquesContext";
import { useNivelesDiariosTanques } from "../../utils/Context/NivelesDiariosTanquesContext";

import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import { ThemeProvider } from "@mui/material/styles";
import { crearTemaInventarios, crearEstilosInventarios } from "./Modulo_Inventarios_utils/ConsolidacionInventariosFisicos.styles";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import LocalDrinkOutlinedIcon from "@mui/icons-material/LocalDrinkOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import ConsolidarInformeInventarioFisico from "./Modulo_Inventarios_utils/ConsolidarInformeInventarioFisico";

const CLAVE_TEMA = "cocli.inventariosFisicos.tema";
const obtenerModoInicial = () => {
  try {
    return localStorage.getItem(CLAVE_TEMA) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
};

const obtenerFechaActual = () => {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const obtener = (tipo) =>
    partes.find((parte) => parte.type === tipo)?.value;

  return `${obtener("year")}-${obtener("month")}-${obtener("day")}`;
};

const normalizarTexto = (valor) =>
  String(valor ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();

const convertirNumero = (valor) => {
  if (
    valor === null ||
    valor === undefined ||
    String(valor).trim() === ""
  ) {
    return null;
  }

  const numero = Number(
    String(valor).trim().replace(/\s/g, "").replace(",", ".")
  );

  return Number.isFinite(numero) ? numero : null;
};

const formatearNumero = (valor, decimales = 2) => {
  if (valor === null || valor === undefined) {
    return "N/D";
  }

  return Number(valor).toLocaleString("es-CO", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
};

const formatearTotalParcial = (total, conocidos, pendientes) => {
  if (conocidos === 0) return "N/D";
  return `${formatearNumero(total)}${pendientes > 0 ? " *" : ""}`;
};

const formatearFecha = (fecha) =>
  fecha ? fecha.split("-").reverse().join("/") : "";

const ConsolidacionInventariosFisicos = () => {
  const {
    tanques,
    loading: tanquesLoading,
  } = useTanques();

  const {
    nivelesTanques,
    nivelesTanquesLoading,
    fetchNivelesTanques,
    rangoNivelesTanques,
    nivelesTanquesError,
  } = useNivelesDiariosTanques();

  const [modo, setModo] = useState(obtenerModoInicial);
  const { tema, colores: c } = useMemo(() => crearTemaInventarios(modo), [modo]);
  const estilos = useMemo(() => crearEstilosInventarios(c, modo), [c, modo]);

  const estiloCampo = {
    "&& .MuiOutlinedInput-root": {
      minHeight: 42,
      borderRadius: "6px",
      bgcolor: c.superficie,
      color: c.texto,
      "& .MuiOutlinedInput-notchedOutline": { borderColor: c.borde },
      "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: c.secundario },
      "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: c.primario },
    },
    "&& .MuiInputBase-input": {
      fontSize: 15,
      minWidth: 0,
      color: c.texto,
    },
    "&& .MuiInputLabel-root": {
      fontSize: 15,
      color: c.secundario,
      "&.Mui-focused": { color: c.primario },
    },
  };

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_TEMA, modo);
    } catch {
      // La selección permanece activa durante la sesión.
    }
  }, [modo]);

  const [fecha, setFecha] = useState(obtenerFechaActual);

  const [fechaConsultada, setFechaConsultada] =
    useState(obtenerFechaActual);

  const [pestana, setPestana] = useState("general");
  const [productoRapido, setProductoRapido] = useState(null);
  const [productoDetalle, setProductoDetalle] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [mostrarVacios, setMostrarVacios] = useState(false);
  const [gruposExpandidos, setGruposExpandidos] = useState({});
  const [errorConsulta, setErrorConsulta] = useState("");

  const loading = tanquesLoading || nivelesTanquesLoading;

  const fechaEnRango = (fechaEvaluada) => {
    if (!rangoNivelesTanques) return false;

    return (
      fechaEvaluada >= rangoNivelesTanques.fechaDesde &&
      fechaEvaluada <= rangoNivelesTanques.fechaHasta
    );
  };

  const consultarInventario = async () => {
    if (!fecha || loading) return;

    setErrorConsulta("");

    if (!fechaEnRango(fecha)) {
      const exitoso = await fetchNivelesTanques(fecha, fecha);

      if (!exitoso) {
        setErrorConsulta(
          "No fue posible consultar el inventario seleccionado."
        );
        return;
      }
    }

    if (fecha !== fechaConsultada) {
      setProductoRapido(null);
      setProductoDetalle(null);
    }
    setFechaConsultada(fecha);
  };

  const nivelesDelDia = useMemo(() => {
    return (nivelesTanques || []).filter(
      (registro) => registro.FechaRegistro === fechaConsultada
    );
  }, [nivelesTanques, fechaConsultada]);

  const consolidado = useMemo(() => {
    const maestro = Array.isArray(tanques) ? tanques : [];

    const mapaNiveles = new Map();
    const duplicados = new Set();

    nivelesDelDia.forEach((registro) => {
      const nombre = normalizarTexto(registro.NombreTanque);

      if (mapaNiveles.has(nombre)) {
        duplicados.add(nombre);
      }

      mapaNiveles.set(nombre, registro);
    });

    const mapaMaestro = new Map(
      maestro.map((tanque) => [
        normalizarTexto(tanque.NombreTanque),
        tanque,
      ])
    );

    const nombres = new Set([
      ...mapaMaestro.keys(),
      ...mapaNiveles.keys(),
    ]);

    const grupos = new Map();

    nombres.forEach((nombre) => {
      const tanque = mapaMaestro.get(nombre);
      const registro = mapaNiveles.get(nombre);

      const disposicion = registro
        ? normalizarTexto(registro.Disposicion) || "SIN DISPOSICION REGISTRADA"
        : "SIN REGISTRO";

      const nivel = convertirNumero(registro?.NivelTanque);

      const factor = registro
        ? convertirNumero(registro.Factor)
        : convertirNumero(tanque?.Factor);

      const gradoAlcoholico = registro
        ? convertirNumero(registro.GradoAlcoholico)
        : convertirNumero(tanque?.GradoAlcoholico);

      const capacidad = convertirNumero(tanque?.VolumenTotal);

      const tieneRegistro = Boolean(registro);

      const datosValidos =
        tieneRegistro &&
        !duplicados.has(nombre) &&
        nivel !== null &&
        nivel >= 0 &&
        factor !== null &&
        factor > 0;

      const volumen = datosValidos ? nivel * factor : null;

      const gradoValido =
        gradoAlcoholico !== null &&
        gradoAlcoholico >= 0 &&
        gradoAlcoholico <= 100;

      const volumenAbsoluto =
        volumen === null
          ? null
          : volumen === 0
            ? 0
            : gradoValido
              ? volumen * (gradoAlcoholico / 100)
              : null;

      const superaCapacidad =
        volumen !== null &&
        capacidad !== null &&
        capacidad > 0 &&
        volumen > capacidad;

      const detalleTanque = {
        nombre,
        disposicion,
        nivel,
        factor,
        gradoAlcoholico,
        capacidad,
        volumen,
        volumenAbsoluto,
        tieneRegistro,
        datosValidos,
        superaCapacidad,
        duplicado: duplicados.has(nombre),
        fueraDelMaestro: !tanque,
        responsable: registro?.Responsable || "",
        observaciones: registro?.Observaciones || "",
      };

      if (!grupos.has(disposicion)) {
        grupos.set(disposicion, {
          nombre: disposicion,
          tanques: [],
          volumenTotal: 0,
          capacidadTotal: 0,
          capacidadesConocidas: 0,
          capacidadesPendientes: 0,
          volumenAbsolutoTotal: 0,
          absolutosConocidos: 0,
          absolutosPendientes: 0,
          tanquesConProducto: 0,
          tanquesVacios: 0,
          tanquesSinRegistro: 0,
          tanquesInvalidos: 0,
        });
      }

      const grupo = grupos.get(disposicion);

      grupo.tanques.push(detalleTanque);

      if (capacidad !== null && capacidad > 0) {
        grupo.capacidadTotal += capacidad;
        grupo.capacidadesConocidas++;
      } else {
        grupo.capacidadesPendientes++;
      }

      if (volumenAbsoluto !== null) {
        grupo.volumenAbsolutoTotal += volumenAbsoluto;
        grupo.absolutosConocidos++;
      } else {
        grupo.absolutosPendientes++;
      }

      if (volumen !== null) {
        grupo.volumenTotal += volumen;

        if (volumen > 0) {
          grupo.tanquesConProducto++;
        } else {
          grupo.tanquesVacios++;
        }
      } else if (!tieneRegistro) {
        grupo.tanquesSinRegistro++;
      } else {
        grupo.tanquesInvalidos++;
      }
    });

    return Array.from(grupos.values())
      .map((grupo) => ({
        ...grupo,
        tanques: grupo.tanques.sort((a, b) =>
          a.nombre.localeCompare(b.nombre, "es", {
            numeric: true,
          })
        ),
      }))
      .sort(
        (a, b) =>
          b.volumenTotal - a.volumenTotal ||
          a.nombre.localeCompare(b.nombre, "es")
      );
  }, [tanques, nivelesDelDia]);

  const resumen = useMemo(() => {
    return consolidado.reduce(
      (acumulado, grupo) => {
        acumulado.volumenTotal += grupo.volumenTotal;
        acumulado.capacidadTotal += grupo.capacidadTotal;
        acumulado.capacidadesConocidas += grupo.capacidadesConocidas;
        acumulado.capacidadesPendientes += grupo.capacidadesPendientes;
        acumulado.volumenAbsolutoTotal += grupo.volumenAbsolutoTotal;
        acumulado.absolutosConocidos += grupo.absolutosConocidos;
        acumulado.absolutosPendientes += grupo.absolutosPendientes;
        acumulado.totalTanques += grupo.tanques.length;

        acumulado.tanquesConProducto +=
          grupo.tanquesConProducto;

        acumulado.tanquesVacios += grupo.tanquesVacios;

        acumulado.tanquesSinRegistro +=
          grupo.tanquesSinRegistro;

        acumulado.tanquesInvalidos +=
          grupo.tanquesInvalidos;

        if (grupo.volumenTotal > 0) {
          acumulado.productosConExistencias++;
        }

        return acumulado;
      },
      {
        volumenTotal: 0,
        capacidadTotal: 0,
        capacidadesConocidas: 0,
        capacidadesPendientes: 0,
        volumenAbsolutoTotal: 0,
        absolutosConocidos: 0,
        absolutosPendientes: 0,
        totalTanques: 0,
        tanquesConProducto: 0,
        tanquesVacios: 0,
        tanquesSinRegistro: 0,
        tanquesInvalidos: 0,
        productosConExistencias: 0,
      }
    );
  }, [consolidado]);

  const gruposFiltrados = useMemo(() => {
    const texto = normalizarTexto(busqueda);

    return consolidado
      .filter((grupo) => productoDetalle === null || grupo.nombre === productoDetalle)
      .map((grupo) => {
        const coincideProducto =
          !texto || grupo.nombre.includes(texto);

        const tanquesVisibles = grupo.tanques.filter(
          (tanque) => {
            const coincideBusqueda =
              coincideProducto || tanque.nombre.includes(texto);

            const visible =
              mostrarVacios ||
              tanque.volumen === null ||
              tanque.volumen > 0;

            return coincideBusqueda && visible;
          }
        );

        return {
          ...grupo,
          tanquesVisibles,
        };
      })
      .filter((grupo) => grupo.tanquesVisibles.length > 0);
  }, [consolidado, busqueda, mostrarVacios, productoDetalle]);

  const cambiarExpansion = (nombre) => {
    setGruposExpandidos((prev) => ({
      ...prev,
      [nombre]: !(prev[nombre] ?? true),
    }));
  };

  const expandirTodo = () => {
    setGruposExpandidos(
      Object.fromEntries(
        consolidado.map((grupo) => [grupo.nombre, true])
      )
    );
  };

  const contraerTodo = () => {
    setGruposExpandidos(
      Object.fromEntries(
        consolidado.map((grupo) => [grupo.nombre, false])
      )
    );
  };

  const tanquesInforme = useMemo(() => {
    return consolidado.flatMap((grupo) => grupo.tanques);
  }, [consolidado]);

  const hayRegistros = nivelesDelDia.length > 0;

  const inventarioIncompleto =
    resumen.tanquesSinRegistro > 0 ||
    resumen.tanquesInvalidos > 0;

  const volumenFormateado = (grupo) => formatearTotalParcial(
    grupo.volumenTotal,
    grupo.tanquesConProducto + grupo.tanquesVacios,
    grupo.tanquesSinRegistro + grupo.tanquesInvalidos
  );

  const absolutoFormateado = (grupo) => formatearTotalParcial(
    grupo.volumenAbsolutoTotal, grupo.absolutosConocidos, grupo.absolutosPendientes
  );

  const capacidadFormateada = (grupo) => formatearTotalParcial(
    grupo.capacidadTotal, grupo.capacidadesConocidas, grupo.capacidadesPendientes
  );

  const paletaPastel = {
    azul: modo === "dark"
      ? { fondo: "#24354A", color: "#B6D4F7", borde: "#3C536F" }
      : { fondo: "#E8F0FA", color: "#254B78", borde: "#C6D8ED" },
    lavanda: modo === "dark"
      ? { fondo: "#332D46", color: "#D8C7F5", borde: "#514466" }
      : { fondo: "#EFEAF8", color: "#59457F", borde: "#DCD0EE" },
    menta: modo === "dark"
      ? { fondo: "#243B34", color: "#B3E4CE", borde: "#3C584D" }
      : { fondo: "#E7F3EE", color: "#275D4B", borde: "#C8E3D7" },
    turquesa: modo === "dark"
      ? { fondo: "#223C42", color: "#B1DFE5", borde: "#395A60" }
      : { fondo: "#E6F2F3", color: "#28616A", borde: "#C4DFE3" },
    gris: modo === "dark"
      ? { fondo: "#303944", color: "#CCD7E4", borde: "#4B5665" }
      : { fondo: "#EEF1F5", color: "#47576B", borde: "#D6DDE6" },
    ambar: modo === "dark"
      ? { fondo: "#423723", color: "#F1D49A", borde: "#665438" }
      : { fondo: "#FBF1DE", color: "#795716", borde: "#EBD8AC" },
    rosa: modo === "dark"
      ? { fondo: "#452D36", color: "#F2BEC8", borde: "#69434E" }
      : { fondo: "#F9E8EA", color: "#8B3E4A", borde: "#EAC7CE" },
  };

  const indicadores = [
    { titulo: "Inventario físico", valor: volumenFormateado(resumen), unidad: "L", icono: <WaterDropOutlinedIcon />, ...paletaPastel.azul },
    { titulo: "Alcohol absoluto", valor: absolutoFormateado(resumen), unidad: "LAA", icono: <ScienceOutlinedIcon />, ...paletaPastel.lavanda },
    { titulo: "Productos con existencias", valor: consolidado.filter((grupo) => grupo.volumenTotal > 0 && grupo.nombre !== "SIN REGISTRO" && grupo.nombre !== "SIN DISPOSICION REGISTRADA").length, icono: <CategoryOutlinedIcon />, ...paletaPastel.turquesa },
    { titulo: "Tanques con producto", valor: resumen.tanquesConProducto, icono: <StorageOutlinedIcon />, ...paletaPastel.menta },
    { titulo: "Tanques vacíos", valor: resumen.tanquesVacios, icono: <Inventory2OutlinedIcon />, ...paletaPastel.gris },
  ];

  const esPendiente = (grupo) =>
    grupo.nombre === "SIN REGISTRO" || grupo.nombre === "SIN DISPOSICION REGISTRADA";

  const productos = consolidado.filter((grupo) => !esPendiente(grupo));
  const pendientes = consolidado.filter(esPendiente);
  const grupoRapido = consolidado.find((grupo) => grupo.nombre === productoRapido);

  const obtenerPresentacion = (nombre) => {
    const texto = nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (/SIN REGISTRO|SIN DISPOSICION REGISTRADA/.test(texto)) return { ...paletaPastel.ambar, Icono: WarningAmberOutlinedIcon };
    if (/EXTRA\s*NEUTRO/.test(texto)) return { ...paletaPastel.azul, Icono: WaterDropOutlinedIcon };
    if (/ANHIDRO/.test(texto)) return { ...paletaPastel.lavanda, Icono: ScienceOutlinedIcon };
    if (/INDUSTRIAL/.test(texto)) return { ...(/SIN DECOLORAR|NO DECOLORADO/.test(texto) ? paletaPastel.turquesa : paletaPastel.menta), Icono: StorageOutlinedIcon };
    if (/TAFIA/.test(texto)) return { ...paletaPastel.ambar, Icono: LocalDrinkOutlinedIcon };
    if (/RECTIFICADO/.test(texto)) return { ...paletaPastel.gris, Icono: ScienceOutlinedIcon };
    if (/FUSEL|FDE/.test(texto)) return { ...paletaPastel.rosa, Icono: LocalDrinkOutlinedIcon };
    if (/PROCESO/.test(texto)) return { ...paletaPastel.turquesa, Icono: ScienceOutlinedIcon };
    return { ...paletaPastel.gris, Icono: CategoryOutlinedIcon };
  };

  const abrirDetalle = (nombre) => {
    setProductoDetalle(nombre);
    setBusqueda("");
    setMostrarVacios(true);
    setGruposExpandidos((prev) => ({ ...prev, [nombre]: true }));
    setProductoRapido(null);
    setPestana("detalle");
  };

  const obtenerEstadoTanque = (tanque) => {
    if (!tanque.tieneRegistro) return { label: "Sin registro", ...paletaPastel.ambar };
    if (!tanque.datosValidos) return { label: tanque.duplicado ? "Duplicado" : "Dato inválido", ...paletaPastel.rosa };
    if (tanque.superaCapacidad) return { label: "Revisar capacidad", ...paletaPastel.ambar };
    if (tanque.volumen === 0) return { label: "Vacío", ...paletaPastel.gris };
    return { label: "Con producto", ...paletaPastel.menta };
  };

  return (
    <ThemeProvider theme={tema}>
      <Box sx={{ ...estilos.pagina, minWidth: 0, "& .MuiAlert-message": { fontSize: 15 } }}>
        <Paper
          elevation={0}
          sx={{
            ...estilos.panel,
            ...estilos.encabezado,
            borderRadius: "8px",
            mt: 5,
          }}
        >
          <Stack direction={{ xs: "column", lg: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", lg: "center" }} spacing={2}>
            <Stack direction="row" spacing={1.5} alignItems="center" >
              <Box sx={{ ...estilos.icono, borderRadius: "6px" }}><Inventory2OutlinedIcon sx={{ fontSize: 25 }} /></Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography component="h1" sx={{ ...estilos.titulo, fontSize: { xs: 22, md: 25 } }}>Consolidación de inventarios físicos</Typography>
                <Typography sx={{ ...estilos.subtitulo, fontSize: 15, mt: 0.5 }}>Existencias por producto · {formatearFecha(fechaConsultada)}</Typography>
              </Box>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ xs: "stretch", sm: "center" }}>
              <TextField
                type="date"
                label="Fecha de inventario"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                variant="outlined"
                size="small"
                InputLabelProps={{ shrink: true }}
                sx={{
                  ...estiloCampo,
                  minWidth: { xs: 0, sm: 200 },
                  width: { xs: "100%", sm: 200 },
                  flexShrink: 0,
                  colorScheme: modo,
                  "&& .MuiInputBase-input": {
                    ...estiloCampo["&& .MuiInputBase-input"],
                    colorScheme: modo,
                    "&::-webkit-calendar-picker-indicator": {
                      cursor: "pointer",
                      opacity: 0.9,
                    },
                  },
                }}
              />
              <Button variant="contained" startIcon={<SearchIcon />} onClick={consultarInventario} disabled={loading || !fecha} sx={{ px: 2.5, minHeight: 42, borderRadius: "6px", fontSize: 15, textTransform: "none", whiteSpace: "nowrap", flexShrink: 0 }}>Consultar</Button>
              <Stack direction="row" alignItems="center" spacing={0.25} sx={estilos.tema}>
                <Tooltip title="Modo oscuro"><DarkModeOutlinedIcon sx={{ fontSize: 19, color: modo === "dark" ? c.primario : c.tenue }} /></Tooltip>
                <Switch size="small" checked={modo === "light"} onChange={(e) => setModo(e.target.checked ? "light" : "dark")} inputProps={{ "aria-label": "Activar modo claro" }} />
                <Tooltip title="Modo claro"><LightModeOutlinedIcon sx={{ fontSize: 21, color: modo === "light" ? c.primario : c.tenue }} /></Tooltip>
              </Stack>
            </Stack>
          </Stack>
        </Paper>

        {(errorConsulta || nivelesTanquesError) && <Alert severity="error" sx={{ mb: 2 }}>{errorConsulta || nivelesTanquesError}</Alert>}

        {loading ? (
          <Paper elevation={0} sx={{ ...estilos.panel, p: 7, textAlign: "center" }}>
            <CircularProgress size={32} />
            <Typography sx={{ ...estilos.subtitulo, fontSize: 15, mt: 2 }}>Consultando inventario físico...</Typography>
          </Paper>
        ) : !hayRegistros ? (
          <Alert severity="info">{fechaEnRango(fechaConsultada) ? `No existen registros para el ${formatearFecha(fechaConsultada)}.` : "La fecha seleccionada no está en el período cargado. Presiona Consultar."}</Alert>
        ) : (
          <>
            {inventarioIncompleto && <Alert severity="warning" sx={{ mb: 1.5 }}>Inventario parcial: {resumen.tanquesSinRegistro} tanques sin registro y {resumen.tanquesInvalidos} con datos inválidos.</Alert>}
            {/* {(resumen.absolutosPendientes > 0 || resumen.capacidadesPendientes > 0) && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                * Total parcial. {resumen.absolutosPendientes > 0 && `Alcohol absoluto pendiente en ${resumen.absolutosPendientes} tanque(s). `}
                {resumen.capacidadesPendientes > 0 && `Capacidad no disponible en ${resumen.capacidadesPendientes} tanque(s).`}
              </Alert>
            )} */}

            <Paper elevation={0} sx={{ ...estilos.panel, borderRadius: "8px", px: { xs: 1, sm: 2 }, mb: 1.5, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", columnGap: 1.5, rowGap: 0.75 }}>
              <Tabs
                value={pestana}
                onChange={(_, valor) => { setPestana(valor); if (valor === "detalle") setProductoDetalle(null); }}
                variant="scrollable"
                scrollButtons="auto"
                aria-label="Vistas de inventario"
                sx={{ flex: "0 1 auto", minWidth: 0, maxWidth: "100%", minHeight: 46, "& .MuiTab-root": { textTransform: "none", fontSize: 16, fontWeight: 650, minHeight: 46, px: 1.25 }, "& .MuiTabs-indicator": { height: 3, borderRadius: "2px 2px 0 0" }, "& .MuiTab-root.Mui-selected": { color: c.primario } }}
              >
                <Tab id="inventario-tab-general" aria-controls="inventario-panel-general" value="general" icon={<DashboardOutlinedIcon fontSize="small" />} iconPosition="start" label="Inventario general" />
                <Tab id="inventario-tab-detalle" aria-controls="inventario-panel-detalle" value="detalle" icon={<TableChartOutlinedIcon fontSize="small" />} iconPosition="start" label="Detalle por Disposición" />
                <Tab id="inventario-tab-informe" aria-controls="inventario-panel-informe" value="informe" icon={<AssignmentOutlinedIcon fontSize="small" />} iconPosition="start" label="Consolidar informe" />
              </Tabs>
              <Box
                role="group"
                aria-label="Indicadores generales del inventario consultado"
                sx={{
                  display: "flex",
                  flex: "0 1 auto",
                  minWidth: 0,
                  alignItems: "center",
                  justifyContent: "flex-end",
                  ml: "auto",
                  maxWidth: "100%",
                  flexWrap: "wrap",
                  gap: 0.65,
                  py: 0.65,
                }}
              >
                {indicadores.map((indicador, indice) => (
                  <Tooltip key={indicador.titulo} title={indicador.titulo} arrow>
                    <Chip
                      icon={indicador.icono}
                      label={
                        <Box component="span" sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", lineHeight: 1.15 }}>
                          <Typography component="span" sx={{ fontSize: 12, fontWeight: 600, lineHeight: 1.15, color: indicador.color }}>
                            { ["Físico", "Absoluto", "Productos", "Con producto", "Vacíos"][indice] }
                          </Typography>
                          <Typography component="span" sx={{ fontSize: 15, fontWeight: 750, lineHeight: 1.15, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", color: indicador.color }}>
                            {indicador.valor}{indicador.unidad && indicador.valor !== "N/D" ? ` ${indicador.unidad}` : ""}
                          </Typography>
                        </Box>
                      }
                      sx={{
                        height: 38,
                        borderRadius: "5px",
                        bgcolor: indicador.fondo,
                        color: indicador.color,
                        border: `1px solid ${indicador.borde}`,
                        flexShrink: 0,
                        "& .MuiChip-icon": { color: indicador.color, fontSize: 17, ml: 0.8, mr: 0 },
                        "& .MuiChip-label": { px: 0.8, py: 0.2, overflow: "visible" },
                      }}
                    />
                  </Tooltip>
                ))}
              </Box>
            </Paper>

            {pestana === "general" ? (
              <Box role="tabpanel" id="inventario-panel-general" aria-labelledby="inventario-tab-general">
                <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mb: 1.5 }}>
                  <Box>
                    <Typography component="h2" sx={{ ...estilos.seccion, fontSize: 21 }}>Existencias por producto</Typography>
                    <Typography sx={{ ...estilos.subtitulo, fontSize: 15, mt: 0.4 }}>{productos.length} disposiciones registradas · {formatearFecha(fechaConsultada)}</Typography>
                  </Box>
                </Stack>

                <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 272px), 1fr))", gap: 1.5, alignItems: "stretch" }}>
                  {[...productos, ...pendientes].map((grupo) => {
                    const presentacion = obtenerPresentacion(grupo.nombre);
                    const Icono = presentacion.Icono;
                    const valor = volumenFormateado(grupo);
                    const participacion = resumen.volumenTotal > 0 && valor !== "N/D" ? grupo.volumenTotal / resumen.volumenTotal * 100 : null;
                    const conProducto = grupo.tanques.filter((tanque) => tanque.volumen > 0);
                    const sinDatos = grupo.tanquesSinRegistro + grupo.tanquesInvalidos;
                    const sinExistencias = valor !== "N/D" && grupo.volumenTotal === 0 && sinDatos === 0;
                    const destacados = conProducto.length > 0 ? conProducto : grupo.tanques;
                    const color = sinExistencias ? paletaPastel.gris : presentacion;
                    return (
                      <Paper key={grupo.nombre} elevation={0} sx={{ ...estilos.panel, backgroundImage: "none", bgcolor: c.superficie, border: `1px solid ${color.borde}`, borderRadius: "8px", overflow: "hidden", position: "relative", display: "flex", flexDirection: "column", minWidth: 0, boxShadow: "none", transition: "border-color 150ms ease, box-shadow 150ms ease", "&:hover": { borderColor: color.color, boxShadow: `0 3px 10px ${modo === "dark" ? "#00000026" : "#24354A12"}` }, "@media (prefers-reduced-motion: reduce)": { transition: "none" } }}>
                        <Box sx={{ height: 3, bgcolor: color.color, opacity: 0.8, flexShrink: 0 }} />
                        <Box sx={{ position: "relative", bgcolor: color.fondo, p: 1.5, pb: 1.35, minHeight: 120, boxSizing: "border-box", overflow: "hidden" }}>
                          <SvgIcon aria-hidden="true" viewBox="0 0 100 100" sx={{ position: "absolute", right: 0, bottom: -8, fontSize: 88, color: color.color, opacity: 0.09, pointerEvents: "none" }}>
                            <path d="M22 29 C22 15 78 15 78 29 L78 78 C78 92 22 92 22 78 Z" fill="none" stroke="currentColor" strokeWidth="2.4" />
                            <ellipse cx="50" cy="29" rx="28" ry="9" fill="none" stroke="currentColor" strokeWidth="2.4" />
                            <path d="M22 58 Q50 68 78 58 L78 78 Q50 94 22 78Z" fill="currentColor" />
                            <path d="M50 20 V8 H63 M31 86 V95 M69 86 V95 M78 50 H89 V67" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                          </SvgIcon>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ position: "relative", mb: 1.1, minHeight: 36 }}>
                            <Box sx={{ width: 32, height: 32, borderRadius: "5px", display: "grid", placeItems: "center", bgcolor: modo === "dark" ? "#FFFFFF0D" : "#FFFFFFA0", color: color.color, flexShrink: 0 }}><Icono sx={{ fontSize: 21 }} /></Box>
                            <Typography component="h3" sx={{ color: color.color, fontSize: 15.5, lineHeight: 1.3, fontWeight: 700, overflowWrap: "anywhere", minWidth: 0 }}>{grupo.nombre}</Typography>
                          </Stack>
                          <Typography sx={{ position: "relative", color: color.color, fontSize: { xs: 30, md: 30, xl: 33 }, fontWeight: 750, letterSpacing: "-0.025em", lineHeight: 1.15, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>{valor}{valor !== "N/D" && <Box component="span" sx={{ fontSize: 15, ml: 0.6, fontWeight: 650 }}>L</Box>}</Typography>
                          <Typography sx={{ position: "relative", color: color.color, fontSize: 14, mt: 0.5 }}>{valor === "N/D" ? "Volumen no disponible" : sinExistencias ? "Sin existencias" : sinDatos > 0 ? "Volumen físico parcial" : "Volumen físico registrado"}</Typography>
                        </Box>
                        <Stack spacing={1.2} sx={{ p: 1.5, flex: 1, minWidth: 0 }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                            <Stack direction="row" spacing={0.6} alignItems="center" sx={{ minWidth: 0 }}><StorageOutlinedIcon sx={{ fontSize: 16, color: c.secundario, flexShrink: 0 }} /><Typography sx={{ color: c.secundario, fontSize: 14 }}>{grupo.tanquesConProducto} de {grupo.tanques.length} tanques con producto</Typography></Stack>
                            {participacion !== null && <Typography sx={{ fontSize: 14, color: color.color, fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0 }}>{formatearNumero(participacion, 1)}%</Typography>}
                          </Stack>
                          {participacion !== null && <LinearProgress variant="determinate" value={Math.min(100, Math.max(0, participacion))} aria-label="Participación en el volumen conocido" sx={{ height: 4, borderRadius: "2px", bgcolor: color.fondo, "& .MuiLinearProgress-bar": { bgcolor: color.color, borderRadius: "2px" } }} />}
                          <Box sx={{ display: "flex", gap: 0.6, flexWrap: "wrap" }}>
                            {destacados.slice(0, 4).map((tanque) => (
                              <Chip key={tanque.nombre} size="small" label={tanque.nombre} sx={{ height: 26, fontSize: 14, fontWeight: 650, color: tanque.volumen === null ? paletaPastel.ambar.color : tanque.volumen === 0 ? c.secundario : color.color, bgcolor: tanque.volumen === null ? paletaPastel.ambar.fondo : tanque.volumen === 0 ? paletaPastel.gris.fondo : color.fondo, borderRadius: "4px", "& .MuiChip-label": { px: 0.9 } }} />
                            ))}
                            {destacados.length > 4 && <Chip size="small" label={`+${destacados.length - 4}`} sx={{ height: 26, fontSize: 14, borderRadius: "4px", bgcolor: paletaPastel.gris.fondo, color: paletaPastel.gris.color }} />}
                          </Box>
                          {(sinDatos > 0 || esPendiente(grupo)) && <Typography sx={{ fontSize: 14, color: paletaPastel.ambar.color }}>{sinDatos > 0 ? `${sinDatos} tanque(s) pendientes de validación` : "Disposición histórica pendiente"}</Typography>}
                          <Box sx={{ flex: 1 }} />
                          <Divider />
                          <Button fullWidth onClick={() => setProductoRapido(grupo.nombre)} startIcon={<VisibilityOutlinedIcon />} endIcon={<ArrowForwardOutlinedIcon />} sx={{ justifyContent: "space-between", color: color.color, textTransform: "none", fontSize: 15, fontWeight: 650, borderRadius: "5px", minHeight: 35, px: 0.75, "&:hover": { bgcolor: color.fondo } }}>Ver tanques</Button>
                        </Stack>
                      </Paper>
                    );
                  })}
                </Box>
                {/* <Typography sx={{ ...estilos.subtitulo, mt: 1.5, fontSize: 14 }}>Los porcentajes corresponden al volumen físico conocido. * Total parcial; N/D: dato no disponible.</Typography> */}
              </Box>
            ) : pestana === "detalle" ? (
              <Box role="tabpanel" id="inventario-panel-detalle" aria-labelledby="inventario-tab-detalle">
                <Paper elevation={0} sx={{ ...estilos.panel, borderRadius: "8px", p: { xs: 1.5, md: 2.5 } }}>
                  <Stack direction={{ xs: "column", lg: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", lg: "center" }} spacing={2} sx={{ mb: 1.5 }}>
                    <Box>
                      <Typography component="h2" sx={{ ...estilos.seccion, fontSize: 21 }}>Detalle de inventarios por producto</Typography>
                      <Typography sx={{ ...estilos.subtitulo, fontSize: 15, mt: 0.4 }}>{formatearFecha(fechaConsultada)} · Subtotales del producto completo, independientes de los filtros.</Typography>
                    </Box>
                    <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} spacing={1}>
                      <TextField size="small" placeholder="Buscar producto o tanque" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} inputProps={{ "aria-label": "Buscar producto o tanque" }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: c.tenue, fontSize: 20 }} /></InputAdornment> }} variant="outlined" sx={{ ...estiloCampo, minWidth: { xs: 0, sm: 245 }, width: { xs: "100%", sm: "auto" } }} />
                      <FormControlLabel control={<Switch checked={mostrarVacios} onChange={(e) => setMostrarVacios(e.target.checked)} size="small" />} label="Mostrar vacíos" sx={{ whiteSpace: "nowrap", "& .MuiFormControlLabel-label": { fontSize: 15 } }} />
                    </Stack>
                  </Stack>
                  {productoDetalle !== null && (
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
                      <Chip label={productoDetalle} onDelete={() => setProductoDetalle(null)} sx={{ bgcolor: paletaPastel.azul.fondo, color: paletaPastel.azul.color, fontSize: 14 }} />
                      <Button size="small" onClick={() => { setProductoDetalle(null); setBusqueda(""); }} sx={{ textTransform: "none", fontSize: 15 }}>Ver todos los productos</Button>
                    </Stack>
                  )}
                  <Stack direction="row" justifyContent="flex-end" spacing={1} sx={{ mb: 1.5, flexWrap: "wrap" }}>
                    <Button size="small" onClick={expandirTodo} sx={{ fontSize: 15, textTransform: "none" }}>Expandir todo</Button>
                    <Button size="small" onClick={contraerTodo} sx={{ fontSize: 15, textTransform: "none" }}>Contraer todo</Button>
                  </Stack>
                  {gruposFiltrados.length === 0 && <Typography sx={{ textAlign: "center", color: c.secundario, py: 4 }}>No se encontraron productos o tanques.</Typography>}

                  <Stack
                    direction="column"
                    spacing={2}
                    divider={<Divider sx={{ borderColor: c.borde, borderBottomWidth: 1 }} />}
                  >
                    {gruposFiltrados.map((grupo) => {
                      const participacion = resumen.volumenTotal > 0 ? grupo.volumenTotal / resumen.volumenTotal * 100 : 0;
                      const grupoIncompleto = grupo.tanquesSinRegistro > 0 || grupo.tanquesInvalidos > 0;
                      return (
                        <Accordion key={grupo.nombre} expanded={gruposExpandidos[grupo.nombre] ?? true} onChange={() => cambiarExpansion(grupo.nombre)} disableGutters elevation={0} sx={{ ...estilos.acordeon, borderRadius: "6px", "&:first-of-type": { borderRadius: "6px" }, "&:last-of-type": { borderRadius: "6px" } }}>
                          <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: c.secundario }} />} sx={estilos.acordeonCabecera}>
                            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ width: "100%", minWidth: 0, pr: 1, flexWrap: { xs: "wrap", sm: "nowrap" } }}>
                              <Box sx={{ width: 4, height: 40, bgcolor: grupo.volumenTotal > 0 ? c.primario : c.borde, borderRadius: "2px", flexShrink: 0 }} />
                              <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography sx={{ fontSize: 18, fontWeight: 750, overflowWrap: "anywhere" }}>{grupo.nombre}</Typography>
                                <Typography sx={{ color: c.secundario, fontSize: 15, mt: 0.3 }}>{grupo.tanquesConProducto} de {grupo.tanques.length} tanques con producto · {formatearNumero(participacion, 1)}% del volumen conocido{grupoIncompleto && " · Parcial"}</Typography>
                              </Box>
                              <Box sx={{ textAlign: "right", flexShrink: 0, width: { xs: "100%", sm: "auto" } }}>
                                <Typography sx={{ color: c.primario, fontSize: { xs: 17, md: 22 }, fontWeight: 750, fontVariantNumeric: "tabular-nums" }}>{volumenFormateado(grupo)}{volumenFormateado(grupo) !== "N/D" && " L"}</Typography>
                                <Typography sx={{ color: c.absoluto, fontSize: { xs: 14, md: 16 }, fontWeight: 650, fontVariantNumeric: "tabular-nums" }}>{absolutoFormateado(grupo)}{absolutoFormateado(grupo) !== "N/D" && " LAA"}</Typography>
                              </Box>
                            </Stack>
                          </AccordionSummary>
                          <AccordionDetails sx={{ p: 0 }}>
                            <TableContainer sx={estilos.matrizScroll}>
                              <Table size="small" aria-label={`Detalle ${grupo.nombre}`} sx={{ ...estilos.detalleTabla, "&& .MuiTableCell-root": { ...estilos.detalleTabla?.["&& .MuiTableCell-root"], fontSize: 15 }, "&& .MuiTableCell-head": { ...estilos.detalleTabla?.["&& .MuiTableCell-head"], fontSize: 15 } }}>
                                <TableHead>
                                  <TableRow sx={estilos.detalleCabecera}>
                                    <TableCell>Tanque</TableCell>
                                    <TableCell align="right">Capacidad actual (L)</TableCell>
                                    <TableCell align="right">Nivel (m)</TableCell>
                                    <TableCell align="right">Factor</TableCell>
                                    <TableCell align="right">Grado (% v/v)</TableCell>
                                    <TableCell align="right">Volumen físico (L)</TableCell>
                                    <TableCell align="right">Alcohol absoluto (LAA)</TableCell>
                                    <TableCell align="center">Estado</TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {grupo.tanquesVisibles.map((tanque) => {
                                    const estado = obtenerEstadoTanque(tanque);
                                    return (
                                      <TableRow key={tanque.nombre} hover sx={{ ...estilos.detalleFila, bgcolor: tanque.superaCapacidad ? c.alertaFondo : c.superficie }}>
                                        <TableCell sx={{ fontWeight: 750 }}>
                                          {tanque.nombre}
                                          {tanque.fueraDelMaestro && <Typography sx={{ fontSize: 14, color: c.alerta }}>Fuera del maestro</Typography>}
                                        </TableCell>
                                        <TableCell align="right">{formatearNumero(tanque.capacidad > 0 ? tanque.capacidad : null)}</TableCell>
                                        <TableCell align="right">{formatearNumero(tanque.nivel, 3)}</TableCell>
                                        <TableCell align="right">{formatearNumero(tanque.factor, 2)}</TableCell>
                                        <TableCell align="right">{formatearNumero(tanque.gradoAlcoholico)}</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 750, color: tanque.volumen > 0 ? c.primario : c.tenue }}>{formatearNumero(tanque.volumen)}</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 750, color: tanque.volumenAbsoluto === null ? c.tenue : c.absoluto }}>{formatearNumero(tanque.volumenAbsoluto)}</TableCell>
                                        <TableCell align="center"><Chip size="small" label={estado.label} sx={{ bgcolor: estado.fondo, color: estado.color, border: `1px solid ${estado.borde}`, borderRadius: "4px", height: 26, fontWeight: 600, fontSize: 14 }} /></TableCell>
                                      </TableRow>
                                    );
                                  })}
                                  <TableRow sx={estilos.detallePie}>
                                    <TableCell>TOTAL {grupo.nombre}</TableCell>
                                    <TableCell align="right">{capacidadFormateada(grupo)}</TableCell>
                                    <TableCell colSpan={3} />
                                    <TableCell align="right" sx={{ color: c.primario }}>{volumenFormateado(grupo)}</TableCell>
                                    <TableCell align="right" sx={{ color: c.absoluto }}>{absolutoFormateado(grupo)}</TableCell>
                                    <TableCell />
                                  </TableRow>
                                </TableBody>
                              </Table>
                            </TableContainer>
                          </AccordionDetails>
                        </Accordion>
                      );
                    })}
                  </Stack>

                  <Box sx={estilos.total}>
                    <Stack direction={{ xs: "column", lg: "row" }} alignItems={{ xs: "stretch", lg: "center" }} justifyContent="space-between" spacing={2}>
                      <Box>
                        <Typography sx={{ fontSize: 17, fontWeight: 750 }}>TOTAL GENERAL DEL INVENTARIO</Typography>
                        <Typography sx={{ ...estilos.subtitulo, fontSize: 15, mt: 0.5 }}>{productos.filter((grupo) => grupo.volumenTotal > 0).length} productos con existencias · {resumen.tanquesConProducto} tanques con producto</Typography>
                      </Box>
                      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" }, gap: 2.5 }}>
                        {[
                          { titulo: "Capacidad configurada actual", valor: capacidadFormateada(resumen), unidad: "L", color: c.texto },
                          { titulo: "Volumen físico", valor: volumenFormateado(resumen), unidad: "L", color: c.primario },
                          { titulo: "Alcohol absoluto", valor: absolutoFormateado(resumen), unidad: "LAA", color: c.absoluto },
                        ].map((item) => (
                          <Box key={item.titulo} sx={{ textAlign: { xs: "left", lg: "right" } }}>
                            <Typography sx={{ ...estilos.subtitulo, fontSize: 15 }}>{item.titulo}</Typography>
                            <Typography sx={{ ...estilos.kpiValor, fontSize: 24, color: item.color }}>{item.valor}{item.valor !== "N/D" && ` ${item.unidad}`}</Typography>
                          </Box>
                        ))}
                      </Box>
                    </Stack>
                  </Box>
                </Paper>
              </Box>
            ) : null}
          </>
        )}
        <Box
          role="tabpanel"
          id="inventario-panel-informe"
          aria-labelledby="inventario-tab-informe"
          hidden={pestana !== "informe" || loading || !hayRegistros}
          sx={{
            display: pestana === "informe" && !loading && hayRegistros ? "block" : "none",
            minWidth: 0,
          }}
        >
          <ConsolidarInformeInventarioFisico
            key={fechaConsultada}
            fecha={fechaConsultada}
            tanques={tanquesInforme}
            c={c}
            modo={modo}
          />
        </Box>
        <Dialog open={Boolean(grupoRapido) && pestana === "general" && !loading} onClose={() => setProductoRapido(null)} fullWidth maxWidth="sm" aria-labelledby="inventario-dialog-titulo" PaperProps={{ sx: { ...estilos.panel, backgroundImage: "none", borderRadius: "8px" } }}>
          {grupoRapido && (
            <>
              <DialogTitle component="div" id="inventario-dialog-titulo" sx={{ pb: 1.5 }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                  <Box>
                    <Typography component="span" sx={{ fontSize: 20, fontWeight: 750 }}>{grupoRapido.nombre}</Typography>
                    <Typography sx={{ ...estilos.subtitulo, fontSize: 15, mt: 0.5 }}>{formatearFecha(fechaConsultada)} · {grupoRapido.tanques.length} tanques asociados</Typography>
                  </Box>
                  <IconButton aria-label="Cerrar consulta de tanques" onClick={() => setProductoRapido(null)}><CloseOutlinedIcon /></IconButton>
                </Stack>
              </DialogTitle>
              <DialogContent dividers>
                <Box sx={{ bgcolor: obtenerPresentacion(grupoRapido.nombre).fondo, color: obtenerPresentacion(grupoRapido.nombre).color, p: 1.75, borderRadius: "6px", mb: 2 }}>
                  <Typography sx={{ fontSize: 15, fontWeight: 600 }}>Volumen físico registrado</Typography>
                  <Typography sx={{ fontSize: 33, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{volumenFormateado(grupoRapido)}{volumenFormateado(grupoRapido) !== "N/D" && " L"}</Typography>
                </Box>
                <Stack spacing={1}>
                  {grupoRapido.tanques.map((tanque) => {
                    const estado = obtenerEstadoTanque(tanque);
                    return (
                      <Stack key={tanque.nombre} direction="row" alignItems="center" spacing={1.2} sx={{ border: `1px solid ${c.borde}`, borderRadius: "5px", p: 1.2 }}>
                        <Box sx={{ width: 34, height: 34, borderRadius: "5px", bgcolor: estado.fondo, color: estado.color, display: "grid", placeItems: "center", flexShrink: 0 }}><StorageOutlinedIcon fontSize="small" /></Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography sx={{ fontSize: 17, fontWeight: 750 }}>{tanque.nombre}</Typography>
                          <Typography sx={{ fontSize: 14, color: estado.color }}>{estado.label}</Typography>
                        </Box>
                        <Typography sx={{ fontSize: 17, fontWeight: 750, color: c.texto, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{formatearNumero(tanque.volumen)}{tanque.volumen !== null && " L"}</Typography>
                      </Stack>
                    );
                  })}
                </Stack>
              </DialogContent>
              <DialogActions sx={{ p: 2, flexWrap: "wrap", rowGap: 1 }}>
                <Button onClick={() => setProductoRapido(null)} sx={{ textTransform: "none", fontSize: 15 }}>Cerrar</Button>
                <Button variant="contained" endIcon={<ArrowForwardOutlinedIcon />} onClick={() => abrirDetalle(grupoRapido.nombre)} sx={{ textTransform: "none", fontSize: 15 }}>Ver detalle técnico</Button>
              </DialogActions>
            </>
          )}
        </Dialog>
      </Box>
    </ThemeProvider>
  );
};

export default ConsolidacionInventariosFisicos;
