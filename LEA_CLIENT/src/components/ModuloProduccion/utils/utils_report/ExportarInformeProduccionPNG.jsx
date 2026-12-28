import React, { useRef, useState } from "react";
import { Box, Button, CircularProgress } from "@mui/material";
import FileDownloadOutlined from "@mui/icons-material/FileDownloadOutlined";
import { toBlob } from "html-to-image";

// ───────────────────── EXPORTACIÓN PNG DE ALTA RESOLUCIÓN ─────────────────────
export const exportarInformePNG = async (elemento, fecha, {
    anchoBase = 2400,
    anchoMaximo = 3600,
    relacionObjetivo = 16 / 9,
} = {}) => {
    if (!elemento) throw new Error("No se encontró el informe.");
    if (!Number.isFinite(anchoBase) || anchoBase <= 0 ||
        !Number.isFinite(anchoMaximo) || anchoMaximo < anchoBase ||
        !Number.isFinite(relacionObjetivo) || relacionObjetivo <= 1) {
        throw new Error("La configuración del ancho de exportación no es válida.");
    }

    const anchoInicial = Math.ceil(anchoBase);
    const limiteAncho = Math.ceil(anchoMaximo);

    // Copia temporal fuera de la pantalla: conserva el tema y evita
    // modificar el ancho, el scroll o los datos del informe visible.
    const contenedor = document.createElement("div");
    contenedor.setAttribute("aria-hidden", "true");
    contenedor.setAttribute("inert", "");
    Object.assign(contenedor.style, {
        position: "fixed", top: "0", left: "-20000px",
        width: `${anchoInicial}px`, height: "auto", pointerEvents: "none",
    });

    const copia = elemento.cloneNode(true);
    copia.querySelectorAll("[data-no-export]").forEach(nodo => nodo.remove());
    Object.assign(copia.style, {
        width: `${anchoInicial}px`, minWidth: "0", maxWidth: "none",
        height: "auto", maxHeight: "none", margin: "0",
        overflow: "visible",
    });
    contenedor.appendChild(copia);
    document.body.appendChild(contenedor);

    let enlace;
    let url;
    try {
        // Esperar fuentes e imágenes (incluido el logo) antes de rasterizar.
        const prepararImagenes = Array.from(copia.querySelectorAll("img")).map(async img => {
            img.loading = "eager";
            try {
                await img.decode();
                if (!img.naturalWidth) throw new Error("Imagen vacía.");
            } catch {
                throw new Error(`No se pudo cargar la imagen ${img.alt || "del informe"}. Revisa el recurso e inténtalo nuevamente.`);
            }
        });
        await Promise.all([document.fonts?.ready, ...prepararImagenes]);

        const tablasConDesbordamiento = () =>
            Array.from(copia.querySelectorAll(".idp-table-wrap"))
                .filter(tabla => tabla.scrollWidth > tabla.clientWidth + 2);

        const medir = () => {
            const rect = copia.getBoundingClientRect();
            return {
                width: Math.ceil(Math.max(rect.width, copia.scrollWidth)),
                height: Math.ceil(Math.max(rect.height, copia.scrollHeight)),
            };
        };

        // Reorganizar el informe a un ancho horizontal, en vez de
        // deformar una captura cuadrada. Intentar alcanzar la relación
        // objetivo sin cortar contenido, hasta el ancho máximo configurado.
        let ancho = anchoInicial;
        while (true) {
            contenedor.style.width = `${ancho}px`;
            copia.style.width = `${ancho}px`;

            const { width, height } = medir();
            const relacionReal = height > 0 ? width / height : 0;
            if ((!tablasConDesbordamiento().length && relacionReal >= relacionObjetivo) ||
                ancho >= limiteAncho) break;

            const anchoNecesario = Math.ceil(height * relacionObjetivo / 100) * 100;
            ancho = Math.min(
                limiteAncho,
                Math.max(ancho + 400, anchoNecesario)
            );
        }

        // Último recurso: permitir saltos de línea solo en las tablas de la copia.
        for (const tabla of tablasConDesbordamiento()) {
            tabla.querySelectorAll("th, td").forEach(celda => {
                celda.style.whiteSpace = "normal";
                celda.style.overflowWrap = "anywhere";
            });
        }
        if (tablasConDesbordamiento().length) {
            throw new Error("Una tabla excede el ancho de exportación. Revisa sus datos.");
        }

        const { width, height } = medir();
        if (!width || !height) throw new Error("El informe no tiene dimensiones válidas.");

        // Hasta 3x (2.400 px × 3 = 7.200 px de ancho).
        // Reducir uniformemente la escala si el informe excede los límites
        // de canvas, sin alterar la proporción del contenido.
        const pixelRatio = Math.min(
            3,
            8192 / width,
            8192 / height,
            Math.sqrt(24000000 / (width * height))
        );
        const blob = await toBlob(copia, {
            width,
            height,
            pixelRatio,
            backgroundColor: getComputedStyle(copia).backgroundColor,
            style: { margin: "0" },
        });
        if (!blob || blob.size === 0) {
            throw new Error("No fue posible generar la imagen del informe.");
        }

        url = URL.createObjectURL(blob);
        enlace = document.createElement("a");
        enlace.href = url;
        enlace.download = `Informe_Produccion_${fecha || "sin_fecha"}.png`;
        document.body.appendChild(enlace);
        enlace.click();
    } finally {
        enlace?.remove();
        // Dar tiempo al navegador para iniciar la descarga antes de liberar la URL.
        if (url) setTimeout(() => URL.revokeObjectURL(url), 30000);
        contenedor.remove();
    }
};

