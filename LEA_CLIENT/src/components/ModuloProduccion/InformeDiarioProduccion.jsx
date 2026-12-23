import React, { useState } from "react";
import { Box, Paper, Table } from "@mui/material";
import {
    FactoryOutlined, StorageOutlined, ScienceOutlined, LayersOutlined,
    ForestOutlined, WaterDropOutlined, ScheduleOutlined, SettingsOutlined,
    CalendarMonthOutlined, BarChartOutlined, LocalFireDepartmentOutlined,
    ShoppingCartOutlined, AssignmentOutlined, CheckCircleOutlined,
    LightModeOutlined, DarkModeOutlined, TrackChangesOutlined,
    AgricultureOutlined, GrassOutlined,
} from "@mui/icons-material";

// ───────────────────── DATOS DE PRUEBA ─────────────────────
// Reemplazar por los datos reales de Coclí al conectar las APIs.
// Las cifras y las observaciones de este ejemplo no son registros reales.
export const DATOS_BASE = {
    fecha: "2026-12-15",
    programa: 143000,
    metaCumplimiento: 95,
    gradoExtraneutro: 96.2,
    horasOperacion: 24,
    produccion: [
        { nombre: "Extraneutro", grado: "96,2 %", litros: 101000, tono: "blue" },
        { nombre: "Industrial", grado: "93 %", litros: 32000, tono: "green" },
        { nombre: "Anhidro", grado: "99,8 %", litros: 10000, tono: "slate" },
        { nombre: "Otros", grado: "(Neutro / Tafias)", litros: 0, tono: "amber" },
    ],
    inventario: [
        { nombre: "Extraneutro 96,2 %", litros: 520000 },
        { nombre: "Industrial 93 %", litros: 398750 },
        { nombre: "Anhidro 99,8 %", litros: 203020 },
        { nombre: "Neutro / Otros", litros: 124050 },
    ],
    insumos: { carbonTon: 16.480, maderaTon: 7.920, quimicosKg: 420, aguaIndustrialL: 199560 },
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
        "Mezcla de carbón y madera del día ({carbon} / {madera}).",
        "Niveles de tolvas en rango operativo (≥ 50 %).",
        "Parámetros de torre y caldera estables.",
    ],
};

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

function Kpi({ titulo, valor, unidad, icono: Icono, tanque }) {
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
                    }}>{valor} <span>{unidad}</span></Box>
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
    const cumple = cumplimiento != null && cumplimiento >= meta;
    // Escala del ejemplo: 250.000 L. Crece automáticamente con otros datos.
    const maximo = Math.max(250000, Math.ceil(Math.max(programado, producido) * 1.15 / 50000) * 50000);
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
                                }, { height: `${Math.max(0, Math.min(100, b.valor / maximo * 100))}%` }]}>
                                <Box component="span" className="idp-barra-valor"
                                    sx={{
                                        position: "absolute", bottom: "100%", left: "50%", transform: "translateX(-50%)", color: "#141400",
                                        background: "#fff4a0", borderRadius: "3px", padding: "2px 3px", fontWeight: "850",
                                        fontSize: "clamp(9px,.92cqw,14px)", marginBottom: "2px", whiteSpace: "nowrap",
                                    }}>{nf(b.valor)} L</Box>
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
            <Box className={`idp-cumplimiento ${cumple ? "" : "idp-alerta"}`}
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
                    }}>{fmtPct(cumplimiento, 0)}</Box>
                <Box className="idp-cumplimiento-meta"
                    sx={{
                        fontSize: "clamp(10px,1cqw,15px)", fontWeight: "800", lineHeight: "1.05",
                    }}>Meta diaria<br />≥ {nf(meta)} %</Box>
            </Box>
        </Box>
    );
}

