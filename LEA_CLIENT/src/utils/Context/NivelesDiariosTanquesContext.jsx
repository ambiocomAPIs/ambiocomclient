import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import axios from "axios";
import { useAuth } from "./AuthContext/AuthContext";

const NivelesDiariosTanquesContext = createContext();
NivelesDiariosTanquesContext.displayName =
  "NivelesDiariosTanquesContext";

const API_URL =
  "https://ambiocomserver.onrender.com/api/tanquesjornaleros";

export const NivelesDiariosTanquesProvider = ({ children }) => {
  const [nivelesTanques, setNivelesTanques] = useState([]);
  const [nivelesTanquesLoading, setNivelesTanquesLoading] =
    useState(false);

  const [rangoNivelesTanques, setRangoNivelesTanques] =
    useState(null);

  const [nivelesTanquesError, setNivelesTanquesError] =
    useState(null);

  const rangoRef = useRef(null);
  const peticionRef = useRef(null);

  const { user, isAuth, loadingAuth, rol } = useAuth();

  const limpiarEstado = useCallback(() => {
    peticionRef.current?.abort();
    peticionRef.current = null;
    rangoRef.current = null;

    setNivelesTanques([]);
    setNivelesTanquesLoading(false);
    setRangoNivelesTanques(null);
    setNivelesTanquesError(null);
  }, []);

  const usuarioId = user?.id || user?._id || user?.email;

  const usuarioValido =
    !!user &&
    typeof user === "object" &&
    Object.keys(user).length > 0 &&
    !!usuarioId;

  const autenticadoValido =
    isAuth === true && usuarioValido;

  const fetchNivelesTanques = useCallback(
    async (fechaDesde, fechaHasta, restablecer = false) => {
      if (!autenticadoValido) {
        limpiarEstado();
        return false;
      }

      peticionRef.current?.abort();

      const controller = new AbortController();
      peticionRef.current = controller;

      let params = {};

      if (!restablecer) {
        if (
          fechaDesde !== undefined ||
          fechaHasta !== undefined
        ) {
          params = {
            fechaDesde,
            fechaHasta,
          };
        } else if (rangoRef.current) {
          params = rangoRef.current;
        }
      }

      try {
        setNivelesTanquesLoading(true);
        setNivelesTanquesError(null);

        const res = await axios.get(`${API_URL}/rango`, {
          params,
          withCredentials: true,
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return false;
        }

        const registros = Array.isArray(res.data?.data)
          ? res.data.data
          : [];

        const rango = {
          fechaDesde: res.data.fechaDesde,
          fechaHasta: res.data.fechaHasta,
        };

        rangoRef.current = rango;

        setNivelesTanques(registros);
        setRangoNivelesTanques(rango);

        return true;
      } catch (error) {
        if (controller.signal.aborted) {
          return false;
        }

        const mensaje =
          error.response?.data?.message ||
          "Error al cargar niveles diarios de tanques.";

        console.error(
          "Error al cargar niveles diarios de tanques:",
          error
        );

        setNivelesTanquesError(mensaje);

        return false;
      } finally {
        if (peticionRef.current === controller) {
          peticionRef.current = null;
          setNivelesTanquesLoading(false);
        }
      }
    },
    [autenticadoValido, limpiarEstado]
  );

  const restablecerRangoNivelesTanques = useCallback(() => {
    return fetchNivelesTanques(undefined, undefined, true);
  }, [fetchNivelesTanques]);

  useEffect(() => {
    if (loadingAuth) return;

    limpiarEstado();

    if (!autenticadoValido) {
      return;
    }

    fetchNivelesTanques();

    return () => {
      peticionRef.current?.abort();
      peticionRef.current = null;
    };
  }, [
    loadingAuth,
    autenticadoValido,
    usuarioId,
    fetchNivelesTanques,
    limpiarEstado,
    rol,
  ]);

  return (
    <NivelesDiariosTanquesContext.Provider
      value={{
        nivelesTanques,
        setNivelesTanques,
        nivelesTanquesLoading,
        fetchNivelesTanques,
        rangoNivelesTanques,
        nivelesTanquesError,
        restablecerRangoNivelesTanques,
      }}
    >
      {children}
    </NivelesDiariosTanquesContext.Provider>
  );
};

export const useNivelesDiariosTanques = () => {
  const context = useContext(NivelesDiariosTanquesContext);

  if (!context) {
    throw new Error(
      "useNivelesDiariosTanques debe usarse dentro de un NivelesDiariosTanquesProvider"
    );
  }

  return context;
};