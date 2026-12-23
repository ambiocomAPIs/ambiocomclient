import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  TextField,
  Box,
  Typography,
  Checkbox,
  Tooltip,
} from "@mui/material";
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank";
import CheckBoxIcon from "@mui/icons-material/CheckBox";
import Autocomplete from "@mui/material/Autocomplete";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
//Contextos
import { useAuth } from "../../../../../utils/Context/AuthContext/AuthContext";
import { useTanques } from "../../../../../utils/Context/TanquesContext";
import {
  CIUDADES_COLOMBIA,
  getCiudadDestinoValue,
  getCiudadDestinoLabel,
} from "../../../utils_Logistica/Catalogo/ciudadesColombia";

const columnasBloqueadas = [
  "volumen_contador_gravimetrico",
  "volumen_ambiocom_contador",
  "diferencia_recibo_cliente",
  "dif_v_netodif_v_desp_bascula_ambiocom",
  "dif_kilos_neto",
  "peso_neto_contador_ambiocom",
  "variacion_peso",
  "variación_volumen",
  "tiempo_neto_cargue_despacho",
  "kilos_peso_neto",
  "diferencia_recibo_cliente_vnetofacturado",
];

const CAMPOS_EDITABLES_LABORATORIO = new Set([
  "densidadlab_alcohol_tanque",
  "grado_alcoholico_lab",
  "temperatura_despacho_contador_ambiocom",
  "lote",
]);

const DENSIDAD_KEY = "densidadlab_alcohol_tanque";
const DENSIDAD_MIN = 0.7;
const DENSIDAD_MAX = 0.9;

const PERSONAL_ANALISTA_KEY = "muestreador_analista_laboratorio";
const PERSONAL_LOGISTICA_KEYS = ["operario_auxiliar_logistica", "responsable_despacho",]; // personal logistica para el select

const SELECT_KEYS = [
  "nombre_conductor",
  "cliente",
  "transportadora",
  "producto",
  PERSONAL_ANALISTA_KEY,
  ...PERSONAL_LOGISTICA_KEYS,
];
const CACHE_PREFIX = "despacho_catalogo_";
const FORM_CACHE_PREFIX = "despacho_form_draft_";
const TIME_KEYS = ["hora_llegada", "hora_salida"];
const DATE_KEYS = [];
const DATETIME_KEYS = ["fecha_entrega"];
const VEHICULO_RECHAZADO_KEY = "vehiculo_rechazado";

const VEHICULO_RECHAZADO_OPTIONS = [
  "EN PLANTA",
  "RECHAZADO AMBIOCOM",
  "APROBADO AMBIOCOM",
  "EN CARGUE",
  "EN TRANSITO",
  "EN CLIENTE",
  "APROBADO POR EL CLIENTE",
  "APROBADO CON OBSERVACIONES",
  "RECHAZADO POR CLIENTE",
];

const ESTADOS_VEHICULO_MANUALES_PROTEGIDOS = new Set([
  "RECHAZADO AMBIOCOM",
  "RECHAZADO POR CLIENTE",
  "APROBADO CON OBSERVACIONES",
]);

const ESTADOS_VEHICULO_AUTOMATICOS = new Set([
  "EN PLANTA",
  "APROBADO AMBIOCOM",
  "EN CARGUE",
  "EN TRANSITO",
  "EN CLIENTE",
  "APROBADO POR EL CLIENTE",
]);

const tieneValor = (v) => {
  if (v == null) return false;
  return String(v).trim() !== "";
};

const tieneNumeroMayorACero = (v) => {
  const n = toNum(v);
  return Number.isFinite(n) && n > 0;
};

const inferirEstadoVehiculo = (lecturas = {}) => {


  if (
    tieneValor(lecturas.hora_llegada) &&
    tieneValor(lecturas.producto) &&
    tieneValor(lecturas.cliente) &&
    tieneValor(lecturas.muestreador_analista_laboratorio) &&
    tieneNumeroMayorACero(lecturas.volumen_despachar) &&
    tieneNumeroMayorACero(lecturas.inicio_contador_ambiocom) &&
    tieneNumeroMayorACero(lecturas.final_contador_ambiocom) &&
    tieneNumeroMayorACero(lecturas.inicio_volumen_ambiocom) &&
    tieneNumeroMayorACero(lecturas.final_volumen_ambiocom) &&
    tieneNumeroMayorACero(lecturas.grado_alcoholico_lab) &&
    tieneNumeroMayorACero(lecturas.densidadlab_alcohol_tanque) &&
    tieneValor(lecturas.tanque_salida) &&
    tieneNumeroMayorACero(lecturas.peso_neto_bascula_ambiocom) &&
    tieneValor(lecturas.hora_salida) &&
    tieneNumeroMayorACero(lecturas.cantidad_recibida_cliente) &&
    tieneNumeroMayorACero(lecturas.kilos_peso_neto) &&
    tieneValor(lecturas[LLEGADA_DESTINO_KEY]) &&
    tieneValor(lecturas[PUNTUALIDAD_CLIENTE_KEY]) &&
    tieneValor(lecturas.número_tornagia) &&
    tieneValor(lecturas.remision_factura)
  ) {
    return "APROBADO POR EL CLIENTE";
  }

  if (
    tieneValor(lecturas.hora_llegada) &&
    tieneValor(lecturas.producto) &&
    tieneValor(lecturas.cliente) &&
    tieneValor(lecturas.muestreador_analista_laboratorio) &&
    tieneNumeroMayorACero(lecturas.volumen_despachar) &&
    tieneNumeroMayorACero(lecturas.inicio_contador_ambiocom) &&
    tieneNumeroMayorACero(lecturas.final_contador_ambiocom) &&
    tieneNumeroMayorACero(lecturas.inicio_volumen_ambiocom) &&
    tieneNumeroMayorACero(lecturas.final_volumen_ambiocom) &&
    tieneNumeroMayorACero(lecturas.grado_alcoholico_lab) &&
    tieneNumeroMayorACero(lecturas.densidadlab_alcohol_tanque) &&
    tieneValor(lecturas.tanque_salida) &&
    tieneNumeroMayorACero(lecturas.peso_neto_bascula_ambiocom) &&
    tieneValor(lecturas.hora_salida) &&
    tieneNumeroMayorACero(lecturas.cantidad_recibida_cliente) &&
    tieneNumeroMayorACero(lecturas.kilos_peso_neto)
  ) {
    return "EN CLIENTE";
  }

  if (
    tieneValor(lecturas.hora_llegada) &&
    tieneValor(lecturas.producto) &&
    tieneValor(lecturas.cliente) &&
    tieneValor(lecturas.muestreador_analista_laboratorio) &&
    tieneNumeroMayorACero(lecturas.volumen_despachar) &&
    tieneNumeroMayorACero(lecturas.inicio_contador_ambiocom) &&
    tieneNumeroMayorACero(lecturas.final_contador_ambiocom) &&
    tieneNumeroMayorACero(lecturas.inicio_volumen_ambiocom) &&
    tieneNumeroMayorACero(lecturas.final_volumen_ambiocom) &&
    tieneNumeroMayorACero(lecturas.grado_alcoholico_lab) &&
    tieneNumeroMayorACero(lecturas.densidadlab_alcohol_tanque) &&
    tieneValor(lecturas.tanque_salida) &&
    tieneNumeroMayorACero(lecturas.peso_neto_bascula_ambiocom) &&
    tieneValor(lecturas.hora_salida) &&
    !tieneNumeroMayorACero(lecturas.cantidad_recibida_cliente) &&
    !tieneNumeroMayorACero(lecturas.kilos_peso_neto)
  ) {
    return "EN TRANSITO";
  }

  if (
    tieneValor(lecturas.hora_llegada) &&
    tieneValor(lecturas.producto) &&
    tieneValor(lecturas.cliente) &&
    tieneValor(lecturas.muestreador_analista_laboratorio) &&
    tieneNumeroMayorACero(lecturas.inicio_contador_ambiocom) &&
    tieneNumeroMayorACero(lecturas.inicio_volumen_ambiocom) &&
    // tieneNumeroMayorACero(lecturas.responsable) &&
    tieneValor(lecturas.tanque_salida) &&
    !tieneNumeroMayorACero(lecturas.kilos_peso_final) &&
    !tieneValor(lecturas.hora_salida)
  ) {
    return "EN CARGUE";
  }

  if (
    tieneValor(lecturas.hora_llegada) &&
    tieneValor(lecturas.producto) &&
    tieneValor(lecturas.muestreador_analista_laboratorio) &&
    !tieneNumeroMayorACero(lecturas.peso_neto_contador_ambiocom) &&
    !tieneNumeroMayorACero(lecturas.volumen_ambiocom_contador) &&
    !tieneNumeroMayorACero(lecturas.volumen_contador_gravimetrico)
  ) {
    return "APROBADO AMBIOCOM";
  }

  if (
    tieneValor(lecturas.hora_llegada) &&
    !tieneValor(lecturas.producto) &&
    !tieneValor(lecturas.muestreador_analista_laboratorio) &&
    !tieneNumeroMayorACero(lecturas.peso_neto_contador_ambiocom) &&
    !tieneNumeroMayorACero(lecturas.volumen_ambiocom_contador) &&
    !tieneNumeroMayorACero(lecturas.volumen_contador_gravimetrico)
  ) { return "EN PLANTA"; }  // probado

  return "";
};

