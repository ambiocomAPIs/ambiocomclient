import React, { useMemo, useState, useRef } from "react";
import {
  Alert, Box, Button, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  Divider, IconButton, LinearProgress, MenuItem, Paper, Stack, TextField, Typography,
  Checkbox, FormControlLabel, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip,
} from "@mui/material";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import DragIndicatorOutlinedIcon from "@mui/icons-material/DragIndicatorOutlined";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import StorageOutlinedIcon from "@mui/icons-material/StorageOutlined";
import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import UndoOutlinedIcon from "@mui/icons-material/UndoOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ArrowUpwardOutlinedIcon from "@mui/icons-material/ArrowUpwardOutlined";
import ArrowDownwardOutlinedIcon from "@mui/icons-material/ArrowDownwardOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import InputAdornment from "@mui/material/InputAdornment";
import ExpandMoreOutlinedIcon from "@mui/icons-material/ExpandMoreOutlined";
import NotesOutlinedIcon from "@mui/icons-material/NotesOutlined";
import MoreVertOutlinedIcon from "@mui/icons-material/MoreVertOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { Menu, ListItemIcon, ListItemText } from "@mui/material";

const INICIALES = [
  { id: "industrial", nombre: "ALCOHOL INDUSTRIAL TIPO I", fijo: true },
  { id: "extraneutro", nombre: "ALCOHOL EXTRANEUTRO", fijo: true },
];
const SIN_GRUPO = "__sin_grupo__";
const numero = (v, d = 2) => !Number.isFinite(v) ? "N/D" : v.toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
const normalizar = (s) => String(s ?? "").trim().replace(/\s+/g, " ").toUpperCase();
const fechaVisible = (s) => String(s ?? "").split("-").reverse().join("/");
const sumar = (lista, campo) => {
  const conocidos = lista.filter(t => Number.isFinite(t[campo]));
  return { valor: conocidos.reduce((a, t) => a + t[campo], 0), conocidos: conocidos.length, pendientes: lista.length - conocidos.length };
};
const total = (lista, campo) => {
  const s = sumar(lista, campo);
  return lista.length === 0 ? "0,00" : s.conocidos === 0 ? "N/D" : `${numero(s.valor)}${s.pendientes ? " *" : ""}`;
};
const estado = (t) => !t.tieneRegistro ? "Sin registro" : !t.datosValidos ? (t.duplicado ? "Duplicado" : "Dato inválido") : t.superaCapacidad ? "Revisar capacidad" : (!t.disposicion || t.disposicion === "SIN DISPOSICION REGISTRADA") ? "Sin disposición" : t.volumenAbsoluto == null ? "LAA pendiente" : t.volumen === 0 ? "Vacío" : "Con producto";
const esProblema = (t) => !t.tieneRegistro || !t.datosValidos || !Number.isFinite(t.volumen) || !Number.isFinite(t.volumenAbsoluto) || t.superaCapacidad || !t.disposicion || t.disposicion === "SIN DISPOSICION REGISTRADA";
const gradoPonderado = (lista) => {
  const v = sumar(lista, "volumen"), a = sumar(lista, "volumenAbsoluto");
  return v.valor > 0 && !v.pendientes && !a.pendientes ? a.valor / v.valor * 100 : null;
};
const gradoTexto = lista => { const g = gradoPonderado(lista); return g === null ? "N/D" : `${numero(g)}%`; };
const escapar = (s) => String(s ?? "").replace(/[&<>"']/g, x => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[x]));

function generarDocumento({ fecha, grupos, tanques, asignaciones, borrador, pendientes, observaciones }) {
  const ventana = window.open("", "_blank");
  if (!ventana) return false;
  ventana.opener = null;
  const secciones = [...grupos, ...(pendientes.length ? [{ id: SIN_GRUPO, nombre: "TANQUES SIN ASIGNAR" }] : [])];
  const filas = (lista) => lista.map(t => `<tr><td>${escapar(t.nombre)}</td><td>${escapar(t.disposicion)}</td><td>${escapar(numero(t.nivel, 3))}</td><td>${escapar(numero(t.tieneRegistro ? t.factor : null))}</td><td>${escapar(numero(t.tieneRegistro ? t.gradoAlcoholico : null))}</td><td>${escapar(numero(t.volumen))}</td><td>${escapar(numero(t.volumenAbsoluto))}</td><td>${escapar(estado(t))}</td></tr>`).join("");
  const bloques = secciones.map(g => {
    const lista = tanques.filter(t => (asignaciones.get(t.nombre) || SIN_GRUPO) === g.id);
    return `<section><h2>${escapar(g.nombre)} <small>· ${lista.length} tanque(s)</small></h2><table><thead><tr><th>Tanque</th><th>Disposición histórica</th><th>Nivel (m)</th><th>Factor</th><th>Grado (% v/v)</th><th>Volumen (L)</th><th>Alcohol absoluto (LAA)</th><th>Estado</th></tr></thead><tbody>${filas(lista)}${lista.length ? "" : '<tr><td colspan="8">Sin tanques asignados</td></tr>'}</tbody><tfoot><tr><th colspan="5">Subtotal · Grado ponderado: ${escapar(gradoTexto(lista))}</th><th>${escapar(total(lista, "volumen"))}</th><th>${escapar(total(lista, "volumenAbsoluto"))}</th><th></th></tr></tfoot></table></section>`;
  }).join("");
  ventana.document.open();
  ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Inventario físico ${escapar(fecha)}</title><style>
    @page{size:A4 landscape;margin:12mm} *{box-sizing:border-box} body{font:12px Arial,sans-serif;color:#24354a;margin:28px} h1{font-size:23px;margin:6px 0} h2{font-size:14px;background:#e8eef5;padding:9px;margin:18px 0 0;break-after:avoid} small{font-weight:400} header{border-bottom:2px solid #254b78;padding-bottom:12px} table{border-collapse:collapse;width:100%;font-size:11px} th,td{border:1px solid #d3dce6;padding:7px;text-align:right} th:nth-child(-n+2),td:nth-child(-n+2){text-align:left} thead,tfoot{background:#f0f4f8} thead{display:table-header-group} tr{break-inside:avoid} tfoot{display:table-row-group} .totales{display:flex;gap:28px;padding:13px;border:1px solid #d3dce6;margin:14px 0;font-size:15px} .aviso{color:#795716;font-weight:bold} .obs{white-space:pre-wrap;overflow-wrap:anywhere} button{padding:10px 18px;background:#254b78;color:white;border:0;border-radius:4px;cursor:pointer;float:right} @media print{body{margin:0}button{display:none}}
    </style></head><body><button onclick="window.print()">Imprimir / Guardar PDF</button><header><strong>AMBIOCOM S.A.S.</strong><h1>Informe diario de inventario físico</h1><div>Fecha del inventario: ${escapar(fechaVisible(fecha))} · ${borrador ? "BORRADOR / PENDIENTE DE VALIDACIÓN" : "Inventario agrupado · sin alertas detectadas"}</div></header><div class="totales"><span>Volumen físico total: <b>${escapar(total(tanques,"volumen"))} L</b></span><span>Alcohol absoluto: <b>${escapar(total(tanques,"volumenAbsoluto"))} LAA</b></span><span>Tanques: <b>${tanques.length}</b></span></div>${borrador ? '<p class="aviso">El informe presenta tanques sin asignar, datos pendientes o alertas de validación. No constituye un cierre definitivo.</p>' : ""}${bloques}${observaciones.trim() ? `<h2>Observaciones</h2><p class="obs">${escapar(observaciones)}</p>` : ""}<p>* Total parcial; N/D: dato no disponible. Las agrupaciones no modifican la disposición histórica. Los subtotales incluyen únicamente los valores conocidos. El grado ponderado se presenta solo con datos completos y volumen positivo. La capacidad del maestro, si se consulta, es la actual.</p></body></html>`);
  ventana.document.close();
  return true;
}

const nuevoBorrador = () => ({ grupos: INICIALES.map(g => ({ ...g })), asignaciones: new Map() });

const nombreGrupoAutomatico = (tanque) => {
  const disposicion = normalizar(tanque.disposicion);
  const comparable = disposicion.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (!tanque.tieneRegistro || tanque.duplicado || !disposicion ||
      ["SIN REGISTRO", "SIN DISPOSICION REGISTRADA", "SIN DISPOSICION", "TANQUES SIN ASIGNAR", "SIN ASIGNAR", "N/D", "N/A"].includes(comparable)) return null;
  if (/^(ALCOHOL )?EXTRA\s*NEUTRO$/.test(comparable)) return INICIALES[1].nombre;
  if (/^(ALCOHOL )?INDUSTRIAL TIPO (I|1)$/.test(comparable)) return INICIALES[0].nombre;
  return disposicion;
};

const construirAgrupacionAutomatica = (tanques) => {
  const borrador = nuevoBorrador();
  const porNombre = new Map(borrador.grupos.map(g => [g.nombre, g]));
  tanques.forEach(tanque => {
    const nombre = nombreGrupoAutomatico(tanque);
    if (!nombre) return;
    if (!porNombre.has(nombre)) {
      const grupo = { id: `auto:${nombre}`, nombre, fijo: false };
      porNombre.set(nombre, grupo);
      borrador.grupos.push(grupo);
    }
    borrador.asignaciones.set(tanque.nombre, porNombre.get(nombre).id);
  });
  const adicionales = borrador.grupos.slice(2).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  return { ...borrador, grupos: [...borrador.grupos.slice(0, 2), ...adicionales] };
};

export default function ConsolidarInformeInventarioFisico({ fecha, tanques = [], c, modo }) {
  const [historial, setHistorial] = useState(() => ({ actual: nuevoBorrador(), previos: [] }));
  const { grupos, asignaciones } = historial.actual;
  const [nombre, setNombre] = useState("");
  const [editando, setEditando] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [origen, setOrigen] = useState(SIN_GRUPO);
  const [destino, setDestino] = useState("industrial");
  const [seleccion, setSeleccion] = useState([]);
  const [soloConProducto, setSoloConProducto] = useState(false);
  const [observaciones, setObservaciones] = useState("");
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [arrastrados, setArrastrados] = useState([]);
  const [sobreGrupo, setSobreGrupo] = useState(null);
  const [mostrarEditor, setMostrarEditor] = useState(false);
  const [mostrarObservaciones, setMostrarObservaciones] = useState(false);
  const [contraidos, setContraidos] = useState({});
  const [menuGrupo, setMenuGrupo] = useState(null);
  const [confirmarAutomatico, setConfirmarAutomatico] = useState(false);
  const dragRef = useRef([]);
  const siguienteId = useRef(0);

  const mapa = useMemo(() => new Map(tanques.map(t => [t.nombre, t])), [tanques]);
  const agrupacionAutomatica = useMemo(() => construirAgrupacionAutomatica(tanques), [tanques]);
  const idsGrupos = useMemo(() => new Set(grupos.map(g => g.id)), [grupos]);
  const asignacionesValidas = useMemo(() => new Map([...asignaciones].filter(([id, g]) => mapa.has(id) && idsGrupos.has(g))), [asignaciones, mapa, idsGrupos]);
  const origenActivo = idsGrupos.has(origen) ? origen : SIN_GRUPO;
  const destinoActivo = idsGrupos.has(destino) ? destino : SIN_GRUPO;
  const grupoDe = id => asignacionesValidas.get(id) || SIN_GRUPO;
  const pendientes = tanques.filter(t => grupoDe(t.nombre) === SIN_GRUPO);
  const asignados = tanques.filter(t => grupoDe(t.nombre) !== SIN_GRUPO);
  const problemas = tanques.filter(esProblema);
  const borrador = pendientes.length > 0 || problemas.length > 0;
  const avance = tanques.length ? asignados.length / tanques.length * 100 : 0;
  const filtro = normalizar(busqueda);
  const visibles = tanques.filter(t => grupoDe(t.nombre) === origenActivo && (!filtro || normalizar(`${t.nombre} ${t.disposicion}`).includes(filtro)) && (!soloConProducto || t.volumen > 0));
  const seleccionValida = visibles.filter(t => seleccion.includes(t.nombre));
  const idsSeleccionados = seleccionValida.map(t => t.nombre);
  const todosMarcados = visibles.length > 0 && seleccionValida.length === visibles.length;
  const totalSeleccion = total(seleccionValida, "volumen");
  const panel = { bgcolor: c.superficie, border: `1px solid ${c.borde}`, borderRadius: "6px", backgroundImage: "none", minWidth: 0 };
  const campo = { "& .MuiInputBase-input": { fontSize: 15 }, "& .MuiInputLabel-root": { fontSize: 15 }, "& .MuiOutlinedInput-root": { borderRadius: "5px" } };
  const boton = { textTransform: "none", fontSize: 15, borderRadius: "5px", minHeight: 38 };
  const paleta = modo === "dark" ? ["#243B34", "#24354A", "#332D46", "#423723", "#223C42"] : ["#E7F3EE", "#E8F0FA", "#EFEAF8", "#FBF1DE", "#E6F2F3"];
  const tabla = { "& .MuiTableCell-root": { fontSize: 14, px: 1, py: 0.75, borderColor: c.borde }, "& .MuiTableCell-head": { bgcolor: c.superficie, color: c.secundario, fontWeight: 700, whiteSpace: "nowrap" } };
  const filaNumerica = { fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };

  const actualizar = fn => setHistorial(prev => ({ actual: fn(prev.actual), previos: [...prev.previos.slice(-19), prev.actual] }));
  const cambiarOrigen = id => { setOrigen(id); setSeleccion([]); setBusqueda(""); };
  const deshacer = () => {
    setHistorial(prev => prev.previos.length ? { actual: prev.previos[prev.previos.length - 1], previos: prev.previos.slice(0, -1) } : prev);
    setSeleccion([]); setEditando(null); setNombre(""); setMostrarEditor(false); setMensaje("Último cambio deshecho.");
  };
  const mover = (ids, grupo) => {
    if (grupo !== SIN_GRUPO && !idsGrupos.has(grupo)) return;
    const validos = [...new Set(ids)].filter(id => mapa.has(id) && grupoDe(id) !== grupo);
    if (!validos.length) return;
    actualizar(prev => {
      const nuevo = new Map(prev.asignaciones);
      validos.forEach(id => grupo === SIN_GRUPO ? nuevo.delete(id) : nuevo.set(id, grupo));
      return { ...prev, asignaciones: nuevo };
    });
    setSeleccion(prev => prev.filter(id => !validos.includes(id)));
    setMensaje(`${validos.length} tanque(s) transferidos a ${grupo === SIN_GRUPO ? "Sin asignar" : grupos.find(g => g.id === grupo)?.nombre}.`);
  };
  const nombreValido = normalizar(nombre) && !grupos.some(g => g.id !== editando && g.nombre === normalizar(nombre)) && normalizar(nombre) !== "TANQUES SIN ASIGNAR";
  const guardarGrupo = () => {
    if (!nombreValido) return;
    const n = normalizar(nombre);
    if (editando) {
      actualizar(prev => ({ ...prev, grupos: prev.grupos.map(g => g.id === editando && !g.fijo ? { ...g, nombre: n } : g) }));
    } else {
      const id = `grupo-${Date.now()}-${++siguienteId.current}`;
      actualizar(prev => ({ ...prev, grupos: [...prev.grupos, { id, nombre: n, fijo: false }] }));
    }
    setEditando(null); setNombre(""); setMostrarEditor(false);
  };
  const eliminarGrupo = id => {
    const g = grupos.find(x => x.id === id);
    if (!g || g.fijo) return;
    actualizar(prev => ({ grupos: prev.grupos.filter(x => x.id !== id), asignaciones: new Map([...prev.asignaciones].filter(([, gid]) => gid !== id)) }));
    if (origen === id) cambiarOrigen(SIN_GRUPO);
    if (destino === id) setDestino(SIN_GRUPO);
    if (editando === id) { setEditando(null); setNombre(""); setMostrarEditor(false); }
    setMensaje(`Grupo eliminado. Sus tanques volvieron a Sin asignar.`);
  };
  const reordenar = (id, paso) => {
    const i = grupos.findIndex(g => g.id === id);
    if (i + paso < 0 || i + paso >= grupos.length) return;
    actualizar(prev => { const lista = [...prev.grupos]; [lista[i], lista[i + paso]] = [lista[i + paso], lista[i]]; return { ...prev, grupos: lista }; });
  };
  const limpiarArrastre = () => { dragRef.current = []; setArrastrados([]); setSobreGrupo(null); };
  const iniciarArrastre = (e, id) => {
    const ids = idsSeleccionados.includes(id) ? idsSeleccionados : [id];
    dragRef.current = ids;
    setArrastrados(ids);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", ids.join(", "));
    const etiqueta = document.createElement("div");
    etiqueta.textContent = `${ids.length} tanque(s) · ${total(ids.map(x => mapa.get(x)).filter(Boolean), "volumen")} L`;
    Object.assign(etiqueta.style, { position: "fixed", top: "-1000px", left: "0", padding: "12px 18px", color: c.texto, background: c.superficie, border: `1px solid ${c.primario}`, borderRadius: "5px", font: "600 16px Arial", whiteSpace: "nowrap" });
    document.body.appendChild(etiqueta);
    try { e.dataTransfer.setDragImage(etiqueta, 16, 16); } catch { /* El navegador conserva su imagen de arrastre nativa. */ }
    window.setTimeout(() => etiqueta.remove(), 0);
  };
  const zona = id => ({
    onDragOver: e => { if (!dragRef.current.length) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; setSobreGrupo(id); },
    onDragLeave: e => { if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setSobreGrupo(prev => prev === id ? null : prev); },
    onDrop: e => { if (!dragRef.current.length) return; e.preventDefault(); e.stopPropagation(); mover(dragRef.current, id); limpiarArrastre(); },
  });
  const generarAutomaticamente = () => {
    if (!agrupacionAutomatica.asignaciones.size) return;
    actualizar(() => agrupacionAutomatica);
    cambiarOrigen(SIN_GRUPO);
    setDestino("industrial");
    setSoloConProducto(false);
    setContraidos({});
    setMenuGrupo(null);
    cerrarEditor();
    limpiarArrastre();
    setError("");
    setConfirmarAutomatico(false);
    const cantidad = agrupacionAutomatica.asignaciones.size;
    setMensaje(`Agrupación automática: ${cantidad} tanque(s) asignados · ${tanques.length - cantidad} pendientes.`);
  };
  const generar = () => {
    setError("");
    if (!generarDocumento({ fecha, grupos, tanques, asignaciones: asignacionesValidas, borrador, pendientes, observaciones })) setError("El navegador bloqueó la ventana del informe. Habilita las ventanas emergentes e inténtalo nuevamente.");
  };
  const opcionesGrupos = [<MenuItem key={SIN_GRUPO} value={SIN_GRUPO}>Sin asignar</MenuItem>, ...grupos.map(g => <MenuItem key={g.id} value={g.id}>{g.nombre}</MenuItem>)];
  const secciones = [...grupos, ...(pendientes.length ? [{ id: SIN_GRUPO, nombre: "TANQUES SIN ASIGNAR" }] : [])];
  const listaGrupo = id => tanques.filter(t => grupoDe(t.nombre) === id);
  const manija = t => <Tooltip title={idsSeleccionados.includes(t.nombre) ? `Arrastrar ${idsSeleccionados.length} tanque(s)` : `Arrastrar ${t.nombre}`}><Box component="span" draggable onDragStart={e => iniciarArrastre(e, t.nombre)} onDragEnd={limpiarArrastre} sx={{ display: "inline-flex", cursor: "grab", color: c.secundario, p: 0.4, "&:active": { cursor: "grabbing" } }}><DragIndicatorOutlinedIcon fontSize="small" /></Box></Tooltip>;

  const grupoMenu = grupos.find(g => g.id === menuGrupo?.id);
  const abrirEditor = (grupo = null) => {
    setEditando(grupo?.id ?? null);
    setNombre(grupo?.nombre ?? "");
    setMostrarEditor(true);
    setMenuGrupo(null);
  };
  const cerrarEditor = () => { setMostrarEditor(false); setEditando(null); setNombre(""); };
  const barra = { px: 1.5, py: 1, flexShrink: 0 };
  const colorGrupo = g => paleta[g.id === "industrial" ? 0 : g.id === "extraneutro" ? 1 : 2 + (grupos.filter(x => !x.fijo).findIndex(x => x.id === g.id) % 3)];

  return (
    <Box component="section" aria-labelledby="consolidar-informe-titulo" sx={{ minWidth: 0, width: "100%", color: c.texto }}>
      <Paper elevation={0} sx={{ ...panel, mb: 1.25, px: 1.5, py: 1.1 }}>
        <Stack direction={{ xs: "column", md: "row" }} alignItems={{ xs: "stretch", md: "center" }} justifyContent="space-between" spacing={1}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
            <StorageOutlinedIcon sx={{ color: c.primario, fontSize: 24, flexShrink: 0 }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography component="h2" id="consolidar-informe-titulo" sx={{ fontSize: 19, fontWeight: 750, lineHeight: 1.25 }}>Consolidar informe</Typography>
              <Typography sx={{ fontSize: 14, color: c.secundario }}>{fechaVisible(fecha)} · Inventario físico diario</Typography>
            </Box>
          </Stack>
          <Stack direction="row" alignItems="center" useFlexGap flexWrap="wrap" spacing={0.75}>
            {!vistaPrevia && <Button size="small" startIcon={<UndoOutlinedIcon />} disabled={!historial.previos.length} onClick={deshacer} sx={{ ...boton, minHeight: 34 }}>Deshacer</Button>}
            {!vistaPrevia && <Tooltip title="Organizar todos los tanques según su disposición histórica">
              <span><Button size="small" variant="outlined" startIcon={<AutoAwesomeOutlinedIcon />} disabled={!agrupacionAutomatica.asignaciones.size} onClick={() => setConfirmarAutomatico(true)} sx={{ ...boton, minHeight: 34 }}>Generar automáticamente</Button></span>
            </Tooltip>}
            <Button size="small" startIcon={<NotesOutlinedIcon />} onClick={() => setMostrarObservaciones(v => !v)} aria-expanded={mostrarObservaciones} sx={{ ...boton, minHeight: 34 }}>{observaciones.trim() ? "Observaciones •" : "Observaciones"}</Button>
            <Button variant="outlined" startIcon={vistaPrevia ? <EditOutlinedIcon /> : <VisibilityOutlinedIcon />} onClick={() => setVistaPrevia(v => !v)} sx={{ ...boton, minHeight: 34 }}>{vistaPrevia ? "Editar grupos" : "Vista previa"}</Button>
            <Button variant="contained" startIcon={<PrintOutlinedIcon />} disabled={!tanques.length} onClick={generar} sx={{ ...boton, minHeight: 34 }}>{borrador ? "Generar borrador" : "Generar informe"}</Button>
          </Stack>
        </Stack>
        {vistaPrevia && <>
          <Divider sx={{ my: 1, borderColor: c.borde }} />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" }, gap: { xs: 1, md: 1.5 } }}>
            {[["Inventario físico", `${total(tanques,"volumen")} L`, c.texto], ["Asignado", `${total(asignados,"volumen")} L`, c.exito || "success.main"], ["Sin asignar", `${total(pendientes,"volumen")} L`, c.alerta], ["LAA asignado", `${total(asignados,"volumenAbsoluto")} LAA`, c.absoluto]].map(([label, valor, color], i) => (
              <Box key={label} sx={{ minWidth: 0, pl: { md: i ? 1.5 : 0 }, borderLeft: { md: i ? `1px solid ${c.borde}` : "none" } }}>
                <Typography sx={{ fontSize: 14, color: c.secundario, lineHeight: 1.3 }}>{label}</Typography>
                <Typography sx={{ fontSize: { xs: 19, md: 22 }, fontWeight: 750, color, overflowWrap: "anywhere", fontVariantNumeric: "tabular-nums", lineHeight: 1.3 }}>{valor}</Typography>
              </Box>
            ))}
          </Box>
        </>}
        <Stack direction="row" alignItems="center" useFlexGap flexWrap="wrap" spacing={1.25} sx={{ mt: 0.75 }}>
          <LinearProgress variant="determinate" value={avance} aria-label="Porcentaje de tanques asignados" sx={{ flex: 1, minWidth: 70, height: 4, borderRadius: "2px" }} />
          <Typography sx={{ fontSize: 13, color: c.secundario, whiteSpace: "nowrap" }}>{asignados.length}/{tanques.length} asignados · {numero(avance, 1)}%</Typography>
          <Tooltip title={borrador ? "El informe se emitirá como borrador mientras existan tanques sin asignar o alertas." : "Sin alertas detectadas. No implica un cierre en MongoDB."}>
            <Chip size="small" label={borrador ? `Borrador · ${pendientes.length} pendientes · ${problemas.length} alertas` : "Sin alertas"} sx={{ height: 26, borderRadius: "4px", fontSize: 13, bgcolor: borrador ? (modo === "dark" ? "#423723" : "#FBF1DE") : (modo === "dark" ? "#243B34" : "#E7F3EE"), color: borrador ? (modo === "dark" ? "#F1D49A" : "#795716") : (modo === "dark" ? "#B3E4CE" : "#275D4B") }} />
          </Tooltip>
        </Stack>
        {mostrarObservaciones && <TextField fullWidth multiline minRows={2} maxRows={5} label="Observaciones del informe" value={observaciones} onChange={e => setObservaciones(e.target.value)} sx={{ ...campo, mt: 1.5 }} />}
        {error && <Alert severity="error" onClose={() => setError("")} sx={{ mt: 1 }}>{error}</Alert>}
      </Paper>

      {!vistaPrevia ? <>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0,1.55fr) minmax(0,1fr)" }, gap: 1.25, alignItems: "stretch", minWidth: 0, height: { xs: "auto", lg: "max(480px, calc(100dvh - 310px))" } }}>
          <Paper {...zona(origenActivo)} elevation={0} sx={{ ...panel, display: "flex", flexDirection: "column", minHeight: 0, borderColor: sobreGrupo === origenActivo ? c.primario : c.borde }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" useFlexGap flexWrap="wrap" spacing={1} sx={barra}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                <Typography sx={{ fontSize: 17, fontWeight: 750 }}>Tanques</Typography>
                <Chip size="small" label={`${visibles.length} visibles`} sx={{ borderRadius: "4px", fontSize: 13, height: 24 }} />
              </Stack>
              <Stack direction="row" alignItems="center" justifyContent={{ xs: "flex-start", sm: "flex-end" }} useFlexGap flexWrap="wrap" spacing={1.5} sx={{ ml: { sm: "auto" }, minWidth: 0, maxWidth: "100%" }}>
                {[["Asignado", `${total(asignados,"volumen")} L`, c.exito || "success.main"], ["Sin asignar", `${total(pendientes,"volumen")} L`, c.alerta], ["LAA asignado", `${total(asignados,"volumenAbsoluto")} LAA`, c.absoluto]].map(([label, valor, color], i) => (
                  <Box key={label} sx={{ pl: i ? 1.5 : 0, borderLeft: i ? `1px solid ${c.borde}` : "none", minWidth: 0 }}>
                    <Typography sx={{ fontSize: 12.5, color: c.secundario, lineHeight: 1.25 }}>{label}</Typography>
                    <Typography sx={{ fontSize: 15, fontWeight: 750, color, fontVariantNumeric: "tabular-nums", lineHeight: 1.3, overflowWrap: "anywhere" }}>{valor}</Typography>
                  </Box>
                ))}
              </Stack>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} useFlexGap flexWrap={{ xs: "nowrap", sm: "wrap", lg: "nowrap" }} spacing={1} sx={{ px: 1.5, pb: 1, flexShrink: 0 }}>
              <TextField select size="small" label="Origen" value={origenActivo} onChange={e => cambiarOrigen(e.target.value)} sx={{ ...campo, flex: { sm: "1 1 180px", lg: "1 1 0" }, minWidth: 0 }}>{opcionesGrupos}</TextField>
              <FormControlLabel control={<Checkbox size="small" checked={soloConProducto} onChange={e => { setSoloConProducto(e.target.checked); setSeleccion([]); }} />} label="Con producto" sx={{ m: 0, flexShrink: 0, whiteSpace: "nowrap", "& .MuiFormControlLabel-label": { fontSize: 14 } }} />
              <TextField size="small" placeholder="Buscar tanque o disposición" value={busqueda} onChange={e => { setBusqueda(e.target.value); setSeleccion([]); }} inputProps={{ "aria-label": "Buscar tanque o disposición" }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchOutlinedIcon fontSize="small" /></InputAdornment> }} sx={{ ...campo, flex: { sm: "1.3 1 220px", lg: "1.3 1 0" }, minWidth: 0 }} />
            </Stack>
            <Box sx={{ px: 1.5, py: 0.75, bgcolor: idsSeleccionados.length ? (modo === "dark" ? "#24354A" : "#E8F0FA") : "transparent", borderTop: `1px solid ${c.borde}`, borderBottom: `1px solid ${c.borde}`, flexShrink: 0 }}>
              <Stack direction="row" alignItems="center" useFlexGap flexWrap="wrap" spacing={1}>
                <Box sx={{ flex: "1 1 125px", minWidth: 0 }}>
                  <Typography sx={{ fontSize: 14, fontWeight: 700, color: idsSeleccionados.length ? c.primario : c.secundario }}>{idsSeleccionados.length} seleccionados</Typography>
                  {idsSeleccionados.length > 0 && <Typography sx={{ fontSize: 13, color: c.secundario }}>{totalSeleccion} L</Typography>}
                </Box>
                <TextField select size="small" label="Destino" value={destinoActivo} onChange={e => setDestino(e.target.value)} sx={{ ...campo, flex: "2 1 155px", minWidth: 0 }}>{opcionesGrupos}</TextField>
                <Button variant="contained" endIcon={<ArrowForwardOutlinedIcon />} disabled={!idsSeleccionados.length || origenActivo === destinoActivo} onClick={() => mover(idsSeleccionados, destinoActivo)} sx={{ ...boton, flexShrink: 0 }}>Transferir</Button>
              </Stack>
            </Box>
            <TableContainer sx={{ flex: 1, minHeight: 0, maxHeight: { xs: 480, lg: "none" }, overflow: "auto" }}>
              <Table stickyHeader size="small" aria-label="Tanques para transferir" sx={{ ...tabla, minWidth: 580, "& .MuiTableCell-root": { ...tabla["& .MuiTableCell-root"], py: 0.65, px: 0.8 }, "& .MuiTableCell-paddingCheckbox": { width: 36, px: 0 } }}>
                <TableHead><TableRow>
                  <TableCell padding="checkbox"><Checkbox size="small" checked={todosMarcados} indeterminate={seleccionValida.length > 0 && !todosMarcados} disabled={!visibles.length} inputProps={{ "aria-label": "Seleccionar todos los tanques visibles" }} onChange={e => setSeleccion(e.target.checked ? visibles.map(t => t.nombre) : [])} /></TableCell>
                  <TableCell>Tanque / disposición</TableCell><TableCell align="right">Nivel (m)</TableCell><TableCell align="right">Grado (%)</TableCell><TableCell align="right">Volumen (L)</TableCell><TableCell align="right">LAA</TableCell>
                </TableRow></TableHead>
                <TableBody>{visibles.map(t => {
                  const marcado = idsSeleccionados.includes(t.nombre);
                  return <TableRow key={t.nombre} hover selected={marcado} sx={{ opacity: arrastrados.includes(t.nombre) ? 0.55 : 1 }}>
                    <TableCell padding="checkbox"><Checkbox size="small" checked={marcado} inputProps={{ "aria-label": `Seleccionar ${t.nombre}` }} onChange={e => setSeleccion(prev => e.target.checked ? [...new Set([...prev,t.nombre])] : prev.filter(id => id !== t.nombre))} /></TableCell>
                    <TableCell><Stack direction="row" alignItems="center" spacing={0.3}>{manija(t)}<Box sx={{ minWidth: 0 }}><Typography sx={{ fontSize: 15, fontWeight: 750, lineHeight: 1.3 }}>{t.nombre}</Typography><Typography sx={{ fontSize: 13, color: c.secundario, lineHeight: 1.3, overflowWrap: "anywhere" }}>{t.disposicion}</Typography>{esProblema(t) && <Typography sx={{ fontSize: 13, color: c.alerta }}>{estado(t)}</Typography>}</Box></Stack></TableCell>
                    <TableCell align="right" sx={filaNumerica}>{numero(t.nivel,3)}</TableCell><TableCell align="right" sx={filaNumerica}>{numero(t.tieneRegistro ? t.gradoAlcoholico : null)}</TableCell><TableCell align="right" sx={{ ...filaNumerica, color: c.primario, fontWeight: 700 }}>{numero(t.volumen)}</TableCell><TableCell align="right" sx={{ ...filaNumerica, color: c.absoluto }}>{numero(t.volumenAbsoluto)}</TableCell>
                  </TableRow>;
                })}{!visibles.length && <TableRow><TableCell colSpan={6} align="center" sx={{ color: c.secundario, py: 4 }}>No hay tanques en esta selección.</TableCell></TableRow>}</TableBody>
              </Table>
            </TableContainer>
            <Typography role="status" aria-live="polite" sx={{ px: 1.5, py: 0.75, borderTop: `1px solid ${c.borde}`, color: c.secundario, fontSize: 13, flexShrink: 0 }}>{arrastrados.length ? `Moviendo ${arrastrados.length} tanque(s)` : mensaje || "Selecciona varios tanques y transfiérelos o arrástralos."}</Typography>
          </Paper>

          <Paper elevation={0} sx={{ ...panel, minHeight: 0, display: "flex", flexDirection: "column" }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={barra}>
              <Typography sx={{ fontSize: 17, fontWeight: 750 }}>Grupos <Box component="span" sx={{ fontSize: 14, color: c.secundario, fontWeight: 500 }}>({grupos.length})</Box></Typography>
              <Button size="small" variant="outlined" startIcon={<AddOutlinedIcon />} onClick={() => abrirEditor()} sx={{ ...boton, minHeight: 32 }}>Nuevo grupo</Button>
            </Stack>
            {mostrarEditor && <Box sx={{ px: 1.5, pb: 1, flexShrink: 0 }}>
              <Stack direction="row" alignItems="center" spacing={0.75}>
                <TextField autoFocus size="small" label={editando ? "Renombrar grupo" : "Nombre del grupo"} value={nombre} onChange={e => setNombre(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); guardarGrupo(); } if (e.key === "Escape") cerrarEditor(); }} inputProps={{ maxLength: 100 }} sx={{ ...campo, flex: 1, minWidth: 0 }} />
                <Button size="small" variant="contained" disabled={!nombreValido} onClick={guardarGrupo} sx={boton}>Guardar</Button>
                <IconButton size="small" aria-label="Cancelar edición de grupo" onClick={cerrarEditor}><CloseOutlinedIcon fontSize="small" /></IconButton>
              </Stack>
            </Box>}
            <Divider sx={{ borderColor: c.borde }} />
            <Stack spacing={1} sx={{ p: 1.25, minHeight: 0, overflowY: "auto", maxHeight: { xs: 600, lg: "none" }, flex: 1 }}>
              {grupos.map(g => {
                const lista = listaGrupo(g.id);
                const contraido = Boolean(contraidos[g.id]);
                return <Paper key={g.id} {...zona(g.id)} elevation={0} sx={{ ...panel, overflow: "hidden", flexShrink: 0, borderColor: sobreGrupo === g.id ? c.primario : c.borde, outline: sobreGrupo === g.id ? `1px solid ${c.primario}` : "none" }}>
                  <Box sx={{ px: 1.25, py: 0.9, bgcolor: colorGrupo(g) }}>
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <IconButton size="small" aria-label={`${contraido ? "Expandir" : "Contraer"} ${g.nombre}`} aria-expanded={!contraido} onClick={() => setContraidos(prev => ({ ...prev, [g.id]: !prev[g.id] }))} sx={{ p: 0.25 }}><ExpandMoreOutlinedIcon fontSize="small" sx={{ transform: contraido ? "rotate(-90deg)" : "none" }} /></IconButton>
                      <FolderOpenOutlinedIcon sx={{ fontSize: 19, color: c.primario, flexShrink: 0 }} />
                      <Typography sx={{ flex: 1, minWidth: 0, fontSize: 14.5, fontWeight: 750, lineHeight: 1.3, overflowWrap: "anywhere" }}>{g.nombre}</Typography>
                      <Chip size="small" label={lista.length} aria-label={`${lista.length} tanques`} sx={{ height: 23, borderRadius: "4px", fontSize: 13 }} />
                      <IconButton size="small" aria-label={`Opciones de ${g.nombre}`} onClick={e => setMenuGrupo({ id: g.id, anchor: e.currentTarget })}><MoreVertOutlinedIcon fontSize="small" /></IconButton>
                    </Stack>
                    <Stack direction="row" alignItems="baseline" useFlexGap flexWrap="wrap" spacing={1.25} sx={{ mt: 0.4 }}>
                      <Typography sx={{ fontSize: 22, fontWeight: 750, color: c.texto, fontVariantNumeric: "tabular-nums", lineHeight: 1.25 }}>{total(lista,"volumen")} <Box component="span" sx={{ fontSize: 14 }}>L</Box></Typography>
                      <Typography sx={{ fontSize: 14, color: c.absoluto }}>{total(lista,"volumenAbsoluto")} LAA</Typography>
                      <Typography sx={{ fontSize: 13, color: c.secundario }}>{gradoTexto(lista)} ponderado</Typography>
                    </Stack>
                  </Box>
                  {!contraido && <Box>
                    {lista.map(t => <Stack key={t.nombre} direction="row" alignItems="center" spacing={0.5} sx={{ px: 1, py: 0.7, borderTop: `1px solid ${c.borde}`, opacity: arrastrados.includes(t.nombre) ? 0.55 : 1 }}>
                      {manija(t)}
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}>{t.nombre}</Typography>
                        <Typography sx={{ fontSize: 13, color: c.secundario, lineHeight: 1.3 }}>{numero(t.nivel,3)} m · {numero(t.tieneRegistro ? t.gradoAlcoholico : null)}%</Typography>
                        {esProblema(t) && <Typography sx={{ fontSize: 13, color: c.alerta }}>{estado(t)}</Typography>}
                      </Box>
                      <Box sx={{ textAlign: "right", flexShrink: 0 }}>
                        <Typography sx={{ fontSize: 15, fontWeight: 700, color: c.primario, ...filaNumerica }}>{numero(t.volumen)} L</Typography>
                        <Typography sx={{ fontSize: 13, color: c.absoluto, ...filaNumerica }}>{numero(t.volumenAbsoluto)} LAA</Typography>
                      </Box>
                      <Tooltip title="Devolver a sin asignar"><IconButton size="small" aria-label={`Devolver ${t.nombre} a sin asignar`} onClick={() => mover([t.nombre], SIN_GRUPO)}><CloseOutlinedIcon fontSize="small" /></IconButton></Tooltip>
                    </Stack>)}
                    {!lista.length && <Typography sx={{ fontSize: 13, color: c.secundario, textAlign: "center", py: 1.5, px: 1 }}>Arrastra tanques aquí</Typography>}
                  </Box>}
                </Paper>;
              })}
              {arrastrados.length > 0 && <Box {...zona(SIN_GRUPO)} sx={{ p: 1.2, border: `1px dashed ${sobreGrupo===SIN_GRUPO ? c.primario : c.borde}`, borderRadius: "4px", color: c.secundario, textAlign: "center", flexShrink: 0 }}><Typography sx={{ fontSize: 14 }}>Soltar aquí para devolver a Sin asignar</Typography></Box>}
            </Stack>
          </Paper>
        </Box>
        <Menu anchorEl={menuGrupo?.anchor ?? null} open={Boolean(grupoMenu && menuGrupo)} onClose={() => setMenuGrupo(null)}>
          <MenuItem disabled={!grupoMenu || grupos[0]?.id === grupoMenu.id} onClick={() => { reordenar(grupoMenu.id, -1); setMenuGrupo(null); }}><ListItemIcon><ArrowUpwardOutlinedIcon fontSize="small" /></ListItemIcon><ListItemText>Subir grupo</ListItemText></MenuItem>
          <MenuItem disabled={!grupoMenu || grupos[grupos.length - 1]?.id === grupoMenu.id} onClick={() => { reordenar(grupoMenu.id, 1); setMenuGrupo(null); }}><ListItemIcon><ArrowDownwardOutlinedIcon fontSize="small" /></ListItemIcon><ListItemText>Bajar grupo</ListItemText></MenuItem>
          {grupoMenu && !grupoMenu.fijo && <MenuItem onClick={() => abrirEditor(grupoMenu)}><ListItemIcon><EditOutlinedIcon fontSize="small" /></ListItemIcon><ListItemText>Renombrar</ListItemText></MenuItem>}
          {grupoMenu && !grupoMenu.fijo && <MenuItem onClick={() => { eliminarGrupo(grupoMenu.id); setMenuGrupo(null); }}><ListItemIcon><DeleteOutlineOutlinedIcon fontSize="small" /></ListItemIcon><ListItemText>Eliminar y devolver tanques</ListItemText></MenuItem>}
        </Menu>
      </> : <Stack spacing={2} sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 20, fontWeight: 750 }}>Vista previa · {borrador ? "BORRADOR" : "Inventario agrupado"}</Typography>
          {secciones.map(g => { const lista = listaGrupo(g.id); return <Paper elevation={0} key={g.id} sx={panel}>
            <Typography sx={{ p: 1.5, fontSize: 16, fontWeight: 750 }}>{g.nombre}</Typography>
            <TableContainer><Table size="small" sx={{ ...tabla, minWidth: 780 }}><TableHead><TableRow>{["Tanque","Disposición histórica","Nivel (m)","Factor","Grado (%)","Volumen (L)","LAA","Estado"].map((h,i) => <TableCell key={h} align={i>=2&&i<=6?"right":"left"}>{h}</TableCell>)}</TableRow></TableHead><TableBody>
              {lista.map(t => <TableRow key={t.nombre}><TableCell>{t.nombre}</TableCell><TableCell>{t.disposicion}</TableCell><TableCell align="right">{numero(t.nivel,3)}</TableCell><TableCell align="right">{numero(t.tieneRegistro?t.factor:null)}</TableCell><TableCell align="right">{numero(t.tieneRegistro?t.gradoAlcoholico:null)}</TableCell><TableCell align="right">{numero(t.volumen)}</TableCell><TableCell align="right">{numero(t.volumenAbsoluto)}</TableCell><TableCell>{estado(t)}</TableCell></TableRow>)}
              {!lista.length && <TableRow><TableCell colSpan={8}>Sin tanques asignados</TableCell></TableRow>}
              <TableRow><TableCell colSpan={5} sx={{ fontWeight: 750 }}>Subtotal · Grado ponderado: {gradoTexto(lista)}</TableCell><TableCell align="right" sx={{ fontWeight: 750 }}>{total(lista,"volumen")}</TableCell><TableCell align="right" sx={{ fontWeight: 750 }}>{total(lista,"volumenAbsoluto")}</TableCell><TableCell /></TableRow>
            </TableBody></Table></TableContainer></Paper>; })}
          <Typography sx={{ fontSize: 15, fontWeight: 750 }}>Total general (incluye sin asignar): {total(tanques,"volumen")} L · {total(tanques,"volumenAbsoluto")} LAA</Typography>
          {observaciones.trim() && !mostrarObservaciones && <Paper elevation={0} sx={{ ...panel, p: 1.5 }}><Typography sx={{ fontSize: 15, fontWeight: 700 }}>Observaciones</Typography><Typography sx={{ fontSize: 14, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{observaciones}</Typography></Paper>}
          <Typography sx={{ fontSize: 13, color: c.secundario }}>* Total parcial. N/D: dato no disponible. El grado ponderado requiere datos completos y volumen positivo.</Typography>
        </Stack>}
      <Dialog open={confirmarAutomatico} onClose={() => setConfirmarAutomatico(false)} fullWidth maxWidth="sm" aria-labelledby="confirmar-agrupacion-titulo" PaperProps={{ sx: { ...panel } }}>
        <DialogTitle id="confirmar-agrupacion-titulo" sx={{ fontSize: 19, fontWeight: 750 }}>Generar agrupación automáticamente</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5}>
            <Typography sx={{ fontSize: 15 }}>Se crearán los grupos y se distribuirán los tanques según la disposición registrada el {fechaVisible(fecha)}. Confirma que estas disposiciones sean correctas.</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 1, p: 1.5, border: `1px solid ${c.borde}`, borderRadius: "5px" }}>
              {[["Grupos", agrupacionAutomatica.grupos.length], ["Por asignar", agrupacionAutomatica.asignaciones.size], ["Pendientes", tanques.length - agrupacionAutomatica.asignaciones.size]].map(([label, valor]) => <Box key={label}><Typography sx={{ fontSize: 13, color: c.secundario }}>{label}</Typography><Typography sx={{ fontSize: 22, fontWeight: 750 }}>{valor}</Typography></Box>)}
            </Box>
            <Alert severity="warning">Se reemplazará la agrupación manual actual, incluidos los grupos personalizados. Puedes recuperar la organización anterior con Deshacer. No se modificarán los registros originales ni las observaciones.</Alert>
            <Typography sx={{ fontSize: 14, color: c.secundario }}>Se incluyen los tanques vacíos con disposición registrada. Los tanques sin registro, con disposición desconocida o con registros duplicados permanecerán sin asignar. Las alertas de medición se conservarán.</Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 1.5, flexWrap: "wrap", rowGap: 1 }}>
          <Button onClick={() => setConfirmarAutomatico(false)} sx={boton}>Cancelar</Button>
          <Button variant="contained" startIcon={<AutoAwesomeOutlinedIcon />} disabled={!agrupacionAutomatica.asignaciones.size} onClick={generarAutomaticamente} sx={boton}>Confirmar agrupación</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
