import React, { useState, useEffect, useMemo } from "react";
import {
  Box,
  Button,
  Typography,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Tooltip,
  TextField,
  Chip,
  Stack,
  InputAdornment,
  MenuItem,
  Switch,
  TableSortLabel,
} from "@mui/material";
import {
  Edit,
  Delete,
  AddCircleOutline,
  SortByAlpha,
  Visibility,
  Search,
  Opacity,
  LockOutlined,
  DarkModeRounded,
  LightModeRounded,
  DownloadOutlined,
  FilterAltOffOutlined,
  StorageOutlined,
  CategoryOutlined,
  AssignmentLateOutlined,
  RefreshOutlined,
} from "@mui/icons-material";
import { Autocomplete } from "@mui/material";
import { ThemeProvider, createTheme, useTheme } from "@mui/material/styles";
import axios from "axios";
import Swal from "sweetalert2";
import { useAuth } from "../../utils/Context/AuthContext/AuthContext";
import TanquesModal from "./Modals/TanquesModal";
import TanqueVisualModal from "./Modals/TanqueVisualModal";

const numero = (valor) => {
  if (valor == null || (typeof valor === "string" && !valor.trim()) ||
    !["number", "string"].includes(typeof valor)) return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
};

const formato = (valor, decimales = 2, minimo = 0) => {
  const n = numero(valor);
  return n === null ? "—" : n.toLocaleString("es-CO", {
    minimumFractionDigits: minimo,
    maximumFractionDigits: decimales,
  });
};

const texto = (valor) => String(valor ?? "").trim();
const disposicionClave = (valor) => texto(valor).toLocaleUpperCase("es-CO");
const SIN_DISPOSICION = "__sin_disposicion__";
const tieneGrado = (t) => {
  const g = numero(t.GradoAlcoholico);
  return g !== null && g >= 0 && g <= 100;
};
const incompleto = (t) => !texto(t.NombreTanque) || !texto(t.Disposicion) ||
  !tieneGrado(t) || !(numero(t.Factor) > 0) || !(numero(t.VolumenTotal) > 0);

const columnas = [
  { campo: "NombreTanque", titulo: "Tanque" },
  { campo: "Disposicion", titulo: "Disposición / uso actual" },
  { campo: "GradoAlcoholico", titulo: "Grado [% v/v]" },
  { campo: "Factor", titulo: "Factor [L/m]" },
  { campo: "FactorCm", titulo: "Factor [L/cm]" },
  { campo: "VolumenTotal", titulo: "Capacidad [L]" },
  { campo: "VolumenM3", titulo: "Capacidad [m³]" },
];

const valorOrden = (t, campo) => {
  if (campo === "FactorCm") return numero(t.Factor) === null ? null : numero(t.Factor) / 100;
  if (campo === "VolumenM3") return numero(t.VolumenTotal) === null ? null : numero(t.VolumenTotal) / 1000;
  if (["GradoAlcoholico", "Factor", "VolumenTotal"].includes(campo)) return numero(t[campo]);
  return texto(t[campo]) || null;
};

const celdaCSV = (valor) => {
  let contenido = String(valor ?? "");
  if (/^[\s]*[=+\-@]/.test(contenido) || /^[\t\r\n]/.test(contenido)) contenido = "'" + contenido;
  return `"${contenido.replace(/"/g, '""')}"`;
};
const numeroCSV = (valor) => numero(valor) === null ? "" : String(numero(valor)).replace(".", ",");