const RESPONSABLE_RECIBO_ROLES = ["developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2",];
const LLEGADA_DESTINO_KEY = "llegada_destino";
const PUNTUALIDAD_CLIENTE_KEY = "puntualidad_en_cliente";

const LLEGADA_DESTINO_OPTIONS = ["PUNTUAL", "RETRASADO"];
const ESTADO_PUNTUALIDAD_OPTIONS = ["PUNTUAL", "RETRASADO"];

const REQUIRED_FIELDS = ["fecha", "responsable", "observaciones"];
const FLETE_FACTURADO_KEY = "flete_facturado";
const CIUDAD_DESTINO_KEY = "ciudad_destino";

const loadCacheMeta = (key) => {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return { data: [], updatedAt: 0 };

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return { data: parsed, updatedAt: 0 };

    return {
      data: Array.isArray(parsed?.data) ? parsed.data : [],
      updatedAt: parsed?.updatedAt ?? 0,
      etag: parsed?.etag ?? null,
    };
  } catch {
    return { data: [], updatedAt: 0 };
  }
};

const saveCacheMeta = (key, payload) => {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(payload));
  } catch (e) {
    console.warn("No se pudo guardar cache", key, e);
  }
};

const isStale = (updatedAt, minutes = 60) => {
  if (!updatedAt) return true;
  return Date.now() - updatedAt > minutes * 60 * 1000;
};

const saveCache = (key, data) => {
  try {
    localStorage.setItem(
      `${CACHE_PREFIX}${key}`,
      JSON.stringify({ data, updatedAt: Date.now() })
    );
  } catch (e) {
    console.warn("No se pudo guardar cache", key, e);
  }
};

const loadFormDraft = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const saveFormDraft = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn("No se pudo guardar draft", e);
  }
};

const clearFormDraft = (key) => {
  try {
    localStorage.removeItem(key);
  } catch { }
};

const normalizeOption = (opt) => {
  if (opt == null) return { value: "", label: "" };
  if (typeof opt === "string" || typeof opt === "number")
    return { value: String(opt), label: String(opt) };

  const value = opt.id ?? opt.value ?? opt.codigo ?? opt._id ?? "";
  const label = opt.nombre ?? opt.label ?? opt.descripcion ?? String(value);
  return { value: String(value), label: String(label) };
};

const toNum = (v) => {
  if (v == null) return 0;
  if (typeof v === "number") return v;

  let s = String(v).trim();
  if (!s) return 0;

  s = s.replace(/\s/g, "");
  const hasComma = s.includes(",");
  const hasDot = s.includes(".");

  if (hasComma && hasDot) {
    if (s.lastIndexOf(",") > s.lastIndexOf("."))
      s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (hasComma) {
    const parts = s.split(",");
    if (parts[1]?.length === 3) s = parts.join("");
    else s = s.replace(",", ".");
  } else if (hasDot) {
    const parts = s.split(".");
    if (parts[1]?.length === 3) s = parts.join("");
  }

  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};

const round = (n, d = 3) => {
  const f = Math.pow(10, d);
  return Math.round((n + Number.EPSILON) * f) / f;
};

const parseHHMMToMinutes = (hhmm) => {
  const s = String(hhmm ?? "").trim();
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
};

const safeStr = (v) => (v == null ? "" : String(v));

const toDateInputValue = (v) => {
  if (!v) return "";

  const s = String(v).trim();
  // Si ya viene en formato correcto: 2026-06-14
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // Si viene como ISO: 2026-06-14T00:00:00.000Z
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 10);
  // Si viene como 25/05/2026 o 25-05-2026
  const match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (match) {
    const [, dd, mm, yyyy] = match;
    return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
  }

  return "";
};

const normalizeHHMM = (v) => {
  const s = String(v ?? "").trim();
  if (!s) return "";

  const match = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (!match) return "";

  const hh = Number(match[1]);
  const mm = Number(match[2]);

  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return "";
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return "";

  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};

const toDateTimeLocalInputValue = (v) => {
  if (!v) return "";

  const s = String(v).trim();

  // Acepta: 2026-06-22 14:00
  if (/^\d{4}-\d{2}-\d{2}\s\d{1,2}:\d{2}$/.test(s)) {
    const [date, time] = s.split(" ");
    const cleanTime = normalizeHHMM(time);
    return cleanTime ? `${date}T${cleanTime}` : "";
  }

  // Acepta: 2026-06-22T14:00
  if (/^\d{4}-\d{2}-\d{2}T\d{1,2}:\d{2}$/.test(s)) {
    const [date, time] = s.split("T");
    const cleanTime = normalizeHHMM(time);
    return cleanTime ? `${date}T${cleanTime}` : "";
  }

  // Acepta ISO largo: 2026-06-22T14:00:00.000Z
  if (/^\d{4}-\d{2}-\d{2}T\d{1,2}:\d{2}/.test(s)) {
    const date = s.slice(0, 10);
    const time = normalizeHHMM(s.slice(11, 16));
    return time ? `${date}T${time}` : "";
  }

  // Compatibilidad con datos viejos que solo venían como fecha
  const dateOnly = toDateInputValue(s);
  if (dateOnly) return `${dateOnly}T00:00`;

  return "";
};

const toDateTimeStringValue = (v) => {
  const inputValue = toDateTimeLocalInputValue(v);
  if (!inputValue) return "";

  // Convierte: 2026-06-22T14:00
  // En:       2026-06-22 14:00
  return inputValue.replace("T", " ");
};

const pad2 = (n) => String(n).padStart(2, "0");

const buildTimeOptions = (stepMinutes = 15) => {
  const out = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += stepMinutes) {
      out.push(`${h}:${pad2(m)}`);
    }
  }
  return out;
};