function MezclaCombustibles({ carbon, madera }) {
    const total = carbon + madera;
    const pc = porcentaje(carbon, total);
    const pm = porcentaje(madera, total);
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
            <Box className="idp-dona" role="img" aria-label={`Carbón ${fmtPct(pc)}, madera ${fmtPct(pm)}`}
                sx={[{
                    flex: "0 1 clamp(90px,10.3cqw,166px)", aspectRatio: "1", borderRadius: "50%", padding: "10%",
                    display: "flex", alignItems: "center", justifyContent: "center", minWidth: "0",
                    "@container (max-width: 1160px)": {
                        padding: "7%",
                    },
                    "@container (max-width: 995px)": {
                        flex: "0 0 120px", padding: "16px",
                    },
                }, { background: pc == null ? "var(--linea)" : `conic-gradient(#1585ff 0%,#071a60 ${pc}%,#269411 ${pc}%,#b9ff08 100%)` }]}>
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
                        }}>{fmtPct(pc)}</Box>
                    <Box component="span" className="idp-dona-label"
                        sx={{
                            fontSize: "clamp(10.5px,1.1cqw,17px)", fontWeight: "850",
                        }}>Carbón</Box>
                </Box>
            </Box>
            <Box className="idp-leyenda"
                sx={{
                    display: "flex", flexDirection: "column", gap: "10px", flexShrink: "0",
                }}>
                {[["Carbón", carbon, pc, "carbon"], ["Madera", madera, pm, "madera"]].map(([nombre, cantidad, pct, tipo]) => (
                    <Box className="idp-leyenda-item" key={nombre}
                        sx={{
                            display: "grid", gridTemplateColumns: "14px minmax(0,1fr)", gap: "5px", alignItems: "start",
                        }}>
                        <Box component="span" className="idp-leyenda-color"
                            sx={[{
                                width: "12px", height: "12px", borderRadius: "3px", display: "block", marginTop: "3px",
                            }, { background: tipo === "carbon" ? "linear-gradient(180deg,#0c85ff,#092872)" : "linear-gradient(180deg,#b8fb1c,#228b12)" }]} />
                        <div><Box className="idp-leyenda-nombre"
                            sx={{
                                fontSize: "clamp(11px,1.15cqw,18px)", lineHeight: "1", fontWeight: "850",
                            }}>{nombre}</Box><Box className="idp-leyenda-pct"
                                sx={{
                                    fontSize: "clamp(14px,1.34cqw,21px)", fontWeight: "900", lineHeight: "1.2",
                                }}>{fmtPct(pct)}</Box><Box className="idp-leyenda-cantidad"
                                    sx={{
                                        fontSize: "clamp(10px,1.05cqw,17px)", fontWeight: "650", lineHeight: "1.1", whiteSpace: "nowrap",
                                    }}>({nf(cantidad, 3)} t)</Box></div>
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
                        }}>{mostrarDemo ? "Datos de prueba" : ""}</Box>
                    <CalendarMonthOutlined />
                    <Box component="button" type="button" role="switch" aria-checked={oscuro} aria-label="Modo oscuro"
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
    datos = DATOS_BASE,
    logoSrc = "/LogoCompany/logoambiocomsinfondo.png",
    plantaSrc = "", // opcional: ruta a una fotografía real de la planta
    mostrarDemo = true,
}) {
    const [oscuro, setOscuro] = useState(false);
    const totalProducido = datos.produccion.reduce((s, r) => s + r.litros, 0);
    const totalInventario = datos.inventario.reduce((s, r) => s + r.litros, 0);
    const { carbonTon, maderaTon, quimicosKg, aguaIndustrialL } = datos.insumos;
    const aguaProceso = datos.aguaProcesoL ?? aguaIndustrialL;
    const mezclaTotal = carbonTon + maderaTon;
    const cumplimiento = porcentaje(totalProducido, datos.programa);
    const carbonPct = porcentaje(carbonTon, mezclaTotal);
    const maderaPct = porcentaje(maderaTon, mezclaTotal);

    const insumos = [
        ["Carbón", "carbon", carbonTon, "t", carbonTon * 1000, "kg", 3],
        ["Madera", "madera", maderaTon, "t", maderaTon * 1000, "kg", 3],
        ["Químicos (Total)", "quimicos", quimicosKg, "kg", quimicosKg, "kg", 1],
        ["Agua Industrial", "agua", aguaIndustrialL, "L", aguaIndustrialL, "L", 0],
    ];
    const kpis = [
        { titulo: "Producción del Día", valor: nf(totalProducido), unidad: "L", icono: FactoryOutlined },
        { titulo: "Inventario Total Alcoholes", valor: nf(totalInventario), unidad: "L", icono: StorageOutlined },
        { titulo: "Grado Promedio Extraneutro", valor: nf(datos.gradoExtraneutro, 2), unidad: "% v/v", icono: ScienceOutlined },
        { titulo: "Carbón Consumido", valor: nf(carbonTon, 3), unidad: "t", icono: LayersOutlined },
        { titulo: "Madera Consumida", valor: nf(maderaTon, 3), unidad: "t", icono: ForestOutlined },
        { titulo: "Agua de Proceso Consumida", valor: nf(aguaProceso), unidad: "L", icono: WaterDropOutlined },
        { titulo: "Horas de Operación", valor: nf(datos.horasOperacion), unidad: "h", icono: ScheduleOutlined },
        { titulo: "Alcohol en Proceso", valor: nf(datos.alcoholEnProceso.litros), unidad: "L", tanque: datos.alcoholEnProceso.tanque, icono: SettingsOutlined },
    ];

    const novedades = (datos.novedades || []).map(n => {
        let texto = n;
        if (texto.includes("{cumplimiento}") && (cumplimiento == null || cumplimiento < 100)) {
            texto = "Cumplimiento de producción respecto al programa: {cumplimiento}.";
        }
        return texto.replaceAll("{cumplimiento}", fmtPct(cumplimiento, 0))
            .replaceAll("{carbon}", fmtPct(carbonPct))
            .replaceAll("{madera}", fmtPct(maderaPct));
    });

    return (
        <Box component="main" className={`idp-dashboard ${oscuro ? "idp-dark" : ""}`}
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
                {/* Ocho indicadores laterales de la imagen original */}
                <Box component="aside" className="idp-kpis" aria-label="Indicadores principales"
                    sx={{
                        display: "grid", gridTemplateRows: "repeat(8,minmax(0,1fr))", gap: "7px", minWidth: "0",
                        "@container (max-width: 995px)": {
                            gridTemplateColumns: "repeat(4,minmax(0,1fr))", gridTemplateRows: "auto",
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
                                        }}>{nf(p.litros)} <small>L</small></Box>
                                </Box>)}
                            </Box>
                            <BandaTotal titulo="Producción Total del Día" valor={`${nf(totalProducido)} L`} />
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
                        </Panel>
                        <Panel titulo="Consumo de Insumos y Asociados" icono={SettingsOutlined}>
                            <Tabla columnas={[col("Insumo"), num("Consumo"), centro("Unidad"), centro("Asociado por Litro Producido")]}
                                filas={insumos.map(([nombre, tipo, consumo, unidad, equivalente, unidadRatio, dec]) => {
                                    const ratio = dividir(equivalente, totalProducido);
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
                            <MezclaCombustibles carbon={carbonTon} madera={maderaTon} />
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
                                    const consumo = r.fin - r.inicio;
                                    const ratio = consumo >= 0 ? dividir(consumo, totalProducido) : null;
                                    return [
                                        <Material nombre={r.nombre} tipo="agua" />,
                                        nf(r.inicio), nf(r.fin), consumo >= 0 ? nf(consumo) : "Revisar",
                                        ratio == null ? "—" : nf(ratio, 4),
                                    ];
                                })} />
                            <BandaTotal titulo="Total Consumo Agua de Proceso" valor={`${nf(aguaProceso)} L`} />
                            <Box className="idp-nota-agua"
                                sx={{
                                    fontSize: "10px", lineHeight: "1.1", color: "var(--secundario)", padding: "0 3px",
                                }}>Total reportado independiente: los contadores pueden medir circuitos relacionados.</Box>
                        </Panel>
                        <Panel titulo="Disponibilidad de Carbón, Madera y Bagazo" icono={ShoppingCartOutlined}>
                            <Tabla className="idp-tabla-stock"
                                columnas={[col("Material"), col("Tipo / Calidad"), centro("Disponibilidad en Patio"), centro("Paladas Estimadas*")]}
                                filas={datos.disponibilidad.map(r => {
                                    const paladas = dividir(r.toneladas, datos.capacidadPaladaTon);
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
                                            }}>{nf(r.toneladas, 2)} t</Box>,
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
                            <Box className="idp-nota"
                                sx={{
                                    padding: "4px 6px", fontSize: "clamp(10px,.8cqw,12.5px)", background: "var(--azul-suave)",
                                    borderRadius: "6px", color: "var(--texto)", lineHeight: "1.15", textAlign: "center",
                                }}>* Paladas estimadas con capacidad de {nf(datos.capacidadPaladaTon, 2)} t ({nf(datos.capacidadPaladaTon * 1000)} kg) por pala cargadora.</Box>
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
                                        fontWeight: "650", lineHeight: "1.15",
                                        "& svg": {
                                            color: "#20ab26", fontSize: "19px", flexShrink: "0",
                                        },
                                        ".idp-dark & svg": {
                                            color: "#8ade8b",
                                        },
                                    }}>Sin novedades registradas.</Box>}
                        </Box>
                    </Box>

                </Box>
            </Box>
        </Box>
    );
}