const TanquesList = ({ tanquesContext }) => {
  const { rol, isAuth, loadingAuth } = useAuth();
  const autenticado = isAuth && !loadingAuth;
  const puedeEditarTodo = autenticado && rol === "developer";
  const puedeEditarGrado = autenticado && ["developer", "laboratorio"].includes(rol);
  const puedeEditarDisposicion = autenticado && ["developer", "analistadecostoseinventarios", "supervisor"].includes(rol);
  const [guardandoCampo, setGuardandoCampo] = useState(false);
  const [tanques, setTanques] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTanque, setSelectedTanque] = useState(null);
  const [visualModalOpen, setVisualModalOpen] = useState(false);
  const [tanqueSeleccionadoVisual, setTanqueSeleccionadoVisual] = useState("");
  const [operacionEjecutada, setOperacionEjecutada] = useState("");
  const [search, setSearch] = useState("");
  const [ordenAsc, setOrdenAsc] = useState(true);
  const [campoOrden, setCampoOrden] = useState("NombreTanque");
  const [filtroDisposicion, setFiltroDisposicion] = useState("");
  const [soloIncompletos, setSoloIncompletos] = useState(false);
  const [filtroGrado, setFiltroGrado] = useState("");
  const [appearance, setAppearance] = useState("light");
  const [cargando, setCargando] = useState(false);
  const temaExterior = useTheme();

  useEffect(() => {
    if (tanquesContext && tanquesContext.length > 0) {
      setTanques(tanquesContext);
    }
  }, [tanquesContext]);

  const fetchTanques = async () => {
    setCargando(true);
    try {
      const res = await axios.get("https://ambiocomserver.onrender.com/api/tanques", {
        withCredentials: true,
      });

      setTanques(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error(
        "Error cargando tanques:",
        error.response?.data || error
      );

      Swal.fire("Error", "No se pudieron cargar los tanques", "error");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (!tanquesContext || tanquesContext.length === 0) {
      fetchTanques();
    }
  }, [tanquesContext]);

  const handleCreate = () => {
    if (!puedeEditarTodo) return;
    setSelectedTanque(null);
    setOperacionEjecutada("create");
    setModalOpen(true);
  };

  const handleOpenVisual = (nombreTanque) => {
    setTanqueSeleccionadoVisual(nombreTanque);
    setVisualModalOpen(true);
  };

  const handleSubmit = async (data) => {
    if (!puedeEditarTodo) return;
    try {
      const { _id, ...dataLimpia } = data;

      if (data._id && operacionEjecutada === "update") {
        const res = await axios.put(
          `https://ambiocomserver.onrender.com/api/tanques/${data._id}`,
          dataLimpia,
          {
            withCredentials: true,
          }
        );

        const tanqueActualizado = res?.data ?? {
          ...data,
          ...dataLimpia,
        };

        setTanques((prev) =>
          prev.map((t) =>
            t._id === data._id ? tanqueActualizado : t
          )
        );

        Swal.fire(
          "Actualizado",
          "Tanque actualizado correctamente",
          "success"
        );
      } else {
        const res = await axios.post(
          "https://ambiocomserver.onrender.com/api/tanques",
          dataLimpia,
          {
            withCredentials: true,
          }
        );

        const tanqueCreado = res?.data;

        if (tanqueCreado?._id) {
          setTanques((prev) => [...prev, tanqueCreado]);
        } else {
          await fetchTanques();
        }

        Swal.fire(
          "Creado",
          "Tanque registrado correctamente",
          "success"
        );
      }
    } catch (error) {
      console.error(
        "Error guardando tanque:",
        error.response?.data || error
      );

      if (error.response?.status === 400) {
        Swal.fire(
          "Error",
          error.response?.data?.error || "Los datos ingresados no son válidos",
          "error"
        );
      } else if (error.response?.status === 401) {
        Swal.fire(
          "Sesión no autorizada",
          "Tu sesión expiró o no fue posible validar la autenticación",
          "warning"
        );
      } else if (error.response?.status === 403) {
        Swal.fire(
          "Sin permisos",
          "Tu usuario no tiene permisos para modificar tanques",
          "warning"
        );
      } else {
        Swal.fire(
          "Error",
          error.response?.data?.error || "No se pudo guardar el tanque",
          "error"
        );
      }
    } finally {
      setModalOpen(false);
      setSelectedTanque(null);
      setOperacionEjecutada("");
    }
  };

  const handleDelete = async (id) => {
    if (!puedeEditarTodo) return;
    const CLAVE_ELIMINAR = import.meta.env.VITE_DELETE_PASSWORD;

    const { value: password } = await Swal.fire({
      title: "Eliminar tanque",
      text: "Ingresa la contraseña para continuar",
      icon: "warning",
      input: "password",
      inputPlaceholder: "Escribe la contraseña",
      inputAttributes: {
        autocapitalize: "off",
        autocorrect: "off",
      },
      showCancelButton: true,
      confirmButtonText: "Validar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      reverseButtons: true,
      focusCancel: true,
      inputValidator: (value) => {
        if (!value) {
          return "Debes ingresar la contraseña";
        }

        if (value !== CLAVE_ELIMINAR) {
          return "La contraseña es incorrecta";
        }

        return null;
      },
    });

    if (!password || password !== CLAVE_ELIMINAR) return;

    const confirm = await Swal.fire({
      title: "¿Estás seguro?",
      text: "Esta acción no se puede deshacer",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    });

    if (confirm.isConfirmed) {
      try {
        await axios.delete(
          `https://ambiocomserver.onrender.com/api/tanques/${id}`,
          {
            withCredentials: true,
          }
        );

        setTanques((prev) =>
          prev.filter((t) => t._id !== id)
        );

        Swal.fire(
          "Eliminado",
          "Tanque eliminado correctamente",
          "success"
        );
      } catch (error) {
        console.error(
          "Error eliminando tanque:",
          error.response?.data || error
        );

        if (error.response?.status === 401) {
          Swal.fire(
            "Sesión no autorizada",
            "Tu sesión expiró o no fue posible validar la autenticación",
            "warning"
          );
        } else if (error.response?.status === 403) {
          Swal.fire(
            "Sin permisos",
            "Tu usuario no tiene permisos para eliminar tanques",
            "warning"
          );
        } else {
          Swal.fire(
            "Error",
            "No se pudo eliminar el tanque",
            "error"
          );
        }
      }
    }
  };

  // Edición puntual: se envía exclusivamente el campo autorizado.
  const handleEditarCampo = async (tanque, campo) => {
    const esGrado = campo === "GradoAlcoholico";
    const esDisposicion = campo === "Disposicion";
    if (guardandoCampo || !tanque?._id ||
      !((esGrado && puedeEditarGrado) || (esDisposicion && puedeEditarDisposicion))) return;

    setGuardandoCampo(true);
    try {
      const { isConfirmed, value } = await Swal.fire({
        title: esGrado ? "Actualizar grado alcohólico" : "Actualizar disposición",
        text: `Tanque TK-${tanque.NombreTanque}`,
        input: "text",
        inputValue: tanque[campo] ?? "",
        inputAttributes: esGrado ? { inputmode: "decimal" } : {},
        showCancelButton: true,
        confirmButtonText: "Guardar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#254b76",
        inputValidator: (entrada) => {
          const texto = String(entrada ?? "").trim();
          if (!texto) return "Ingresa un valor";
          if (esGrado) {
            const numero = Number(texto.replace(",", "."));
            if (!/^\d+(?:[.,]\d+)?$/.test(texto) || !Number.isFinite(numero) || numero < 0 || numero > 100) {
              return "Ingresa un grado válido entre 0 y 100";
            }
          }
          return undefined;
        },
      });
      if (!isConfirmed) return;

      const nuevoValor = esGrado
        ? Number(String(value).trim().replace(",", "."))
        : String(value).trim();

      await axios.put(
        `https://ambiocomserver.onrender.com/api/tanques/${tanque._id}`,
        { [campo]: nuevoValor },
        { withCredentials: true }
      );

      setTanques((prev) => prev.map((t) =>
        t._id === tanque._id ? { ...t, [campo]: nuevoValor } : t
      ));
      await fetchTanques();
    } catch (error) {
      console.error("Error actualizando campo:", error.response?.data || error);
      Swal.fire("No se pudo actualizar", error.response?.data?.error ||
        "Verifica los permisos y la respuesta del servidor", "error");
    } finally {
      setGuardandoCampo(false);
    }
  };

  const oscuro = appearance === "dark";
  const colores = oscuro ? {
    fondo: "#101827", panel: "#192538", cabecera: "#202e43", borde: "#35455c",
    texto: "#e7edf5", secundario: "#aebdd0", alterno: "#1c293c", hover: "#263951",
    azul: "#9cc8f5", verde: "#98e4c0", ambar: "#f1ce86", rojo: "#f7a29c",
    informacion: "#243a53", factores: "#30364f", volumen: "#24433d",
  } : {
    fondo: "#f3f6fa", panel: "#ffffff", cabecera: "#f0f4f9", borde: "#dce5ef",
    texto: "#23345c", secundario: "#607187", alterno: "#f8fafc", hover: "#edf4fb",
    azul: "#254b76", verde: "#347158", ambar: "#95681c", rojo: "#a24e4e",
    informacion: "#e7eff8", factores: "#edf0f7", volumen: "#e8f2ee",
  };

  const tema = useMemo(() => createTheme({
    typography: { fontFamily: temaExterior.typography.fontFamily },
    palette: {
      mode: appearance,
      primary: { main: appearance === "dark" ? "#9cc8f5" : "#254b76" },
      background: {
        default: appearance === "dark" ? "#101827" : "#f3f6fa",
        paper: appearance === "dark" ? "#192538" : "#ffffff",
      },
      text: {
        primary: appearance === "dark" ? "#e7edf5" : "#23345c",
        secondary: appearance === "dark" ? "#aebdd0" : "#607187",
      },
    },
  }), [appearance, temaExterior.typography.fontFamily]);

  const resumen = useMemo(() => {
    const usos = new Map();
    let capacidad = 0;
    let capacidadesValidas = 0;
    let pendientes = 0;
    tanques.forEach((t) => {
      const clave = disposicionClave(t.Disposicion) || SIN_DISPOSICION;
      const grupo = usos.get(clave) || {
        clave, nombre: texto(t.Disposicion) || "Sin disposición", cantidad: 0, capacidad: 0, capacidadesValidas: 0,
      };
      const v = numero(t.VolumenTotal);
      grupo.cantidad++;
      if (v !== null && v > 0) {
        capacidad += v;
        capacidadesValidas++;
        grupo.capacidad += v;
        grupo.capacidadesValidas++;
      }
      if (incompleto(t)) pendientes++;
      usos.set(clave, grupo);
    });
    const disposiciones = [...usos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    return {
      total: tanques.length, capacidad, capacidadesValidas, pendientes,
      disposiciones, cantidadUsos: disposiciones.filter(g => g.clave !== SIN_DISPOSICION).length,
    };
  }, [tanques]);

  const tanquesFiltrados = useMemo(() => {
    const termino = search.trim().replace(/^TK[-\s]*/i, "").toLocaleLowerCase("es-CO");
    return [...tanques].filter((t) => {
      if (!texto(t.NombreTanque).toLocaleLowerCase("es-CO").includes(termino)) return false;
      if (filtroDisposicion && (disposicionClave(t.Disposicion) || SIN_DISPOSICION) !== filtroDisposicion) return false;
      if (soloIncompletos && !incompleto(t)) return false;
      const g = numero(t.GradoAlcoholico);
      if (filtroGrado === "sin" && tieneGrado(t)) return false;
      if (filtroGrado === "99" && !(tieneGrado(t) && g >= 99)) return false;
      if (filtroGrado === "96" && !(tieneGrado(t) && g >= 96 && g < 99)) return false;
      if (filtroGrado === "menor" && !(tieneGrado(t) && g < 96)) return false;
      return true;
    }).sort((a, b) => {
      const va = valorOrden(a, campoOrden);
      const vb = valorOrden(b, campoOrden);
      if (va === null && vb !== null) return 1;
      if (vb === null && va !== null) return -1;
      const comparacion = va === null && vb === null ? 0 :
        typeof va === "number" && typeof vb === "number" ? va - vb :
          String(va).localeCompare(String(vb), "es", { numeric: true, sensitivity: "base" });
      return (ordenAsc ? comparacion : -comparacion) ||
        texto(a.NombreTanque).localeCompare(texto(b.NombreTanque), "es", { numeric: true });
    });
  }, [tanques, search, filtroDisposicion, filtroGrado, soloIncompletos, campoOrden, ordenAsc]);

  const ordenar = (campo) => {
    if (campo === campoOrden) setOrdenAsc(v => !v);
    else { setCampoOrden(campo); setOrdenAsc(true); }
  };

  const limpiarFiltros = () => {
    setSearch("");
    setFiltroDisposicion("");
    setFiltroGrado("");
    setSoloIncompletos(false);
  };

  const exportarCSV = () => {
    const encabezados = ["Tanque", "Disposición", "Grado alcohólico (% v/v)", "Factor (L/m)",
      "Factor (L/cm)", "Capacidad (L)", "Capacidad (m³)", "Información técnica"];
    const filas = tanquesFiltrados.map(t => [
      celdaCSV(texto(t.NombreTanque) ? `TK-${t.NombreTanque}` : ""),
      celdaCSV(t.Disposicion), numeroCSV(t.GradoAlcoholico), numeroCSV(t.Factor),
      numeroCSV(valorOrden(t, "FactorCm")), numeroCSV(t.VolumenTotal),
      numeroCSV(valorOrden(t, "VolumenM3")), celdaCSV(incompleto(t) ? "Por revisar" : "Completa"),
    ].join(";"));
    const blob = new Blob(["\uFEFF", [encabezados.map(celdaCSV).join(";"), ...filas].join("\r\n")],
      { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "Maestro_Tanques.csv";
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const panel = { bgcolor: colores.panel, border: `1px solid ${colores.borde}`, borderRadius: 2.5, boxShadow: "none" };
  const permiso = puedeEditarTodo ? "Edición general" : puedeEditarGrado ? "Edición de grado" :
    puedeEditarDisposicion ? "Edición de disposición" : "Solo consulta";
  const filtrosActivos = Boolean(search || filtroDisposicion || filtroGrado || soloIncompletos);
  const tonoUso = (uso) => {
    const u = disposicionClave(uso);
    if (!u) return colores.secundario;
    if (u.includes("EXTRANEUTRO") || u.includes("EXTRA NEUTRO")) return colores.verde;
    if (u.includes("ANHIDRO")) return colores.azul;
    if (u.includes("INDUSTRIAL")) return colores.ambar;
    return colores.secundario;
  };
  const indicadores = [
    {
      titulo: "Tanques registrados",
      valor: formato(resumen.total, 0),
      detalle: "Total del maestro",
      Icono: StorageOutlined,
      color: oscuro ? "#b5d3f5" : "#305d8c",
      fondo: oscuro ? "#23364f" : "#e6effb",
      borde: oscuro ? "#354d69" : "#d0e0f4",
    },
    {
      titulo: "Capacidad nominal",
      valor: resumen.capacidadesValidas
        ? `${formato(resumen.capacidad, 2)} L`
        : "—",
      detalle: `${resumen.capacidadesValidas} de ${resumen.total} con capacidad válida`,
      Icono: Opacity,
      color: oscuro ? "#a5dfc2" : "#347158",
      fondo: oscuro ? "#203c35" : "#e2f3e9",
      borde: oscuro ? "#36574c" : "#cce7d7",
    },
    {
      titulo: "Disposiciones",
      valor: formato(resumen.cantidadUsos, 0),
      detalle: "Usos registrados",
      Icono: CategoryOutlined,
      color: oscuro ? "#d0baf0" : "#72549c",
      fondo: oscuro ? "#352d4b" : "#ede6f8",
      borde: oscuro ? "#4b3f65" : "#dfd3f1",
    },
    {
      titulo: "Información por revisar",
      valor: formato(resumen.pendientes, 0),
      detalle: "Campos ausentes o inválidos",
      Icono: AssignmentLateOutlined,
      color: resumen.pendientes
        ? (oscuro ? "#f1d49e" : "#94651e")
        : (oscuro ? "#a5dfc2" : "#347158"),
      fondo: resumen.pendientes
        ? (oscuro ? "#403627" : "#fbefd9")
        : (oscuro ? "#203c35" : "#e2f3e9"),
      borde: resumen.pendientes
        ? (oscuro ? "#594a32" : "#efdfbd")
        : (oscuro ? "#36574c" : "#cce7d7"),
    },
  ];

  const cabecera = (fondo, top = 0, zIndex = 3) => ({
    position: "sticky", top, zIndex, bgcolor: fondo, color: colores.texto,
    borderColor: colores.borde, fontWeight: 750, whiteSpace: "nowrap",
  });

  return (
    <>
      <ThemeProvider theme={tema}>
        <Box sx={{ bgcolor: colores.fondo, color: colores.texto, p: { xs: 1.5, md: 2.5 }, pt: { xs: 5, md: 6 }, minHeight: "100vh", mt: 1 }}>
          <Paper sx={{ ...panel, p: { xs: 1.6, md: 2.2 }, mb: 1.5 }}>
            <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", md: "center" }} spacing={1.5}>
              <Stack direction="row" spacing={1.4} alignItems="center">
                <Box sx={{ width: 44, height: 44, borderRadius: 2, display: "grid", placeItems: "center", bgcolor: colores.informacion, color: colores.azul, flexShrink: 0 }}>
                  <StorageOutlined />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.4, color: colores.secundario }}>AMBIOCOM · ALMACENAMIENTO</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 800, color: colores.texto }}>Gestión de tanques</Typography>
                  {/* <Typography sx={{ fontSize: 13.5, color: colores.secundario }}>Maestro técnico de capacidades, factores y disposiciones.</Typography> */}
                </Box>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Chip size="small" icon={puedeEditarTodo || puedeEditarGrado || puedeEditarDisposicion ? <Edit /> : <LockOutlined />} label={permiso}
                  sx={{ bgcolor: colores.informacion, color: colores.azul, fontWeight: 700, "& .MuiChip-icon": { color: "inherit" } }} />
                <Stack direction="row" alignItems="center" spacing={0.1} sx={{ border: `1px solid ${colores.borde}`, borderRadius: 6, px: 1, height: 36 }}>
                  <DarkModeRounded sx={{ fontSize: 18, color: oscuro ? colores.azul : colores.secundario }} />
                  <Switch size="small" checked={!oscuro} onChange={(_, checked) => setAppearance(checked ? "light" : "dark")} inputProps={{ "aria-label": "Activar modo claro" }} />
                  <LightModeRounded sx={{ fontSize: 18, color: oscuro ? colores.secundario : colores.ambar }} />
                </Stack>
                {puedeEditarTodo && <Button variant="contained" startIcon={<AddCircleOutline />} onClick={handleCreate}
                  sx={{ textTransform: "none", fontWeight: 750, borderRadius: 2, boxShadow: "none", ...(oscuro ? { color: "#101827" } : {}) }}>Nuevo tanque</Button>}
              </Stack>
            </Stack>
          </Paper>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(2, minmax(0, 1fr))",
                lg: "repeat(4, minmax(0, 1fr))"
              },
              gap: 1,
              mb: 1
            }}
          >
            {indicadores.map(({
              titulo,
              valor,
              detalle,
              Icono,
              color,
              fondo,
              borde
            }) => (
              <Paper
                key={titulo}
                sx={{
                  ...panel,
                  bgcolor: fondo,
                  border: `1px solid ${borde}`,
                  borderRadius: 2,
                  px: 1.3,
                  py: 0.9,
                  minWidth: 0
                }}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={1.2}
                >
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: 1.5,
                      display: "grid",
                      placeItems: "center",
                      bgcolor: `${color}15`,
                      color,
                      flexShrink: 0
                    }}
                  >
                    <Icono sx={{ fontSize: 23 }} />
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      sx={{
                        fontSize: 12.5,
                        fontWeight: 700,
                        color,
                        lineHeight: 1.2
                      }}
                    >
                      {titulo}
                    </Typography>

                    <Typography
                      sx={{
                        fontWeight: 850,
                        color,
                        fontSize: { xs: 19, md: 22 },
                        lineHeight: 1.2,
                        mt: 0.25,
                        fontVariantNumeric: "tabular-nums",
                        overflowWrap: "anywhere"
                      }}
                    >
                      {valor}
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: 11.5,
                        color,
                        opacity: 0.9,
                        lineHeight: 1.2,
                        mt: 0.15
                      }}
                    >
                      {detalle}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            ))}
          </Box>

          <Paper sx={{ ...panel, mb: 1.5, p: 1.5 }}>
            <Box component="details">
              <Typography component="summary" sx={{ cursor: "pointer", fontSize: 14, fontWeight: 800, color: colores.texto }}>
                Distribución de capacidad nominal por disposición
              </Typography>
              <Typography sx={{ fontSize: 12.5, color: colores.secundario, mt: 1 }}>No representa inventario ni nivel de llenado. Solo capacidades válidas registradas.</Typography>
              {resumen.disposiciones.length ? <Box sx={{ display: "grid", gap: 1.2, mt: 1.5, gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" } }}>
                {[...resumen.disposiciones].sort((a, b) => b.capacidad - a.capacidad).map(g => {
                  const pct = resumen.capacidad ? 100 * g.capacidad / resumen.capacidad : 0;
                  return <Box key={g.clave} sx={{ border: `1px solid ${colores.borde}`, borderRadius: 1.5, p: 1.1 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                      <Typography sx={{ fontSize: 13, fontWeight: 700, color: tonoUso(g.nombre), overflowWrap: "anywhere" }}>{g.nombre}</Typography>
                      <Typography sx={{ fontSize: 13, fontWeight: 800, whiteSpace: "nowrap" }}>{g.capacidadesValidas ? `${formato(g.capacidad)} L` : "Sin capacidad válida"}</Typography>
                    </Stack>
                    <Box sx={{ height: 7, bgcolor: colores.borde, borderRadius: 3, overflow: "hidden", my: 0.8 }}>
                      <Box sx={{ width: `${pct}%`, height: "100%", bgcolor: tonoUso(g.nombre), borderRadius: 3 }} />
                    </Box>
                    <Typography sx={{ fontSize: 12, color: colores.secundario }}>{g.cantidad} tanque(s) · {resumen.capacidad && g.capacidadesValidas ? `${formato(pct, 1)}% de la capacidad registrada` : "Sin capacidad válida"}</Typography>
                  </Box>;
                })}
              </Box> : <Typography sx={{ fontSize: 13, color: colores.secundario, mt: 1 }}>Sin registros.</Typography>}
            </Box>
          </Paper>

          <Paper sx={{ ...panel, p: 1.5, mb: 1.5 }}>
            <Stack direction={{ xs: "column", lg: "row" }} alignItems={{ xs: "stretch", lg: "center" }} gap={1.2}>
              <Autocomplete
                freeSolo
                options={tanques.map(t => `TK-${t.NombreTanque}`)}
                value={null}
                inputValue={search}
                onChange={(_, value) => setSearch(value ?? "")}
                onInputChange={(_, value, reason) => {
                  if (reason === "input" || reason === "clear") setSearch(value);
                }}
                renderInput={params => <TextField {...params} label="Buscar tanque" size="small" InputProps={{ ...params.InputProps, startAdornment: <><InputAdornment position="start"><Search fontSize="small" /></InputAdornment>{params.InputProps.startAdornment}</> }} />}
                sx={{ flex: 1, minWidth: { xs: 0, lg: 180 } }}
              />
              <TextField select size="small" label="Disposición" value={filtroDisposicion} onChange={e => setFiltroDisposicion(e.target.value)} sx={{ flex: 1, minWidth: { xs: 0, lg: 180 } }}>
                <MenuItem value="">Todas las disposiciones</MenuItem>
                {resumen.disposiciones.map(g => <MenuItem key={g.clave} value={g.clave}>{g.nombre} ({g.cantidad})</MenuItem>)}
              </TextField>
              <TextField select size="small" label="Grado alcohólico" value={filtroGrado} onChange={e => setFiltroGrado(e.target.value)} sx={{ flex: 1, minWidth: { xs: 0, lg: 150 } }}>
                <MenuItem value="">Todos los grados</MenuItem>
                <MenuItem value="99">99 % o superior</MenuItem>
                <MenuItem value="96">Desde 96 % hasta menos de 99 %</MenuItem>
                <MenuItem value="menor">Inferior a 96 %</MenuItem>
                <MenuItem value="sin">Sin registro válido</MenuItem>
              </TextField>
              <Stack direction="row" alignItems="center" gap={0.6} sx={{ whiteSpace: "nowrap" }}>
                <Switch size="small" checked={soloIncompletos} onChange={(_, v) => setSoloIncompletos(v)} inputProps={{ "aria-label": "Solo información por revisar" }} />
                <Typography sx={{ fontSize: 13, color: colores.secundario }}>Por revisar</Typography>
              </Stack>
              <Tooltip title="Limpiar filtros"><span><IconButton aria-label="Limpiar filtros" onClick={limpiarFiltros} disabled={!filtrosActivos} sx={{ color: colores.azul, border: `1px solid ${colores.borde}`, borderRadius: 1.5 }}><FilterAltOffOutlined fontSize="small" /></IconButton></span></Tooltip>
            </Stack>
          </Paper>

          <Paper sx={{ ...panel, overflow: "hidden" }}>
            <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "flex-start", sm: "center" }} justifyContent="space-between" gap={1} sx={{ p: 1.5, borderBottom: `1px solid ${colores.borde}` }}>
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: 16 }}>Maestro técnico de tanques</Typography>
                <Typography sx={{ fontSize: 13, color: colores.secundario }}>{cargando ? "Consultando información…" : `Mostrando ${tanquesFiltrados.length} de ${resumen.total} tanques`}</Typography>
              </Box>
              <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
                <Tooltip title={`Ordenar por tanque ${campoOrden === "NombreTanque" && ordenAsc ? "Z → A" : "A → Z"}`}><IconButton onClick={() => ordenar("NombreTanque")} aria-label="Ordenar por tanque" sx={{ color: colores.azul }}><SortByAlpha /></IconButton></Tooltip>
                <Tooltip title="Actualizar consulta"><span><IconButton onClick={fetchTanques} disabled={cargando} aria-label="Actualizar consulta" sx={{ color: colores.azul }}><RefreshOutlined /></IconButton></span></Tooltip>
                <Tooltip title="Exportar a Excel (CSV)">
                  <span>
                    <IconButton
                      onClick={exportarCSV}
                      disabled={!tanquesFiltrados.length}
                      aria-label="Exportar a Excel"
                      sx={{
                        borderRadius: 1.5,
                        p: 0.8,
                        "&:hover": {
                          bgcolor: colores.hover
                        },
                        "&.Mui-disabled": {
                          opacity: 0.4
                        }
                      }}
                    >
                      <Box
                        component="img"
                        src="/Icons/excelIcon.png"
                        alt="Excel"
                        sx={{
                          width: 30,
                          height: 30,
                          objectFit: "contain"
                        }}
                      />
                    </IconButton>
                  </span>
                </Tooltip>
              </Stack>
            </Stack>
            <TableContainer sx={{ maxHeight: "65vh", overflow: "auto" }}>
              <Table stickyHeader size="small" aria-label="Maestro técnico de tanques" sx={{ minWidth: 1100, "& .MuiTableCell-root": { borderColor: colores.borde, fontSize: 14, py: 1.05, fontVariantNumeric: "tabular-nums" } }}>
                <TableHead>
                  <TableRow sx={{ "& .MuiTableCell-root": { height: 38, boxSizing: "border-box", py: 0, lineHeight: "18px" } }}>
                    <TableCell align="center" colSpan={3} sx={cabecera(colores.informacion)}>Información</TableCell>
                    <TableCell align="center" colSpan={2} sx={cabecera(colores.factores)}>Factores</TableCell>
                    <TableCell align="center" colSpan={2} sx={cabecera(colores.volumen)}>Capacidad nominal</TableCell>
                    <TableCell align="center" rowSpan={2} sx={cabecera(colores.cabecera, 0, 4)}>Visual</TableCell>
                    <TableCell align="center" rowSpan={2} sx={cabecera(colores.cabecera, 0, 4)}>Acciones</TableCell>
                  </TableRow>
                  <TableRow>
                    {columnas.map(({ campo, titulo }, i) => <TableCell key={campo} align={i >= 2 ? "right" : "left"}
                      sortDirection={campoOrden === campo ? (ordenAsc ? "asc" : "desc") : false}
                      sx={{ ...cabecera(colores.cabecera, 38, 2), ...(i === 0 ? { left: 0, zIndex: 5, minWidth: 135 } : {}) }}>
                      <TableSortLabel active={campoOrden === campo} direction={campoOrden === campo && !ordenAsc ? "desc" : "asc"} onClick={() => ordenar(campo)} sx={{ "&.Mui-active": { color: colores.azul }, "& .MuiTableSortLabel-icon": { color: `${colores.azul} !important` } }}>{titulo}</TableSortLabel>
                    </TableCell>)}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {tanquesFiltrados.map((t, i) => {
                    const fondoFila = i % 2 ? colores.alterno : colores.panel;
                    const pendiente = incompleto(t);
                    return (
                      <TableRow key={t._id} hover sx={{ bgcolor: fondoFila, "&:hover": { bgcolor: `${colores.hover} !important`, "& .tanque-fijo": { bgcolor: colores.hover } } }}>
                        <TableCell className="tanque-fijo" sx={{ position: "sticky", left: 0, zIndex: 1, bgcolor: fondoFila, boxShadow: `1px 0 0 ${colores.borde}` }}>
                          <Stack direction="row" alignItems="center" gap={0.6}>
                            <Chip label={texto(t.NombreTanque) ? `TK-${t.NombreTanque}` : "Sin nombre"} variant="outlined" size="small" sx={{ fontWeight: 800, fontSize: 13, minWidth: 86, color: colores.azul, borderColor: colores.borde, borderRadius: 1.2 }} />
                            {pendiente && <Tooltip title="Información técnica por revisar"><AssignmentLateOutlined sx={{ fontSize: 18, color: colores.ambar }} /></Tooltip>}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" alignItems="center" spacing={0.5}>
                            <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: tonoUso(t.Disposicion), flexShrink: 0 }} />
                            <Typography sx={{ fontSize: 14, fontWeight: 600, color: tonoUso(t.Disposicion) }}>{texto(t.Disposicion) || "Sin disposición"}</Typography>
                            {puedeEditarDisposicion && <Tooltip title="Editar disposición"><span><IconButton size="small" aria-label={`Editar disposición de ${t.NombreTanque}`} disabled={guardandoCampo} onClick={() => handleEditarCampo(t, "Disposicion")} sx={{ color: colores.azul }}><Edit fontSize="inherit" /></IconButton></span></Tooltip>}
                          </Stack>
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={0.5}>
                            <Typography sx={{ fontSize: 14, fontWeight: 750, fontVariantNumeric: "tabular-nums", color: tieneGrado(t) ? colores.texto : colores.ambar }}>{tieneGrado(t) ? `${formato(t.GradoAlcoholico, 2, 1)} %` : "—"}</Typography>
                            {puedeEditarGrado && <Tooltip title="Editar grado alcohólico"><span><IconButton size="small" aria-label={`Editar grado de ${t.NombreTanque}`} disabled={guardandoCampo} onClick={() => handleEditarCampo(t, "GradoAlcoholico")} sx={{ color: colores.azul }}><Edit fontSize="inherit" /></IconButton></span></Tooltip>}
                          </Stack>
                        </TableCell>
                        <TableCell align="right">{formato(t.Factor)}</TableCell>
                        <TableCell align="right">{formato(valorOrden(t, "FactorCm"))}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 750 }}>{formato(t.VolumenTotal)}</TableCell>
                        <TableCell align="right">{formato(valorOrden(t, "VolumenM3"))}</TableCell>
                        <TableCell align="center">
                          <Tooltip title={`Visualizar tanque TK-${t.NombreTanque}`}><IconButton aria-label={`Visualizar tanque TK-${t.NombreTanque}`} onClick={() => handleOpenVisual(t.NombreTanque)} size="small" sx={{ color: colores.azul, border: `1px solid ${colores.borde}`, bgcolor: colores.informacion, borderRadius: 1.5, "&:hover": { bgcolor: colores.hover } }}><Visibility fontSize="small" /></IconButton></Tooltip>
                        </TableCell>
                        <TableCell align="center" sx={{ whiteSpace: "nowrap" }}>
                          {puedeEditarTodo ? <>
                            <Tooltip title="Editar"><IconButton size="small" aria-label={`Editar tanque ${t.NombreTanque}`} sx={{ color: colores.azul }} onClick={() => { if (!puedeEditarTodo) return; setSelectedTanque(t); setOperacionEjecutada("update"); setModalOpen(true); }}><Edit fontSize="small" /></IconButton></Tooltip>
                            <Tooltip title="Eliminar"><IconButton size="small" aria-label={`Eliminar tanque ${t.NombreTanque}`} sx={{ color: colores.rojo }} onClick={() => handleDelete(t._id)}><Delete fontSize="small" /></IconButton></Tooltip>
                          </> : <Typography sx={{ fontSize: 12, color: colores.secundario }}>{puedeEditarGrado || puedeEditarDisposicion ? "Edición puntual" : "Solo lectura"}</Typography>}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {!tanquesFiltrados.length && <TableRow><TableCell colSpan={9} align="center" sx={{ py: "32px !important", color: colores.secundario }}>
                    <Typography sx={{ fontSize: 14 }}>{cargando ? "Cargando tanques…" : "No se encontraron tanques."}</Typography>
                    {filtrosActivos && !cargando && <Button onClick={limpiarFiltros} size="small" sx={{ textTransform: "none", mt: 1 }}>Limpiar filtros</Button>}
                  </TableCell></TableRow>}
                </TableBody>
              </Table>
            </TableContainer>
            <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" gap={0.5} sx={{ borderTop: `1px solid ${colores.borde}`, px: 1.5, py: 1.1 }}>
              <Typography sx={{ color: colores.secundario, fontSize: 12 }}>Capacidades nominales registradas · No corresponden al inventario actual.</Typography>
              <Typography sx={{ color: colores.secundario, fontSize: 12 }}>Coclí · Maestro de almacenamiento</Typography>
            </Stack>
          </Paper>
        </Box>
      </ThemeProvider>

      <TanquesModal
        open={modalOpen && puedeEditarTodo}
        onClose={() => {
          setModalOpen(false);
          setSelectedTanque(null);
          setOperacionEjecutada("");
        }}
        onSubmit={handleSubmit}
        initialData={selectedTanque}
      />
      <TanqueVisualModal
        open={visualModalOpen}
        onClose={() => setVisualModalOpen(false)}
        nombreTanque={tanqueSeleccionadoVisual}
      />
    </>
  );
};

export default TanquesList;