// ===================================  CALCULOS FORMULAS PARA CELDAS CALCULADAS  =========================================
const FORMULAS = {
  volumen_contador_gravimetrico: (L) =>
    round(
      toNum(L.densidadlab_alcohol_tanque) === 0
        ? 0.0001
        : toNum(L.peso_neto_contador_ambiocom) /
        toNum(L.densidadlab_alcohol_tanque),
      2
    ),

  peso_neto_contador_ambiocom: (L) =>
    round(
      toNum(L.final_contador_ambiocom) - toNum(L.inicio_contador_ambiocom) + toNum(L.tanque_adicional_contador_ambiocom),
      2
    ),

  volumen_ambiocom_contador: (L) =>
    round(
      toNum(L.final_volumen_ambiocom) - toNum(L.inicio_volumen_ambiocom) + toNum(L.tanque_adicional_volumen_ambiocom),
      2
    ),

  tiempo_neto_cargue_despacho: (L) => {
    const a = parseHHMMToMinutes(L.hora_llegada);
    const b = parseHHMMToMinutes(L.hora_salida);
    if (a == null || b == null) return 0;
    const diff = b - a;
    if (diff < 0) return 0;
    return round(diff / 60, 1);
  },

  kilos_peso_neto: (L) =>
    round(toNum(L.kilos_peso_inicial) - toNum(L.kilos_peso_final), 3),

  variacion_peso: (L) =>
    round(
      toNum(L.peso_neto_bascula_ambiocom) -
      toNum(L.peso_neto_contador_ambiocom),
      2
    ),

  variación_volumen: (L) =>
    round(toNum(L.volumen_ambiocom_contador) - toNum(L.volumen_despachar), 3),

  dif_kilos_neto: (L) =>
    round(
      toNum(L.kilos_peso_inicial) -
      toNum(L.kilos_peso_final) -
      toNum(L.peso_neto_bascula_ambiocom),
      2
    ),

  diferencia_recibo_cliente_vnetofacturado: (L) =>
    round(toNum(L.cantidad_recibida_cliente) - toNum(L.volumen_despachar), 3),

  diferencia_recibo_cliente: (L) =>
    round(
      toNum(L.densidadlab_alcohol_tanque) === 0
        ? 0.0001
        : toNum(L.cantidad_recibida_cliente) - toNum(L.peso_neto_contador_ambiocom) /
        toNum(L.densidadlab_alcohol_tanque)
      ,
      2
    ),

  dif_v_netodif_v_desp_bascula_ambiocom: (L) =>
    round(
      toNum(L.cantidad_recibida_cliente) === 0
        ? 0.0001
        : toNum(L.volumen_ambiocom_contador) /
        toNum(L.cantidad_recibida_cliente),
      2
    ),
};

// =========================================================================================================================

const recalcBloqueadas = (lecturas) => {
  const next = { ...(lecturas ?? {}) };
  for (const key of columnasBloqueadas) {
    const fn = FORMULAS[key];
    if (!fn) continue;
    next[key] = fn(next);
  }
  return next;
};

