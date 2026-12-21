
import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Paper,
  Stack,
  Typography,
  IconButton,
  InputAdornment,
} from "@mui/material";
import {
  StorageOutlined,
  CloseRounded,
} from "@mui/icons-material";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import Draggable from "react-draggable";
import Swal from "sweetalert2";

const temaClaro = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#52769b",
    },
    background: {
      paper: "#ffffff",
    },
    text: {
      primary: "#344e6b",
      secondary: "#64748b",
    },
  },
});

const PaperComponent = (props) => {
  return (
    <Draggable
      handle="#draggable-dialog-title"
      cancel={'[class*="MuiDialogContent-root"], button'}
    >
      <Paper {...props} />
    </Draggable>
  );
};

const TanquesModal = ({
  open,
  onClose,
  onSubmit,
  initialData,
}) => {
  const [formData, setFormData] = useState({
    NombreTanque: "",
    Disposicion: "",
    Factor: "",
    VolumenTotal: "",
    GradoAlcoholico: "",
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        NombreTanque: initialData.NombreTanque || "",
        Disposicion: initialData.Disposicion || "",
        Factor: initialData.Factor || "",
        VolumenTotal: initialData.VolumenTotal || "",
        GradoAlcoholico:
          initialData.GradoAlcoholico !== null &&
          initialData.GradoAlcoholico !== undefined
            ? String(initialData.GradoAlcoholico).replace(".", ",")
            : "",
        _id: initialData._id || "",
      });
    } else {
      setFormData({
        NombreTanque: "",
        Disposicion: "",
        Factor: "",
        VolumenTotal: "",
        GradoAlcoholico: "",
        _id: "",
      });
    }
  }, [initialData, open]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleGradoAlcoholicoChange = (e) => {
    const value = e.target.value;

    if (/^\d*[.,]?\d*$/.test(value)) {
      setFormData((prev) => ({
        ...prev,
        GradoAlcoholico: value,
      }));
    }
  };

  const handleSave = () => {
    const {
      NombreTanque,
      Disposicion,
      Factor,
      VolumenTotal,
      GradoAlcoholico,
    } = formData;

    if (
      !NombreTanque ||
      !Disposicion ||
      !Factor ||
      !VolumenTotal ||
      GradoAlcoholico === ""
    ) {
      Swal.fire(
        "Campos incompletos",
        "Todos los campos son obligatorios",
        "warning"
      );

      return;
    }

    const gradoNormalizado = Number(
      String(GradoAlcoholico)
        .trim()
        .replace(",", ".")
    );

    if (
      !Number.isFinite(gradoNormalizado) ||
      gradoNormalizado < 0 ||
      gradoNormalizado > 100
    ) {
      Swal.fire(
        "Grado alcohólico inválido",
        "Ingrese un porcentaje válido entre 0 y 100. Ejemplo: 96,2",
        "warning"
      );

      return;
    }

    onSubmit({
      ...formData,
      GradoAlcoholico: gradoNormalizado,
    });
  };

  const campoSx = {
    "& .MuiOutlinedInput-root": {
      bgcolor: "#fafbfd",
      borderRadius: 2,
      fontSize: 14,
      color: "#344e6b",
      minHeight: 43,

      "& fieldset": {
        borderColor: "#dce3eb",
      },

      "&:hover fieldset": {
        borderColor: "#a8bdd4",
      },

      "&.Mui-focused": {
        bgcolor: "#ffffff",
      },

      "&.Mui-focused fieldset": {
        borderColor: "#7294b5",
        borderWidth: 1.5,
      },
    },

    "& .MuiInputAdornment-root .MuiTypography-root": {
      fontSize: 13,
      color: "#8b9bad",
    },

    "& .MuiFormHelperText-root": {
      fontSize: 11.5,
      color: "#8491a3",
      mx: 0.5,
      mt: 0.7,
    },
  };

  const labelSx = {
    fontSize: 13,
    fontWeight: 500,
    color: "#526176",
    mb: 0.75,
  };

  return (
    <ThemeProvider theme={temaClaro}>
      <Dialog
        open={open}
        onClose={onClose}
        fullWidth
        maxWidth="sm"
        PaperComponent={PaperComponent}
        aria-labelledby="draggable-dialog-title"
        PaperProps={{
          sx: {
            maxWidth: 540,
            borderRadius: 3.5,
            bgcolor: "#ffffff",
            backgroundImage: "none",
            boxShadow: "0 16px 55px rgba(35,52,92,0.15)",
            overflow: "hidden",
          },
        }}
      >
        <DialogTitle
          id="draggable-dialog-title"
          component="div"
          sx={{
            cursor: "move",
            bgcolor: "#edf3fa",
            px: 2.5,
            py: 1.8,
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1.4}
          >
            <Box
              sx={{
                width: 39,
                height: 39,
                borderRadius: 2,
                display: "grid",
                placeItems: "center",
                bgcolor: "#dce8f5",
                color: "#52769b",
                flexShrink: 0,
              }}
            >
              <StorageOutlined sx={{ fontSize: 22 }} />
            </Box>

            <Typography
              component="h2"
              sx={{
                fontSize: 21,
                fontWeight: 600,
                color: "#344e6b",
                flex: 1,
              }}
            >
              {initialData ? "Editar tanque" : "Nuevo tanque"}
            </Typography>

            <IconButton
              onClick={onClose}
              aria-label="Cerrar modal"
              size="small"
              sx={{
                color: "#8291a3",
                "&:hover": {
                  bgcolor: "#dce8f5",
                  color: "#344e6b",
                },
              }}
            >
              <CloseRounded />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent
          sx={{
            px: 2.5,
            pt: "24px !important",
            pb: 1,
          }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "1fr 1.5fr",
              },
              gap: 2.2,
            }}
          >
            <Box>
              <Typography
                component="label"
                htmlFor="tanque-nombre"
                sx={labelSx}
              >
                Nombre del tanque
              </Typography>

              <TextField
                id="tanque-nombre"
                name="NombreTanque"
                value={formData.NombreTanque}
                onChange={handleChange}
                placeholder="300A"
                size="small"
                fullWidth
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      TK-
                    </InputAdornment>
                  ),
                }}
                sx={campoSx}
              />
            </Box>

            <Box>
              <Typography
                component="label"
                htmlFor="tanque-disposicion"
                sx={labelSx}
              >
                Disposición
              </Typography>

              <TextField
                id="tanque-disposicion"
                name="Disposicion"
                value={formData.Disposicion}
                onChange={handleChange}
                placeholder="Uso actual"
                size="small"
                fullWidth
                sx={campoSx}
              />
            </Box>
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, minmax(0, 1fr))",
              },
              gap: 2.2,
              mt: 2.2,
            }}
          >
            <Box>
              <Typography
                component="label"
                htmlFor="tanque-factor"
                sx={labelSx}
              >
                Factor
              </Typography>

              <TextField
                id="tanque-factor"
                name="Factor"
                value={formData.Factor}
                onChange={handleChange}
                placeholder="0"
                size="small"
                fullWidth
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      L/m
                    </InputAdornment>
                  ),
                }}
                sx={campoSx}
              />
            </Box>

            <Box>
              <Typography
                component="label"
                htmlFor="tanque-volumen"
                sx={labelSx}
              >
                Capacidad nominal
              </Typography>

              <TextField
                id="tanque-volumen"
                name="VolumenTotal"
                value={formData.VolumenTotal}
                onChange={handleChange}
                placeholder="0"
                size="small"
                fullWidth
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      L
                    </InputAdornment>
                  ),
                }}
                sx={campoSx}
              />
            </Box>

            <Box sx={{ gridColumn: "1 / -1" }}>
              <Typography
                component="label"
                htmlFor="tanque-grado"
                sx={labelSx}
              >
                Grado alcohólico
              </Typography>

              <TextField
                id="tanque-grado"
                name="GradoAlcoholico"
                value={formData.GradoAlcoholico}
                onChange={handleGradoAlcoholicoChange}
                placeholder="96,2"
                helperText="Admite coma o punto decimal."
                size="small"
                fullWidth
                inputProps={{
                  inputMode: "decimal",
                }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      % v/v
                    </InputAdornment>
                  ),
                }}
                sx={campoSx}
              />
            </Box>
          </Box>
        </DialogContent>

        <DialogActions
          sx={{
            px: 2.5,
            pt: 1.5,
            pb: 2.5,
            gap: 0.8,
          }}
        >
          <Button
            onClick={onClose}
            sx={{
              textTransform: "none",
              fontSize: 14,
              fontWeight: 500,
              borderRadius: 2,
              px: 2,
              py: 0.9,
              color: "#64748b",

              "&:hover": {
                bgcolor: "#f3f6fa",
              },
            }}
          >
            Cancelar
          </Button>

          <Button
            onClick={handleSave}
            variant="contained"
            sx={{
              textTransform: "none",
              fontSize: 14,
              fontWeight: 600,
              borderRadius: 2,
              px: 3,
              py: 0.9,
              bgcolor: "#52769b",
              color: "#ffffff",
              boxShadow: "none",

              "&:hover": {
                bgcolor: "#42678c",
                boxShadow: "none",
              },
            }}
          >
            Guardar
          </Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default TanquesModal;
