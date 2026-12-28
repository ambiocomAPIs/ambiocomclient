import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { Box, Paper, Table } from "@mui/material";
import ExportarInformeProduccionPNG from "./utils/utils_report/ExportarInformeProduccionPNG";
import {
    FactoryOutlined, StorageOutlined, ScienceOutlined, LayersOutlined,
    ForestOutlined, WaterDropOutlined, ScheduleOutlined, SettingsOutlined,
    CalendarMonthOutlined, BarChartOutlined, LocalFireDepartmentOutlined,
    ShoppingCartOutlined, AssignmentOutlined, CheckCircleOutlined,
    LightModeOutlined, DarkModeOutlined, TrackChangesOutlined,
    AgricultureOutlined, GrassOutlined,
} from "@mui/icons-material";

// ───────────────────── CONFIGURACIÓN U400 ─────────────────────
const TOTALIZADORES_API_URL =
    "https://ambiocomserver.onrender.com/api/seguimiento-totalizadores/ventana";

const BITACORA_API_URL =
    "https://ambiocomserver.onrender.com/api/bitacora/getbyfechayturno";

const MEDIDORES_AGUA_API_URL =
    "https://ambiocomserver.onrender.com/api/medidoresagua";

const COMBUSTIBLES_API_URL =
    "https://ambiocomserver.onrender.com/api/consumos-combustibles/rango";

// Los stocks de patio excluyen las tolvas. Los consumos son diarios,
// en toneladas, y la mezcla contiene los tres combustibles.
const CATEGORIAS_COMBUSTIBLES = [
    { clave: "carbon", nombre: "Carbón", campoConsumo: "consumoCarbon", campoStock: "finalCarbonPatio", campoPct: "porcentajeCarbon", color: "#1685e8" },
    { clave: "madera", nombre: "Madera", campoConsumo: "consumoMadera", campoStock: "finalMaderaPatio", campoPct: "porcentajeMadera", color: "#5dbb28" },
    { clave: "bagazo", nombre: "Bagazo", campoConsumo: "consumoBagazo", campoStock: "finalBagazoPatio", campoPct: "porcentajeBagazo", color: "#e9a72c" },
];

// Lecturas acumuladas en m³. Toda la tabla y sus consumos se muestran en L.
const LITROS_POR_M3 = 1000;

// Mantener las seis filas del informe. No equiparar otros medidores con
// Ósmosis o Potable: esas dos fuentes todavía no están identificadas.
const FILAS_MEDIDORES_AGUA = [
    { nombre: "Agua de Pozo", claves: ["pozo1", "pozo2"] },
    { nombre: "Agua de Ósmosis", claves: [] },
    { nombre: "Agua Caldera", claves: ["caldera"] },
    { nombre: "Agua Torre", claves: ["reposiciontorre"] },
    { nombre: "Agua Destilería", claves: ["entradadestileria"] },
    { nombre: "Agua Potable", claves: [] },
];

// La meta del día se registra en el primer turno, según la jornada.
const TURNOS_META_PRODUCCION = [
    { turno: "TurnoMañana(6:00-14:00)", horario: "06:00–14:00" },
    { turno: "Turno12Horas(06:00-18:00)", horario: "06:00–18:00" },
];

// ───────────────────── DATOS DE PRUEBA (SOLO SI mostrarDemo=true) ─────────────────────
// Reemplazar por los datos reales de Coclí al conectar las APIs.
// Las cifras y las observaciones de este ejemplo no son registros reales.
export const DATOS_BASE = {
    fecha: "2026-12-15",
    programa: 143000,
    metaCumplimiento: 95,
    gradoExtraneutro: 96.2,
    horasOperacion: 24,
    produccion: [
        { claveU400: "anhidroREN", nombre: "Anhidro", grado: "Consumo REN", litros: null, tono: "slate" },
        { claveU400: "extraneutro", nombre: "Extraneutro", grado: "96,2 %", litros: null, tono: "blue" },
        { claveU400: "industrial", nombre: "Industrial", grado: "93 %", litros: null, tono: "green" },
        { claveU400: "traslado801", nombre: "Traslado 801 A/B", grado: "Volumen trasladado", litros: null, tono: "amber" },
    ],
    inventario: [
        { nombre: "Extraneutro 96,2 %", litros: 520000 },
        { nombre: "Industrial 93 %", litros: 398750 },
        { nombre: "Anhidro 99,8 %", litros: 203020 },
        { nombre: "Neutro / Otros", litros: 124050 },
    ],
    insumos: { carbonTon: 16.480, maderaTon: 7.920, bagazoTon: 0, quimicosKg: 420, aguaIndustrialL: 199560 },
    // Valor independiente del consumo reportado. En este ejemplo coincide
    // con el agua industrial; no se obtiene sumando los seis contadores.
    aguaProcesoL: 199560,
    agua: [
        { nombre: "Agua de Pozo", inicio: 2145800, fin: 2238100 },
        { nombre: "Agua de Ósmosis", inicio: 845320, fin: 883480 },
        { nombre: "Agua Caldera", inicio: 1520000, fin: 1571000 },
        { nombre: "Agua Torre", inicio: 680000, fin: 704000 },
        { nombre: "Agua Destilería", inicio: 920500, fin: 956500 },
        { nombre: "Agua Potable", inicio: 460500, fin: 478500 },
    ],
    disponibilidad: [
        { material: "Carbón", calidad: "Térmico Nacional", detalle: "(Parrilla Viajera)", toneladas: 385.4 },
        { material: "Madera", calidad: "Residual / Biomasa", detalle: "(Aserrín y Trozos)", toneladas: 210 },
        { material: "Bagazo", calidad: "Bagazo de Caña", detalle: "(Húmedo)", toneladas: 520 },
    ],
    capacidadPaladaTon: 0.20,
    alcoholEnProceso: { litros: 120000, tanque: "TK 808" },
    // Las dos primeras observaciones se construyen con los indicadores
    // del ejemplo. Las demás son texto de prueba.
    novedades: [
        "Producción del día acorde a la programación ({cumplimiento} de cumplimiento).",
        "Mezcla de carbón, madera y bagazo del día ({carbon} / {madera} / {bagazo}).",
        "Niveles de tolvas en rango operativo (≥ 50 %).",
        "Parámetros de torre y caldera estables.",
    ],
};

// Estructura de la interfaz: por defecto, ningún valor de ejemplo es real.
const DATOS_PENDIENTES = {
    ...DATOS_BASE,
    fecha: null,
    programa: null,
    metaCumplimiento: null,
    gradoExtraneutro: null,
    horasOperacion: null,
    produccion: DATOS_BASE.produccion.map(p => ({ ...p, litros: null })),
    inventario: DATOS_BASE.inventario.map(p => ({ ...p, litros: null })),
    insumos: { carbonTon: null, maderaTon: null, bagazoTon: null, quimicosKg: null, aguaIndustrialL: null },
    aguaProcesoL: null,
    agua: DATOS_BASE.agua.map(r => ({ ...r, inicio: null, fin: null })),
    disponibilidad: DATOS_BASE.disponibilidad.map(r => ({
        ...r, calidad: "—", detalle: "", toneladas: null,
    })),
    capacidadPaladaTon: null,
    alcoholEnProceso: { litros: null, tanque: "" },
    novedades: [],
};