const IngresoDataDespachoModal = ({
  open,
  onClose,
  onSave,
  columnas = [],
  form: externalForm,
  setForm: _setExternalForm,
  isEdit = false,
}) => {
  void _setExternalForm;

  const CLIENTES_URL = "https://ambiocomserver.onrender.com/api/clienteslogistica";
  const TRANSPORTADORAS_URL = "https://ambiocomserver.onrender.com/api/transportadoraslogistica";
  const PRODUCTOS_URL = "https://ambiocomserver.onrender.com/api/alcoholesdespacho";

  // =============   Contextos   ===============================
  const { rol, loadingAuth, isAuth } = useAuth();
  const { tanques, loading: loadingTanques } = useTanques();
  //============================================================
  const roleNorm = String(rol || "")
    .toLowerCase()
    .trim();

  const canEditResponsableRecibo = isAuth && RESPONSABLE_RECIBO_ROLES.includes(roleNorm);

  // El formulario se administra localmente dentro del modal.
  // Así, cada tecla ya no obliga a renderizar nuevamente toda la tabla del componente padre.
  const cloneForm = (source) => ({
    ...(source ?? {}),
    fecha: source?.fecha ?? "",
    responsable: source?.responsable ?? "",
    observaciones: source?.observaciones ?? "",
    lecturas: { ...(source?.lecturas ?? {}) },
  });

  const [form, setForm] = useState(() => cloneForm(externalForm));

  const [fieldErrors, setFieldErrors] = useState({});
  const [catalogos, setCatalogos] = useState({
    conductores: [],
    clientes: [],
    transportadoras: [],
    productos: [],
    personalAnalistas: [],
    personalLogistica: [],
  });
  const [saving, setSaving] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const formCacheKey = !isEdit
    ? `${FORM_CACHE_PREFIX}${form?.id ?? form?.id_despacho ?? "nuevo"}`
    : null;

  const timeOptions = useMemo(() => buildTimeOptions(15), []);

  const handleChangeLectura = (key, value) => {
    setForm((prev) => {
      const lecturasPrev = prev?.lecturas ?? {};

      let nextLecturas = {
        ...lecturasPrev,
        [key]: value,
      };

      if (String(key).endsWith("__input")) {
        return {
          ...prev,
          lecturas: nextLecturas,
        };
      }

      if (key !== VEHICULO_RECHAZADO_KEY) {
        const estadoActual = String(
          lecturasPrev?.[VEHICULO_RECHAZADO_KEY] ?? ""
        ).trim();

        const estadoManualProtegido =
          ESTADOS_VEHICULO_MANUALES_PROTEGIDOS.has(estadoActual);

        if (!estadoManualProtegido) {
          const estadoAutomatico = inferirEstadoVehiculo(nextLecturas);

          if (estadoAutomatico) {
            nextLecturas[VEHICULO_RECHAZADO_KEY] = estadoAutomatico;
          } else if (ESTADOS_VEHICULO_AUTOMATICOS.has(estadoActual)) {
            nextLecturas[VEHICULO_RECHAZADO_KEY] = "";
          }
        }
      }
      nextLecturas = recalcBloqueadas(nextLecturas);

      return {
        ...prev,
        lecturas: nextLecturas,
      };
    });
  };
  //tanques desde el contexto para el select

  const tanquesArray = useMemo(() => {
    // por si el contexto trae: []  o  {data: []}  o  {tanques: []}
    if (Array.isArray(tanques)) return tanques;
    if (Array.isArray(tanques?.data)) return tanques.data;
    if (Array.isArray(tanques?.tanques)) return tanques.tanques;
    return [];
  }, [tanques]);

  const tanquesOptions = useMemo(() => {
    return tanquesArray
      .map((t) => {
        const nombre = String(
          t?.NombreTanque ?? t?.nombreTanque ?? t?.nombre_tanque ?? ""
        ).trim();
        return { value: nombre, label: nombre };
      })
      .filter((o) => o.value);
  }, [tanquesArray]);

  // *****  Cuando son mezcla de tanques, crear un string con el nombre de los tanques **************
  const parseTanquesString = (v) => {
    // Acepta: "301/801A" o "M-301/801A"
    const s = String(v ?? "").trim();
    if (!s) return [];
    const withoutPrefix = s.startsWith("M-") ? s.slice(2) : s;
    return withoutPrefix
      .split("/")
      .map((x) => x.trim())
      .filter(Boolean);
  };

  const buildTanquesString = (names) => {
    const clean = (names ?? [])
      .map((x) => String(x ?? "").trim())
      .filter(Boolean);

    if (clean.length === 0) return "";
    if (clean.length === 1) return clean[0];
    return `M-${clean.join("/")}`;
  };

  const selectedTanques = useMemo(() => {
    const names = parseTanquesString(form?.lecturas?.tanque_salida);
    const byValue = new Map(tanquesOptions.map((o) => [o.value, o]));
    return names.map((n) => byValue.get(n) ?? { value: n, label: n });
  }, [form?.lecturas?.tanque_salida, tanquesOptions]);
  // ****************************************************************
  const canRoleEditColumn = (col) => {

    if (roleNorm === "laboratorio") {
      return !columnasBloqueadas.includes(col.key) &&
        CAMPOS_EDITABLES_LABORATORIO.has(col.key);
    }

    if (!isAuth || !roleNorm) return false;
    // CONTROL ESPECÍFICO PARA FLETE FACTURADO
    if (col.key === FLETE_FACTURADO_KEY) {
      const ROLES_FLETE_FACTURADO = ["developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "torrecontrollogistica"];
      return ROLES_FLETE_FACTURADO.includes(roleNorm);
    }
    // calculadas => siempre bloqueadas
    if (columnasBloqueadas.includes(col.key)) return false;
    // rolesDigitables viene de tu colección de columnas
    const roles = Array.isArray(col.rolesDigitables) ? col.rolesDigitables : [];
    return roles.map((r) => String(r).toLowerCase().trim()).includes(roleNorm);
  };

  const getItems = (key) => {
    if (key === "nombre_conductor") return catalogos.conductores;
    if (key === "cliente") return catalogos.clientes;
    if (key === "transportadora") return catalogos.transportadoras;
    if (key === "producto") return catalogos.productos;
    if (key === PERSONAL_ANALISTA_KEY) return catalogos.personalAnalistas ?? [];
    if (PERSONAL_LOGISTICA_KEYS.includes(key))
      return catalogos.personalLogistica ?? [];
    return [];
  };

  // helper para validar digitacion en celdas con select

  // campo para validr rango de densidad 
  const validateDensidad = (value) => {
    const text = String(value ?? "").trim();
    if (!text) return "";

    const n = Number(text.replace(",", "."));
    if (!Number.isFinite(n)) return `La densidad debe ser numérica`;
    if (n < DENSIDAD_MIN || n > DENSIDAD_MAX) {
      return `El rango debe estar entre ${DENSIDAD_MIN} y ${DENSIDAD_MAX}`;
    }

    return "";
  };

  const validateSelectValue = (key, inputValue, options) => {
    const text = String(inputValue ?? "").trim();
    if (!text) return "";

    const exists = (options ?? []).some(
      (opt) =>
        String(opt?.value ?? "").trim().toLowerCase() === text.toLowerCase() ||
        String(opt?.label ?? "").trim().toLowerCase() === text.toLowerCase()
    );

    return exists ? "" : "El valor debe ser seleccionado";
  };

  const setFieldError = (key, message) => {
    setFieldErrors((prev) => {
      if (prev?.[key] === message) return prev;
      return {
        ...prev,
        [key]: message,
      };
    });
  };

  const clearFieldError = (key) => {
    setFieldErrors((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, key)) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const refreshCatalogos = async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    try {
      const [conductoresRaw, clientesRaw, transportadorasRaw] =
        await Promise.all([
          axios.get("https://ambiocomserver.onrender.com/api/conductores", {
            withCredentials: true,
          }),
          axios.get(CLIENTES_URL, {
            withCredentials: true,
          }),
          axios.get(TRANSPORTADORAS_URL, {
            withCredentials: true,
          }),
        ]);

      const conductores = (conductoresRaw.data ?? []).map((c) => {
        const nombre = String(`${c.nombres ?? ""} ${c.apellidos ?? ""}`).trim();

        return {
          value: nombre, // lo que guardas en lecturas.nombre_conductor
          label: `${nombre} - ${c.placaVehiculo ?? ""} - ${c.carroseria ?? ""
            }`.trim(),
          placa: String(c.placaVehiculo ?? "").trim(),
          remolque: String(c.remolque ?? c.placaRemolque ?? "").trim(), // ajusta al nombre real en tu API
          carroceria: String(c.carroseria ?? "").trim(),
        };
      });

      // ✅ SOLO el campo "cliente" (y quitar duplicados)
      const clientesDB = Array.isArray(clientesRaw.data)
        ? clientesRaw.data
        : [];
      const clientes = Array.from(
        new Set(
          clientesDB.map((x) => String(x?.cliente ?? "").trim()).filter(Boolean)
        )
      )
        .sort((a, b) => a.localeCompare(b, "es"))
        .map((name) => ({ value: name, label: name }));

      const transportadorasDB = Array.isArray(transportadorasRaw.data)
        ? transportadorasRaw.data
        : [];

      const transportadoras = Array.from(
        new Set(
          transportadorasDB
            .map((x) => String(x?.nombreTransportadora ?? "").trim())
            .filter(Boolean)
        )
      )
        .sort((a, b) => a.localeCompare(b, "es"))
        .map((name) => ({ value: name, label: name }));

      setCatalogos((prev) => ({
        ...prev,
        conductores,
        clientes,
        transportadoras,
      }));

      // si el conductor actual no existe, lo limpia (tu lógica)
      setForm((prev) => {
        const actual = prev?.lecturas?.nombre_conductor ?? "";
        const existe = conductores.some((c) => c.value === actual);
        if (existe) return prev;
        return {
          ...prev,
          lecturas: { ...prev.lecturas, nombre_conductor: "" },
        };
      });

      // cache
      saveCache("conductores", conductores);
      saveCache("clientes", clientes);
      saveCache("transportadoras", transportadoras);
    } catch (e) {
      console.warn("Error refrescando catálogos, usando cache", e);
    }
  };

  const refreshPersonal = async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    try {
      const res = await axios.get(
        "https://ambiocomserver.onrender.com/api/personal",
        { withCredentials: true }
      );
      const personal = Array.isArray(res.data) ? res.data : [];

      // OJO: usa exactamente los valores de tu BD
      const personalAnalistas = personal
        .filter((p) => String(p.area ?? "").trim() === "Laboratorio")
        .map((p) => {
          const n = String(p?.nombres ?? "").trim();
          return { value: n, label: n };
        })
        .filter((o) => o.value);

      const personalLogistica = personal
        .filter((p) => String(p.area ?? "").trim() === "Logistica")
        .map((p) => {
          const n = String(p?.nombres ?? "").trim();
          return { value: n, label: n };
        })
        .filter((o) => o.value);

      setCatalogos((prev) => ({
        ...prev,
        personalAnalistas,
        personalLogistica,
      }));

      setForm((prev) => {
        const lect = prev?.lecturas ?? {};
        const next = { ...lect };

        const exists = (opts, v) => (opts ?? []).some((o) => o.value === v);

        // analistas
        if (
          next[PERSONAL_ANALISTA_KEY] &&
          !exists(personalAnalistas, next[PERSONAL_ANALISTA_KEY])
        ) {
          next[PERSONAL_ANALISTA_KEY] = "";
        }

        // logistica
        for (const k of PERSONAL_LOGISTICA_KEYS) {
          if (next[k] && !exists(personalLogistica, next[k])) {
            next[k] = "";
          }
        }

        return { ...prev, lecturas: next };
      });
    } catch (e) {
      console.warn("Error refrescando personal", e);
    }
  };

  const CAMPOS_PERMITEN_DECIMALES = [
    "densidadlab_alcohol_tanque",
    "grado_alcoholico_lab",
    "cantidad_recibida_cliente",
    "temperatura_despacho_contador_ambiocom",
    "observaciones",
  ];

  // funcion bloquea . ,
  const bloquearPegado = (key) => (e) => {
    if (CAMPOS_PERMITEN_DECIMALES.includes(key)) return;
    const texto = e.clipboardData.getData("text");
    if (texto.includes(".") || texto.includes(",")) {
      e.preventDefault();
    }
  };

  const bloquearPuntoYComa = (key) => (e) => {
    if (CAMPOS_PERMITEN_DECIMALES.includes(key)) return;

    if (e.key === "." || e.key === ",") {
      e.preventDefault();
    }
  };

  const mapProductosToOptions = (arr) =>
    (arr ?? []).map((p) => ({
      value: String(p?.tipoProducto ?? ""),
      label: String(p?.tipoProducto ?? ""),
    }));

  const refreshProductosTTL = async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    const cached = loadCacheMeta("productos");
    if (!isStale(cached.updatedAt, 60) && cached.data.length) return;

    try {
      const res = await axios.get(PRODUCTOS_URL, { withCredentials: true });
      const raw = Array.isArray(res.data) ? res.data : res.data?.data ?? [];
      const productos = mapProductosToOptions(raw);

      setCatalogos((prev) => ({ ...prev, productos }));
      saveCacheMeta("productos", { data: productos, updatedAt: Date.now() });
    } catch (e) {
      console.warn("No pude refrescar productos, usando cache", e);
    }
  };

  useEffect(() => {
    if (!open) return;

    setForm(cloneForm(externalForm));
    setFieldErrors({});
    setSaving(false);

  }, [open, externalForm, isEdit]);

  useEffect(() => {
    if (!open) return;

    const conductores = loadCacheMeta("conductores").data;
    const clientes = loadCacheMeta("clientes").data;
    const transportadoras = loadCacheMeta("transportadoras").data;
    const productos = loadCacheMeta("productos").data;

    setCatalogos((prev) => ({
      ...prev,
      conductores,
      clientes,
      transportadoras,
      productos,
    }));

    if (!isEdit) {
      const draft = loadFormDraft(formCacheKey);
      if (draft) {
        setForm((prev) => ({
          ...prev,
          ...draft,
          lecturas: {
            ...(prev?.lecturas ?? {}),
            ...(draft?.lecturas ?? {}),
          },
        }));
      }
    }

    // refreshCatalogos();
    // refreshPersonal();
    // refreshProductosTTL();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open || loadingAuth || !isAuth) return;

    refreshCatalogos();
    refreshPersonal();
    refreshProductosTTL();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, loadingAuth, isAuth]);

  useEffect(() => {
    if (!open) return;
    if (isEdit) return;

    setForm((prev) => {
      const lecturas = prev?.lecturas ?? {};
      const actual = String(lecturas?.[VEHICULO_RECHAZADO_KEY] ?? "").trim();

      // Si ya tiene estado por draft o por edición manual, no lo piso
      if (actual) return prev;

      const estadoAutomatico = inferirEstadoVehiculo(lecturas);

      if (!estadoAutomatico) return prev;

      return {
        ...prev,
        lecturas: {
          ...lecturas,
          [VEHICULO_RECHAZADO_KEY]: estadoAutomatico,
        },
      };
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit]);

  useEffect(() => {
    if (!open) return;

    setForm((prev) => {
      const lecturas = prev?.lecturas ?? {};

      const nextLecturas = { ...lecturas };

      if (
        nextLecturas?.[LLEGADA_DESTINO_KEY] == null ||
        String(nextLecturas?.[LLEGADA_DESTINO_KEY]).trim() === ""
      ) {
        nextLecturas[LLEGADA_DESTINO_KEY] = "PUNTUAL";
      }

      if (
        nextLecturas?.[PUNTUALIDAD_CLIENTE_KEY] == null ||
        String(nextLecturas?.[PUNTUALIDAD_CLIENTE_KEY]).trim() === ""
      ) {
        nextLecturas[PUNTUALIDAD_CLIENTE_KEY] = "PUNTUAL";
      }

      return {
        ...prev,
        lecturas: nextLecturas,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;

    setForm((prev) => {
      const lecturas = prev?.lecturas ?? {};

      if (typeof lecturas?.[FLETE_FACTURADO_KEY] === "boolean") return prev;

      return {
        ...prev,
        lecturas: {
          ...lecturas,
          [FLETE_FACTURADO_KEY]: false,
        },
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (isEdit) return; // ✅ no guardar draft en edición
    if (!formCacheKey) return; // ✅ seguridad

    const t = setTimeout(() => saveFormDraft(formCacheKey, form), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, form, formCacheKey, isEdit]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      if (open) refreshCatalogos();
      if (open) refreshProductosTTL();
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const columnasOrdenadas = useMemo(() => columnas, [columnas]);

  const sxFieldBase = {
    "& .MuiInputBase-root": {
      minHeight: 56,
    },

    "& .MuiFormHelperText-root": {
      minHeight: 16,
      height: 16,
      lineHeight: "16px",
      marginTop: "2px",
      marginLeft: "4px",
      marginRight: "4px",
      fontSize: "10px",

      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
    },
  };
  const sxAllowed = {
    ...sxFieldBase,

    "& .MuiOutlinedInput-root fieldset": {
      borderWidth: 2,
      borderColor: "orange",
    },

    "& .MuiOutlinedInput-root:hover fieldset": {
      borderColor: "orange",
    },

    "& .MuiOutlinedInput-root.Mui-focused fieldset": {
      borderColor: "orange",
    },
  };

  const sxDisabled = {
    ...sxFieldBase,
    backgroundColor: "#f5f5f5",
  };

  const COLUMN_RENDER_ORDER = [
    "transportadora",
    "nombre_conductor",
    "placa",
    "remolque",
    "hora_llegada",
    "cliente",
    "ciudad_destino",
    "producto",
    "fecha_entrega",
    "__RESPONSABLE_RECIBO__",
    "operario_auxiliar_logistica", // responsable cargue
    "volumen_despachar",
    "tanque_salida",
    "grado_alcoholico_lab",
    "densidadlab_alcohol_tanque",
    "vehiculo_rechazado",
    "agua_tratada",
    "brazo_despacho",
    "inicio_contador_ambiocom",
    "final_contador_ambiocom",
    "tanque_adicional_contador_ambiocom",
    "peso_neto_contador_ambiocom",
    "volumen_contador_gravimetrico",
    "inicio_volumen_ambiocom",
    "final_volumen_ambiocom",
    "tanque_adicional_volumen_ambiocom",
    "volumen_ambiocom_contador",
    "temperatura_despacho_contador_ambiocom",
    "muestreador_analista_laboratorio",
    "numeracion_precintos_instalados",
    "peso_neto_bascula_ambiocom",
    "variacion_peso",
    "variación_volumen",
    "tiquete_bascula",
    "hora_salida",
    "responsable_despacho",
    "tiempo_neto_cargue_despacho",
    "orden_fabricacion",
    "remision_factura",
    "número_tornagia",
    "cantidad_recibida_cliente",
    "kilos_peso_inicial",
    "kilos_peso_final",
    "kilos_peso_neto",
    "diferencia_recibo_cliente_vnetofacturado",
    "diferencia_recibo_cliente",
    "dif_v_netodif_v_desp_bascula_ambiocom",
    "dif_kilos_neto",
    "llegada_destino",
    "puntualidad_en_cliente",
    "costo_transporte",
    "factura_proveedor",
    "entrada_orden_compra",
    "flete_facturado",
    "lote",
    "__OBSERVACIONES__",
  ];

  const buildRenderPlan = (cols) => {
    const byKey = new Map((cols ?? []).map((c) => [c.key, c]));
    const used = new Set();

    const plan = [];

    // Primero, todo lo definido en tu secuencia
    for (const k of COLUMN_RENDER_ORDER) {
      if (k === "__RESPONSABLE_RECIBO__") {
        plan.push({ type: "fixed_responsable" });
        continue;
      }
      if (k === "__OBSERVACIONES__") {
        plan.push({ type: "fixed_observaciones" });
        continue;
      }

      const col = byKey.get(k);
      if (col) {
        plan.push({ type: "col", col });
        used.add(k);
      }
    }

    // si hay columnas nuevas, que no estan definidas en la secuencia, listar despues de..
    for (const c of cols ?? []) {
      if (!used.has(c.key)) plan.push({ type: "col", col: c });
    }

    return plan;
  };

  const renderPlan = useMemo(
    () => buildRenderPlan(columnasOrdenadas),
    [columnasOrdenadas]
  );

  // con esta condicion validamos si esta asociada remision o factura si no, inhabilite el check
  const faltaRemisionFactura = !String(form?.lecturas?.remision_factura ?? "").trim();

  return (
    <Dialog
      open={open}
      onClose={(event, reason) => {
        if (saving) return;
        if (reason === "backdropClick" || reason === "escapeKeyDown") return;
        onClose();
      }}
      fullWidth
      maxWidth="xl"
      scroll="paper"
      sx={{
        "& .MuiDialog-paper": {
          width: "99%",
          maxWidth: "1400px",
          height: "90vh",
          borderRadius: 2,
          overflow: "hidden",
        },
      }}
    >
      <DialogTitle
        sx={{
          pb: 1,
          borderBottom: "1px solid rgba(0,0,0,0.08)",
          background:
            "linear-gradient(135deg, rgba(175, 235, 168, 0.65) 0%, rgba(187,222,251,0.95) 100%)",
          flexShrink: 0,
        }}
      >
        <Typography variant="h6" fontWeight={700}>
          {isEdit ? "Editar Despacho (Modo edición)" : "Registrar un Nuevo Despacho"}
          {!isOnline ? " (sin internet)" : ""}
        </Typography>

        <Typography variant="body2" sx={{ opacity: 0.75 }}>
          Registro y control de despacho de alcoholes
        </Typography>
      </DialogTitle>

      <DialogContent
        sx={{
          pt: 2.5,
          overflowY: "auto",
          backgroundColor: "#f8fafc",
        }}
      >        {/* ✅ mientras el AuthContext resuelve /me */}
        {loadingAuth ? (
          <Box py={2}>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>
              Cargando sesión...
            </Typography>
          </Box>
        ) : (
          <>
            {!isAuth || !roleNorm ? (
              <Box py={2}>
                <Typography variant="body2" color="error">
                  No hay sesión válida. No se puede editar.
                </Typography>
              </Box>
            ) : (
              <></>
            )}

            <Grid
              container
              columnSpacing={1}
              rowSpacing={0.5}
              mt={1}
              alignItems="flex-start"
            >
              {/* ✅ 1) Fecha SIEMPRE primero */}
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  type="date"
                  label="Fecha *"
                  InputLabelProps={{ shrink: true }}
                  value={form.fecha || ""}
                  onChange={(e) => {
                    setForm({ ...form, fecha: e.target.value });

                    if (e.target.value) {
                      clearFieldError("fecha");
                    }
                  }}
                  error={!!fieldErrors.fecha}
                  helperText={fieldErrors.fecha || " "}
                  sx={sxFieldBase}
                />
              </Grid>

              {renderPlan.map((item, idx) => {
                if (item.type === "fixed_responsable") {
                  const isDisabled = !canEditResponsableRecibo;
                  const sxField = !isDisabled ? sxAllowed : sxDisabled;

                  const options = catalogos.personalLogistica ?? [];

                  const valueObj =
                    options.find(
                      (opt) => opt.value === (form.responsable ?? "")
                    ) || null;

                  return (
                    <Grid item xs={6} md={2} key={`fixed_responsable_${idx}`}>
                      <Autocomplete
                        disableClearable={false}
                        forcePopupIcon
                        options={options}
                        value={valueObj}
                        inputValue={form?.responsable__input ?? form?.responsable ?? ""}
                        isOptionEqualToValue={(option, value) =>
                          option.value === value.value
                        }
                        getOptionLabel={(option) => option?.label ?? ""}
                        onChange={(event, newValue) => {
                          if (isDisabled) return;

                          setForm((prev) => ({
                            ...prev,
                            responsable: newValue?.value ?? "",
                            responsable__input: newValue?.label ?? newValue?.value ?? "",
                          }));

                          if (newValue?.value) {
                            clearFieldError("responsable");
                          } else {
                            setFieldError("responsable", "El responsable es obligatorio");
                          }
                        }}
                        onInputChange={(event, newInputValue, reason) => {
                          if (isDisabled) return;

                          setForm((prev) => ({
                            ...prev,
                            responsable__input: newInputValue,
                          }));

                          if (reason === "input") {
                            const msg = validateSelectValue("responsable", newInputValue, options);
                            if (msg) setFieldError("responsable", msg);
                            else clearFieldError("responsable");
                          }

                          if (reason === "clear") {
                            setForm((prev) => ({
                              ...prev,
                              responsable: "",
                              responsable__input: "",
                            }));
                            setFieldError("responsable", "El responsable es obligatorio");
                          }
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Responsable de recibo *"
                            fullWidth
                            disabled={isDisabled}
                            sx={sxField}
                            error={!!fieldErrors.responsable}
                            helperText={fieldErrors.responsable || " "}
                          />
                        )}
                      />
                    </Grid>
                  );
                }

                if (item.type === "fixed_observaciones") {
                  return (
                    <Grid item xs={12} key={`fixed_observaciones_${idx}`}>
                      <Box
                        sx={{
                          mt: 1,
                          p: 2,
                          border: "1px solid rgba(0,0,0,0.08)",
                          borderRadius: 2,
                          backgroundColor: "#ffffff",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                        }}
                      >
                        <Typography
                          variant="subtitle2"
                          sx={{ mb: 1.5, fontWeight: 700, color: "#1A237E" }}
                        >
                          Observaciones
                        </Typography>

                        <TextField
                          fullWidth
                          multiline
                          minRows={4}
                          label="Observaciones *"
                          value={form.observaciones ?? ""}
                          onChange={(e) => {
                            setForm({ ...form, observaciones: e.target.value });

                            if (e.target.value.trim()) {
                              clearFieldError("observaciones");
                            }
                          }}
                          error={!!fieldErrors.observaciones}
                          helperText={fieldErrors.observaciones || ""}
                          sx={{
                            "& .MuiInputBase-root": {
                              backgroundColor: "#fff",
                              alignItems: "flex-start",
                            },
                          }}
                        />
                      </Box>
                    </Grid>
                  );
                }

                const c = item.col;

                const esSelect = SELECT_KEYS.includes(c.key);
                const esHora = TIME_KEYS.includes(c.key);
                const esFecha = DATE_KEYS.includes(c.key);
                const esFechaHora = DATETIME_KEYS.includes(c.key);
                const esCiudadDestino = c.key === CIUDAD_DESTINO_KEY;
                const esVehiculoRechazado = c.key === VEHICULO_RECHAZADO_KEY; // evalua si fue rechazado
                const esLlegadaDestino = c.key === LLEGADA_DESTINO_KEY; // evalua si llego al destino el vehiculo
                const esPuntualidadCliente = c.key === PUNTUALIDAD_CLIENTE_KEY;
                const esTanqueSalida = c.key === "tanque_salida"; // evalua que la lista select se renderizara en la columna con esta key
                const items = esSelect ? getItems(c.key) : [];
                const esNombreConductor = c.key === "nombre_conductor";
                const esFleteFacturado = c.key === FLETE_FACTURADO_KEY;
                const isRequired = (key) => REQUIRED_FIELDS.includes(key); // campos requeridos
                const esDensidad = c.key === DENSIDAD_KEY;

                const allowedByRole = canRoleEditColumn(c);
                const isDisabled = !allowedByRole;

                const sxField = allowedByRole ? sxAllowed : sxDisabled;

                return (
                  <Grid item xs={12} md={2} key={c.key}>
                    {esCiudadDestino ? (
                      <Autocomplete
                        freeSolo
                        forcePopupIcon
                        selectOnFocus
                        clearOnBlur={false}
                        handleHomeEndKeys

                        options={CIUDADES_COLOMBIA}

                        filterOptions={(options, state) => {
                          const texto = String(
                            state.inputValue ?? ""
                          )
                            .trim()
                            .toLocaleLowerCase("es-CO")
                            .normalize("NFD")
                            .replace(/[\u0300-\u036f]/g, "");

                          if (!texto) {
                            return options;
                          }

                          return options.filter((option) => {
                            const ciudad = String(
                              option?.value ?? ""
                            )
                              .toLocaleLowerCase("es-CO")
                              .normalize("NFD")
                              .replace(/[\u0300-\u036f]/g, "");

                            const departamento = String(
                              option?.departamento ?? ""
                            )
                              .toLocaleLowerCase("es-CO")
                              .normalize("NFD")
                              .replace(/[\u0300-\u036f]/g, "");

                            const label = String(
                              option?.label ?? ""
                            )
                              .toLocaleLowerCase("es-CO")
                              .normalize("NFD")
                              .replace(/[\u0300-\u036f]/g, "");

                            return (
                              ciudad.includes(texto) ||
                              departamento.includes(texto) ||
                              label.includes(texto)
                            );
                          });
                        }}

                        getOptionLabel={(option) =>
                          getCiudadDestinoLabel(option)
                        }

                        isOptionEqualToValue={(option, value) => {
                          const optionValue =
                            typeof option === "string"
                              ? option
                              : option?.value ?? "";

                          const valueValue =
                            typeof value === "string"
                              ? value
                              : value?.value ?? "";

                          return optionValue === valueValue;
                        }}

                        value={
                          form.lecturas?.[
                          CIUDAD_DESTINO_KEY
                          ] ?? ""
                        }

                        inputValue={
                          form.lecturas?.[
                          `${CIUDAD_DESTINO_KEY}__input`
                          ] ??
                          form.lecturas?.[
                          CIUDAD_DESTINO_KEY
                          ] ??
                          ""
                        }

                        onChange={(
                          event,
                          newValue
                        ) => {
                          if (isDisabled) return;

                          const ciudad =
                            getCiudadDestinoValue(
                              newValue
                            );

                          handleChangeLectura(
                            CIUDAD_DESTINO_KEY,
                            ciudad
                          );

                          handleChangeLectura(
                            `${CIUDAD_DESTINO_KEY}__input`,
                            ciudad
                          );
                        }}

                        onInputChange={(
                          event,
                          newInputValue,
                          reason
                        ) => {
                          if (isDisabled) return;

                          if (reason === "input") {
                            handleChangeLectura(
                              `${CIUDAD_DESTINO_KEY}__input`,
                              newInputValue
                            );

                            handleChangeLectura(
                              CIUDAD_DESTINO_KEY,
                              newInputValue
                            );
                          }

                          if (reason === "clear") {
                            handleChangeLectura(
                              `${CIUDAD_DESTINO_KEY}__input`,
                              ""
                            );

                            handleChangeLectura(
                              CIUDAD_DESTINO_KEY,
                              ""
                            );
                          }
                        }}

                        onBlur={() => {
                          if (isDisabled) return;

                          const texto = String(
                            form.lecturas?.[
                            `${CIUDAD_DESTINO_KEY}__input`
                            ] ??
                            form.lecturas?.[
                            CIUDAD_DESTINO_KEY
                            ] ??
                            ""
                          ).trim();

                          handleChangeLectura(
                            CIUDAD_DESTINO_KEY,
                            texto
                          );
                        }}

                        noOptionsText="No existe en el catálogo. Puede escribir el destino manualmente."

                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label={
                              c.nombre ||
                              "Ciudad Destino"
                            }
                            fullWidth
                            disabled={isDisabled}
                            sx={sxField}
                            helperText="Seleccione o escriba un destino"
                          />
                        )}
                      />
                    ) : esNombreConductor ? (
                      <Autocomplete
                        forcePopupIcon
                        options={catalogos.conductores || []}
                        value={
                          catalogos.conductores.find(
                            (opt) => opt.value === form.lecturas?.nombre_conductor
                          ) || null
                        }
                        inputValue={
                          form.lecturas?.nombre_conductor__input ??
                          form.lecturas?.nombre_conductor ??
                          ""
                        }
                        getOptionLabel={(option) => option?.label ?? ""}
                        isOptionEqualToValue={(option, value) =>
                          option.value === value.value
                        }
                        onChange={(event, newValue) => {
                          if (isDisabled) return;

                          const conductor = newValue || null;

                          setForm((prev) => ({
                            ...prev,
                            lecturas: {
                              ...prev.lecturas,
                              nombre_conductor: conductor?.value ?? "",
                              nombre_conductor__input:
                                conductor?.label ?? conductor?.value ?? "",
                              placa: conductor?.placa ?? "",
                              remolque: conductor?.carroceria ?? "",
                            },
                          }));

                          if (newValue) clearFieldError("nombre_conductor");
                          else setFieldError("nombre_conductor", "El valor debe ser seleccionado");
                        }}
                        onInputChange={(event, newInputValue, reason) => {
                          if (isDisabled) return;

                          handleChangeLectura("nombre_conductor__input", newInputValue);

                          if (reason === "input") {
                            const msg = validateSelectValue(
                              "nombre_conductor",
                              newInputValue,
                              catalogos.conductores || []
                            );

                            if (msg) setFieldError("nombre_conductor", msg);
                            else clearFieldError("nombre_conductor");
                          }

                          if (reason === "clear") {
                            setForm((prev) => ({
                              ...prev,
                              lecturas: {
                                ...prev.lecturas,
                                nombre_conductor: "",
                                nombre_conductor__input: "",
                                placa: "",
                                remolque: "",
                              },
                            }));
                            clearFieldError("nombre_conductor");
                          }
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Conductor"
                            fullWidth
                            disabled={isDisabled}
                            sx={sxField}
                            error={!!fieldErrors.nombre_conductor}
                            helperText={fieldErrors.nombre_conductor || " "}
                          />
                        )}
                      />
                    ) : esSelect ? (
                      <Autocomplete
                        forcePopupIcon
                        options={items}
                        getOptionLabel={(option) =>
                          typeof option === "string"
                            ? option
                            : option?.label ?? option?.value ?? ""
                        }
                        isOptionEqualToValue={(option, value) =>
                          option.value === value.value
                        }
                        value={
                          items.find((opt) => opt.value === form.lecturas?.[c.key]) || null
                        }
                        inputValue={
                          String(form.lecturas?.[`${c.key}__input`] ?? "").trim() ||
                          String(form.lecturas?.[c.key] ?? "").trim()
                        }
                        onChange={(event, newValue) => {
                          if (isDisabled) return;

                          handleChangeLectura(c.key, newValue?.value ?? "");
                          handleChangeLectura(`${c.key}__input`, newValue?.label ?? newValue?.value ?? "");

                          if (newValue) clearFieldError(c.key);
                          else setFieldError(c.key, "El valor debe ser seleccionado");
                        }}
                        onInputChange={(event, newInputValue, reason) => {
                          if (isDisabled) return;

                          handleChangeLectura(`${c.key}__input`, newInputValue);

                          if (reason === "input") {
                            const msg = validateSelectValue(c.key, newInputValue, items);
                            if (msg) setFieldError(c.key, msg);
                            else clearFieldError(c.key);
                          }

                          if (reason === "clear") {
                            handleChangeLectura(c.key, "");
                            clearFieldError(c.key);
                          }
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label={c.nombre}
                            fullWidth
                            disabled={isDisabled}
                            sx={sxField}
                            error={!!fieldErrors[c.key]}
                            helperText={fieldErrors[c.key] || " "}
                          />
                        )}
                      />
                    ) : esHora ? (
                      <Autocomplete
                        freeSolo
                        forcePopupIcon
                        options={timeOptions}
                        value={form.lecturas?.[c.key] ?? ""}
                        onChange={(event, newValue) => {
                          if (isDisabled) return;
                          handleChangeLectura(c.key, newValue ?? "");
                        }}
                        onInputChange={(event, newInputValue) => {
                          if (isDisabled) return;
                          handleChangeLectura(c.key, newInputValue);
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label={c.nombre}
                            fullWidth
                            disabled={isDisabled}
                            sx={sxField}
                            helperText=" "
                          />
                        )}
                      />
                    ) : esFechaHora ? (
                      <TextField
                        fullWidth
                        type="datetime-local"
                        label={`${c.nombre} y hora`}
                        InputLabelProps={{ shrink: true }}
                        inputProps={{
                          step: 60, // permite minutos, sin segundos
                        }}
                        value={toDateTimeLocalInputValue(form.lecturas?.[c.key])}
                        onChange={(e) => {
                          if (isDisabled) return;

                          const value = toDateTimeStringValue(e.target.value);

                          handleChangeLectura(c.key, value);

                          if (value) {
                            clearFieldError(c.key);
                          }
                        }}
                        disabled={isDisabled}
                        sx={sxField}
                        error={!!fieldErrors[c.key]}
                        helperText={fieldErrors[c.key] || " "}
                      />
                    ) : esFecha ? (
                      <TextField
                        fullWidth
                        type="date"
                        label={c.nombre}
                        InputLabelProps={{ shrink: true }}
                        value={toDateInputValue(form.lecturas?.[c.key])}
                        onChange={(e) => {
                          if (isDisabled) return;
                          handleChangeLectura(c.key, e.target.value);
                        }}
                        disabled={isDisabled}
                        sx={sxField}
                        helperText=" "
                      />
                    ) : esVehiculoRechazado ? (
                      <Autocomplete
                        disableClearable
                        forcePopupIcon
                        options={VEHICULO_RECHAZADO_OPTIONS}
                        value={form.lecturas?.[c.key] ?? ""}
                        onChange={(event, newValue) => {
                          if (isDisabled) return;
                          handleChangeLectura(c.key, newValue ?? "");
                        }}
                        renderInput={(params) => {
                          const estadoActual = String(form.lecturas?.[c.key] ?? "").trim();

                          const esProtegido =
                            ESTADOS_VEHICULO_MANUALES_PROTEGIDOS.has(estadoActual);

                          return (
                            <TextField
                              {...params}
                              label={c.nombre}
                              fullWidth
                              disabled={isDisabled}
                              sx={sxField}
                              helperText={
                                esProtegido
                                  ? "Estado manual protegido: no será cambiado automáticamente"
                                  : "Estado automático según la información digitada"
                              }
                            />
                          );
                        }}
                      />
                    ) : esLlegadaDestino || esPuntualidadCliente ? (
                      <Autocomplete
                        disableClearable
                        forcePopupIcon
                        options={ESTADO_PUNTUALIDAD_OPTIONS}
                        value={form.lecturas?.[c.key] ?? "PUNTUAL"}
                        onChange={(event, newValue) => {
                          if (isDisabled) return;
                          handleChangeLectura(c.key, newValue ?? "");
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label={c.nombre}
                            fullWidth
                            disabled={isDisabled}
                            sx={sxField}
                            helperText=" "
                          />
                        )}
                      />
                    ) : esTanqueSalida ? (
                      <Autocomplete
                        multiple
                        disableCloseOnSelect
                        forcePopupIcon
                        loading={loadingTanques}
                        options={tanquesOptions}
                        value={selectedTanques}
                        isOptionEqualToValue={(option, value) =>
                          option.value === value.value
                        }
                        getOptionLabel={(option) =>
                          typeof option === "string"
                            ? option
                            : option.label ?? ""
                        }
                        onChange={(event, newValue) => {
                          if (isDisabled) return;

                          const names = (newValue ?? []).map((x) =>
                            typeof x === "string" ? x : x.value
                          );

                          handleChangeLectura(c.key, buildTanquesString(names));
                        }}
                        renderOption={(props, option, { selected }) => {
                          const icon = (
                            <CheckBoxOutlineBlankIcon fontSize="small" />
                          );
                          const checkedIcon = <CheckBoxIcon fontSize="small" />;
                          return (
                            <li {...props} key={option.value}>
                              <Checkbox
                                icon={icon}
                                checkedIcon={checkedIcon}
                                style={{ marginRight: 8 }}
                                checked={selected}
                              />
                              {option.label}
                            </li>
                          );
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label={c.nombre}
                            fullWidth
                            disabled={isDisabled}
                            sx={sxField}
                            placeholder="Selecciona 1 o más tanques"
                            helperText=" "
                          />
                        )}
                      />
                    ) : esFleteFacturado ? (
                      <Tooltip title={faltaRemisionFactura ? "Debe Registrar remisión o Factura asociada" : ""}>
                        <Box
                          sx={{
                            border: "1px solid rgba(0,0,0,0.23)",
                            borderRadius: 1,
                            px: 2.0,
                            py: 0.7,
                            minHeight: 30,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            backgroundColor: isDisabled ? "#f5f5f5" : "#fff",
                            ...(allowedByRole
                              ? {
                                borderWidth: 2,
                                borderColor: "orange",
                              }
                              : {}),
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{ color: "rgba(0,0,0,0.7)", fontWeight: 500 }}
                          >
                            {c.nombre} ?
                          </Typography>

                          <Box
                            sx={{
                              position: "relative",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Checkbox
                              checked={Boolean(form.lecturas?.[c.key])}
                              onChange={(e) => {
                                if (isDisabled) return;
                                handleChangeLectura(c.key, e.target.checked);
                              }}
                              disabled={isDisabled || faltaRemisionFactura}
                            />

                            {faltaRemisionFactura && (
                              <WarningAmberRoundedIcon
                                sx={{
                                  position: "absolute",
                                  top: -5,
                                  right: -15,
                                  fontSize: 25,
                                  color: "error.main",
                                  backgroundColor: "#fff",
                                  borderRadius: "50%",
                                  zIndex: 2,
                                  animation: "alertBlink 1s infinite",
                                  "@keyframes alertBlink": {
                                    "0%": { opacity: 1, transform: "scale(1)" },
                                    "50%": { opacity: 0.25, transform: "scale(1.2)" },
                                    "100%": { opacity: 1, transform: "scale(1)" },
                                  },
                                }}
                              />
                            )}
                          </Box>
                        </Box>
                      </Tooltip>
                    ) : (
                      <TextField
                        fullWidth
                        label={c.nombre}
                        type="text"
                        value={form.lecturas?.[c.key] ?? ""}
                        onChange={(e) => {
                          if (isDisabled) return;
                          // const value = e.target.value;
                          const value =
                            c.key === "cantidad_recibida_cliente" ||
                              c.key === "temperatura_despacho_contador_ambiocom"
                              ? e.target.value.replace(/,/g, ".")
                              : e.target.value;
                          handleChangeLectura(c.key, value);

                          if (c.key === "densidadlab_alcohol_tanque") {
                            const n = Number(String(value).replace(",", "."));

                            if (value.trim() === "") {
                              clearFieldError(c.key);
                            } else if (!Number.isFinite(n)) {
                              setFieldError(c.key, "La densidad debe ser numérica");
                            } else if (n < 0.7 || n > 0.9) {
                              setFieldError(c.key, "Debe estar entre 0.7 y 0.9");
                            } else {
                              clearFieldError(c.key);
                            }
                          }
                        }}
                        onKeyDown={bloquearPuntoYComa(c.key)} // bloquea techas . y , 
                        onPaste={bloquearPegado(c.key)} // si copian un valor con . y , no permite los caracteres
                        disabled={isDisabled}
                        sx={sxField}
                        error={!!fieldErrors[c.key]}
                        helperText={
                          fieldErrors[c.key] || " "
                        }
                      />
                    )}
                  </Grid>
                );
              })}
            </Grid>
          </>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>

        <Button
          disabled={isEdit}
          variant="contained"
          color="warning"
          onClick={() => {
            if (formCacheKey) clearFormDraft(formCacheKey);
            setForm((prev) => ({
              ...prev,
              // lecturas: {
              //   ...recalcBloqueadas({}),
              //   [FLETE_FACTURADO_KEY]: false,
              // },
              lecturas: {
                ...recalcBloqueadas({}),
                [FLETE_FACTURADO_KEY]: false,
                [VEHICULO_RECHAZADO_KEY]: "",
              },
              observaciones: "",
              responsable: "",
              fecha: "",
            }));
          }}
        >
          Limpiar
        </Button>

        <Button
          variant="contained"
          disabled={
            saving ||
            loadingAuth ||
            !isAuth ||
            Object.values(fieldErrors).some(Boolean)
          }
          onClick={async () => {
            if (saving) return; // evita doble click

            const errors = {};

            // Validación para que si no está en el rango de densidad no se guarde
            const densidadError = validateDensidad(form?.lecturas?.[DENSIDAD_KEY]);
            if (densidadError) {
              errors[DENSIDAD_KEY] = densidadError;
            }

            // Validación fecha_entrega con fecha + hora
            if (
              form?.lecturas?.fecha_entrega &&
              !toDateTimeStringValue(form?.lecturas?.fecha_entrega)
            ) {
              errors.fecha_entrega =
                "La fecha de entrega debe tener formato yyyy-mm-dd hh:mm";
            }

            if (!form.fecha) errors.fecha = "La fecha es obligatoria";
            if (!form.responsable) errors.responsable = "El responsable es obligatorio";

            if (!form.observaciones?.trim()) {
              errors.observaciones = "Las observaciones son obligatorias";
            }

            if (Object.keys(errors).length > 0) {
              setFieldErrors(errors);
              return;
            }

            const payload = {
              ...form,
              observaciones: String(form?.observaciones ?? "").trim(),
              lecturas: {
                ...(form?.lecturas ?? {}),
                fecha_entrega: toDateTimeStringValue(form?.lecturas?.fecha_entrega),
                [FLETE_FACTURADO_KEY]: Boolean(
                  form?.lecturas?.[FLETE_FACTURADO_KEY]
                ),
              },
            };

            try {
              setSaving(true); // bloquea el botón
              await onSave(payload);

              if (formCacheKey) clearFormDraft(formCacheKey);
            } catch (error) {
              console.error(error);
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? "Guardando..." : isEdit ? "Actualizar" : "Guardar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default IngresoDataDespachoModal;
