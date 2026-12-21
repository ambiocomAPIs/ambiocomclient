import { createTheme } from "@mui/material/styles";

export const crearTemaInventarios = (modo) => {
  const oscuro = modo === "dark";

  const colores = oscuro
    ? {
        fondo: "#101722",
        superficie: "#192331",
        elevado: "#202d3e",
        alterno: "#1c2939",
        borde: "#344458",
        texto: "#e7edf5",
        secundario: "#aabbd0",
        tenue: "#91a4ba",
        primario: "#94baf0",
        absoluto: "#79d6bb",
        seleccion: "#263d59",
        hover: "#263549",
        total: "#22364e",
        alertaFondo: "#332b20",
        alerta: "#f6c67e",
        errorFondo: "#40272e",
        error: "#ffb3ba",
        exitoFondo: "#203a35",
        exito: "#99dfc3",
        neutroFondo: "#283546",
      }
    : {
        fondo: "#f3f5f9",
        superficie: "#ffffff",
        elevado: "#f0f4f9",
        alterno: "#f8fafc",
        borde: "#dbe3ed",
        texto: "#23345c",
        secundario: "#52647d",
        tenue: "#64748b",
        primario: "#35689a",
        absoluto: "#246e61",
        seleccion: "#e8eff8",
        hover: "#f0f5fa",
        total: "#e7eef7",
        alertaFondo: "#fff5e5",
        alerta: "#975411",
        errorFondo: "#fcebed",
        error: "#a62836",
        exitoFondo: "#e6f4ed",
        exito: "#286b50",
        neutroFondo: "#edf1f6",
      };

  const tema = createTheme({
    palette: {
      mode: modo,

      primary: {
        main: oscuro ? "#94baf0" : "#315e91",
        contrastText: oscuro ? "#101722" : "#ffffff",
      },

      background: {
        default: colores.fondo,
        paper: colores.superficie,
      },

      text: {
        primary: colores.texto,
        secondary: colores.secundario,
      },

      divider: colores.borde,

      success: {
        main: colores.exito,
      },

      warning: {
        main: colores.alerta,
      },

      error: {
        main: colores.error,
      },
    },

    shape: {
      borderRadius: 10,
    },

    typography: {
      fontFamily: "inherit",
      fontSize: 14,

      button: {
        textTransform: "none",
        fontWeight: 650,
      },
    },

    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
      },

      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },

        styleOverrides: {
          root: {
            minHeight: 38,
          },
        },
      },

      MuiTableCell: {
        styleOverrides: {
          root: {
            borderColor: colores.borde,
          },
        },
      },

      MuiAccordion: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
      },
    },
  });

  return { tema, colores };
};