// Fecha operativa de Colombia. La ventana se consulta por el MES ACTUAL,
// aunque el informe corresponda al último día del mes anterior.
const obtenerFechasInforme = (ahora = new Date()) => {
    const partes = new Intl.DateTimeFormat("en-CO", {
        timeZone: "America/Bogota",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(ahora);
    const extraer = tipo => partes.find(p => p.type === tipo)?.value;
    const anio = Number(extraer("year"));
    const mes = Number(extraer("month"));
    const dia = Number(extraer("day"));
    return {
        mesConsulta: `${anio}-${String(mes).padStart(2, "0")}`,
        fechaConsulta: new Date(Date.UTC(anio, mes - 1, dia - 1))
            .toISOString().slice(0, 10),
    };
};

const leerNumero = valor => Number.isFinite(valor) ? valor : null;

const sumarCompletos = valores =>
    valores.length > 0 && valores.every(Number.isFinite)
        ? valores.reduce((suma, valor) => suma + valor, 0)
        : null;

// El consumo se atribuye al día de cierre de la lectura a las 08:00.
// Ej. informe del 22: lectura 21/12 08:00 -> 22/12 08:00.
// El rango se genera a partir de la fecha operativa de Colombia y permite
// cruzar meses/años sin fechas fijas ni acumular días sin registro.
const obtenerRangoMedidoresAgua = fechaConsulta => {
    const inicio = new Date(`${fechaConsulta}T00:00:00Z`);
    inicio.setUTCDate(inicio.getUTCDate() - 1);
    return {
        desde: inicio.toISOString().slice(0, 10),
        hasta: fechaConsulta,
    };
};

// El endpoint responde con fechas DD-MM-YYYY y horas como 08:00 / 08.00.
const normalizarFechaMedidor = fecha => {
    const texto = String(fecha ?? "").trim();
    const partes = texto.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (partes) return `${partes[3]}-${partes[2]}-${partes[1]}`;
    return /^\d{4}-\d{2}-\d{2}$/.test(texto) ? texto : "";
};

const esCorteOchoHoras = hora => /^0?8[:.]00$/.test(String(hora ?? "").trim());

const timestampMedidor = registro => {
    const actualizado = Date.parse(registro?.updatedAt);
    if (Number.isFinite(actualizado)) return actualizado;
    const creado = Date.parse(registro?.createdAt);
    return Number.isFinite(creado) ? creado : 0;
};

const seleccionarLecturaAgua = (registros, fecha) => {
    // Hay fechas duplicadas en el histórico: usar la revisión más reciente,
    // siempre del día exacto y del corte de las 08:00.
    return registros
        .filter(registro =>
            normalizarFechaMedidor(registro?.fecha) === fecha &&
            esCorteOchoHoras(registro?.hora) &&
            registro?.lecturas && typeof registro.lecturas === "object" &&
            !Array.isArray(registro.lecturas)
        )
        .sort((a, b) => timestampMedidor(b) - timestampMedidor(a) ||
            String(b._id ?? "").localeCompare(String(a._id ?? "")))[0] ?? null;
};

const leerContadorM3 = (lectura, clave) => {
    const valor = leerNumero(lectura?.lecturas?.[clave]);
    return valor !== null && valor >= 0 ? valor : null;
};

const calcularFilaMedidor = (nombre, claves, registroInicio, registroFin) => {
    const lecturasInicio = claves.map(clave => leerContadorM3(registroInicio, clave));
    const lecturasFin = claves.map(clave => leerContadorM3(registroFin, clave));
    const inicioM3 = sumarCompletos(lecturasInicio);
    const finM3 = sumarCompletos(lecturasFin);

    // Si uno de los pozos reinició su contador, no ocultar esa caída con
    // el incremento del otro. No se asume ninguna lectura faltante como cero.
    const requiereRevision = claves.some((_, i) =>
        Number.isFinite(lecturasInicio[i]) && Number.isFinite(lecturasFin[i]) &&
        lecturasFin[i] < lecturasInicio[i]
    );
    const consumoL = Number.isFinite(inicioM3) && Number.isFinite(finM3) && !requiereRevision
        ? (finM3 - inicioM3) * LITROS_POR_M3
        : null;

    return {
        nombre,
        inicio: inicioM3 == null ? null : inicioM3 * LITROS_POR_M3,
        fin: finM3 == null ? null : finM3 * LITROS_POR_M3,
        consumoL,
        requiereRevision,
    };
};

const construirFilasAgua = (registroInicio, registroFin) =>
    FILAS_MEDIDORES_AGUA.map(({ nombre, claves }) =>
        calcularFilaMedidor(nombre, claves, registroInicio, registroFin)
    );

const extraerResumenMedidoresAgua = (respuesta, desde, hasta) => {
    if (!Array.isArray(respuesta)) {
        throw new Error("La respuesta de Medidores de Agua no es válida.");
    }
    const registroInicio = seleccionarLecturaAgua(respuesta, desde);
    const registroFin = seleccionarLecturaAgua(respuesta, hasta);
    const filas = construirFilasAgua(registroInicio, registroFin);

    // Proceso general es un medidor independiente. No sumar los contadores:
    // caldera, torre y destilería pueden medir circuitos relacionados.
    const procesoGeneral = calcularFilaMedidor(
        "Proceso general", ["procesogeneral"], registroInicio, registroFin
    );

    const faltantes = [
        !registroInicio ? desde : null,
        !registroFin ? hasta : null,
    ].filter(Boolean);

    return { filas, procesoGeneral, faltantes };
};

// El endpoint de combustibles es por rango. Consultar el mes de la
// fecha del informe hasta ese mismo día; nunca usar un mes fijo.
const obtenerRangoCombustibles = fecha => ({
    desde: `${fecha.slice(0, 7)}-01`,
    hasta: fecha,
});

const numeroNoNegativo = valor => {
    const numero = leerNumero(valor);
    return numero !== null && numero >= 0 ? numero : null;
};

const mapearRegistroCombustibles = registro => {
    const totales = registro?.totales ?? {};
    const detalle = Object.entries(registro?.carbons ?? {});
    const itemsBase = CATEGORIAS_COMBUSTIBLES.map(categoria => {
        const { clave, campoStock, campoConsumo, campoPct } = categoria;
        // El detalle sirve para auditar el consolidado; no se mezcla con
        // las existencias en tolvas ni se recortan saldos negativos.
        const saldosDetalle = detalle
            .filter(([id]) => id.startsWith(`${clave}-`))
            .map(([, fila]) => leerNumero(fila?.final));
        return {
            ...categoria,
            consumoTon: numeroNoNegativo(totales[campoConsumo]),
            stockPatio: leerNumero(totales[campoStock]),
            stockDetalle: sumarCompletos(saldosDetalle),
            porcentajeInformado: numeroNoNegativo(totales[campoPct]),
        };
    });
    const consumoTotal = sumarCompletos(itemsBase.map(item => item.consumoTon));

    // La mezcla reportada debe corresponder al consumo másico de los
    // tres materiales. Si los porcentajes no están o son inconsistentes,
    // reconstruirlos únicamente cuando estén los tres consumos.
    const calculados = itemsBase.map(item => consumoTotal === 0
        ? 0
        : Number.isFinite(consumoTotal) && consumoTotal > 0
            ? item.consumoTon * 100 / consumoTotal
            : null);
    const reportadosValidos = calculados.every((pct, i) =>
        Number.isFinite(pct) &&
        Number.isFinite(itemsBase[i].porcentajeInformado) &&
        itemsBase[i].porcentajeInformado <= 100 &&
        (pct === 0 ? itemsBase[i].porcentajeInformado === 0 : itemsBase[i].porcentajeInformado > 0) &&
        Math.abs(itemsBase[i].porcentajeInformado - pct) <= 0.01
    );
    const items = itemsBase.map((item, i) => ({
        ...item,
        porcentaje: reportadosValidos ? item.porcentajeInformado : calculados[i],
    }));
    const diferenciasStock = items.filter(item =>
        Number.isFinite(item.stockPatio) && Number.isFinite(item.stockDetalle) &&
        Math.abs(item.stockDetalle - item.stockPatio) > 0.00101
    );

    return {
        fecha: registro?.fecha ?? null,
        items,
        consumoTotal,
        diferenciasStock,
        mezclaCalculada: consumoTotal !== null && !reportadosValidos,
    };
};

const extraerResumenCombustibles = (respuesta, fechaConsulta) => {
    if (!respuesta?.ok || !Array.isArray(respuesta.registros)) {
        throw new Error("La respuesta de Consumos de Combustibles no es válida.");
    }
    // Seleccionar únicamente el registro activo del día del informe.
    // Si existen varias revisiones, conservar la más reciente.
    const registro = respuesta.registros
        .filter(r => r?.fecha === fechaConsulta && r.activo === true)
        .sort((a, b) => timestampMedidor(b) - timestampMedidor(a) ||
            String(b._id ?? "").localeCompare(String(a._id ?? "")))[0];
    return registro ? mapearRegistroCombustibles(registro) : null;
};

const extraerTotalesU400 = (respuesta, fechaConsulta) => {
    if (!respuesta?.ok || !Array.isArray(respuesta.data)) {
        throw new Error("La respuesta de Seguimiento U400 no es válida.");
    }
    const registroMes = respuesta.data.find(registro =>
        registro.mes === fechaConsulta.slice(0, 7) && registro.exists === true
    );
    const dias = registroMes?.data?.dias;
    const registroDia = Array.isArray(dias)
        ? dias.find(dia => dia.fecha === fechaConsulta)
        : null;
    if (!registroDia?.totals || typeof registroDia.totals !== "object" ||
        Array.isArray(registroDia.totals)) {
        throw new Error(`No hay información U400 para ${fechaConsulta}.`);
    }
    return registroDia.totals;
};

// Consulta la meta una sola vez por día: primero jornada de 8 horas;
// si no hay una meta registrada, intenta la jornada de 12 horas.
const consultarMetaProduccion = async ({ apiUrl, fecha, signal }) => {
    for (const { turno, horario } of TURNOS_META_PRODUCCION) {
        if (signal.aborted) return null;

        let response;
        try {
            response = await axios.get(apiUrl, {
                params: { fecha, turno },
                withCredentials: true,
                signal,
            });
        } catch (error) {
            if (signal.aborted) return null;
            if (error?.response?.status === 404) continue;
            // No confundir errores de autenticación/conexión con falta de datos.
            throw error;
        }

        if (signal.aborted) return null;
        if (response.status === 204) continue;
        if (!Array.isArray(response.data)) {
            throw new Error("La respuesta de Bitácora no es válida.");
        }

        const registro = response.data.find(item =>
            item?.fecha === fecha &&
            item?.turno === turno &&
            Number.isFinite(item.metaProduccionDia) &&
            item.metaProduccionDia >= 0
        );

        if (registro) {
            return { programa: registro.metaProduccionDia, turno, horario };
        }
    }

    return null;
};

const mapearU400 = (totales) => ({
    extraneutro: leerNumero(totales?.prodTotal),
    industrial: leerNumero(totales?.produccionIndustrial),
    anhidroREN: leerNumero(totales?.renConsumo),
    traslado801: leerNumero(totales?.ab801Total),
    horasOperacion: leerNumero(totales?.horasProduccion),
    horasProgramadas: leerNumero(totales?.horasProgramadas),
    horasFDE: leerNumero(totales?.horasFDE),
    volumenFDE: leerNumero(totales?.fdeTotal),
    cumplimientoHorasPct: leerNumero(totales?.cumplimientoHorasPct),
});

// Conserva los decimales reales sin añadir ceros innecesarios.
const nfFlexible = n => nf(n, Number.isInteger(n) ? 0 : 2);

const nf = (n, dec = 0) => Number.isFinite(n)
    ? new Intl.NumberFormat("es-CO", {
        minimumFractionDigits: dec, maximumFractionDigits: dec,
        useGrouping: "always",
    }).format(n)
    : "—";
const dividir = (a, b) => Number.isFinite(a) && Number.isFinite(b) && b > 0 ? a / b : null;
const porcentaje = (a, b) => {
    const r = dividir(a, b);
    return r == null ? null : 100 * r;
};
const fmtPct = (n, d = 1) => n == null ? "—" : `${nf(n, d)} %`;
const fechaTexto = (fecha) => {
    const d = new Date(`${fecha}T12:00:00`);
    if (Number.isNaN(d.getTime())) return "Fecha no disponible";
    const f = new Intl.DateTimeFormat("es-CO", {
        weekday: "long", day: "numeric", month: "long", year: "numeric",
    }).format(d);
    return f.charAt(0).toUpperCase() + f.slice(1);
};

// ───────────────────── SUBCOMPONENTES ─────────────────────
function Panel({ titulo, icono: Icono, className = "", children }) {
    return (
        <Paper component="section" elevation={0} className={`idp-panel ${className}`}
            sx={{
                border: "1.5px solid var(--borde)", borderRadius: "var(--radio)", background: "var(--panel)",
                overflow: "hidden", minWidth: "0", display: "flex", flexDirection: "column", color: "var(--texto)",
                "@container (max-width: 995px)": {
                    "&.idp-panel-mezcla": {
                        gridColumn: "1 / -1",
                    },
                },
            }}>
            <Box component="header" className="idp-panel-head"
                sx={{
                    minHeight: "33px", background: "var(--cabecera)", color: "var(--blanco-cabecera)", display: "flex",
                    alignItems: "center", gap: "8px", padding: "4px 11px",
                    "& svg": {
                        fontSize: "clamp(20px,2.04cqw,31px)", flexShrink: "0",
                    },
                    "& h2": {
                        fontSize: "clamp(14px,1.55cqw,24px)", margin: "0", fontWeight: "650", letterSpacing: "-.35px",
                        lineHeight: "1.1",
                    },
                    "@container (max-width: 1160px)": {
                        padding: "4px 7px", gap: "5px",
                    },
                }}><Icono /><h2>{titulo}</h2></Box>
            <Box className="idp-panel-body"
                sx={{
                    flex: "1", display: "flex", flexDirection: "column", minWidth: "0", gap: "5px", padding: "5px",
                    "@container (max-width: 1160px)": {
                        padding: "4px",
                    },
                }}>{children}</Box>
        </Paper>
    );
}

function Kpi({ titulo, valor, unidad, icono: Icono, tanque, detalle }) {
    return (
        <Paper component="article" elevation={0} className={`idp-kpi ${tanque ? "idp-kpi-proceso" : ""}`}
            sx={{
                display: "flex", alignItems: "center", gap: "8px", minWidth: "0", minHeight: "64px",
                padding: "5px 7px 5px 5px", background: "var(--kpi)", borderRadius: "12px", borderLeft: "2px solid #82d92a",
                borderTop: "1px solid #e2e8f3", borderBottom: "1px solid #d3dbe7", color: "var(--texto)",
                "&.idp-kpi-proceso": {
                    background: "var(--kpi-proceso)", borderColor: "#86cd21",
                },
                "@container (min-width: 1450px)": {
                    minHeight: "77px",
                },
                "@container (max-width: 1160px)": {
                    gap: "5px", paddingRight: "4px",
                },
                "@container (max-width: 995px)": {
                    minHeight: "61px",
                },
            }}>
            <Box className="idp-kpi-icono"
                sx={{
                    width: "clamp(37px,4.2cqw,68px)", height: "clamp(44px,4.3cqw,69px)", borderRadius: "10px",
                    background: "var(--cabecera)", color: "#fff", display: "grid", placeItems: "center", flexShrink: "0",
                    border: "1px solid #5d91ff", boxShadow: "inset 0 1px 3px #73a7ff",
                    "& svg": {
                        fontSize: "clamp(24px,3cqw,48px)",
                    },
                }}><Icono /></Box>
            <Box className="idp-kpi-contenido"
                sx={{
                    flex: "1", minWidth: "0",
                }}>
                <Box className="idp-kpi-etiqueta"
                    sx={{
                        fontSize: "clamp(11.5px,1.19cqw,18px)", fontWeight: "750", lineHeight: "1.04",
                    }}>{titulo}</Box>
                <Box className="idp-kpi-valor"
                    sx={{
                        fontSize: "clamp(17px,1.87cqw,29px)", fontWeight: "900", lineHeight: "1.08", letterSpacing: "-.7px",
                        marginTop: "3px", overflowWrap: "anywhere",
                        "& span": {
                            fontSize: ".72em", fontWeight: "800", letterSpacing: "-.2px", whiteSpace: "nowrap",
                        },
                    }}>{valor} {valor !== "—" && <span>{unidad}</span>}</Box>
                {detalle && <Box className="idp-kpi-detalle-horas"
                    sx={{
                        fontSize: "clamp(10px,.95cqw,14px)", fontWeight: "650",
                        marginTop: "3px", lineHeight: "1.16", color: "var(--secundario)",
                    }}>{detalle}</Box>}
                {tanque && <Box className="idp-kpi-detalle"
                    sx={{
                        fontSize: "clamp(13px,1.38cqw,22px)", fontWeight: "850", marginTop: "2px", lineHeight: "1",
                        textAlign: "center",
                    }}>{tanque}</Box>}
            </Box>
        </Paper>
    );
}

function BandaTotal({ titulo, valor }) {
    return <Box className="idp-banda"
        sx={{
            display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px",
            background: "var(--lima)", color: "var(--verde-texto)", borderRadius: "9px", padding: "4px 10px",
            fontWeight: "850",
        }}><Box component="span" className="idp-banda-etiqueta"
            sx={{
                fontSize: "clamp(13px,1.42cqw,23px)", lineHeight: "1.1",
            }}>{titulo}</Box><Box component="span" className="idp-banda-valor"
                sx={{
                    fontSize: "clamp(17px,1.9cqw,31px)", fontWeight: "900", lineHeight: "1.15", whiteSpace: "nowrap",
                }}>{valor}</Box></Box>;
}

function Tabla({ columnas, filas, footer, className = "" }) {
    return (
        <Box className={`idp-table-wrap ${className}`}
            sx={{
                minWidth: "0", overflowX: "auto", border: "1px solid var(--linea)", borderRadius: "7px", flex: "1",
                display: "flex", flexDirection: "column",
                "&.idp-tabla-agua .idp-table td": {
                    padding: "3px 4px",
                },
                "&.idp-tabla-stock .idp-table td": {
                    padding: "6px 5px",
                },
                "&.idp-inventario .idp-table td": {
                    padding: "4px 7px",
                },
                "@container (max-width: 1160px)": {
                    "&.idp-tabla-stock .idp-table td": {
                        padding: "5px 3px",
                    },
                },
                "@container (max-width: 610px)": {
                    overflowX: "auto",
                    "&.idp-tabla-agua .idp-table": {
                        minWidth: "385px",
                    },
                    "&.idp-tabla-stock .idp-table": {
                        minWidth: "365px",
                    },
                },
            }}>
            <Table className="idp-table"
                sx={{
                    width: "100%", height: "100%", borderCollapse: "collapse", tableLayout: "auto", color: "var(--texto)",
                    fontSize: "clamp(11.5px,.96cqw,16px)", lineHeight: "1.13",
                    "& th": {
                        borderRight: "1px solid var(--linea)", borderBottom: "1px solid var(--linea)", padding: "4px 5px",
                        verticalAlign: "middle", fontSize: "clamp(10.5px,.96cqw,15px)", fontWeight: "650", textAlign: "center",
                    },
                    "& td": {
                        borderRight: "1px solid var(--linea)", borderBottom: "1px solid var(--linea)", padding: "4px 5px",
                        verticalAlign: "middle", fontWeight: "650",
                    },
                    "& th:last-child": {
                        borderRight: "none",
                    },
                    "& td:last-child": {
                        borderRight: "none",
                    },
                    "& tbody tr:last-child td": {
                        borderBottom: "none",
                    },
                    "& thead": {
                        background: "var(--tabla-cabecera)", color: "#fff",
                    },
                    "& tbody tr:nth-child(even)": {
                        background: "var(--alterno)",
                    },
                    "& td:first-child": {
                        fontWeight: "750",
                    },
                    "& .idp-num": {
                        textAlign: "right", whiteSpace: "nowrap", fontWeight: "800",
                    },
                    "& .idp-centro": {
                        textAlign: "center", whiteSpace: "nowrap",
                    },
                    "& tfoot": {
                        background: "var(--verde-fuerte)", color: "#fff", fontWeight: "850", fontSize: "clamp(13px,1.36cqw,21px)",
                    },
                    "& tfoot td": {
                        color: "#fff", padding: "5px", fontWeight: "800", borderBottom: "none",
                    },
                    "@container (min-width: 1450px)": {
                        "& th": {
                            paddingTop: "5px", paddingBottom: "5px",
                        },
                        "& td": {
                            paddingTop: "5px", paddingBottom: "5px",
                        },
                    },
                    "@container (max-width: 1160px)": {
                        "& th": {
                            paddingLeft: "3px", paddingRight: "3px",
                        },
                        "& td": {
                            paddingLeft: "3px", paddingRight: "3px",
                        },
                    },
                }}>
                <thead><tr>{columnas.map((c, i) => <th key={i} scope="col">{c.titulo}</th>)}</tr></thead>
                <tbody>{filas.map((fila, i) => (
                    <tr key={i}>{fila.map((valor, j) => <td key={j} className={columnas[j].clase || ""}>{valor}</td>)}</tr>
                ))}</tbody>
                {footer && <tfoot><tr>{footer.map((valor, j) => <td key={j} className={columnas[j].clase || ""}>{valor}</td>)}</tr></tfoot>}
            </Table>
        </Box>
    );
}
const col = (titulo, clase = "") => ({ titulo, clase });
const num = (titulo) => col(titulo, "idp-num");
const centro = (titulo) => col(titulo, "idp-centro");

function Material({ nombre, tipo }) {
    const catalogo = {
        carbon: LayersOutlined,
        madera: ForestOutlined,
        bagazo: GrassOutlined,
        quimicos: ScienceOutlined,
        agua: WaterDropOutlined,
    };
    const Icono = catalogo[tipo] || catalogo.agua;
    return <Box component="span" className="idp-insumo-nombre"
        sx={{
            display: "flex", alignItems: "center", gap: "4px", lineHeight: "1.12",
            "& svg": {
                fontSize: "clamp(16px,1.65cqw,25px)", flexShrink: "0",
            },
        }}><Icono sx={{ color: ({ carbon: "#667085", madera: "#ac7414", bagazo: "#539d1d", quimicos: "#2679d8", agua: "#1687e9" })[tipo] || "#1687e9" }} /><span>{nombre}</span></Box>;
}

function GraficoProduccion({ programado, producido, meta }) {
    const cumplimiento = porcentaje(producido, programado);
    const evaluable = cumplimiento != null && Number.isFinite(meta);
    const cumple = evaluable && cumplimiento >= meta;
    // Escala del ejemplo: 250.000 L. Crece automáticamente con otros datos.
    const maximo = Math.max(
        250000,
        Math.ceil(Math.max(
            leerNumero(programado) ?? 0,
            leerNumero(producido) ?? 0
        ) * 1.15 / 50000) * 50000
    );
    const ticks = Array.from({ length: 6 }, (_, i) => maximo * (5 - i) / 5);
    const barras = [
        { nombre: "Programado", valor: programado, clase: "azul" },
        { nombre: "Producido", valor: producido, clase: "verde" },
    ];
    return (
        <Box className="idp-grafico-produccion"
            sx={{
                display: "grid", gridTemplateColumns: "minmax(0,1fr) 27%", alignItems: "stretch", gap: "5px", flex: "1",
                minHeight: "144px",
                "@container (min-width: 1450px)": {
                    minHeight: "172px",
                },
            }}>
            <Box className="idp-grafico" role="img" aria-label={`Producción programada: ${nf(programado)} litros, producción real: ${nf(producido)} litros`}
                sx={{
                    display: "grid", gridTemplateColumns: "12px minmax(35px,21%) minmax(0,1fr)", alignItems: "stretch",
                    gap: "3px", padding: "8px 0 0", minWidth: "0",
                }}>
                <Box className="idp-eje-titulo"
                    sx={{
                        writingMode: "vertical-rl", transform: "rotate(180deg)", fontSize: "11px", fontWeight: "800",
                        alignSelf: "center", textAlign: "center",
                    }}>Litros</Box>
                <Box className="idp-eje"
                    sx={{
                        display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: "flex-end",
                        height: "calc(100% - 20px)", fontSize: "clamp(9px,.84cqw,13px)", lineHeight: "1", fontWeight: "650",
                        whiteSpace: "nowrap", color: "var(--texto)",
                    }}>{ticks.map(v => <span key={v}>{nf(v)}</span>)}</Box>
                <Box className="idp-area-barras"
                    sx={{
                        display: "grid", gridTemplateRows: "minmax(0,1fr) 20px", minWidth: "0",
                    }}>
                    <Box className="idp-barras"
                        sx={{
                            position: "relative", display: "flex", justifyContent: "space-around", alignItems: "end",
                            borderLeft: "1px solid var(--linea)", borderBottom: "1px solid var(--linea)", padding: "0 3px",
                            minHeight: "109px",
                        }}>
                        {ticks.slice(0, -1).map((v, i) => <Box key={v} className="idp-linea-grafico"
                            sx={[{
                                position: "absolute", left: "0", right: "0", borderTop: "1px dashed var(--linea)", pointerEvents: "none",
                                zIndex: "0", opacity: ".7",
                            }, { top: `${i * 20}%` }]} />)}
                        {barras.map(b => (
                            <Box key={b.nombre} className={`idp-barra ${b.clase}`}
                                sx={[{
                                    width: "43%", maxWidth: "88px", position: "relative", zIndex: "1", borderRadius: "3px 3px 0 0",
                                    "&.azul": {
                                        background: "linear-gradient(180deg,#1283ff,#0750d2 45%,#081c70)",
                                    },
                                    "&.verde": {
                                        background: "linear-gradient(180deg,#b7fb24,#4cba12 46%,#167a12)",
                                    },
                                }, { height: `${Math.max(0, Math.min(100, (leerNumero(b.valor) ?? 0) / maximo * 100))}%` }]}>
                                <Box component="span" className="idp-barra-valor"
                                    sx={{
                                        position: "absolute", bottom: "100%", left: "50%", transform: "translateX(-50%)", color: "#141400",
                                        background: "#fff4a0", borderRadius: "3px", padding: "2px 3px", fontWeight: "850",
                                        fontSize: "clamp(9px,.92cqw,14px)", marginBottom: "2px", whiteSpace: "nowrap",
                                    }}>{Number.isFinite(b.valor) ? `${nfFlexible(b.valor)} L` : "—"}</Box>
                            </Box>
                        ))}
                    </Box>
                    <Box className="idp-barras-nombres"
                        sx={{
                            display: "flex", justifyContent: "space-around", alignItems: "center", gap: "3px",
                            fontSize: "clamp(9px,.84cqw,13px)", fontWeight: "700", whiteSpace: "nowrap",
                        }}>{barras.map(b => <span key={b.nombre}>{b.nombre}</span>)}</Box>
                </Box>
            </Box>
            <Box className={`idp-cumplimiento ${!evaluable ? "idp-pendiente" : cumple ? "" : "idp-alerta"}`}
                sx={{
                    border: "1px solid var(--linea)", borderRadius: "10px", textAlign: "center", background: "var(--alterno)",
                    minWidth: "0", padding: "6px 3px", display: "flex", flexDirection: "column", alignItems: "center",
                    justifyContent: "center", gap: "4px",
                    "& svg": {
                        fontSize: "clamp(23px,2.4cqw,36px)", color: "#20ae28",
                    },
                    "&.idp-alerta svg": {
                        color: "#d79415",
                    },
                    "&.idp-alerta .idp-cumplimiento-valor": {
                        background: "#9b6210",
                    },
                    "&.idp-pendiente svg": {
                        color: "var(--secundario)",
                    },
                    "&.idp-pendiente .idp-cumplimiento-valor": {
                        background: "#64748b",
                    },
                }}>
                <Box className="idp-cumplimiento-label"
                    sx={{
                        fontSize: "clamp(9.5px,.88cqw,13px)", fontWeight: "850", lineHeight: "1.05",
                    }}>Cumplimiento</Box>
                <TrackChangesOutlined />
                <Box className="idp-cumplimiento-valor"
                    sx={{
                        background: "var(--verde-fuerte)", width: "100%", borderRadius: "9px", color: "#fff",
                        fontSize: "clamp(15px,1.7cqw,28px)", fontWeight: "900", padding: "5px 1px", lineHeight: "1.08",
                        whiteSpace: "nowrap",
                    }}>{fmtPct(cumplimiento, 1)}</Box>
                <Box className="idp-cumplimiento-meta"
                    sx={{
                        fontSize: "clamp(10px,1cqw,15px)", fontWeight: "800", lineHeight: "1.05",
                    }}>Meta diaria<br />{Number.isFinite(meta) ? `≥ ${nf(meta)} %` : "Pendiente"}</Box>
            </Box>
        </Box>
    );
}

function MezclaCombustibles({ resumen }) {
    const { items, consumoTotal } = resumen;
    const totalPct = sumarCompletos(items.map(item => item.porcentaje));
    // Normalizar solo los ángulos de la dona (los datos mostrados son
    // los de la API, o sus equivalentes calculados si fue necesario).
    let acumulado = 0;
    const sectores = Number.isFinite(totalPct) && totalPct > 0
        ? items.filter(item => item.porcentaje > 0).map(item => {
            const inicio = acumulado;
            acumulado += item.porcentaje * 100 / totalPct;
            return `${item.color} ${inicio}% ${acumulado}%`;
        })
        : [];
    const fondoDona = sectores.length
        ? `conic-gradient(${sectores.join(", ")})`
        : "var(--linea)";
    return (
        <Box className="idp-mezcla-body"
            sx={{
                display: "flex", flex: "1", justifyContent: "space-around", alignItems: "center", gap: "7px", minWidth: "0",
                minHeight: "144px",
                "@container (min-width: 1450px)": {
                    minHeight: "172px",
                },
                "@container (max-width: 995px)": {
                    minHeight: "130px", justifyContent: "center", gap: "28px",
                },
            }}>
            <Box className="idp-dona" role="img"
                aria-label={items.map(item => `${item.nombre} ${fmtPct(item.porcentaje, 2)}`).join(", ")}
                sx={[{
                    flex: "0 1 clamp(90px,10.3cqw,166px)", aspectRatio: "1", borderRadius: "50%", padding: "10%",
                    display: "flex", alignItems: "center", justifyContent: "center", minWidth: "0",
                    "@container (max-width: 1160px)": {
                        padding: "7%",
                    },
                    "@container (max-width: 995px)": {
                        flex: "0 0 120px", padding: "16px",
                    },
                }, { background: fondoDona }]}>
                <Box className="idp-dona-centro"
                    sx={{
                        width: "100%", height: "100%", aspectRatio: "1", borderRadius: "50%", background: "var(--panel)",
                        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                        boxShadow: "inset 0 0 6px rgba(36,62,105,.18)",
                    }}>
                    <Box component="span" className="idp-dona-porcentaje"
                        sx={{
                            fontSize: "clamp(15px,1.78cqw,27px)", fontWeight: "900", whiteSpace: "nowrap", letterSpacing: "-.5px",
                            lineHeight: "1.1",
                        }}>{Number.isFinite(consumoTotal) ? nf(consumoTotal, 2) : "—"}</Box>
                    <Box component="span" className="idp-dona-label"
                        sx={{
                            fontSize: "clamp(10.5px,1.1cqw,17px)", fontWeight: "850",
                        }}>t consumidas</Box>
                </Box>
            </Box>
            <Box className="idp-leyenda"
                sx={{
                    display: "flex", flexDirection: "column", gap: "7px", flexShrink: "0",
                }}>
                {items.map(({ nombre, consumoTon, porcentaje: pct, color }) => (
                    <Box className="idp-leyenda-item" key={nombre}
                        sx={{
                            display: "grid", gridTemplateColumns: "14px minmax(0,1fr)", gap: "5px", alignItems: "start",
                        }}>
                        <Box component="span" className="idp-leyenda-color"
                            sx={[{
                                width: "12px", height: "12px", borderRadius: "3px", display: "block", marginTop: "3px",
                            }, { background: color }]} />
                        <div><Box className="idp-leyenda-nombre"
                            sx={{
                                fontSize: "clamp(11px,1.15cqw,18px)", lineHeight: "1", fontWeight: "850",
                            }}>{nombre}</Box><Box className="idp-leyenda-pct"
                                sx={{
                                    fontSize: "clamp(14px,1.34cqw,21px)", fontWeight: "900", lineHeight: "1.2",
                                }}>{fmtPct(pct, 2)}</Box><Box className="idp-leyenda-cantidad"
                                    sx={{
                                        fontSize: "clamp(10px,1.05cqw,17px)", fontWeight: "650", lineHeight: "1.1", whiteSpace: "nowrap",
                                    }}>({nf(consumoTon, 3)} t)</Box></div>
                    </Box>
                ))}
            </Box>
        </Box>
    );
}

function Encabezado({ fecha, oscuro, setOscuro, logoSrc, plantaSrc, mostrarDemo }) {
    const [logoError, setLogoError] = useState(false);
    return (
        <Box component="header" className="idp-header"
            sx={{
                display: "grid", gridTemplateColumns: "17% minmax(0,1fr) 38%", alignItems: "stretch", gap: "0",
                marginBottom: "9px", minHeight: "86px",
                "@container (max-width: 1160px)": {
                    gridTemplateColumns: "16% minmax(0,1fr) 36%", minHeight: "77px",
                },
                "@container (max-width: 995px)": {
                    gridTemplateColumns: "22% minmax(0,1fr)", gap: "4px",
                },
                "@container (max-width: 610px)": {
                    gridTemplateColumns: "1fr",
                },
            }}>
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "4px 10px",
                    minWidth: 0,
                    borderRight: "3px solid var(--navy)",
                    margin: "4px 0 6px",
                    "& img": {
                        width: "100%",
                        height: "68px",
                        objectFit: "contain",
                    },
                    "@container (max-width: 610px)": {
                        border: 0,
                        margin: 0,
                        justifyContent: "flex-start",
                        "& img": {
                            width: "130px",
                            height: "48px",
                        },
                    },
                }}
            >
                <img
                    src="/LogoCompany/logoambiocomsinfondo.png"
                    alt="Ambiocom"
                />
            </Box>
            <Box className="idp-titulo"
                sx={{
                    minWidth: "0", alignSelf: "center", padding: "0 13px", color: "var(--navy)",
                    "& h1": {
                        margin: "0 0 5px", fontWeight: "850", fontSize: "clamp(23px,2.63cqw,45px)", letterSpacing: "-1.25px",
                        lineHeight: "1.03",
                    },
                    "@container (max-width: 1160px)": {
                        padding: "0 8px",
                    },
                    "@container (max-width: 610px)": {
                        padding: "4px",
                    },
                }}>
                <h1>Informe Diario de Producción</h1>
                <Box className="idp-subtitulo"
                    sx={{
                        display: "flex", alignItems: "center", gap: "6px", fontSize: "clamp(12px,1.38cqw,22px)", fontWeight: "800",
                        lineHeight: "1.12",
                        "& svg": {
                            fontSize: "1.3em", flexShrink: "0",
                        },
                    }}>
                </Box>
            </Box>
            <Box className="idp-fecha"
                sx={{
                    position: "relative", overflow: "hidden", isolation: "isolate", borderRadius: "75px 8px 3px 3px",
                    borderLeft: "14px solid #91ec25", color: "#fff",
                    background: "radial-gradient(ellipse at 30% 0%,#0870ff,#0649bd 45%,#04174b 90%)", display: "flex",
                    flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center",
                    padding: "6px 9px 6px 21px", minWidth: "0",
                    "& .idp-foto": {
                        position: "absolute", inset: "0 0 0 auto", height: "100%", width: "32%", objectFit: "cover", opacity: ".7",
                        zIndex: "-1", maskImage: "linear-gradient(to right,transparent,#000 55%)",
                    },
                    "& .idp-fecha-fabrica": {
                        position: "absolute", right: "2px", bottom: "-15px", color: "#a8c6ff", fontSize: "88px", opacity: ".17",
                        zIndex: "-1",
                    },
                    "@container (max-width: 995px)": {
                        gridColumn: "1 / -1", borderRadius: "10px", flexDirection: "row", gap: "10px",
                        justifyContent: "space-between", minHeight: "42px",
                    },
                    "@container (max-width: 610px)": {
                        flexWrap: "wrap", gap: "5px",
                    },
                }}>
                {plantaSrc ? <img className="idp-foto" src={plantaSrc} alt="" /> : <FactoryOutlined className="idp-fecha-fabrica" />}
                <Box className="idp-fecha-superior"
                    sx={{
                        width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4px",
                        "& > svg": {
                            fontSize: "clamp(24px,2.5cqw,39px)",
                        },
                        "@container (max-width: 995px)": {
                            width: "auto",
                        },
                    }}>
                    <Box component="span" className="idp-demo"
                        sx={{
                            color: "#e8f1ff", fontSize: "10px", whiteSpace: "nowrap", fontWeight: "600",
                        }}>{mostrarDemo ? "Otras secciones de prueba" : "Integración parcial"}</Box>
                    <CalendarMonthOutlined />
                    <Box component="button" type="button" role="switch" aria-checked={oscuro} aria-label="Modo oscuro"
                        data-no-export
                        title={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"} className="idp-switch" onClick={() => setOscuro(!oscuro)}
                        sx={{
                            display: "inline-flex", alignItems: "center", gap: "3px", border: "0", color: "#fff", cursor: "pointer",
                            background: "transparent", padding: "2px",
                            "& svg": {
                                fontSize: "16px",
                            },
                            "&[aria-checked=\"true\"] .idp-switch-track::before": {
                                transform: "translateX(13px)",
                            },
                            "&:focus-visible": {
                                outline: "2px solid #fff45a", borderRadius: "3px",
                            },
                        }}>
                        <LightModeOutlined /><Box component="span" className="idp-switch-track"
                            sx={{
                                position: "relative", display: "block", width: "28px", height: "15px", borderRadius: "10px",
                                background: "rgba(255,255,255,.45)",
                                "&::before": {
                                    content: "\"\"", position: "absolute", height: "11px", width: "11px", top: "2px", left: "2px",
                                    background: "#fff", borderRadius: "50%", transition: "transform .2s",
                                },
                            }} /><DarkModeOutlined />
                    </Box>
                </Box>
                <Box className="idp-fecha-texto"
                    sx={{
                        color: "#fff45a", fontSize: "clamp(14px,1.73cqw,25px)", fontWeight: "800", lineHeight: "1.13",
                        marginTop: "4px",
                        "@container (max-width: 995px)": {
                            margin: "0",
                        },
                    }}>{fechaTexto(fecha)}</Box>
            </Box>
        </Box>
    );
}

// ───────────────────── MÓDULO PRINCIPAL ─────────────────────
export default function InformeDiarioProduccion({
    datos: datosExternos = null,
    logoSrc = "/LogoCompany/logoambiocomsinfondo.png",
    plantaSrc = "", // opcional: ruta a una fotografía real de la planta
    mostrarDemo = false,
    totalizadoresApiUrl = TOTALIZADORES_API_URL,
    bitacoraApiUrl = BITACORA_API_URL,
    medidoresAguaApiUrl = MEDIDORES_AGUA_API_URL,
    combustiblesApiUrl = COMBUSTIBLES_API_URL,
    // "consolidado": stock oficial de patio; "detalle": saldos por ítem.
    fuenteStockCombustibles = "consolidado",
}) {
    const [oscuro, setOscuro] = useState(false);
    const informeRef = useRef(null);
    const [{ mesConsulta, fechaConsulta }, setPeriodo] = useState(obtenerFechasInforme);
    const [consultaU400, setConsultaU400] = useState({
        fecha: null, cargando: true, error: "", totals: null,
    });
    const [consultaMeta, setConsultaMeta] = useState({
        fecha: null, cargando: true, error: "", resultado: null,
    });
    const [consultaAgua, setConsultaAgua] = useState({
        fecha: null, cargando: true, error: "", resultado: null,
    });
    const { desde: desdeAgua, hasta: hastaAgua } = obtenerRangoMedidoresAgua(fechaConsulta);
    const [consultaCombustibles, setConsultaCombustibles] = useState({
        fecha: null, cargando: true, error: "", resultado: null,
    });
    const { desde: desdeCombustibles, hasta: hastaCombustibles } =
        obtenerRangoCombustibles(fechaConsulta);

    // Si el informe permanece abierto hasta el día siguiente, actualiza el
    // corte sin que sea necesario recargar manualmente toda la aplicación.
    useEffect(() => {
        const actualizarPeriodo = () => {
            const siguiente = obtenerFechasInforme();
            setPeriodo(anterior =>
                anterior.fechaConsulta === siguiente.fechaConsulta &&
                    anterior.mesConsulta === siguiente.mesConsulta
                    ? anterior : siguiente
            );
        };
        const timer = setInterval(actualizarPeriodo, 60000);
        window.addEventListener("focus", actualizarPeriodo);
        return () => {
            clearInterval(timer);
            window.removeEventListener("focus", actualizarPeriodo);
        };
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        setConsultaU400({ fecha: fechaConsulta, cargando: true, error: "", totals: null });

        const consultarTotalizadores = async () => {
            try {
                const response = await axios.get(
                    `${totalizadoresApiUrl.replace(/\/$/, "")}/${mesConsulta}`,
                    { withCredentials: true, signal: controller.signal }
                );
                const totals = extraerTotalesU400(response.data, fechaConsulta);
                if (controller.signal.aborted) return;

                setConsultaU400({
                    fecha: fechaConsulta, cargando: false, error: "", totals,
                });
            } catch (error) {
                if (controller.signal.aborted) return;
                console.error("Error consultando Seguimiento U400:", error);
                setConsultaU400({
                    fecha: fechaConsulta, cargando: false, totals: null,
                    error: error?.response?.data?.message ||
                        error?.message || "No se pudo consultar Seguimiento U400.",
                });
            }
        };

        consultarTotalizadores();
        return () => controller.abort();
    }, [mesConsulta, fechaConsulta, totalizadoresApiUrl]);

    // Consulta independiente de Bitácora: un fallo no borra la producción U400.
    useEffect(() => {
        const controller = new AbortController();
        setConsultaMeta({ fecha: fechaConsulta, cargando: true, error: "", resultado: null });

        const cargarMetaProduccion = async () => {
            try {
                const resultado = await consultarMetaProduccion({
                    apiUrl: bitacoraApiUrl,
                    fecha: fechaConsulta,
                    signal: controller.signal,
                });
                if (controller.signal.aborted) return;
                setConsultaMeta({ fecha: fechaConsulta, cargando: false, error: "", resultado });
            } catch (error) {
                if (controller.signal.aborted) return;
                console.error("Error consultando la meta diaria de Bitácora:", error);
                setConsultaMeta({
                    fecha: fechaConsulta, cargando: false, resultado: null,
                    error: error?.response?.data?.message ||
                        error?.message || "No se pudo consultar la meta diaria.",
                });
            }
        };

        cargarMetaProduccion();
        return () => controller.abort();
    }, [fechaConsulta, bitacoraApiUrl]);

    // Consulta independiente: solo las dos fechas necesarias para el
    // consumo diario. Los parámetros desde/hasta son dinámicos.
    useEffect(() => {
        const controller = new AbortController();
        setConsultaAgua({ fecha: fechaConsulta, cargando: true, error: "", resultado: null });

        const cargarMedidoresAgua = async () => {
            try {
                const response = await axios.get(medidoresAguaApiUrl, {
                    params: { desde: desdeAgua, hasta: hastaAgua },
                    withCredentials: true,
                    signal: controller.signal,
                });
                const resultado = extraerResumenMedidoresAgua(response.data, desdeAgua, hastaAgua);
                if (controller.signal.aborted) return;
                setConsultaAgua({ fecha: fechaConsulta, cargando: false, error: "", resultado });
            } catch (error) {
                if (controller.signal.aborted) return;
                console.error("Error consultando Medidores de Agua:", error);
                setConsultaAgua({
                    fecha: fechaConsulta, cargando: false, resultado: null,
                    error: error?.response?.data?.message ||
                        error?.message || "No se pudieron consultar los medidores de agua.",
                });
            }
        };

        cargarMedidoresAgua();
        return () => controller.abort();
    }, [fechaConsulta, desdeAgua, hastaAgua, medidoresAguaApiUrl]);

    // Consulta independiente de combustibles, usando el mes de la fecha
    // del informe como rango y filtrando exclusivamente el día objetivo.
    useEffect(() => {
        const controller = new AbortController();
        setConsultaCombustibles({ fecha: fechaConsulta, cargando: true, error: "", resultado: null });

        const cargarCombustibles = async () => {
            try {
                const response = await axios.get(combustiblesApiUrl, {
                    params: { desde: desdeCombustibles, hasta: hastaCombustibles },
                    withCredentials: true,
                    signal: controller.signal,
                });
                const resultado = extraerResumenCombustibles(response.data, fechaConsulta);
                if (controller.signal.aborted) return;
                setConsultaCombustibles({ fecha: fechaConsulta, cargando: false, error: "", resultado });
            } catch (error) {
                if (controller.signal.aborted) return;
                console.error("Error consultando Consumos de Combustibles:", error);
                setConsultaCombustibles({
                    fecha: fechaConsulta, cargando: false, resultado: null,
                    error: error?.response?.data?.message ||
                        error?.message || "No se pudieron consultar los combustibles.",
                });
            }
        };

        cargarCombustibles();
        return () => controller.abort();
    }, [fechaConsulta, desdeCombustibles, hastaCombustibles, combustiblesApiUrl]);

    // Evita mostrar el resultado del día anterior mientras cambia la consulta.
    const consultaActual = consultaU400.fecha === fechaConsulta;
    const cargandoU400 = !consultaActual || consultaU400.cargando;
    const errorU400 = consultaActual ? consultaU400.error : "";
    const totalesU400 = consultaActual ? consultaU400.totals : null;
    const u400 = mapearU400(totalesU400);

    const metaActual = consultaMeta.fecha === fechaConsulta;
    const cargandoMeta = !metaActual || consultaMeta.cargando;
    const errorMeta = metaActual ? consultaMeta.error : "";
    const resultadoMeta = metaActual ? consultaMeta.resultado : null;
    const programaBitacora = leerNumero(resultadoMeta?.programa);

    const aguaActual = consultaAgua.fecha === fechaConsulta;
    const cargandoAgua = !aguaActual || consultaAgua.cargando;
    const errorAgua = aguaActual ? consultaAgua.error : "";
    const resultadoAgua = aguaActual ? consultaAgua.resultado : null;

    const combustiblesActual = consultaCombustibles.fecha === fechaConsulta;
    const cargandoCombustibles = !combustiblesActual || consultaCombustibles.cargando;
    const errorCombustibles = combustiblesActual ? consultaCombustibles.error : "";
    const resultadoCombustibles = combustiblesActual ? consultaCombustibles.resultado : null;
    const resumenCombustibles = resultadoCombustibles ?? mapearRegistroCombustibles(null);
    const porCombustible = Object.fromEntries(resumenCombustibles.items.map(item => [item.clave, item]));
    const usarStockDetalle = fuenteStockCombustibles === "detalle";

    // Las futuras fuentes pueden llegar mediante datos={...}, siempre
    // identificadas con la misma fecha del informe. No se mezclan fechas.
    const adicionales = datosExternos?.fecha === fechaConsulta ? datosExternos : {};
    const base = mostrarDemo ? DATOS_BASE : DATOS_PENDIENTES;

    const datos = {
        ...base,
        ...adicionales,
        fecha: fechaConsulta,
        // Programado = metaProduccionDia del primer turno de la fecha consultada.
        // No se suma metaProduccionTurno ni se usan cifras de otro día.
        programa: programaBitacora,
        // Si no existe otro umbral configurado, el cumplimiento de la meta es 100 %.
        metaCumplimiento: leerNumero(adicionales.metaCumplimiento) ??
            (programaBitacora > 0 ? 100 : null),
        // La clave técnica U400 es independiente del nombre visible de la tarjeta.
        produccion: DATOS_BASE.produccion.map(producto => {
            const adicional = adicionales.produccion?.find(p => p.nombre === producto.nombre);
            return {
                ...producto,
                ...adicional,
                claveU400: producto.claveU400,
                litros: u400[producto.claveU400],
                grado: ["anhidroREN", "traslado801"].includes(producto.claveU400)
                    ? producto.grado
                    : (adicional?.grado ?? producto.grado),
            };
        }),
        horasOperacion: u400.horasOperacion,
        // Estos datos vienen exclusivamente de la API de medidores.
        agua: resultadoAgua?.filas ?? construirFilasAgua(null, null),
        aguaProcesoL: resultadoAgua?.procesoGeneral?.consumoL ?? null,
        insumos: {
            ...base.insumos,
            ...adicionales.insumos,
            carbonTon: porCombustible.carbon.consumoTon,
            maderaTon: porCombustible.madera.consumoTon,
            bagazoTon: porCombustible.bagazo.consumoTon,
        },
        disponibilidad: resumenCombustibles.items.map(item => {
            const adicional = adicionales.disponibilidad?.find(r => r.material === item.nombre);
            return {
                material: item.nombre,
                calidad: adicional?.calidad ?? "—",
                detalle: adicional?.detalle ?? "",
                toneladas: usarStockDetalle ? item.stockDetalle : item.stockPatio,
            };
        }),
        // Las paladas son estimaciones solo si existe una capacidad configurada
        // para el día. No utilizar la capacidad ficticia de DATOS_BASE.
        capacidadPaladaTon: numeroNoNegativo(adicionales.capacidadPaladaTon),
        alcoholEnProceso: { ...base.alcoholEnProceso, ...adicionales.alcoholEnProceso },
    };

    // REN es consumo de alimentación, no producción terminada adicional.
    // El subtotal U400 incluye solo extraneutro + industrial reportados.
    // El traslado 801 A/B es un movimiento interno y no se suma a producción.
    // Si falta alguno de los valores, el subtotal queda sin información.
    const totalProducido = sumarCompletos([u400.extraneutro, u400.industrial]);
    const totalInventario = sumarCompletos(datos.inventario.map(r => r.litros));
    const totalStockPatio = sumarCompletos(datos.disponibilidad.map(r => r.toneladas));
    const { carbonTon, maderaTon, bagazoTon, quimicosKg, aguaIndustrialL } = datos.insumos;
    const aguaProceso = datos.aguaProcesoL;
    // Los asociados de agua se calculan solo sobre Extraneutro.
    // Nunca sobre el consumo REN, el Industrial ni los traslados.
    const produccionExtraneutro = u400.extraneutro;
    const asociadoAguaProceso = dividir(aguaProceso, produccionExtraneutro);
    const cumplimiento = porcentaje(totalProducido, datos.programa);
    const carbonPct = porCombustible.carbon.porcentaje;
    const maderaPct = porCombustible.madera.porcentaje;
    const bagazoPct = porCombustible.bagazo.porcentaje;
    // No calcular asociados con insumos o aguas de ejemplo.
    const produccionParaAsociados = mostrarDemo ? null : totalProducido;

    const insumos = [
        ["Carbón", "carbon", carbonTon, "t", Number.isFinite(carbonTon) ? carbonTon * 1000 : null, "kg", 3],
        ["Madera", "madera", maderaTon, "t", Number.isFinite(maderaTon) ? maderaTon * 1000 : null, "kg", 3],
        ["Bagazo", "bagazo", bagazoTon, "t", Number.isFinite(bagazoTon) ? bagazoTon * 1000 : null, "kg", 3],
        ["Químicos (Total)", "quimicos", quimicosKg, "kg", quimicosKg, "kg", 1],
        ["Agua Industrial", "agua", aguaIndustrialL, "L", aguaIndustrialL, "L", 0],
    ];

    const detalleHoras = [
        Number.isFinite(u400.horasProgramadas) ? `Plan: ${nfFlexible(u400.horasProgramadas)} h` : null,
        Number.isFinite(u400.cumplimientoHorasPct) ? fmtPct(u400.cumplimientoHorasPct * 100, 1) : null,
    ].filter(Boolean).join(" · ");

    const kpis = [
        { titulo: "Producción Reportada U400", valor: nfFlexible(totalProducido), unidad: "L", icono: FactoryOutlined },
        { titulo: "Inventario Total Alcoholes", valor: nf(totalInventario), unidad: "L", icono: StorageOutlined },
        { titulo: "Grado Promedio Extraneutro", valor: nf(datos.gradoExtraneutro, 2), unidad: "% v/v", icono: ScienceOutlined },
        { titulo: "Carbón Consumido", valor: nf(carbonTon, 3), unidad: "t", icono: LayersOutlined },
        { titulo: "Madera Consumida", valor: nf(maderaTon, 3), unidad: "t", icono: ForestOutlined },
        { titulo: "Bagazo Consumido", valor: nf(bagazoTon, 3), unidad: "t", icono: GrassOutlined },
        { titulo: "Agua de Proceso Consumida", valor: nf(aguaProceso), unidad: "L", icono: WaterDropOutlined },
        { titulo: "Horas de Operación", valor: nfFlexible(datos.horasOperacion), unidad: "h", detalle: detalleHoras, icono: ScheduleOutlined },
        { titulo: "Alcohol en Proceso", valor: nf(datos.alcoholEnProceso.litros), unidad: "L", tanque: datos.alcoholEnProceso.tanque, icono: SettingsOutlined },
    ];

    const novedades = (datos.novedades || []).filter(n => typeof n === "string").map(n => {
        let texto = n;
        if (texto.includes("{cumplimiento}") && (cumplimiento == null || cumplimiento < 100)) {
            texto = "Cumplimiento de producción respecto al programa: {cumplimiento}.";
        }
        return texto.replaceAll("{cumplimiento}", fmtPct(cumplimiento, 0))
            .replaceAll("{carbon}", fmtPct(carbonPct))
            .replaceAll("{madera}", fmtPct(maderaPct))
            .replaceAll("{bagazo}", fmtPct(bagazoPct));
    });

    return (
        <Box component="main" ref={informeRef} className={`idp-dashboard ${oscuro ? "idp-dark" : ""}`}
            sx={{
                "--fondo": "#fff", "--panel": "#fff", "--texto": "#10131b", "--secundario": "#41516a", "--navy": "#081c60",
                "--borde": "#243b83", "--linea": "#b4bed0", "--alterno": "#f4f6f9",
                "--cabecera": "linear-gradient(180deg,#0865f5 0%,#064cc3 29%,#073080 62%,#071647 100%)",
                "--tabla-cabecera": "linear-gradient(180deg,#1169ef 0%,#073b9c 48%,#071a54 100%)",
                "--kpi": "linear-gradient(140deg,#fff 0%,#f0f2f6 38%,#dce1e9 100%)",
                "--kpi-proceso": "linear-gradient(135deg,#f4ffdb,#d7f99e 60%,#a5e73f)",
                "--lima": "linear-gradient(180deg,#efffc8 0%,#c5f96b 45%,#99e51b 100%)",
                "--lima-suave": "linear-gradient(180deg,#efffd8,#d0f597)",
                "--verde-fuerte": "linear-gradient(180deg,#67d518,#248d12 47%,#0c5a1b)", "--verde-texto": "#203e04",
                "--azul-suave": "#d9edff", "--blanco-cabecera": "#fff", "--radio": "11px", width: "100%", minWidth: "0",
                boxSizing: "border-box", containerType: "inline-size", fontFamily: "\"Segoe UI\", Roboto, Arial, sans-serif",
                fontVariantNumeric: "tabular-nums", color: "var(--texto)", background: "var(--fondo)", padding: "6px",
                marginTop: "56px",
                "& *": {
                    boxSizing: "border-box",
                },
                "&.idp-dark": {
                    "--fondo": "#101725", "--panel": "#1d293a", "--texto": "#f1f5fc", "--secundario": "#bac6dc",
                    "--navy": "#d8e5ff", "--borde": "#668ac9", "--linea": "#46566c", "--alterno": "#233247",
                    "--cabecera": "linear-gradient(180deg,#225ab3,#153d7d 54%,#0e234d)",
                    "--tabla-cabecera": "linear-gradient(180deg,#244f91,#102c60)",
                    "--kpi": "linear-gradient(135deg,#253448,#1b2536)",
                    "--kpi-proceso": "linear-gradient(135deg,#324b29,#243b26)",
                    "--lima": "linear-gradient(180deg,#2e562e,#284828)",
                    "--lima-suave": "linear-gradient(180deg,#364e30,#29422a)",
                    "--verde-fuerte": "linear-gradient(180deg,#2e743b,#245232)", "--verde-texto": "#c9f6ac",
                    "--azul-suave": "#263d59",
                },
            }}>
            <ExportarInformeProduccionPNG
                informeRef={informeRef}
                fecha={datos.fecha}
                disabled={cargandoU400 || cargandoMeta || cargandoAgua || cargandoCombustibles}
                oscuro={oscuro}
                anchoBase={2400}
                anchoMaximo={3600}
                relacionObjetivo={16 / 9}
            />
            <Encabezado {...{ fecha: datos.fecha, oscuro, setOscuro, logoSrc, plantaSrc, mostrarDemo }} />

            <Box
                className="idp-layout"
                sx={{
                    display: "grid",
                    gridTemplateColumns: "clamp(175px, 12%, 225px) minmax(0, 1fr)",
                    gap: "9px",
                    alignItems: "stretch",
                    "@container (max-width: 1160px)": {
                        gridTemplateColumns: "clamp(160px, 14%, 195px) minmax(0, 1fr)",
                        gap: "6px",
                    },
                    "@container (max-width: 995px)": {
                        gridTemplateColumns: "1fr",
                    },
                }}
            >
                {/* Indicadores laterales, incluido el consumo de bagazo */}
                <Box component="aside" className="idp-kpis" aria-label="Indicadores principales"
                    sx={{
                        display: "grid", gridTemplateRows: `repeat(${kpis.length},minmax(0,1fr))`, gap: "7px", minWidth: "0",
                        "@container (max-width: 995px)": {
                            gridTemplateColumns: "repeat(3,minmax(0,1fr))", gridTemplateRows: "auto",
                        },
                        "@container (max-width: 610px)": {
                            gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                        },
                    }}>
                    {kpis.map(k => <Kpi key={k.titulo} {...k} />)}
                </Box>

                <Box className="idp-principal"
                    sx={{
                        display: "grid", gap: "8px", gridTemplateRows: "auto auto auto auto", minWidth: "0",
                        "@container (max-width: 1160px)": {
                            gap: "6px",
                        },
                    }}>

                    {/* Primera fila: producción e inventarios */}
                    <Box className="idp-fila idp-fila-1"
                        sx={{
                            display: "grid", gap: "8px", minWidth: "0", gridTemplateColumns: "minmax(0,1.08fr) minmax(0,1fr)",
                            "@container (max-width: 1160px)": {
                                gap: "6px",
                            },
                            "@container (max-width: 610px)": {
                                gridTemplateColumns: "1fr",
                            },
                        }}>
                        <Panel titulo="Producción de Alcohol (Día)" icono={FactoryOutlined}>
                            <Box className="idp-productos"
                                sx={{
                                    display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: "5px", flex: "1",
                                    "@container (max-width: 610px)": {
                                        gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                                    },
                                }}>
                                {datos.produccion.map(p => <Box key={p.nombre} className={`idp-producto ${p.tono}`}
                                    sx={{
                                        minWidth: "0", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center",
                                        padding: "6px 3px", borderRadius: "10px", textAlign: "center", minHeight: "78px", color: "#101419",
                                        lineHeight: "1.1",
                                        "&.blue": {
                                            background: "linear-gradient(145deg,#e0f7ff,#a5def9 55%,#71bdea)",
                                        },
                                        "&.green": {
                                            background: "linear-gradient(145deg,#f3ffcb,#d3fb91 55%,#a8e452)",
                                        },
                                        "&.slate": {
                                            background: "linear-gradient(145deg,#fcfcfc,#e0e3e7 60%,#c6ccd3)",
                                        },
                                        "&.amber": {
                                            background: "linear-gradient(145deg,#fffbe1,#fff0ad 65%,#ffe382)",
                                        },
                                        ".idp-dark &": {
                                            color: "#f2f6fc",
                                        },
                                        ".idp-dark &.blue": {
                                            background: "linear-gradient(135deg,#284c7c,#20364f)",
                                        },
                                        ".idp-dark &.green": {
                                            background: "linear-gradient(135deg,#3b6235,#29442c)",
                                        },
                                        ".idp-dark &.slate": {
                                            background: "linear-gradient(135deg,#475365,#303b4a)",
                                        },
                                        ".idp-dark &.amber": {
                                            background: "linear-gradient(135deg,#64512e,#493b21)",
                                        },
                                        "@container (min-width: 1450px)": {
                                            minHeight: "92px",
                                        },
                                    }}>
                                    <Box className="idp-producto-nombre"
                                        sx={{
                                            fontSize: "clamp(12px,1.26cqw,20px)", fontWeight: "850",
                                        }}>{p.nombre}</Box>
                                    <Box className="idp-producto-grado"
                                        sx={{
                                            fontSize: "clamp(10.5px,1.12cqw,17px)", fontWeight: "750", marginTop: "3px",
                                        }}>{p.grado}</Box>
                                    <Box className="idp-producto-valor"
                                        sx={{
                                            fontSize: "clamp(17px,2.02cqw,32px)", letterSpacing: "-.8px", fontWeight: "900", marginTop: "8px",
                                            whiteSpace: "nowrap",
                                            "& small": {
                                                fontSize: ".67em", fontWeight: "850",
                                            },
                                        }}>{nfFlexible(p.litros)} {Number.isFinite(p.litros) && <small>L</small>}</Box>
                                </Box>)}
                            </Box>
                            <BandaTotal titulo="Producción Reportada U400" valor={Number.isFinite(totalProducido) ? `${nfFlexible(totalProducido)} L` : "—"} />
                            <Box role="status" aria-live="polite"
                                sx={{
                                    fontSize: "clamp(10px,.83cqw,13px)", textAlign: "center",
                                    fontWeight: 650, lineHeight: 1.2,
                                    color: errorU400 ? (oscuro ? "#ffb67a" : "#b45309") : "var(--secundario)",
                                    padding: "2px 4px", overflowWrap: "anywhere",
                                }}>
                                {cargandoU400
                                    ? "Consultando Seguimiento U400…"
                                    : errorU400
                                        ? errorU400
                                        : `Fuente: Seguimiento U400 · ${fechaConsulta}`}
                                {!cargandoU400 && !errorU400 && Number.isFinite(u400.horasFDE) &&
                                    ` · FDE: ${nfFlexible(u400.horasFDE)} h`}
                                {!cargandoU400 && !errorU400 && Number.isFinite(u400.volumenFDE) &&
                                    ` / ${nfFlexible(u400.volumenFDE)} L`}
                            </Box>
                        </Panel>
                        <Panel titulo="Inventario de Alcoholes (Fin de Día)" icono={StorageOutlined}>
                            <Tabla className="idp-inventario"
                                columnas={[col("Producto"), num("Inventario (L)"), num("Participación")]}
                                filas={datos.inventario.map(r => [r.nombre, `${nf(r.litros)} L`, fmtPct(porcentaje(r.litros, totalInventario), 2)])}
                                footer={["Total Inventario", `${nf(totalInventario)} L`, totalInventario > 0 ? "100 %" : "—"]} />
                        </Panel>
                    </Box>

                    {/* Segunda fila: cumplimiento, insumos y mezcla */}
                    <Box className="idp-fila idp-fila-2"
                        sx={{
                            display: "grid", gap: "8px", minWidth: "0",
                            gridTemplateColumns: "minmax(0,1.16fr) minmax(0,1.56fr) minmax(0,1fr)",
                            "@container (max-width: 1160px)": {
                                gap: "6px",
                            },
                            "@container (max-width: 995px)": {
                                gridTemplateColumns: "minmax(0,1.05fr) minmax(0,1.5fr)",
                            },
                            "@container (max-width: 610px)": {
                                gridTemplateColumns: "1fr",
                            },
                        }}>
                        <Panel titulo="Producción vs. Programa" icono={BarChartOutlined}>
                            <GraficoProduccion programado={datos.programa} producido={totalProducido} meta={datos.metaCumplimiento} />
                            <Box role="status" aria-live="polite"
                                sx={{
                                    fontSize: "clamp(10px,.83cqw,13px)", textAlign: "center",
                                    fontWeight: 650, lineHeight: 1.2, overflowWrap: "anywhere",
                                    color: errorMeta ? (oscuro ? "#ffb67a" : "#b45309") : "var(--secundario)",
                                }}>
                                {cargandoMeta
                                    ? "Consultando meta de Bitácora…"
                                    : errorMeta
                                        ? errorMeta
                                        : resultadoMeta
                                            ? `Meta: Bitácora · ${resultadoMeta.horario}`
                                            : "Sin meta de producción registrada en Bitácora."}
                            </Box>
                        </Panel>
                        <Panel titulo="Consumo de Insumos y Asociados" icono={SettingsOutlined}>
                            <Tabla columnas={[col("Insumo"), num("Consumo"), centro("Unidad"), centro("Asociado por Litro Producido")]}
                                filas={insumos.map(([nombre, tipo, consumo, unidad, equivalente, unidadRatio, dec]) => {
                                    const ratio = dividir(equivalente, produccionParaAsociados);
                                    return [
                                        <Material nombre={nombre} tipo={tipo} />,
                                        nf(consumo, dec),
                                        unidad,
                                        <Box className="idp-assoc"
                                            sx={{
                                                minWidth: "0", display: "flex", flexDirection: "column", alignItems: "center", gap: "2px",
                                                background: "var(--lima-suave)", color: "var(--verde-texto)", borderRadius: "6px", padding: "3px 2px",
                                                whiteSpace: "nowrap", fontWeight: "850", fontSize: "clamp(10.5px,.99cqw,16px)",
                                                "& small": {
                                                    fontSize: ".78em", fontWeight: "600",
                                                },
                                            }}>
                                            <span>{ratio == null ? "—" : `${nf(ratio, 4)} ${unidadRatio}/L`}</span>
                                            {ratio != null && <small>{nf(ratio * 1000, 1)} {unidadRatio}/1.000 L</small>}
                                        </Box>,
                                    ];
                                })} />
                        </Panel>
                        <Panel titulo="Mezcla de Combustibles" icono={LocalFireDepartmentOutlined} className="idp-panel-mezcla">
                            <MezclaCombustibles resumen={resumenCombustibles} />
                            <Box role="status" aria-live="polite"
                                sx={{
                                    fontSize: "10px", lineHeight: "1.15", textAlign: "center",
                                    color: errorCombustibles ? (oscuro ? "#ffb67a" : "#b45309") : "var(--secundario)",
                                    overflowWrap: "anywhere",
                                }}>
                                {cargandoCombustibles
                                    ? "Consultando combustibles…"
                                    : errorCombustibles
                                        ? errorCombustibles
                                        : resultadoCombustibles
                                            ? `Consumos de combustibles · ${fechaConsulta}${resumenCombustibles.mezclaCalculada ? " · Mezcla calculada por consumo" : ""}`
                                            : "Sin registro activo para el día."}
                            </Box>
                        </Panel>
                    </Box>

                    {/* Tercera fila: seis contadores de agua y existencias en patio */}
                    <Box className="idp-fila idp-fila-3"
                        sx={{
                            display: "grid", gap: "8px", minWidth: "0", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.17fr)",
                            "@container (max-width: 1160px)": {
                                gap: "6px",
                            },
                            "@container (max-width: 995px)": {
                                gridTemplateColumns: "1fr",
                            },
                        }}>
                        <Panel titulo="Contadores de Agua" icono={WaterDropOutlined}>
                            <Tabla className="idp-tabla-agua"
                                columnas={[col("Tipo de Agua"), num("Lectura Inicio (L)"), num("Lectura Fin (L)"), num("Consumo (L)"), num("L agua / L OH")]}
                                filas={datos.agua.map(r => {
                                    const consumo = r.consumoL;
                                    const ratio = dividir(consumo, produccionExtraneutro);
                                    return [
                                        <Material nombre={r.nombre} tipo="agua" />,
                                        nfFlexible(r.inicio), nfFlexible(r.fin),
                                        r.requiereRevision ? "Revisar" : nfFlexible(consumo),
                                        ratio == null ? "—" : nf(ratio, 4),
                                    ];
                                })} />
                            <BandaTotal titulo="Total Consumo Agua de Proceso"
                                valor={resultadoAgua?.procesoGeneral?.requiereRevision
                                    ? "Revisar"
                                    : Number.isFinite(aguaProceso) ? `${nfFlexible(aguaProceso)} L` : "—"} />
                            <Box className="idp-nota-agua" role="status" aria-live="polite"
                                sx={{
                                    fontSize: "10px", lineHeight: "1.2", padding: "0 3px",
                                    color: errorAgua ? (oscuro ? "#ffb67a" : "#b45309") : "var(--secundario)",
                                }}>
                                {cargandoAgua
                                    ? "Consultando medidores de agua…"
                                    : errorAgua
                                        ? errorAgua
                                        : resultadoAgua?.faltantes?.length
                                            ? `Faltan lecturas a las 08:00: ${resultadoAgua.faltantes.join(", ")}.`
                                            : `Corte: ${desdeAgua} 08:00 a ${hastaAgua} 08:00 · Total: medidor Proceso general.`}
                                {!cargandoAgua && !errorAgua && !resultadoAgua?.faltantes?.length &&
                                    ` · Base: ${nfFlexible(produccionExtraneutro)} L extraneutro.`}
                                {!cargandoAgua && !errorAgua && Number.isFinite(asociadoAguaProceso) &&
                                    ` · Proceso: ${nf(asociadoAguaProceso, 4)} L agua/L OH.`}
                            </Box>
                        </Panel>
                        <Panel titulo="Disponibilidad de Carbón, Madera y Bagazo" icono={ShoppingCartOutlined}>
                            <Tabla className="idp-tabla-stock"
                                columnas={[col("Material"), col("Tipo / Calidad"), centro("Disponibilidad en Patio"), centro("Paladas Estimadas*")]}
                                footer={["Total patio", "", Number.isFinite(totalStockPatio) ? `${nf(totalStockPatio, 3)} t` : "—", ""]}
                                filas={datos.disponibilidad.map(r => {
                                    const paladas = r.toneladas >= 0
                                        ? dividir(r.toneladas, datos.capacidadPaladaTon)
                                        : null;
                                    const tipo = r.material === "Carbón" ? "carbon" : r.material === "Madera" ? "madera" : "bagazo";
                                    return [
                                        <Box component="span" className="idp-material-nombre"
                                            sx={{
                                                display: "flex", alignItems: "center", gap: "4px", lineHeight: "1.12",
                                                "&& svg": {
                                                    fontSize: "clamp(22px,2.25cqw,35px)", flexShrink: "0",
                                                },
                                            }}><Material nombre={r.material} tipo={tipo} /></Box>,
                                        <Box className="idp-stock-tipo"
                                            sx={{
                                                fontSize: "clamp(11px,1.03cqw,16px)", lineHeight: "1.05", fontWeight: "650",
                                                "& small": {
                                                    fontSize: ".88em", fontWeight: "500",
                                                },
                                            }}>{r.calidad}<br /><small>{r.detalle}</small></Box>,
                                        <Box className="idp-stock-peso"
                                            sx={{
                                                background: "var(--lima-suave)", color: "var(--verde-texto)", borderRadius: "7px", textAlign: "center",
                                                padding: "5px 4px", fontSize: "clamp(14px,1.53cqw,24px)", fontWeight: "900", whiteSpace: "nowrap",
                                            }}>{Number.isFinite(r.toneladas) ? `${nf(r.toneladas, 3)} t` : "—"}</Box>,
                                        <Box className="idp-paladas"
                                            sx={{
                                                display: "flex", alignItems: "center", justifyContent: "center", gap: "3px",
                                                fontSize: "clamp(11.5px,1.13cqw,18px)", whiteSpace: "nowrap", fontWeight: "850",
                                                "& svg": {
                                                    color: "#b47810", fontSize: "clamp(19px,2.2cqw,32px)",
                                                },
                                            }}><AgricultureOutlined />{paladas == null ? "—" : `≈ ${nf(Math.round(paladas))} paladas`}</Box>,
                                    ];
                                })} />
                            {resultadoCombustibles && <Box className="idp-nota-stock"
                                sx={{ fontSize: "10px", color: "var(--secundario)", lineHeight: "1.15" }}>
                                {usarStockDetalle
                                    ? "Patio: suma de saldos finales por ítem (sin tolvas)."
                                    : "Patio: consolidado reportado (sin tolvas)."}
                            </Box>}
                            {resumenCombustibles.diferenciasStock.length > 0 &&
                                <Box role="status" aria-live="polite"
                                    sx={{
                                        fontSize: "10px", fontWeight: 650, lineHeight: "1.2",
                                        color: oscuro ? "#ffb67a" : "#b45309",
                                    }}>
                                    {resumenCombustibles.diferenciasStock.map(item =>
                                        `Revisar ${item.nombre}: consolidado ${nf(item.stockPatio, 3)} t vs. detalle ${nf(item.stockDetalle, 3)} t.`
                                    ).join(" ")}
                                </Box>}
                            <Box className="idp-nota"
                                sx={{
                                    padding: "4px 6px", fontSize: "clamp(10px,.8cqw,12.5px)", background: "var(--azul-suave)",
                                    borderRadius: "6px", color: "var(--texto)", lineHeight: "1.15", textAlign: "center",
                                }}>{Number.isFinite(datos.capacidadPaladaTon) && datos.capacidadPaladaTon > 0
                                    ? `* Paladas estimadas con capacidad de ${nf(datos.capacidadPaladaTon, 2)} t (${nf(datos.capacidadPaladaTon * 1000)} kg) por pala cargadora.`
                                    : "Capacidad de pala cargadora pendiente de configurar."}</Box>
                        </Panel>
                    </Box>

                    {/* Franja horizontal de novedades, como en la plantilla original */}
                    <Box component="section" className="idp-novedades"
                        sx={{
                            display: "grid", gridTemplateColumns: "27% minmax(0,1fr)", border: "2px solid var(--borde)",
                            borderRadius: "13px", overflow: "hidden", background: "var(--panel)",
                            "@container (max-width: 610px)": {
                                gridTemplateColumns: "1fr",
                            },
                        }}>
                        <Box className="idp-novedades-titulo"
                            sx={{
                                display: "flex", gap: "10px", alignItems: "center", justifyContent: "center", minWidth: "0", padding: "9px",
                                background: "var(--cabecera)", color: "white",
                                "& svg": {
                                    fontSize: "clamp(29px,3.1cqw,50px)", flexShrink: "0",
                                },
                                "& h2": {
                                    margin: "0", fontSize: "clamp(14px,1.65cqw,26px)", fontWeight: "650", lineHeight: "1.1",
                                    letterSpacing: "-.5px",
                                },
                                "@container (max-width: 610px)": {
                                    justifyContent: "flex-start",
                                },
                            }}><AssignmentOutlined /><h2>Principales Novedades<br />/ Observaciones</h2></Box>
                        <Box component="ul" className="idp-novedades-lista"
                            sx={{
                                margin: "0", padding: "5px 10px", listStyle: "none", display: "flex", flexDirection: "column", gap: "2px",
                                minWidth: "0",
                            }}>
                            {novedades.length ? novedades.map((n, i) => <Box component="li" className="idp-novedad" key={i}
                                sx={{
                                    display: "flex", gap: "7px", alignItems: "flex-start", fontSize: "clamp(12px,1.13cqw,17px)",
                                    fontWeight: "650", lineHeight: "1.15",
                                    "& svg": {
                                        color: "#20ab26", fontSize: "19px", flexShrink: "0",
                                    },
                                    ".idp-dark & svg": {
                                        color: "#8ade8b",
                                    },
                                }}><CheckCircleOutlined /><span>{n}</span></Box>)
                                : <Box component="li" className="idp-novedad"
                                    sx={{
                                        display: "flex", gap: "7px", alignItems: "flex-start", fontSize: "clamp(12px,1.13cqw,17px)",
                                        fontWeight: "650",
                                        lineHeight: "1.15",
                                        "& svg": {
                                            color: "#20ab26", fontSize: "19px", flexShrink: "0",
                                        },
                                        ".idp-dark & svg": {
                                            color: "#8ade8b",
                                        },
                                    }}>{Array.isArray(adicionales.novedades) ? "Sin novedades registradas." : "Novedades pendientes de consulta."}</Box>}
                        </Box>
                    </Box>

                </Box>
            </Box>
        </Box>
    );
}
