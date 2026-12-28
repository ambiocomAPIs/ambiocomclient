import { useState, useEffect, useRef } from "react";

import axios from "axios";

import {
  Grid,
  TextField,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Snackbar,
  Alert,
  Button,
  Box,
  Autocomplete,
  Typography,
} from "@mui/material";

import Tooltip from "@mui/material/Tooltip";

import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";

const turnos = [
  {
    value: "TurnoMañana(6:00-14:00)",
    label: "Turno Mañana (6:00 - 14:00)",
    priority: 1,
  },
  {
    value: "TurnoTarde(14:00-22:00)",
    label: "Turno Tarde (14:00 - 22:00)",
    priority: 2,
  },
  {
    value: "TurnoNoche(22:00-06:00)",
    label: "Turno Noche (22:00 - 06:00)",
    priority: 3,
  },
  {
    value: "TurnoAdministrativo(07:30-17:30)",
    label: "Turno Administrativo (07:30 - 17:30)",
    priority: 4,
  },
  {
    value: "Turno12Horas(06:00-18:00)",
    label: "Turno 12Horas (06:00 - 18:00)",
    priority: 5,
  },
  {
    value: "Turno12Horas(18:00-06:00)",
    label: "Turno 12Horas (18:00 - 06:00)",
    priority: 6,
  },
];