export const crearEstilosInventarios = (c, modo) => ({
  pagina: {
    bgcolor: c.fondo,
    color: c.texto,
    minHeight: "100%",
    minWidth: 0,
    p: { xs: 1.5, md: 3 },
    colorScheme: modo,

    "& *": {
      boxSizing: "border-box",
    },

    "& .MuiInputBase-root": {
      fontSize: 14,
    },

    "& .MuiFormControlLabel-label": {
      fontSize: 14,
    },

    "& .MuiAlert-root": {
      fontSize: 13.5,
    },
  },

  panel: {
    border: `1px solid ${c.borde}`,
    borderRadius: 2.5,
    bgcolor: c.superficie,
    boxShadow: "none",
    minWidth: 0,
  },

  encabezado: {
    p: { xs: 2, md: 2.5 },
    mb: 2.5,
  },

  titulo: {
    fontSize: { xs: 21, md: 26 },
    fontWeight: 750,
    lineHeight: 1.25,
    letterSpacing: "-0.025em",
  },

  subtitulo: {
    fontSize: 14,
    color: c.secundario,
  },

  seccion: {
    fontSize: 19,
    fontWeight: 720,
    letterSpacing: "-0.015em",
  },

  icono: {
    bgcolor: c.seleccion,
    color: c.primario,
    width: 44,
    height: 44,
    borderRadius: 2,
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
  },

  tema: {
    border: `1px solid ${c.borde}`,
    bgcolor: c.alterno,
    borderRadius: 10,
    px: 1,
    py: 0.3,
    alignSelf: "center",
    flexShrink: 0,
  },

  matrizScroll: {
    overflowX: "auto",
    width: "100%",
    maxWidth: "100%",
    outlineOffset: -3,
    scrollbarWidth: "thin",
    scrollbarColor: `${c.tenue} ${c.elevado}`,

    "&::-webkit-scrollbar": {
      height: 10,
    },

    "&::-webkit-scrollbar-track": {
      bgcolor: c.elevado,
    },

    "&::-webkit-scrollbar-thumb": {
      bgcolor: c.tenue,
      borderRadius: 8,
      border: `2px solid ${c.elevado}`,
    },
  },

  matriz: {
    tableLayout: "fixed",
    borderCollapse: "separate",
    borderSpacing: 0,

    "& .MuiTableCell-root": {
      p: 1.5,
      borderRight: `1px solid ${c.borde}`,
      textAlign: "center",
    },

    "& .MuiTableCell-root:last-of-type": {
      borderRight: 0,
    },
  },

  matrizCabecera: {
    bgcolor: c.elevado,
    color: c.texto,
    fontSize: 13,
    fontWeight: 750,
    overflowWrap: "anywhere",
    verticalAlign: "middle",
    borderTop: `3px solid ${c.primario}`,
  },

  matrizCuerpo: {
    bgcolor: c.superficie,
    verticalAlign: "top",
  },

  nombreTanque: {
    fontSize: 14,
    lineHeight: 1.5,
    fontWeight: 600,
    py: 0.35,
    overflowWrap: "anywhere",
    fontVariantNumeric: "tabular-nums",
  },

  matrizPie: {
    bgcolor: c.total,
    color: c.texto,
    verticalAlign: "bottom",
    borderBottom: 0,
    fontVariantNumeric: "tabular-nums",
  },

  kpis: {
    display: "grid",

    gridTemplateColumns: {
      xs: "repeat(2, minmax(0, 1fr))",
      md: "repeat(3, minmax(0, 1fr))",
      xl: "repeat(5, minmax(0, 1fr))",
    },

    gap: 1.5,
    my: 2.5,
  },

  kpi: {
    p: { xs: 1.5, md: 2 },
    minWidth: 0,
  },

  kpiValor: {
    fontSize: { xs: 20, md: 23 },
    fontWeight: 750,
    letterSpacing: "-0.025em",
    fontVariantNumeric: "tabular-nums",
    lineHeight: 1.35,
    overflowWrap: "anywhere",
  },

  acordeon: {
    border: `1px solid ${c.borde}`,
    borderRadius: "10px !important",
    mb: 1.5,
    overflow: "hidden",

    "&:before": {
      display: "none",
    },
  },

  acordeonCabecera: {
    bgcolor: c.alterno,
    px: { xs: 1.5, md: 2 },
    minHeight: 76,

    "& .MuiAccordionSummary-content": {
      my: 1.5,
      minWidth: 0,
    },

    "&:hover": {
      bgcolor: c.hover,
    },
  },

  detalleTabla: {
    minWidth: 1000,

    "& .MuiTableCell-root": {
      fontSize: 14,
      py: 1.2,
      px: 1.5,
      fontVariantNumeric: "tabular-nums",
    },
  },

  detalleCabecera: {
    "& .MuiTableCell-root": {
      bgcolor: c.elevado,
      color: c.secundario,
      fontWeight: 700,
      fontSize: 13,
      whiteSpace: "nowrap",
    },
  },

  detalleFila: {
    "&.MuiTableRow-hover:hover": {
      bgcolor: c.hover,
    },
  },

  detallePie: {
    bgcolor: c.total,

    "& .MuiTableCell-root": {
      fontWeight: 750,
      borderBottom: 0,
    },
  },

  total: {
    bgcolor: c.total,
    border: `1px solid ${c.borde}`,
    borderRadius: 2,
    p: { xs: 2, md: 2.5 },
    mt: 2.5,
  },
});