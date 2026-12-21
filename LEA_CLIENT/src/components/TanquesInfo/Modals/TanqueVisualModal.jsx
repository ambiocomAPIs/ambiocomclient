
import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Box,
  Typography,
  Grid,
  Paper,
  Divider,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";
import StraightenIcon from "@mui/icons-material/Straighten";
import HeightIcon from "@mui/icons-material/Height";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import ImageNotSupportedOutlinedIcon from "@mui/icons-material/ImageNotSupportedOutlined";
import StorageOutlinedIcon from "@mui/icons-material/StorageOutlined";

import InformacionTanques from "../Data/InformacionTanques.js";

const TANK_IMAGE_SCALE = {
  // "301": 1.08,
  // "401": 0.94,
  // "801A": 1.12,
  // "M-301/801A": 0.98,
};

const DEFAULT_SCALE = 1;

const COLORS = {
  primary: "#173B60",
  secondary: "#64748B",
  border: "#E2E8F0",
  background: "#F8FAFC",
  height: "#B45353",
  diameter: "#2563A0",
  white: "#FFFFFF",
};

const TanqueVisualModal = ({ open, onClose, nombreTanque }) => {
  const tanqueData = InformacionTanques?.[nombreTanque] ?? null;
  const imagePath = tanqueData?.imagen ?? "";
  const dimensiones = tanqueData?.dimensiones ?? {};

  const material = dimensiones?.material ?? "No disponible";
  const altura = dimensiones?.altura ?? "No disponible";
  const diametro = dimensiones?.diametro ?? "No disponible";
  const volumen = dimensiones?.volumen ?? "No disponible";

  const tieneImagen = Boolean(imagePath);
  const imageScale = TANK_IMAGE_SCALE?.[nombreTanque] ?? DEFAULT_SCALE;

  const especificaciones = [
    {
      label: "Material",
      value: material,
      icon: CategoryOutlinedIcon,
      color: COLORS.secondary,
    },
    {
      label: "Altura",
      value: altura,
      icon: HeightIcon,
      color: COLORS.height,
    },
    {
      label: "Diámetro",
      value: diametro,
      icon: StraightenIcon,
      color: COLORS.diameter,
    },
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          overflow: "hidden",
          backgroundColor: COLORS.background,
        },
      }}
    >
      <DialogTitle
        component="div"
        sx={{
          px: { xs: 2, md: 3 },
          py: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: COLORS.white,
          borderBottom: `1px solid ${COLORS.border}`,
          gap: 2,
        }}
      >
        <Box display="flex" alignItems="center" gap={1.8}>
          <Box
            sx={{
              width: 48,
              height: 48,
              flexShrink: 0,
              borderRadius: 2,
              backgroundColor: "#EDF2F7",
              color: COLORS.primary,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <StorageOutlinedIcon sx={{ fontSize: 28 }} />
          </Box>

          <Box>
            <Typography
              sx={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: 1.2,
                color: COLORS.secondary,
                textTransform: "uppercase",
              }}
            >
              Infraestructura / Almacenamiento
            </Typography>

            <Typography
              variant="h5"
              sx={{
                fontWeight: 800,
                color: COLORS.primary,
                lineHeight: 1.25,
              }}
            >
              Tanque {nombreTanque}
            </Typography>

            <Typography
              variant="body2"
              sx={{ color: COLORS.secondary }}
            >
              Visualización técnica y dimensional
            </Typography>
          </Box>
        </Box>

        <IconButton
          onClick={onClose}
          aria-label="Cerrar"
          sx={{
            color: COLORS.secondary,
            backgroundColor: COLORS.background,
            border: `1px solid ${COLORS.border}`,
            "&:hover": {
              backgroundColor: "#E8EDF3",
            },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent
        sx={{
          p: { xs: 1.5, md: 2.5 },
          "&:first-of-type": {
            pt: { xs: 1.5, md: 2.5 },
          },
          backgroundColor: COLORS.background,
        }}
      >
        <Grid container spacing={2} alignItems="stretch">
          {/* VISUALIZACIÓN DEL TANQUE */}

          <Grid item xs={12} md={8}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 1.5, md: 2 },
                borderRadius: 2.5,
                border: `1px solid ${COLORS.border}`,
                backgroundColor: COLORS.white,
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 1.5,
                  gap: 1,
                }}
              >
                <Typography
                  sx={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: 1.2,
                    color: COLORS.secondary,
                  }}
                >
                  VISTA TÉCNICA
                </Typography>

                <Typography
                  sx={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: COLORS.primary,
                    backgroundColor: "#EDF2F7",
                    px: 1.2,
                    py: 0.5,
                    borderRadius: 1,
                  }}
                >
                  {nombreTanque}
                </Typography>
              </Box>

              {tieneImagen ? (
                <Box
                  sx={{
                    position: "relative",
                    width: "100%",
                    height: { xs: 360, sm: 460, md: 530 },
                    overflow: "hidden",
                    borderRadius: 2,
                    backgroundColor: "#FCFDFE",
                    border: "1px solid #EDF1F5",
                    backgroundImage: `
                      linear-gradient(
                        to right,
                        rgba(148,163,184,0.09) 1px,
                        transparent 1px
                      ),
                      linear-gradient(
                        to bottom,
                        rgba(148,163,184,0.09) 1px,
                        transparent 1px
                      )
                    `,
                    backgroundSize: "24px 24px",
                  }}
                >
                  {/* IMAGEN DEL TANQUE */}

                  <Box
                    sx={{
                      position: "absolute",
                      top: "8%",
                      bottom: "15%",
                      left: { xs: "28%", md: "20%" },
                      right: { xs: "5%", md: "8%" },
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Box
                      component="img"
                      src={imagePath}
                      alt={`Tanque ${nombreTanque}`}
                      sx={{
                        width: "100%",
                        height: "100%",
                        objectFit: "contain",
                        objectPosition: "center",
                        transform: `scale(${imageScale})`,
                        transformOrigin: "center",
                        filter:
                          "drop-shadow(0 5px 10px rgba(15,23,42,0.10))",
                        userSelect: "none",
                        pointerEvents: "none",
                      }}
                    />
                  </Box>

                  {/* COTA VERTICAL - ALTURA */}

                  <Box
                    sx={{
                      position: "absolute",
                      left: { xs: 14, md: 26 },
                      top: "8%",
                      bottom: "15%",
                      width: "1.5px",
                      backgroundColor: COLORS.height,

                      "&::before, &::after": {
                        content: '""',
                        position: "absolute",
                        left: "-6px",
                        width: "13px",
                        height: "1.5px",
                        backgroundColor: COLORS.height,
                      },

                      "&::before": {
                        top: 0,
                      },

                      "&::after": {
                        bottom: 0,
                      },
                    }}
                  />

                  {/* ETIQUETA ALTURA */}

                  <Box
                    sx={{
                      position: "absolute",
                      left: { xs: 21, md: 37 },
                      top: "46.5%",
                      transform: "translateY(-50%)",
                      backgroundColor: "rgba(255,255,255,0.96)",
                      border: "1px solid #E8D4D4",
                      borderRadius: 1,
                      px: { xs: 0.8, md: 1.2 },
                      py: 0.7,
                      maxWidth: { xs: "22%", md: "15%" },
                      overflowWrap: "anywhere",
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: COLORS.height,
                      }}
                    >
                      ALTURA
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: { xs: 11, md: 14 },
                        fontWeight: 800,
                        color: COLORS.height,
                        lineHeight: 1.4,
                      }}
                    >
                      {altura}
                    </Typography>
                  </Box>

                  {/* COTA HORIZONTAL - DIÁMETRO */}

                  <Box
                    sx={{
                      position: "absolute",
                      left: { xs: "28%", md: "20%" },
                      right: { xs: "5%", md: "8%" },
                      bottom: 24,
                      height: "1.5px",
                      backgroundColor: COLORS.diameter,

                      "&::before, &::after": {
                        content: '""',
                        position: "absolute",
                        top: "-5px",
                        width: "1.5px",
                        height: "12px",
                        backgroundColor: COLORS.diameter,
                      },

                      "&::before": {
                        left: 0,
                      },

                      "&::after": {
                        right: 0,
                      },
                    }}
                  >
                    {/* ETIQUETA DIÁMETRO */}

                    <Box
                      sx={{
                        position: "absolute",
                        left: "50%",
                        bottom: 10,
                        transform: "translateX(-50%)",
                        backgroundColor: "rgba(255,255,255,0.96)",
                        border: "1px solid #D5E2EF",
                        borderRadius: 1,
                        px: 1.5,
                        py: 0.5,
                        textAlign: "center",
                        maxWidth: "95%",
                        overflowWrap: "anywhere",
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: 10,
                          fontWeight: 600,
                          color: COLORS.diameter,
                        }}
                      >
                        DIÁMETRO
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: { xs: 11, md: 14 },
                          fontWeight: 800,
                          color: COLORS.diameter,
                          lineHeight: 1.4,
                        }}
                      >
                        {diametro}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              ) : (
                <Box
                  sx={{
                    minHeight: { xs: 360, md: 530 },
                    borderRadius: 2,
                    border: `1px dashed ${COLORS.border}`,
                    backgroundColor: COLORS.background,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    px: 3,
                  }}
                >
                  <ImageNotSupportedOutlinedIcon
                    sx={{
                      fontSize: 52,
                      color: "#94A3B8",
                      mb: 1.5,
                    }}
                  />

                  <Typography
                    variant="h6"
                    fontWeight={700}
                    color={COLORS.primary}
                  >
                    No hay imagen disponible
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 0.5 }}
                  >
                    No se encontró una imagen para el tanque{" "}
                    <strong>{nombreTanque}</strong>.
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 0.5 }}
                  >
                    Puedes consultar sus especificaciones en la
                    ficha técnica.
                  </Typography>
                </Box>
              )}

              {tieneImagen && (
                <Typography
                  sx={{
                    mt: 1.2,
                    textAlign: "center",
                    fontSize: 11,
                    color: COLORS.secondary,
                  }}
                >
                  Representación ilustrativa · Sin escala
                </Typography>
              )}
            </Paper>
          </Grid>

          {/* FICHA TÉCNICA */}

          <Grid item xs={12} md={4} sx={{ display: "flex" }}>
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                width: "100%",
                boxSizing: "border-box",
                borderRadius: 2.5,
                border: `1px solid ${COLORS.border}`,
                backgroundColor: COLORS.white,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 800,
                  color: COLORS.primary,
                }}
              >
                Ficha técnica
              </Typography>

              <Typography
                variant="body2"
                sx={{
                  color: COLORS.secondary,
                  mt: 0.3,
                  mb: 2.5,
                }}
              >
                Especificaciones del tanque seleccionado.
              </Typography>

              {/* VOLUMEN */}

              <Box
                sx={{
                  p: 2.2,
                  borderRadius: 2,
                  backgroundColor: "#EFF4F9",
                  border: "1px solid #DCE6F0",
                  borderLeft: `4px solid ${COLORS.primary}`,
                  mb: 2,
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    mb: 0.8,
                  }}
                >
                  <Inventory2OutlinedIcon
                    sx={{
                      color: COLORS.primary,
                      fontSize: 20,
                    }}
                  />

                  <Typography
                    sx={{
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: 0.8,
                      color: COLORS.secondary,
                    }}
                  >
                    VOLUMEN
                  </Typography>
                </Box>

                <Typography
                  sx={{
                    color: COLORS.primary,
                    fontSize: { xs: 25, md: 30 },
                    fontWeight: 800,
                    lineHeight: 1.25,
                    fontVariantNumeric: "tabular-nums",
                    overflowWrap: "anywhere",
                  }}
                >
                  {volumen}
                </Typography>
              </Box>

              {/* ESPECIFICACIONES */}

              <Typography
                sx={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: 1,
                  color: COLORS.secondary,
                  mb: 0.5,
                }}
              >
                CARACTERÍSTICAS TÉCNICAS
              </Typography>

              {especificaciones.map((item, index) => {
                const Icon = item.icon;

                return (
                  <React.Fragment key={item.label}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        py: 2,
                      }}
                    >
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          flexShrink: 0,
                          borderRadius: 1.5,
                          backgroundColor: `${item.color}0D`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Icon
                          sx={{
                            color: item.color,
                            fontSize: 22,
                          }}
                        />
                      </Box>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          sx={{
                            fontSize: 12,
                            color: COLORS.secondary,
                            mb: 0.2,
                          }}
                        >
                          {item.label}
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: 16,
                            fontWeight: 700,
                            color: "#334155",
                            fontVariantNumeric: "tabular-nums",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {item.value}
                        </Typography>
                      </Box>
                    </Box>

                    {index < especificaciones.length - 1 && (
                      <Divider
                        sx={{ borderColor: COLORS.border }}
                      />
                    )}
                  </React.Fragment>
                );
              })}

              {/* REFERENCIAS VISUALES */}

              {tieneImagen && (
                <Box sx={{ mt: "auto", pt: 2.5 }}>
                  <Divider
                    sx={{
                      mb: 2,
                      borderColor: COLORS.border,
                    }}
                  />

                  <Typography
                    sx={{
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: 1,
                      color: COLORS.secondary,
                      mb: 1.5,
                    }}
                  >
                    REFERENCIAS VISUALES
                  </Typography>

                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.2,
                      mb: 1.2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 22,
                        height: 2,
                        backgroundColor: COLORS.height,
                        flexShrink: 0,
                      }}
                    />

                    <Typography
                      variant="body2"
                      sx={{
                        color: COLORS.secondary,
                        fontSize: 12,
                      }}
                    >
                      Altura total del tanque
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 22,
                        height: 2,
                        backgroundColor: COLORS.diameter,
                        flexShrink: 0,
                      }}
                    />

                    <Typography
                      variant="body2"
                      sx={{
                        color: COLORS.secondary,
                        fontSize: 12,
                      }}
                    >
                      Diámetro del tanque
                    </Typography>
                  </Box>
                </Box>
              )}
            </Paper>
          </Grid>
        </Grid>
      </DialogContent>
    </Dialog>
  );
};

export default TanqueVisualModal;