function HeaderForm({
  data,
  onChange,
  clearFieldsExceptFechaTurno,
  trabajadoresRegistradosContext,
}) {
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState("success");
  const [trabajadores, setTrabajadores] = useState([]);
  const [isFechaSelected, setIsFechaSelected] = useState(false);

  // Datos de producción consultados en MongoDB, aislados por fecha y turno.
  // El estado de React solo sirve para editar antes de pulsar Guardar.
  const [consulta, setConsulta] = useState({
    clave: "",
    estado: "pendiente",
    meta: "",
    producciones: {},
    existe: false,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [recargar, setRecargar] = useState(0);

  const claveConsulta = JSON.stringify([data.fecha, data.turno]);
  const tieneSeleccion = Boolean(data.fecha && data.turno);
  const consultaLista =
    tieneSeleccion &&
    consulta.clave === claveConsulta &&
    consulta.estado === "lista";
  const errorConsulta =
    tieneSeleccion &&
    consulta.clave === claveConsulta &&
    consulta.estado === "error";
  const isLoading = tieneSeleccion && !consultaLista && !errorConsulta;
  const existingRecord = consultaLista && consulta.existe;
  const metaProduccionDia = consultaLista ? consulta.meta : "";
  const produccionesDia = consultaLista ? consulta.producciones : {};
  const bloquearEdicion = !consultaLista || isSaving;

  // El padre conserva su interfaz original (onChange por campo).
  // Las referencias evitan repetir la consulta cada vez que el padre renderiza.
  const onChangeRef = useRef(onChange);
  const clearFieldsRef = useRef(clearFieldsExceptFechaTurno);
  const seleccionAnterior = useRef(null);
  const omitirAvisoCarga = useRef(null);

  useEffect(() => {
    onChangeRef.current = onChange;
    clearFieldsRef.current = clearFieldsExceptFechaTurno;
  }, [onChange, clearFieldsExceptFechaTurno]);

  useEffect(() => {
    if (
      trabajadoresRegistradosContext &&
      Array.isArray(trabajadoresRegistradosContext)
    ) {
      const activos = trabajadoresRegistradosContext
        .filter((empleado) => empleado.activo !== false)
        .map((empleado) => ({
          label: `${empleado.nombre} ${empleado.apellido} (${empleado.cedula})`,
          value: `${empleado.nombre} ${empleado.apellido} (${empleado.cedula})`,
        }));

      setTrabajadores(activos);
    }
  }, [trabajadoresRegistradosContext]);

  useEffect(() => {
    if (data.fecha && data.fecha.trim() !== "") {
      setIsFechaSelected(true);
    } else {
      setIsFechaSelected(false);
    }
  }, [data.fecha]);

  const turnoSeleccionado = turnos.find(
    (turno) => turno.value === data.turno
  );

  const prioridadTurno =
    turnoSeleccionado?.priority || null;

  const grupoProduccion =
    prioridadTurno >= 1 && prioridadTurno <= 3
      ? 1
      : prioridadTurno >= 5 && prioridadTurno <= 6
        ? 2
        : null;

  const puedeEditarMeta =
    prioridadTurno === 1 ||
    prioridadTurno === 5;

  const cantidadTurnosDia =
    grupoProduccion === 1
      ? 3
      : grupoProduccion === 2
        ? 2
        : 0;

  const produccionTurno = consultaLista
    ? produccionesDia[data.turno] ?? ""
    : "";

  const metaProduccionNumerica =
    Number(metaProduccionDia) || 0;

  const produccionTurnoNumerica =
    Number(produccionTurno) || 0;

  const metaProduccionTurno =
    metaProduccionNumerica > 0 &&
      cantidadTurnosDia > 0
      ? metaProduccionNumerica /
      cantidadTurnosDia
      : 0;

  const produccionAcumuladaDia = turnos
    .filter((turno) => {
      if (!consultaLista || !prioridadTurno) {
        return false;
      }

      if (grupoProduccion === 1) {
        return (
          turno.priority >= 1 &&
          turno.priority <= prioridadTurno
        );
      }

      if (grupoProduccion === 2) {
        return (
          turno.priority >= 5 &&
          turno.priority <= prioridadTurno
        );
      }

      return false;
    })
    .reduce((total, turno) => {
      return (
        total +
        (Number(
          produccionesDia[turno.value]
        ) || 0)
      );
    }, 0);

  const porcentajeCumplimientoTurno =
    metaProduccionTurno > 0
      ? (produccionTurnoNumerica /
        metaProduccionTurno) *
      100
      : 0;

  const porcentajeCumplimientoDia =
    metaProduccionNumerica > 0
      ? (produccionAcumuladaDia /
        metaProduccionNumerica) *
      100
      : 0;

  useEffect(() => {
    if (!consultaLista || !grupoProduccion) {
      return;
    }

    onChangeRef.current(
      "grupoProduccion",
      grupoProduccion
    );

    onChangeRef.current(
      "metaProduccionDia",
      metaProduccionNumerica
    );

    onChangeRef.current(
      "produccionTurno",
      produccionTurnoNumerica
    );

    onChangeRef.current(
      "metaProduccionTurno",
      metaProduccionTurno
    );

    onChangeRef.current(
      "produccionAcumuladaDia",
      produccionAcumuladaDia
    );

    onChangeRef.current(
      "porcentajeCumplimientoTurno",
      porcentajeCumplimientoTurno
    );

    onChangeRef.current(
      "porcentajeCumplimientoDia",
      porcentajeCumplimientoDia
    );
  }, [
    consultaLista,
    claveConsulta,
    grupoProduccion,
    metaProduccionNumerica,
    produccionTurnoNumerica,
    metaProduccionTurno,
    produccionAcumuladaDia,
    porcentajeCumplimientoTurno,
    porcentajeCumplimientoDia,
  ]);

  const handleMetaProduccionChange = (event) => {
    if (bloquearEdicion || !puedeEditarMeta) return;
    const value = event.target.value;
    if (
      value !== "" &&
      (!Number.isFinite(Number(value)) || Number(value) < 0)
    ) return;

    setConsulta((prev) => {
      if (prev.clave !== claveConsulta || prev.estado !== "lista") return prev;
      return { ...prev, meta: value };
    });
  };

  const handleProduccionTurnoChange = (event) => {
    if (bloquearEdicion || !grupoProduccion) return;
    const value = event.target.value;
    if (
      value !== "" &&
      (!Number.isFinite(Number(value)) || Number(value) < 0)
    ) return;

    setConsulta((prev) => {
      if (prev.clave !== claveConsulta || prev.estado !== "lista") return prev;
      return {
        ...prev,
        producciones: {
          ...prev.producciones,
          [data.turno]: value,
        },
      };
    });
  };

  const formatearNumero = (numero) => {
    return Number(
      numero || 0
    ).toLocaleString("es-CO", {
      maximumFractionDigits: 2,
    });
  };

  const inputManualSx = {
    "& .MuiOutlinedInput-root": {
      backgroundColor: "#ffffff",
      transition: "all 0.2s ease",
    },

    "& .MuiInputLabel-root": {
      fontWeight: 600,
    },
  };

  const inputCalculadoSx = {
    "& .MuiOutlinedInput-root": {
      backgroundColor:
        "rgba(0, 0, 0, 0.035)",
    },

    "& .MuiInputLabel-root": {
      fontWeight: 600,
    },

    "& .MuiInputBase-input": {
      fontWeight: 600,
    },
  };

  const getCumplimientoSx = (
    porcentaje
  ) => {
    const base = {
      "& .MuiInputLabel-root": {
        fontWeight: 600,
      },

      "& .MuiInputBase-input": {
        fontWeight: 700,
        fontSize: "1.05rem",
      },
    };

    if (!metaProduccionNumerica) {
      return {
        ...base,

        "& .MuiOutlinedInput-root": {
          backgroundColor:
            "rgba(0, 0, 0, 0.035)",
        },
      };
    }

    if (porcentaje >= 95) {
      return {
        ...base,

        "& .MuiOutlinedInput-root": {
          backgroundColor:
            "rgba(46, 125, 50, 0.06)",
          transition:
            "all 0.2s ease",

          "& fieldset": {
            borderColor:
              "rgba(46, 125, 50, 0.45)",
          },

          "&:hover fieldset": {
            borderColor:
              "rgba(46, 125, 50, 0.65)",
          },
        },
      };
    }

    if (porcentaje >= 80) {
      return {
        ...base,

        "& .MuiOutlinedInput-root": {
          backgroundColor:
            "rgba(237, 108, 2, 0.06)",
          transition:
            "all 0.2s ease",

          "& fieldset": {
            borderColor:
              "rgba(237, 108, 2, 0.45)",
          },

          "&:hover fieldset": {
            borderColor:
              "rgba(237, 108, 2, 0.65)",
          },
        },
      };
    }

    return {
      ...base,

      "& .MuiOutlinedInput-root": {
        backgroundColor:
          "rgba(211, 47, 47, 0.05)",
        transition:
          "all 0.2s ease",

        "& fieldset": {
          borderColor:
            "rgba(211, 47, 47, 0.4)",
        },

        "&:hover fieldset": {
          borderColor:
            "rgba(211, 47, 47, 0.6)",
        },
      },
    };
  };

  const fields = [
    {
      label: "Fecha",
      key: "fecha",
      type: "date",
    },
    {
      label: "Turno",
      key: "turno",
      type: "select",
    },
    {
      label: "Supervisor",
      key: "supervisor",
      type: "autocomplete",
    },
    {
      label: "Op. Destilería",
      key: "op_destileria",
      type: "autocomplete",
    },
    {
      label: "Op. Caldera",
      key: "op_caldera",
      type: "autocomplete",
    },
    {
      label: "Op. Aguas",
      key: "op_aguas",
      type: "autocomplete",
    },
    {
      label: "Aux. Caldera",
      key: "aux_caldera",
      type: "autocomplete",
    },
    {
      label: "Analista 1",
      key: "analista1",
      type: "autocomplete",
    },
    {
      label: "Op. Rones",
      key: "analista2",
      type: "autocomplete",
      optional: true,
    },
  ];

  useEffect(() => {
    const fecha = data.fecha;
    const turno = data.turno;
    const clave = JSON.stringify([fecha, turno]);

    // No arrastrar personal ni producción de una selección anterior.
    if (seleccionAnterior.current !== clave) {
      seleccionAnterior.current = clave;
      clearFieldsRef.current();
    }

    setConsulta({
      clave,
      estado: fecha && turno ? "cargando" : "pendiente",
      meta: "",
      producciones: {},
      existe: false,
    });

    if (!fecha || !turno) return;

    const controller = new AbortController();
    let vigente = true;

    const fetchExistingData = async () => {
      try {
        // No se requiere una ruta nueva: consultar el turno actual y,
        // si aplica, los anteriores de la misma jornada y grupo.
        const turnosConsultar = grupoProduccion
          ? turnos
              .filter(({ priority }) =>
                grupoProduccion === 1
                  ? priority >= 1 && priority <= prioridadTurno
                  : priority >= 5 && priority <= prioridadTurno
              )
              .map(({ value }) => value)
          : [turno];

        const resultados = await Promise.all(
          turnosConsultar.map(async (turnoConsulta) => {
            try {
              const response = await axios.get(
                "https://ambiocomserver.onrender.com/api/bitacora/getbyfechayturno",
                {
                  params: { fecha, turno: turnoConsulta },
                  signal: controller.signal,
                }
              );

              if (!Array.isArray(response.data)) {
                throw new Error("Respuesta inválida al consultar la bitácora");
              }

              return response.data;
            } catch (error) {
              if (controller.signal.aborted) throw error;

              // La ruta existente responde 404 cuando no hay documento.
              // Solo ese 404 conocido representa un turno sin registrar.
              if (
                error.response?.status === 404 &&
                String(error.response?.data?.message || "")
                  .startsWith("No se encontraron datos para")
              ) {
                return [];
              }

              // No ocultar errores reales de autenticación, rutas o servidor.
              throw error;
            }
          })
        );

        if (!vigente) return;

        const registros = resultados.flat();

        const existing = registros.find((r) => r.turno === turno);

        // Recuperar el encabezado del turno, como en el formulario original.
        const camposPersonal = [
          "supervisor",
          "op_destileria",
          "op_caldera",
          "op_aguas",
          "aux_caldera",
          "analista1",
          "analista2",
        ];

        camposPersonal.forEach((campo) => {
          onChangeRef.current(campo, existing?.[campo] ?? "");
        });

        // Solo se consultaron documentos de este grupo hasta el turno actual.
        const registrosGrupo = grupoProduccion ? registros : [];

        // El primer turno establece la meta del día. Si todavía no existe,
        // se acepta una meta positiva ya guardada en otro turno del grupo.
        const primerTurnoGrupo = turnos.find(
          ({ priority }) => priority === (grupoProduccion === 1 ? 1 : 5)
        )?.value;

        const referenciaMeta =
          registrosGrupo.find((r) => r.turno === primerTurnoGrupo) ||
          registrosGrupo.find((r) => Number(r.metaProduccionDia) > 0) ||
          registrosGrupo[0];

        const produccionesGuardadas = Object.fromEntries(
          registrosGrupo.map((r) => [r.turno, r.produccionTurno ?? ""])
        );

        setConsulta({
          clave,
          estado: "lista",
          meta: referenciaMeta?.metaProduccionDia ?? "",
          producciones: produccionesGuardadas,
          existe: Boolean(existing),
        });

        // No tapar el aviso de guardado exitoso con otro aviso de carga.
        if (omitirAvisoCarga.current !== clave) {
          setSnackbarMessage(
            existing
              ? "Datos existentes cargados"
              : "No hay datos registrados para esta fecha y turno."
          );
          setSnackbarSeverity("info");
          setSnackbarOpen(true);
        }
        omitirAvisoCarga.current = null;
      } catch (error) {
        if (!vigente || controller.signal.aborted) return;

        console.error("Error al consultar datos de bitácora:", error);
        omitirAvisoCarga.current = null;

        setConsulta({
          clave,
          estado: "error",
          meta: "",
          producciones: {},
          existe: false,
        });

        setSnackbarMessage(
          "No fue posible consultar la información de la bitácora."
        );
        setSnackbarSeverity("error");
        setSnackbarOpen(true);
      }
    };

    fetchExistingData();

    return () => {
      vigente = false;
      controller.abort();
    };
  }, [data.fecha, data.turno, grupoProduccion, prioridadTurno, recargar]);

  const formatDateToLocalISO = (
    date
  ) => {
    if (!date) {
      return "";
    }

    const year =
      date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const handleSave = async () => {
    if (!data.fecha || !data.turno || !consultaLista || isSaving) return;

    setIsSaving(true);

    try {
      const payload = { ...data, grupoProduccion };

      if (grupoProduccion) {
        // No confiar en indicadores posiblemente desactualizados del frontend.
        // El controlador de bitácora los recalcula después del guardado.
        delete payload.metaProduccionTurno;
        delete payload.produccionAcumuladaDia;
        delete payload.porcentajeCumplimientoTurno;
        delete payload.porcentajeCumplimientoDia;

        if (puedeEditarMeta && metaProduccionDia !== "") {
          payload.metaProduccionDia = metaProduccionNumerica;
        } else {
          delete payload.metaProduccionDia;
        }

        if (produccionTurno !== "") {
          payload.produccionTurno = produccionTurnoNumerica;
        } else {
          // Un campo vacío no debe borrar un dato guardado.
          // Para registrar una producción real de cero, digitar 0.
          delete payload.produccionTurno;
        }
      }

      const response = await axios.post(
        "https://ambiocomserver.onrender.com/api/bitacora/bitacorareplaceall",
        [payload]
      );

      if (
        response.status !== 200 ||
        response.data?.fecha !== data.fecha ||
        response.data?.turno !== data.turno
      ) {
        throw new Error("No se pudo confirmar el registro guardado");
      }

      setSnackbarMessage("Datos guardados correctamente");
      setSnackbarSeverity("success");
      setSnackbarOpen(true);

      // Confirmar nuevamente los datos desde MongoDB.
      omitirAvisoCarga.current = claveConsulta;
      setConsulta((prev) => ({ ...prev, estado: "cargando" }));
      setRecargar((prev) => prev + 1);
    } catch (error) {
      console.error(error);
      setSnackbarMessage(
        error.response?.data?.message || "Error al guardar los datos"
      );
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setIsSaving(false);
    }
  };

  const getOptionsForField = (
    key
  ) => {
    if (key === "analista2") {
      return [
        {
          label: "NO APLICA",
          value: "NO APLICA",
        },
        ...trabajadores,
      ];
    }

    return trabajadores;
  };

  const isFormValid = fields
    .filter(
      (field) => !field.optional
    )
    .every((field) => {
      const val =
        data[field.key];

      return (
        val !== undefined &&
        val !== null &&
        val
          .toString()
          .trim() !== ""
      );
    });

  const handleBlockedFieldClick =
    () => {
      if (!isFechaSelected) {
        setSnackbarMessage(
          "Por favor, seleccione la fecha de reporte primero"
        );

        setSnackbarSeverity(
          "warning"
        );

        setSnackbarOpen(true);
      }
    };

  return (
    <>
      <Grid
        container
        spacing={2}
        sx={{
          marginBottom: 2,
          marginTop: 2,
        }}
      >
        {fields.map((field) => (
          <Grid
            item
            xs={12}
            sm={6}
            md={4}
            key={field.key}
          >
            {field.type ===
              "select" ? (
              <FormControl
                fullWidth
                disabled={!isFechaSelected || isSaving}
                onClick={
                  handleBlockedFieldClick
                }
              >
                <InputLabel>
                  Turno
                </InputLabel>

                <Select
                  value={
                    data[
                    field.key
                    ] || ""
                  }
                  onChange={(e) =>
                    onChange(
                      field.key,
                      e.target.value
                    )
                  }
                  label="Turno"
                >
                  {turnos.map(
                    (turno) => (
                      <MenuItem
                        key={
                          turno.value
                        }
                        value={
                          turno.value
                        }
                      >
                        {
                          turno.label
                        }
                      </MenuItem>
                    )
                  )}
                </Select>
              </FormControl>
            ) : field.type ===
              "date" ? (
              <LocalizationProvider
                dateAdapter={
                  AdapterDateFns
                }
              >
                <DatePicker
                  disabled={isSaving}
                  label={
                    field.label
                  }
                  value={
                    data[
                      field.key
                    ]
                      ? new Date(
                        data[
                        field.key
                        ] +
                        "T00:00:00"
                      )
                      : null
                  }
                  onChange={(
                    newValue
                  ) => {
                    const isoDate =
                      newValue
                        ? formatDateToLocalISO(
                          newValue
                        )
                        : "";

                    onChange(
                      field.key,
                      isoDate
                    );
                  }}
                  renderInput={(
                    params
                  ) => (
                    <TextField
                      sx={{
                        width:
                          "100%",
                        display:
                          "block",
                      }}
                      {...params}
                      fullWidth
                    />
                  )}
                />
              </LocalizationProvider>
            ) : field.type ===
              "autocomplete" ? (
              <Autocomplete
                options={getOptionsForField(
                  field.key
                )}
                getOptionLabel={(
                  option
                ) =>
                  option.label || ""
                }
                value={
                  getOptionsForField(
                    field.key
                  ).find(
                    (opt) =>
                      opt.value ===
                      data[
                      field.key
                      ]
                  ) || null
                }
                onChange={(
                  e,
                  newValue
                ) =>
                  onChange(
                    field.key,
                    newValue
                      ? newValue.value
                      : ""
                  )
                }
                renderInput={(
                  params
                ) => (
                  <TextField
                    {...params}
                    label={
                      field.label
                    }
                    fullWidth
                    onClick={
                      !isFechaSelected
                        ? handleBlockedFieldClick
                        : undefined
                    }
                  />
                )}
                disableClearable={
                  false
                }
                disabled={
                  !isFechaSelected || isSaving || (tieneSeleccion && !consultaLista)
                }
              />
            ) : (
              <TextField
                label={field.label}
                value={
                  data[field.key] ||
                  ""
                }
                onChange={(e) =>
                  onChange(
                    field.key,
                    e.target.value
                  )
                }
                fullWidth
                disabled={
                  !isFechaSelected || isSaving || (tieneSeleccion && !consultaLista)
                }
                onClick={
                  !isFechaSelected
                    ? handleBlockedFieldClick
                    : undefined
                }
              />
            )}
          </Grid>
        ))}
      </Grid>

      {data.fecha &&
        data.turno &&
        grupoProduccion && (
          <Box
            sx={{
              mt: 3,
              mb: 2,
              p: 2.5,
              border:
                "1px solid",
              borderColor:
                "rgba(0, 0, 0, 0.08)",
              borderRadius: 3,
              backgroundColor:
                "rgba(0, 0, 0, 0.012)",
            }}
          >
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
                mb: 1.5,
              }}
            >
              Control de Producción
            </Typography>

            <Grid
              container
              spacing={2}
              alignItems="stretch"
            >
              <Grid
                item
                xs={12}
                sm={6}
                md={4}
              >
                <TextField
                  label="Meta producción del día"
                  type="number"
                  value={
                    metaProduccionDia
                  }
                  onChange={
                    handleMetaProduccionChange
                  }
                  fullWidth
                  disabled={!puedeEditarMeta || bloquearEdicion}
                  inputProps={{
                    min: 0,
                    step: "any",
                  }}
                  sx={
                    puedeEditarMeta
                      ? inputManualSx
                      : inputCalculadoSx
                  }
                />
              </Grid>

              <Grid
                item
                xs={12}
                sm={6}
                md={4}
              >
                <TextField
                  label="Producción del turno"
                  type="number"
                  value={
                    produccionTurno
                  }
                  onChange={
                    handleProduccionTurnoChange
                  }
                  disabled={bloquearEdicion}
                  fullWidth
                  inputProps={{
                    min: 0,
                    step: "any",
                  }}
                  sx={
                    inputManualSx
                  }
                />
              </Grid>

              <Grid
                item
                xs={12}
                sm={6}
                md={4}
              >
                <TextField
                  label="Meta estimada del turno"
                  value={
                    metaProduccionNumerica >
                      0
                      ? formatearNumero(
                        metaProduccionTurno
                      )
                      : ""
                  }
                  fullWidth
                  InputProps={{
                    readOnly: true,
                  }}
                  sx={
                    inputCalculadoSx
                  }
                />
              </Grid>

              <Grid
                item
                xs={12}
                sm={6}
                md={4}
              >
                <TextField
                  label="% Cumplimiento turno"
                  value={
                    metaProduccionNumerica >
                      0
                      ? `${porcentajeCumplimientoTurno.toFixed(
                        1
                      )} %`
                      : ""
                  }
                  fullWidth
                  InputProps={{
                    readOnly: true,
                  }}
                  sx={getCumplimientoSx(
                    porcentajeCumplimientoTurno
                  )}
                />
              </Grid>

              <Grid
                item
                xs={12}
                sm={6}
                md={4}
              >
                <TextField
                  label="Producción acumulada día"
                  value={
                    consultaLista
                      ? formatearNumero(produccionAcumuladaDia)
                      : ""
                  }
                  fullWidth
                  InputProps={{
                    readOnly: true,
                  }}
                  sx={
                    inputCalculadoSx
                  }
                />
              </Grid>

              <Grid
                item
                xs={12}
                sm={6}
                md={4}
              >
                <TextField
                  label="% Cumplimiento del día"
                  value={
                    metaProduccionNumerica >
                      0
                      ? `${porcentajeCumplimientoDia.toFixed(
                        1
                      )} %`
                      : ""
                  }
                  fullWidth
                  InputProps={{
                    readOnly: true,
                  }}
                  sx={getCumplimientoSx(
                    porcentajeCumplimientoDia
                  )}
                />
              </Grid>
            </Grid>
          </Box>
        )}

      {errorConsulta && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => setRecargar((prev) => prev + 1)}>
              Reintentar
            </Button>
          }
        >
          No fue posible consultar la información de la bitácora.
        </Alert>
      )}

      <Box
        sx={{
          display: "flex",
          justifyContent:
            "center",
          mt: 2,
        }}
      >
        <Button
          variant="contained"
          color="primary"
          onClick={handleSave}
          disabled={
            !isFormValid ||
            !consultaLista ||
            isLoading ||
            isSaving ||
            !isFechaSelected
          }
        >
          {isSaving
            ? "Guardando..."
            : isLoading
              ? "Consultando..."
              : existingRecord
                ? "Actualizar información"
                : "Guardar"}
        </Button>
      </Box>

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() =>
          setSnackbarOpen(false)
        }
        anchorOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <Alert
          onClose={() =>
            setSnackbarOpen(false)
          }
          severity={
            snackbarSeverity
          }
          sx={{
            width: "100%",
          }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </>
  );
}

export default HeaderForm;