// Componente reutilizable: recibe únicamente la referencia al informe,
// la fecha, el estado de carga y la configuración visual de exportación.
export default function ExportarInformeProduccionPNG({
    informeRef,
    fecha,
    disabled = false,
    oscuro = false,
    anchoBase = 2400,
    anchoMaximo = 3600,
    relacionObjetivo = 16 / 9,
}) {
    const exportandoRef = useRef(false);
    const [exportando, setExportando] = useState(false);
    const [errorExportacion, setErrorExportacion] = useState("");

    const descargarImagen = async () => {
        if (exportandoRef.current || disabled) return;
        exportandoRef.current = true;
        setExportando(true);
        setErrorExportacion("");
        try {
            await exportarInformePNG(informeRef?.current, fecha, {
                anchoBase,
                anchoMaximo,
                relacionObjetivo,
            });
        } catch (error) {
            console.error("Error exportando informe de producción:", error);
            setErrorExportacion(error?.message || "No se pudo exportar el informe.");
        } finally {
            exportandoRef.current = false;
            setExportando(false);
        }
    };

    return (
        <Box data-no-export="true"
            sx={{
                display: "flex", justifyContent: "flex-end", alignItems: "center",
                gap: "8px", flexWrap: "wrap", marginBottom: "6px",
            }}>
            {errorExportacion && <Box role="alert"
                sx={{
                    fontSize: "12px", fontWeight: 650,
                    color: oscuro ? "#ffb67a" : "#b45309",
                    overflowWrap: "anywhere",
                }}>
                {errorExportacion}
            </Box>}
            <Button
                variant="contained"
                size="small"
                disableElevation
                disabled={exportando || disabled}
                startIcon={exportando ? <CircularProgress size={16} color="inherit" /> : <FileDownloadOutlined />}
                onClick={descargarImagen}
                aria-busy={exportando}
                title="Descargar informe horizontal en PNG de alta resolución"
                sx={{
                    borderRadius: "7px", textTransform: "none",
                    fontWeight: 750, padding: "5px 12px",
                    background: "var(--cabecera)", color: "#fff",
                    "&.Mui-disabled": {
                        background: "var(--alterno)", color: "var(--secundario)", opacity: ".7",
                    },
                }}>
                {exportando ? "Generando imagen…" : "Descargar imagen HD"}
            </Button>
        </Box>
    );
}
