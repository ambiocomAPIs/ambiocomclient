import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from "../../utils/Context/AuthContext/AuthContext.jsx";
import Swal from "sweetalert2";

import {
    Box,
    Drawer,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Toolbar,
    Typography,
    AppBar,
    CssBaseline,
    IconButton,
    Divider,
    useTheme,
    useMediaQuery,
    Collapse,
    Fade,
    Button,
    Tooltip,
    Chip
} from '@mui/material';
import {
    ExpandLess,
    ExpandMore,
    Menu as MenuIcon,
} from '@mui/icons-material';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import StorageIcon from "@mui/icons-material/Storage";
//Pagina Inicio
import InicioApp from '../pagina_Inicio/InicioApp.jsx';
//Modulo de informes
import InformeAlcoholes from '../Modulo_Informes/InformeAlcoholes.jsx';
//Modulo Produccion
import SeguimientoTKJornaleros from '../SeguimientoTanquesJornaleros/SeguimientoTKJornaleros.jsx';
import TanquesList from '../TanquesInfo/TanquesList.jsx'
import ChatBox from '../IA/ChatBox';
import BitacoraDeSupervisores from '../Bitacora/BitacoraComponentesProduccion'
import PanelHoras from '../PanelHoras';
import InventarioCarbonMadera from '../InventarioCarbonMadera';
import PatioCarbonMadera from '../ModuloProduccion/PatioCarbonMadera.jsx'
import SeguimientoTotalizadores from '../ModuloProduccion/SeguimientoTotalizadores.jsx'
import InformeDiarioProduccion from '../ModuloProduccion/InformeDiarioProduccion.jsx';
// Modulo Talento Humano
import GestionPostulacionesWebflow from '../Modulo_TalentoHumano/GestionPostulacionesWebflow.jsx'
import GestionVacantesWebflowCMS from '../Modulo_TalentoHumano/GestionVacantesWebflowCMS.jsx';
// Modulo de graficos y analisis
import GraficoNivelesTanquesPorDiaPageComponente from '../TanquesVistaNiveles/GraficaNivelesDiariosPorMes/GraficaNivelesDiarioTanquesJornalerosComponente.jsx';
import Comparativomensualinsumosquimicos from '../Modulos_API/DataAnalisis/Comparativomensualinsumosquimicos.jsx';
import Comparativomensualinsumosquimicoscostolitro from '../Modulos_API/DataAnalisis/Comparativomensualinsumosquimicoscostolitro.jsx';
//Modulo Tanques
import TanquesUnidadTreCientos from '../TanquesVistaNiveles/Unidad300';
import CubaDeFermentacion from '../TanquesVistaNiveles/CubasDeFermentacion';
import TanquesUnidadCien from '../TanquesVistaNiveles/Unidad100';
import UnidadOchoCientosAlmacenamiento from '../TanquesVistaNiveles/Unidad800'
import Unidad400Component from '../TanquesVistaNiveles/Unidad400.jsx';
import UnidadSeicientosComponent from '../TanquesVistaNiveles/Unidad600.jsx';
//MODULO LOGISTICA
import TablaRegistroCarbonMadera from '../Ingreso_MaderaCarbon/TablaRegistroIngresosCarbonMadera.jsx';
import RecepcionAlcoholesLogisticaModels from '../Modulo_Logistica/RecepcionAlcoholes/RecepcionAlcoholesLogistica.jsx';
import DespachoAlcoholesLogistica from '../Modulo_Logistica/DespachosAlcoholes/DespachoAlcoholesLogistica.jsx'
import ConductoresPage from '../Modulo_Logistica/ConductoresDB/ConductoresPage.jsx';
import TransportadorasPage from "../Modulo_Logistica/Transportadoras/TransportadorasPage.jsx"
import ProductosDespacho from "../Modulo_Logistica/Productos/ProductosDespacho.jsx"
import ColumnasDBManagement from "../Modulo_Logistica/Desarrollador_DB/ColumnasDBManagement.jsx"
import ColaboradoresAmbiocom from "../Modulo_Logistica/ColaboradoresDB/ColaboradoresDespachosDB.jsx"
import ClientesDespachoPageDB from "../Modulo_Logistica/ClientesDB/ClientesAmbiocomDB.jsx"
import ProveedoresDespachoPageDB from "../Modulo_Logistica/ProovedoresDB/ProveedoresAmbiocomDB.jsx"
import ProgramacionDespachoDiariaPage from '../Modulo_Logistica/PlaneacionDiaria/planeaciondespachos.jsx';
import AnalisisFletesHistoricos from '../Modulo_Logistica/ModuloAnalisisFletexLitro/AnalisisFletesHistoricos.jsx'
import AnalisisMermasDespacho from '../Modulo_Logistica/AnalisisDeDatosLogistica/AnalisisMermasDespachos.jsx'
//MODULO LOGISTICA ReadOnly
import TablaDespachosLogisticaReadOnly from "../Modulo_Logistica/ReadOnlyComponents/Despachos_List_ReadOnly/TablaDespachosLogisticaReadOnly.jsx"
import ProgramacionDespachoReadOnlyPage from "../Modulo_Logistica/ReadOnlyComponents/Despachos_List_ReadOnly/ProgramacionDespachoReadOnlyPage.jsx"
import TablaRecepcionVehiculosReadOnly from '../Modulo_Logistica/ReadOnlyComponents/Recepciones_List/TablaRecepcionesLogisticaReadOnly.jsx';
//MODULO LABORATORIO
import LAB_FO_XX from '../Modulo_Laboratorio/LAB_FO_XX.jsx'
import TrazabilidadLoteDeProduccion from '../Modulo_Laboratorio/trazabilidadlotedeproduccion.jsx';
import ControlCalidadEnProceso from '../Modulo_Laboratorio/ControlCalidadEnProceso.jsx';
import RegistroRegeneracionResinas from '../Modulo_Laboratorio/RegistroRegeneracionResinas.jsx';
import TrazabilidadRegistroDeLotesDeProduccion from '../Modulo_Laboratorio/TrazabilidadRegistroDeLotesDeProduccion.jsx'
//MODULO AGUAS
import TableFormatoRegeneracionResinas from '../PTAP/TableFormatoRegeneracionResinas.jsx'
//MODULO INVENTARIOS
import ConsolidacionInventariosFisicos from '../Modulo_Inventarios/ConsolidacionInventariosFisicos.jsx';
//empelados
import EmpleadosManager from '../EmpleadosManager/EmpleadosAmbiocomList.jsx';
//Medidores
import TablaMedicionesAgua from '../PTAP/TablaMedicionesAgua.jsx';
//modulo comerciales
import ConductoresReadOnlyPage from '../Modulo_Comerciales/ConductoresReadOnlyPage.jsx';
import CotizadorAmbiocom from '../Modulo_Comerciales/CotizadorAmbiocom.jsx';
import RutasFletesAmbiocom from "../Modulo_Comerciales/RutasFletesAmbiocom.jsx"
//energia
import TablaMedicionesDiariaEnergia from '../Energia_CON/TablaMedicionesEnergia.jsx'
//Modulo Niveles tanques SCADA
// import AnalisisdenivelestanquesSCADA from '../NivelesScada/AnalisisdenivelestanquesSCADA.jsx'
import AnalisisdenivelestanquesSCADA from '../NivelesScada/AnalisisdenivelestanquesSCADA.jsx';
//Modulo DEV
import ConsultasHttpDb from '../DB_Consultas_View/ConsultasHttpDb.jsx';
import TaskRequerimentDev from '../DB_Consultas_View/TaskRequerimentDevComponent.jsx';
import RiceBacklogManager from '../DB_Consultas_View/RiceBacklogManager.jsx';
import ExploradorWebflowCMSDeveloper from '../DB_Consultas_View/ExploradorWebflowCMSDeveloper.jsx';
//modulo inventario
import SGMRC from '../Insumos_Modulo/SGMRC.jsx';
import SeguimientoTotalizadoresU400ModoLectura from '../ModuloProduccion/SeguimientoTotalizadoresU400Lectura.jsx';
//pagina mantenimiento de modulo y desarrollo
import ModuloEnMantenimiento from '../PaginaMantenimientoYDesarrollo/PaginaMantenimientoYDesarrollo.jsx';
// modulo captura de trafico logs
import TrafficLogViewer from '../System/TrafficLogViewer.jsx'
//pausas activas
import Trivia from '../Pausa_Activa/Trivia/Trivia.jsx'
import Snake from '../Pausa_Activa/Snake/snake.jsx'
//importacion de iconos
import {
    tanqueIcon, factoryIcon, despachoIcon, despachoSalidaIcon, despachoRecepcionIcon, laboratoryIcon, inventoryIcon, rulerIcon, oilTankIcon, coalInventoryIcon,
    ptapIcon, GraphIcon, BarGraphIcon, BarGraphComparativeIcon, robotAssistanceIcon, bitacoraIcon, StopWatchIcon, PdfIcon, DatabaseAdministratorIcon, workerIcon,
    TankGraphIcon, CounterIcon, MoneyGraphIcon, EnergyIcon, EnergyDataIcon, InOutMaderaCarbonIcon, InformeIcon, TankWithLiquidIcon, ReportIcon,
    Driver, ClientIcon, TruckCompany, ProductDespacho, DevIcon, PersonalIcons, plannerIconDate, logsIcon, VesselTkIcon, VesselTkIconChemical, ListToDoIcon, ArcadeIcon,
    WaterTankIcon, VentasIcon, WaterKeyIcon, DestileryIcon, LoteTankIcon, ProveedorIcon, financeIconMoney, rutaIcon, CalderaIcon, DataSeguimientoIocn, weightliftIcon,
    IconFleteCost, IconBasculaAmbiocom, IconSCADANiveles, IconBusquedaEmpleo, IconVacantesTH, IconWebFlow, ArtificialInteligenceIcon, dataAnalisisIcon, TankVesselIcon,
    KanbanIconRice, externalAccountant, InformGraph, IconInformProduccion
} from '../../utils/icons/SvgIcons.js'

// importacion contexto de tanques
import { useTanques } from "../../utils/Context/TanquesContext.jsx";
import { useNivelesDiariosTanques } from '../../utils/Context/NivelesDiariosTanquesContext.jsx';
import { useEmpleados } from '../../utils/Context/EmpleadosContext.jsx'

const drawerWidth = 320;

export default function EmpresarialPrincipalSchedulerApp() {

    // ------  definicion de los contextos  ----------
    const { tanques, loading, setTanques } = useTanques();
    const { nivelesTanques, nivelesTanquesLoading, setNivelesTanques } = useNivelesDiariosTanques();
    const { empleadosActivos, loadingEmpleados } = useEmpleados();
    const { rol, loadingAuth, logout, user, refreshMe } = useAuth();
    // -----------------------------------------------
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    const [selectedMenu, setSelectedMenu] = useState(null);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [openSubmenus, setOpenSubmenus] = useState({});
    // Que base de dats estoy usando ??
    const [dbInfo, setDbInfo] = useState("");

    const navigate = useNavigate();

    useEffect(() => {
        refreshMe();
    }, []);

    // recarga la pagina al iniciar
    //     useEffect(() => {
    //   const key = "reloaded_principal_once";
    //   const already = sessionStorage.getItem(key);

    //   if (!already) {
    //     sessionStorage.setItem(key, "1");
    //     window.location.reload();
    //   }
    // }, []);

    // watch para ver en que DB estoy trabajando
    useEffect(() => {
        axios.get("https://ambiocomserver.onrender.com/api/meta").then(res => {
            setDbInfo(res.data.db);
        });
    }, []);

    // Cargar menú guardado o por defecto
    useEffect(() => {
        const savedMenu = localStorage.getItem("selectedMenu");
        if (savedMenu) {
            setSelectedMenu(savedMenu);
        } else {
            setSelectedMenu('paginadeinicio');
        }
    }, []);

    // Guardar en localStorage sólo si selectedMenu tiene valor válido
    useEffect(() => {
        if (selectedMenu) {
            localStorage.setItem("selectedMenu", selectedMenu);
        }
    }, [selectedMenu]);

    const handleDrawerToggle = () => {
        if (isMobile) {
            setMobileOpen(!mobileOpen);
        } else {
            setSidebarOpen(!sidebarOpen);
        }
    };

    const handleDrawerToggleComponent = () => {
        if (isMobile) {
            setMobileOpen(false);
        } else {
            setSidebarOpen(false);
        }
    };

    const canAccess = (roles) => {
        if (loadingAuth) return true;
        if (!roles) return true;
        if (roles.includes("*")) return true;

        const currentRole = (rol || "").toLowerCase().trim();
        const allowedRoles = roles.map(r => (r || "").toLowerCase().trim());
        return allowedRoles.includes(currentRole);
    };

    useEffect(() => {
        console.log("ROL ACTUAL:", rol, "ROL NORMALIZADO:", (rol || "").toLowerCase().trim(), "loadingAuth:", loadingAuth);
    }, [rol, loadingAuth]);

    const menuItems = [
        {
            text: 'Inicio Ambiocom',
            key: 'paginadeinicio',
            roles: ["*"], //visible para todos
            icon: <img src={"/LogoCompany/logoambiocomicon.png"} alt="inicio" style={{ width: 34, height: 34 }} />,
        },
        {
            text: 'Informes',
            key: 'Informes',
            roles: ["admin", "developer", "supervisor"],
            icon: <img src={InformeIcon} alt="Informes" style={{ width: 25, height: 25 }} />,
            subItems: [
                { text: 'Inventario OH', subKey: 'Inventariodeoh', roles: ["admin", "developer", "supervisor", "gerente"], icon: <img src={ReportIcon} alt="Inventariodeoh" style={{ width: 25, height: 25 }} /> },
                { text: 'CarbonYmadera', subKey: 'modulomantenimiento', /* roles: ["admin"], */ icon: <img src={ReportIcon} alt="InventariodeCarbonYmadera" style={{ width: 25, height: 25 }} /> },
            ],
        },
        {
            text: 'Produccion',
            key: 'produccion',
            roles: ["admin", "developer", "supervisor"],
            icon: <img src={factoryIcon} alt="Despacho" style={{ width: 25, height: 25 }} />,
            subItems: [
                { text: 'Informe diario producción', subKey: 'Informediariodeproduccion', /* roles: ["admin","supervisor"], */ icon: <img src={IconInformProduccion} alt="Despacho" style={{ width: 25, height: 25 }} /> },
                { text: 'Inventario de insumos', subKey: 'Inventariodeinsumos', /* roles: ["admin","supervisor"], */ icon: <img src={inventoryIcon} alt="Despacho" style={{ width: 25, height: 25 }} /> },
                { text: 'Tanques Jornaleros', subKey: 'Tanquesjornaleros', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "supervisor"], icon: <img src={rulerIcon} alt="tanquesjornaleros" style={{ width: 25, height: 25 }} /> },
                { text: 'Maestro de Tanques', subKey: 'tanquescrud', /* roles: ["admin"], */ icon: <img src={tanqueIcon} alt="tanquescrud" style={{ width: 25, height: 25 }} /> },
                { text: 'Patio Carbon-Madera', subKey: 'patiodecarbonymadera', /* roles: ["admin","supervisor"], */ icon: <img src={CalderaIcon} alt="patiodecarbonymadera" style={{ width: 25, height: 25 }} /> },
                { text: 'Seguimiento_Producción', subKey: 'seguimientototalizadores', /* roles: ["admin","supervisor"], */ icon: <img src={DataSeguimientoIocn} alt="patiodecarbonymadera" style={{ width: 25, height: 25 }} /> },
                { text: 'Bitacora Supervisores', subKey: 'bitacoradeturnosupervisores', /* roles: ["admin","supervisor"], */ icon: <img src={bitacoraIcon} alt="bitacoradeturnosupervisores" style={{ width: 25, height: 25 }} /> },
                { text: 'Inventario Combust', subKey: 'inventariodecarbonymadera', /* roles: ["admin","supervisor"], */ icon: <img src={coalInventoryIcon} alt="Tanquesjornaleros" style={{ width: 25, height: 25 }} /> },
                { text: 'Horas Extras', subKey: 'horasextrassupervisores', /* roles: ["admin","supervisor"], */ icon: <img src={StopWatchIcon} alt="horasextrassupervisores" style={{ width: 25, height: 25 }} /> },
                {
                    text: 'Despachos y Recepciones',
                    key: 'produccion-logistica',
                    icon: <img src={despachoIcon} alt="Logistica" style={{ width: 25, height: 25 }} />,
                    subItems: [
                        {
                            text: 'Planeacion Diaria',
                            subKey: 'planeaciondiariadespachosreadonly',
                            roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio"],
                            icon: <img src={plannerIconDate} alt="programaciondiaria" style={{ width: 25, height: 25 }} />
                        },
                        {
                            text: 'Despachos',
                            subKey: 'despachoalcoholeslogisticareadonly',
                            roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio"],
                            icon: <img src={despachoSalidaIcon} alt="Despacho" style={{ width: 25, height: 25 }} />
                        },
                        {
                            text: 'Recepción',
                            subKey: 'recepcionalcoholeslogisticareadonly',
                            roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio"],
                            icon: <img src={despachoRecepcionIcon} alt="Despacho" style={{ width: 25, height: 25 }} />
                        }
                    ]
                },
                {
                    text: 'PTAP',
                    key: 'tratamiento-aguas',
                    icon: <img src={ptapIcon} alt="Logistica" style={{ width: 25, height: 25 }} />,
                    subItems: [
                        { text: 'Análisis Agua', subKey: 'formatoseguimientoaguas', roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio", "operarioaguas"], icon: <img src={WaterKeyIcon} alt="formatoaguas" style={{ width: 25, height: 25, marginLeft: 1 }} /> },
                        { text: 'Trazabilidad Regeneracion', subKey: 'TrazabilidadRegistroRegeneracionResinas', roles: ["admin", "developer", "gerente", "laboratorio", "supervisor"], icon: <img src={WaterTankIcon} alt="formatoaguas" style={{ width: 35, height: 36, marginLeft: -4 }} /> },
                    ]
                },
            ],
        },
        {
            text: 'Logistica',
            key: 'logistica',
            roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica1", "auxiliarlogistica2", "torrecontrollogistica", "analistadecostoseinventarios"],
            icon: <img src={despachoIcon} alt="Despacho" style={{ width: 25, height: 25 }} />,
            subItems: [
                { text: 'Grafica Niveles Tanques Jornaleros', subKey: 'nivelestanquesjornalerospagina', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "torrecontrollogistica", "analistadecostoseinventarios"], icon: <img src={TankGraphIcon} alt="nivelestanque" style={{ width: 25, height: 25 }} /> },
                { text: 'Báscula E/S', subKey: 'entradasysalidasbascula', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "torrecontrollogistica", "analistadecostoseinventarios"], icon: <img src={IconBasculaAmbiocom} alt="entradasysalidasbascula" style={{ width: 30, height: 30 }} /> },
                { text: 'Planeacion Diaria', subKey: 'planeaciondiariadespachos', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "torrecontrollogistica", "analistadecostoseinventarios"], icon: <img src={plannerIconDate} alt="programaciondiaria" style={{ width: 25, height: 25 }} /> },
                { text: 'Despachos', subKey: 'despachoalcoholeslogistica', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica", "laboratorio", "analistadecostoseinventarios"], icon: <img src={despachoSalidaIcon} alt="Despacho" style={{ width: 25, height: 25 }} /> },
                { text: 'Análisis Mernas [Ventas]', subKey: 'analisisdemermaslogisticaVentas', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica", "analistadecostoseinventarios"], icon: <img src={dataAnalisisIcon} alt="analisisfleteporlitro" style={{ width: 25, height: 25 }} /> },
                { text: 'Recepción', subKey: 'recepcionalcoholeslogistica', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica", "analistadecostoseinventarios"], icon: <img src={despachoRecepcionIcon} alt="Despacho" style={{ width: 25, height: 25 }} /> },
                { text: 'Análisis Mernas [Compras]', subKey: 'analisisdemermaslogisticacompras', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica", "analistadecostoseinventarios"], icon: <img src={dataAnalisisIcon} alt="analisisfleteporlitro" style={{ width: 25, height: 25 }} /> },
                { text: 'Flete/Litro', subKey: 'analisisfleteporlitro', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica"], icon: <img src={IconFleteCost} alt="analisisfleteporlitro" style={{ width: 25, height: 25 }} /> },
                { text: 'Colaboradores', subKey: 'colaboradoresambiocom', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica"], icon: <img src={PersonalIcons} alt="Despacho" style={{ width: 25, height: 25 }} /> },
                { text: 'Productos', subKey: 'productosdespacho', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica"], icon: <img src={ProductDespacho} alt="Despacho" style={{ width: 25, height: 25 }} /> },
                { text: 'Conductores', subKey: 'conductoresdb', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica"], icon: <img src={Driver} alt="Despacho" style={{ width: 25, height: 25 }} /> },
                { text: 'Clientes', subKey: 'clientesdb', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica"], icon: <img src={ClientIcon} alt="Despacho" style={{ width: 25, height: 25 }} /> },
                { text: 'Proveedores', subKey: 'proveedoresdb', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica"], icon: <img src={ProveedorIcon} alt="DespachoProveedores" style={{ width: 25, height: 25 }} /> },
                { text: 'Transportadora', subKey: 'transportadorasdb', roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica"], icon: <img src={TruckCompany} alt="Despacho" style={{ width: 25, height: 25 }} /> },
                { text: 'Ingresos_M-C', subKey: 'moduloingresosmaderacarbon', roles: ["admin", "developer"], icon: <img src={InOutMaderaCarbonIcon} alt="Despacho" style={{ width: 25, height: 25 }} /> },
                { text: 'DEV_Functions', subKey: 'gestiondecolumnasdesarrollador', roles: ["developer"], icon: <img src={DevIcon} alt="Despacho" style={{ width: 25, height: 25 }} /> },
            ],
        },
        {
            text: 'Laboratorio',
            key: 'laboratorio',
            roles: ["admin", "developer", "laboratorio"],
            icon: <img src={laboratoryIcon} alt="laboratorio" style={{ width: 25, height: 25 }} />,
            subItems: [
                { text: 'Maestro de Tanques', subKey: 'tanquescrud', /* roles: ["admin"], */ icon: <img src={tanqueIcon} alt="tanquescrud" style={{ width: 25, height: 25 }} /> },
                {
                    text: 'Despachos y Recepciones',
                    key: 'laboratorio-logistica',
                    icon: <img src={despachoIcon} alt="Logistica" style={{ width: 25, height: 25 }} />,
                    subItems: [
                        {
                            text: 'Planeacion Diaria',
                            subKey: 'planeaciondiariadespachosreadonly',
                            roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio"],
                            icon: <img src={plannerIconDate} alt="programaciondiaria" style={{ width: 25, height: 25 }} />
                        },
                        {
                            text: 'Despachos',
                            subKey: 'despachoalcoholeslogistica',
                            roles: ["admin", "developer", "liderlogistica", "gerencialogistica", "auxiliarlogistica2", "auxiliarlogistica1", "torrecontrollogistica", "laboratorio"],
                            icon: <img src={despachoSalidaIcon} alt="Despacho" style={{ width: 25, height: 25 }} />
                        },
                        {
                            text: 'Recepción',
                            subKey: 'recepcionalcoholeslogisticareadonly',
                            roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio"],
                            icon: <img src={despachoRecepcionIcon} alt="Despacho" style={{ width: 25, height: 25 }} />
                        }
                    ]
                },

                {
                    text: 'PTAP',
                    key: 'tratamiento-aguas',
                    icon: <img src={ptapIcon} alt="Logistica" style={{ width: 25, height: 25 }} />,
                    subItems: [
                        { text: 'Análisis Agua', subKey: 'formatoseguimientoaguas', roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio", "operarioaguas"], icon: <img src={WaterKeyIcon} alt="formatoaguas" style={{ width: 25, height: 25, marginLeft: 1 }} /> },
                        { text: 'Trazabilidad Regeneracion', subKey: 'TrazabilidadRegistroRegeneracionResinas', roles: ["admin", "developer", "gerente", "laboratorio", "supervisor"], icon: <img src={WaterTankIcon} alt="formatoaguas" style={{ width: 35, height: 36, marginLeft: -4 }} /> },
                    ]
                },
                {
                    text: 'Destileria',
                    key: 'destileria',
                    icon: <img src={DestileryIcon} alt="Logistica" style={{ width: 30, height: 30, marginLeft: -3 }} />,
                    subItems: [
                        { text: 'Trazabilidad Lote Produccion', subKey: 'TrazabilidadLoteDeProduccion', roles: ["admin", "developer", "gerente", "laboratorio"], icon: <img src={ReportIcon} alt="formatoaguas" style={{ width: 25, height: 25 }} /> },
                        { text: 'Control Calidad Proceso', subKey: 'Trazabilidadcontrolcalidadenproceso', roles: ["admin", "developer", "gerente", "laboratorio"], icon: <img src={ReportIcon} alt="formatoaguas" style={{ width: 25, height: 25 }} /> },
                    ]
                },
                {
                    text: 'Lote Producción',
                    key: 'trazabilidadloteproduccion',
                    icon: <img src={LoteTankIcon} alt="Logistica" style={{ width: 28, height: 25, marginLeft: -1 }} />,
                    subItems: [
                        { text: 'Analisis de Producto', subKey: 'Trazabilidadregistrodelotesdeproduccion', roles: ["admin", "developer", "gerente", "laboratorio"], icon: <img src={ReportIcon} alt="formatoaguas" style={{ width: 25, height: 25 }} /> },
                        // { text: 'Control Calidad Proceso', subKey: 'Trazabilidadcontrolcalidadenproceso', roles: ["admin", "developer", "gerente", "laboratorio"], icon: <img src={ReportIcon} alt="formatoaguas" style={{ width: 25, height: 25 }} /> },
                    ]
                },

            ],
        },
        {
            text: 'Planta de Aguas', roles: ["admin", "developer", "supervisor", "operarioaguas"], icon: <img src={ptapIcon} alt="plantadeaguas" style={{ width: 25, height: 25 }} />, key: 'plantadeaguas', subItems: [
                { text: 'Medidores Aguas', subKey: 'registrodemedidores', roles: ["admin", "developer", "supervisor", "operarioaguas", "sistemadegestion"], icon: <img src={CounterIcon} alt="Medidores" style={{ width: 25, height: 25 }} /> },
                { text: 'Análisis Agua', subKey: 'formatoseguimientoaguas', roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio", "operarioaguas"], icon: <img src={WaterKeyIcon} alt="formatoaguas" style={{ width: 25, height: 25 }} /> },
                { text: 'Regeneracion', subKey: 'regeneracionresinas', roles: ["admin", "developer", "supervisor", "operarioaguas"], icon: <img src={WaterTankIcon} alt="regeneracionresinas" style={{ width: 35, height: 36, marginLeft: -4 }} /> },
                { text: 'Trazabilidad Regeneracion', subKey: 'TrazabilidadRegistroRegeneracionResinas', roles: ["admin", "developer", "gerente", "laboratorio", "supervisor"], icon: <img src={WaterTankIcon} alt="formatoaguas" style={{ width: 35, height: 36, marginLeft: -4 }} /> },
            ],
        },
        {
            text: 'SIG & TH', roles: ["admin", "developer", "sistemadegestion", "gerente", "talentohumano"], icon: <img src={weightliftIcon} alt="plantadeaguas" style={{ width: 25, height: 25 }} />, key: 'sistemadegestionytalentohumano', subItems: [
                { text: 'Medidores Aguas', subKey: 'registrodemedidoressig', roles: ["admin", "developer", "supervisor", "operarioaguas", "sistemadegestion", "talentohumano"], icon: <img src={CounterIcon} alt="Medidores" style={{ width: 25, height: 25 }} /> },
                { text: 'Postulaciones', subKey: 'postulacionesambiocom', roles: ["admin", "developer", "sistemadegestion", "talentohumano"], icon: <img src={IconBusquedaEmpleo} alt="Medidores" style={{ width: 25, height: 25 }} /> },
                { text: 'Adm. Vacantes', subKey: 'vacantesambiocomwebflow', roles: ["admin", "developer", "sistemadegestion", "talentohumano"], icon: <img src={IconVacantesTH} alt="Medidores" style={{ width: 25, height: 25 }} /> },
            ],
        },
        {
            text: 'Comerciales',
            key: 'comerciales',
            roles: ["admin", "developer", "comercial", "gerente", "gerente"],
            icon: <img src={VentasIcon} alt="comerciales" style={{ width: 25, height: 25 }} />,
            subItems: [
                {
                    text: 'Despachos y Recepciones',
                    key: 'comerciales-logistica',
                    icon: <img src={despachoIcon} alt="Logistica" style={{ width: 25, height: 25 }} />,
                    subItems: [
                        {
                            text: 'Planeacion Diaria',
                            subKey: 'planeaciondiariadespachosreadonly',
                            roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio"],
                            icon: <img src={plannerIconDate} alt="programaciondiaria" style={{ width: 25, height: 25 }} />
                        },
                        {
                            text: 'Despachos',
                            subKey: 'despachoalcoholeslogisticareadonly',
                            roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio"],
                            icon: <img src={despachoSalidaIcon} alt="Despacho" style={{ width: 25, height: 25 }} />
                        },
                        {
                            text: 'Recepción',
                            subKey: 'recepcionalcoholeslogisticareadonly',
                            roles: ["admin", "developer", "gerente", "supervisor", "comercial", "laboratorio"],
                            icon: <img src={despachoRecepcionIcon} alt="Despacho" style={{ width: 25, height: 25 }} />
                        }
                    ]
                },
                { text: 'Grafica Niveles Tanques Jornaleros', subKey: 'nivelestanquesjornalerospaginavistacomercial', roles: ["admin", "supervisor", "gerente", "developer", "comercial"], icon: <img src={TankGraphIcon} alt="nivelestanque" style={{ width: 25, height: 25 }} /> },
                { text: 'Conductores Info', subKey: 'conductoresreadonly', roles: ["admin", "supervisor", "gerente", "developer", "comercial"], icon: <img src={Driver} alt="conductoresreadonly" style={{ width: 25, height: 25 }} /> },
                { text: 'Rutas y Fletes', subKey: 'rutasyfletes', roles: ["admin", "supervisor", "gerente", "developer", "comercial"], icon: <img src={rutaIcon} alt="rutasyfletes" style={{ width: 25, height: 25 }} /> },
                { text: 'Cotizador Alcoholes', subKey: 'cotizadoralcoholes', roles: ["admin", "supervisor", "gerente", "developer", "comercial"], icon: <img src={financeIconMoney} alt="conductoresreadonly" style={{ width: 25, height: 25 }} /> },
            ],
        },
        {
            text: 'Inventario de Tanques',
            key: 'tanquesniveles',
            roles: ["admin", "developer", "comercial", "analistadecostoseinventarios", "gerencialogistica", "liderlogistica"],
            icon: <img src={TankVesselIcon} alt="Despacho" style={{ width: 25, height: 25 }} />,
            subItems: [
                { text: 'Maestro de Tanques', subKey: 'tanquescrud', /* roles: ["admin"], */ icon: <img src={tanqueIcon} alt="tanquescrud" style={{ width: 25, height: 25 }} /> },
                { text: 'Consolidación Inv. Fisico', subKey: 'ConsolidacionInventariosFisicos', /* roles: ["admin"], */ icon: <img src={InformGraph} alt="ConsolidacionInventariosFisicos" style={{ width: 30, height: 30 }} /> },
                { text: 'Seguimiento a Producción', subKey: 'seguimientotanquesjornalerosmodolectura', /* roles: ["admin"], */ icon: <img src={externalAccountant} alt="seguimientotanquesjornalerosmodolectura" style={{ width: 30, height: 30 }} /> },
                { text: 'MONITOREO SCADA', subKey: 'nivelestanquesscada', icon: <Box sx={{ position: "relative", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}><img src={IconSCADANiveles} alt="SCADA" style={{ width: 27, height: 27 }} /><Box sx={{ position: "absolute", top: -3, right: -4, width: 13, height: 13, borderRadius: "50%", bgcolor: "#00E676", border: "2px solid white", boxShadow: "0 0 10px 3px rgba(0,230,118,0.7)", animation: "scadaPulse 1.5s ease-out infinite", "&::after": { content: '""', position: "absolute", inset: -3, borderRadius: "50%", border: "2px solid #00E676", animation: "scadaRing 1.5s ease-out infinite" }, "@keyframes scadaPulse": { "0%, 100%": { transform: "scale(1)", opacity: 1 }, "50%": { transform: "scale(1.25)", opacity: 0.85 } }, "@keyframes scadaRing": { "0%": { transform: "scale(0.8)", opacity: 0.9 }, "100%": { transform: "scale(2.4)", opacity: 0 } } }} /></Box> }, { text: 'UNIDAD 100', subKey: 'nivelesunidadcien', /* roles: ["admin","supervisor","logistica"], */ icon: <img src={VesselTkIcon} alt="nivelesunidadtrecien" style={{ width: 25, height: 25 }} /> },
                { text: 'UNIDAD 300', subKey: 'nivelesunidadtrecientos', /* roles: ["admin","supervisor","logistica"], */ icon: <img src={VesselTkIcon} alt="nivelesunidadtrecientos" style={{ width: 25, height: 25 }} /> },
                { text: 'UNIDAD 450', subKey: 'nivelesunidadcuatrocientos', /* roles: ["admin","supervisor","logistica"], */ icon: <img src={VesselTkIcon} alt="nivelesunidadcuatrocientos" style={{ width: 25, height: 25 }} /> },
                { text: 'UNIDAD 600', subKey: 'nivelesunidadseicientos', /* roles: ["admin","supervisor","logistica"], */ icon: <img src={VesselTkIcon} alt="nivelesunidadseicientos" style={{ width: 25, height: 25 }} /> },
                { text: 'UNIDAD 800', subKey: 'nivelesunidadochocientos', /* roles: ["admin","supervisor","logistica"], */ icon: <img src={VesselTkIcon} alt="nivelesunidadochocientos" style={{ width: 25, height: 25 }} /> },
                { text: 'Cuba Fermentac', subKey: 'cubadefermentacion', /* roles: ["admin","supervisor"], */ icon: <img src={VesselTkIcon} alt="cubadefermentacion" style={{ width: 25, height: 25 }} /> },
            ],
        },
        {
            text: 'Data Analisis',
            key: 'dataanalisis',
            roles: ["admin", "developer"],
            icon: <img src={GraphIcon} alt="Despacho" style={{ width: 25, height: 25 }} />,
            subItems: [
                { text: 'Grafica Niveles Tanques Jornaleros', subKey: 'nivelestanquesjornalerospagina', roles: ["admin", "supervisor", "gerente", "developer", "comercial"], icon: <img src={TankGraphIcon} alt="nivelestanque" style={{ width: 25, height: 25 }} /> },
                { text: 'Isumos Kg/L [OH]', subKey: 'comparativomensualinsumosquimicoscomponent', /* roles: ["admin","supervisor"], */ icon: <img src={BarGraphComparativeIcon} alt="comparativomensualinsumosquimicoscomponent" style={{ width: 25, height: 25 }} /> },
                { text: 'Isumos $/L [OH]', subKey: 'Comparativomensualinsumosquimicoscostolitro', /* roles: ["admin","supervisor"], */ icon: <img src={MoneyGraphIcon} alt="Comparativomensualinsumosquimicoscostolitro" style={{ width: 25, height: 25 }} /> },

            ],
        },
        {
            text: 'Energia', roles: ["admin", "developer"], icon: <img src={EnergyIcon} alt="Energia" style={{ width: 25, height: 25 }} />, key: 'Energia', subItems: [
                { text: 'Energia CON', subKey: 'energiaambiocom', /* roles: ["admin","energia"], */ icon: <img src={EnergyDataIcon} alt="Energia" style={{ width: 25, height: 25 }} /> },
            ],
        },
        { text: 'Registro Trabajadores', roles: ["admin", "developer", "supervisor"], icon: <img src={workerIcon} alt="empleadosambiocom" style={{ width: 25, height: 25 }} />, key: 'empleadosambiocom' },
        {
            text: 'Administrator DEV', roles: ["admin", "developer", "liderlogistica", "gerencialogistica"], icon: <img src={DevIcon} alt="basededatos" style={{ width: 25, height: 25 }} />, key: 'basededatoscomponent',
            subItems: [
                { text: 'Task & Reqeriments', subKey: 'taskandrequeriments', roles: ["admin", "developer"], icon: <img src={ListToDoIcon} alt="taskandrequeriments" style={{ width: 25, height: 25 }} /> },
                { text: 'R-I-C-E', subKey: 'ricescrum', roles: ["admin", "developer", "liderlogistica", "gerencialogistica"], icon: <img src={KanbanIconRice} alt="taskandrequeriments" style={{ width: 25, height: 25 }} /> },
                { text: 'CMS_WEBFLOW', subKey: 'exploradorwebflowcms', roles: ["admin", "developer",], icon: <img src={IconWebFlow} alt="exploradorwebflowcms" style={{ width: 25, height: 25 }} /> },
                { text: 'Base de datos', subKey: 'basededatos', roles: ["admin", "developer"], icon: <img src={DatabaseAdministratorIcon} alt="basededatos" style={{ width: 25, height: 25 }} /> },
                { text: 'Logs Traffic', subKey: 'logstraffic', roles: ["admin", "developer"], icon: <img src={logsIcon} alt="logstraffic" style={{ width: 25, height: 25 }} /> },
            ],
        },

        {
            text: 'Pausa Activa', roles: ["admin", "developer"], icon: <img src={ArcadeIcon} alt="pausaactiva" style={{ width: 25, height: 25 }} />, key: 'pausaactiva',
            // subItems: [
            //     { text: 'Trivia SM26', roles: ["admin", "developer"], icon: <img src={ArcadeIcon} alt="trivia" style={{ width: 25, height: 25 }} />, key: 'trivia' },
            //     { text: 'SNAKE', roles: ["admin", "developer"], icon: <img src={ArcadeIcon} alt="snake" style={{ width: 25, height: 25 }} />, key: 'snake' },
            // ],
        },
        { text: 'Assistance IA', roles: ["admin", "developer"], icon: <img src={ArtificialInteligenceIcon} alt="robotassistance" style={{ width: 25, height: 25 }} />, key: 'robotassistance' },
    ];

    const getRolesForMenuKey = (menuKey, items = menuItems) => {
        for (const item of items) {
            if (item.key === menuKey || item.subKey === menuKey) {
                return item.roles;
            }

            if (item.subItems) {
                const found = getRolesForMenuKey(menuKey, item.subItems);
                if (found) return found;
            }
        }

        return null;
    };

    const handleLogout = async () => {
        const result = await Swal.fire({
            title: "¿Cerrar sesión?",
            text: "¿Estás seguro que quieres cerrar tu sesión?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, cerrar sesión",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#d32f2f",
            cancelButtonColor: "#3085d6",
            reverseButtons: true,
        });

        if (!result.isConfirmed) return;

        try {
            await logout();

            localStorage.removeItem("selectedMenu");
            setSelectedMenu('paginadeinicio');

            await Swal.fire({
                title: "Sesión cerrada",
                text: "Has cerrado sesión correctamente",
                icon: "success",
                timer: 1200,
                showConfirmButton: false,
            });

            navigate("/");
        } catch (err) {
            console.error("Error al cerrar sesión", err);

            Swal.fire({
                title: "Error",
                text: "No se pudo cerrar sesión",
                icon: "error",
            });
        }
    };


    const renderContent = () => {

        const rolesAllowed = getRolesForMenuKey(selectedMenu);

        if (rolesAllowed && !canAccess(rolesAllowed)) {
            return <ModuloEnMantenimiento />; //o modulo unauthorized
        }

        switch (selectedMenu) {
            case 'paginadeinicio': return <InicioApp />;
            //Tanques
            case 'Tanquesjornaleros': return <SeguimientoTKJornaleros NivelesTanquesContext={nivelesTanques} />;
            case 'Inventariodeinsumos': return <SGMRC />;
            case 'nivelesunidadcien': return <TanquesUnidadCien tanquesContext={tanques} NivelesTanquesContext={nivelesTanques} />;
            case 'nivelesunidadtrecientos': return <TanquesUnidadTreCientos tanquesContext={tanques} NivelesTanquesContext={nivelesTanques} />;
            case 'nivelesunidadcuatrocientos': return <Unidad400Component tanquesContext={tanques} NivelesTanquesContext={nivelesTanques} />;
            case 'nivelesunidadseicientos': return <UnidadSeicientosComponent tanquesContext={tanques} NivelesTanquesContext={nivelesTanques} />;
            case 'nivelesunidadochocientos': return <UnidadOchoCientosAlmacenamiento tanquesContext={tanques} NivelesTanquesContext={nivelesTanques} />;
            case 'cubadefermentacion': return <CubaDeFermentacion tanquesContext={tanques} NivelesTanquesContext={nivelesTanques} />;
            case 'bitacoradeturnosupervisores': return <BitacoraDeSupervisores trabajadoresRegistradosContext={empleadosActivos} />;
            case 'horasextrassupervisores': return <PanelHoras />;
            case 'inventariodecarbonymadera': return <InventarioCarbonMadera />;
            case 'robotassistance': return <ChatBox />;
            case 'tanquescrud': return <TanquesList tanquesContext={tanques} />;
            case 'empleadosambiocom': return <EmpleadosManager />;
            case 'nivelestanquesjornalerospagina': return <GraficoNivelesTanquesPorDiaPageComponente NivelesTanquesContext={nivelesTanques} />;
            case 'comparativomensualinsumosquimicoscomponent': return <Comparativomensualinsumosquimicos />;
            case 'Comparativomensualinsumosquimicoscostolitro': return <Comparativomensualinsumosquimicoscostolitro />;
            case 'registrodemedidores': return <TablaMedicionesAgua />;
            case 'energiaambiocom': return <TablaMedicionesDiariaEnergia />;
            case 'moduloingresosmaderacarbon': return <TablaRegistroCarbonMadera />;
            //Produccion
            case 'patiodecarbonymadera': return <PatioCarbonMadera />;
            case 'seguimientototalizadores': return <SeguimientoTotalizadores />;
            case 'Informediariodeproduccion': return <InformeDiarioProduccion />;
            //informes
            case 'Inventariodeoh': return <InformeAlcoholes />;
            //logistica
            case 'recepcionalcoholeslogistica': return <RecepcionAlcoholesLogisticaModels />;
            case 'despachoalcoholeslogistica': return <DespachoAlcoholesLogistica />;
            case 'conductoresdb': return <ConductoresPage />;
            case 'transportadorasdb': return <TransportadorasPage />;
            case 'productosdespacho': return <ProductosDespacho />;
            case 'gestiondecolumnasdesarrollador': return <ColumnasDBManagement />;
            case 'colaboradoresambiocom': return <ColaboradoresAmbiocom />;
            case 'clientesdb': return <ClientesDespachoPageDB />;
            case 'proveedoresdb': return <ProveedoresDespachoPageDB />;
            case 'planeaciondiariadespachos': return <ProgramacionDespachoDiariaPage />;
            case 'entradasysalidasbascula': return <ModuloEnMantenimiento />;
            case 'analisisfleteporlitro': return <AnalisisFletesHistoricos />;
            case 'analisisdemermaslogisticaVentas': return <AnalisisMermasDespacho />;
            case 'analisisdemermaslogisticaCompras': return <ModuloEnMantenimiento />;
            //laboratorio
            case 'despachoalcoholeslogistica': return <DespachoAlcoholesLogistica />;
            case 'planeaciondiariadespachosreadonly': return <ProgramacionDespachoReadOnlyPage />;
            case 'recepcionalcoholeslogisticareadonly': return <TablaRecepcionVehiculosReadOnly />;
            case 'formatoseguimientoaguas': return <LAB_FO_XX />;
            case 'TrazabilidadLoteDeProduccion': return <TrazabilidadLoteDeProduccion />;
            case 'Trazabilidadcontrolcalidadenproceso': return <ControlCalidadEnProceso />;
            case 'TrazabilidadRegistroRegeneracionResinas': return <RegistroRegeneracionResinas />;
            case 'Trazabilidadregistrodelotesdeproduccion': return <TrazabilidadRegistroDeLotesDeProduccion />;
            //PTAP
            case 'regeneracionresinas': return <TableFormatoRegeneracionResinas />;
            //Modulo Inventarios
            case 'nivelestanquesscada': return <AnalisisdenivelestanquesSCADA />;
            case 'seguimientotanquesjornalerosmodolectura': return <SeguimientoTotalizadoresU400ModoLectura />;
            case 'ConsolidacionInventariosFisicos': return <ConsolidacionInventariosFisicos />;
            // SIG & TH
            case 'registrodemedidoressig': return <TablaMedicionesAgua />;
            case 'postulacionesambiocom': return <GestionPostulacionesWebflow />;
            case 'vacantesambiocomwebflow': return <GestionVacantesWebflowCMS />;
            // Comerciale
            case 'nivelestanquesjornalerospaginavistacomercial': return <GraficoNivelesTanquesPorDiaPageComponente NivelesTanquesContext={nivelesTanques} />;
            case 'conductoresreadonly': return <ConductoresReadOnlyPage />;
            case 'cotizadoralcoholes': return <CotizadorAmbiocom />;
            case 'rutasyfletes': return <RutasFletesAmbiocom />;
            //Modulo Desarrollador
            case 'taskandrequeriments': return <TaskRequerimentDev />;
            case 'basededatos': return <ConsultasHttpDb />;
            case 'logstraffic': return <TrafficLogViewer />;
            case 'ricescrum': return <RiceBacklogManager />;
            case 'exploradorwebflowcms': return <ExploradorWebflowCMSDeveloper />;
            //pagina mantenimiento
            case 'modulomantenimiento': return <ModuloEnMantenimiento />;
            //pausa activaricescrum
            case 'trivia': return <Trivia />;
            case 'snake': return <Snake />;
            default: return null;
        }
    };

    const getSelectedMenuText = (items = menuItems) => {
        for (const item of items) {
            if (item.key === selectedMenu || item.subKey === selectedMenu) {
                return item.text;
            }

            if (item.subItems) {
                const found = getSelectedMenuText(item.subItems);
                if (found) return found;
            }
        }

        return selectedMenu;
    };

    // funcion para renderizar submenus dentro de submenus
    const renderMenuItems = (items, level = 0) => {
        return items.map((item) => {
            const itemKey = item.key || item.subKey;
            const hasChildren = item.subItems && item.subItems.length > 0;

            return (
                <Box
                    key={itemKey}
                    sx={{
                        position: "relative",
                    }}
                >
                    <Box
                        sx={{
                            position: "relative",

                            ...(level > 0 && {
                                "&::before": {
                                    content: '""',
                                    position: "absolute",
                                    left: 18,
                                    top: 0,
                                    bottom: 0,
                                    width: "1px",
                                    bgcolor: "#d0d5dd",
                                },
                            }),

                            ...(level > 0 && {
                                "&::after": {
                                    content: '""',
                                    position: "absolute",
                                    left: 18,
                                    top: 20,
                                    width: 14,
                                    height: "1px",
                                    bgcolor: "#d0d5dd",
                                },
                            }),
                        }}
                    >
                        <ListItemButton
                            disabled={!canAccess(item.roles)}
                            selected={selectedMenu === itemKey}
                            sx={{
                                pl: 1.5 + level * 2.2,
                                borderRadius: 2,
                                mb: 0,
                                mx: 1,
                                minHeight: 40,

                                "&.Mui-selected": {
                                    bgcolor: "primary.main",
                                    color: "white",
                                    fontWeight: "bold",
                                    boxShadow: "0 0 8px rgba(33,150,243,0.4)",
                                    "& .MuiListItemIcon-root": {
                                        color: "white",
                                    },
                                },
                            }}
                            onClick={() => {
                                if (!canAccess(item.roles)) return;

                                if (hasChildren) {
                                    setOpenSubmenus((prev) => ({
                                        ...prev,
                                        [itemKey]: !prev[itemKey],
                                    }));
                                } else {
                                    setSelectedMenu(itemKey);
                                    if (isMobile) setMobileOpen(false);
                                }
                            }}
                        >
                            <ListItemIcon sx={{ minWidth: 36 }}>
                                {item.icon}
                            </ListItemIcon>

                            <Tooltip
                                placement="top"
                                title={
                                    item.text.length < 18 ? "" : item.text
                                }
                            >
                                <ListItemText
                                    primary={item.text}
                                    primaryTypographyProps={{
                                        noWrap: true,
                                        sx: {
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            fontSize: 13,
                                        },
                                    }}
                                />
                            </Tooltip>

                            {hasChildren &&
                                (openSubmenus[itemKey] ? (
                                    <ExpandLess />
                                ) : (
                                    <ExpandMore />
                                ))}
                        </ListItemButton>
                    </Box>

                    {hasChildren && (
                        <Collapse
                            in={openSubmenus[itemKey]}
                            timeout="auto"
                            unmountOnExit
                        >
                            <List component="div" disablePadding>
                                {renderMenuItems(
                                    item.subItems,
                                    level + 1
                                )}
                            </List>
                        </Collapse>
                    )}
                </Box>
            );
        });
    };

    const drawer = (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Toolbar sx={{
                justifyContent: 'center',
                background: 'linear-gradient(90deg, rgb(6, 59, 112) 0%, rgb(0, 89, 87) 50%, rgb(5, 165, 85) 100%)',
                color: 'white',
                mb: 1
            }}>
                <Typography
                    noWrap
                    sx={{
                        fontSize: 22,
                        fontFamily: "'Open Sans', sans-serif",
                        fontWeight: 350,
                        letterSpacing: 1.4,
                        // textTransform: "uppercase",
                    }}
                >
                    Portal Coclí
                </Typography>
            </Toolbar>
            <Divider />
            <List sx={{ flexGrow: 1 }}>
                {renderMenuItems(menuItems)}

            </List>
            <Box sx={{ p: 2, textAlign: 'center', color: 'text.secondary', fontSize: 12 }}>
                © 2025 AMBIOCOM SAS. Todos los derechos reservados.
            </Box>
        </Box>
    );

    return (
        <Box sx={{ display: 'flex' }}>
            <CssBaseline />
            <AppBar
                position="fixed"
                elevation={4}
                sx={{
                    width: { md: sidebarOpen ? `calc(100% - ${drawerWidth}px)` : '100%' },
                    ml: 0,
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                }}
            >
                <Toolbar sx={{ position: "relative" }}>
                    <IconButton color="inherit" edge="start" onClick={handleDrawerToggle} sx={{ mr: 2 }}>
                        <MenuIcon />
                    </IconButton>

                    <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
                        {getSelectedMenuText()}
                    </Typography>
                    <Box
                        sx={{
                            position: "absolute",
                            left: "50%",
                            transform: "translateX(-50%)",
                            display: "flex",
                            justifyContent: "center",
                            pointerEvents: "none", // para que no estorbe clicks del appbar
                        }}
                    >
                        <Chip
                            icon={<StorageIcon sx={{ color: "white !important" }} />}
                            label={dbInfo ? `Mode: ${dbInfo.toUpperCase()}` : "DB"}
                            size="small"
                            sx={{
                                fontWeight: 700,
                                letterSpacing: 1,
                                px: 1.5,
                                borderRadius: "10px",
                                bgcolor: dbInfo === "test" ? "orange" : "primary.main", // <- aquí
                                color: "white",
                                boxShadow: "0 2px 10px rgba(0,0,0,0.15)",
                                border: "1px solid rgba(255,255,255,0.15)",
                                backdropFilter: "blur(4px)",
                            }}
                        />
                    </Box>

                    {/* 👤 Usuario logueado */}
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            mr: 3,
                            px: 2,
                            py: 0.5,
                            borderRadius: 1,
                            bgcolor: "rgba(0,0,0,0.04)"
                        }}
                    >
                        <PersonIcon sx={{ mr: 1.5 }} />
                        <Box sx={{ textAlign: "center", lineHeight: 1 }}>
                            <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                                Bienvenido
                            </Typography>
                            <Typography variant="caption" sx={{ color: "primary.main", fontWeight: 600 }}>
                                {rol ? rol.toUpperCase() : ""}
                            </Typography>
                        </Box>
                    </Box>

                    <Tooltip title="Cerrar sesión">
                        <IconButton color="warning" onClick={handleLogout}>
                            <LogoutIcon />
                        </IconButton>
                    </Tooltip>
                </Toolbar>
            </AppBar>

            {(sidebarOpen || isMobile) && (
                <Drawer
                    variant={isMobile ? 'temporary' : 'persistent'}
                    open={isMobile ? mobileOpen : sidebarOpen}
                    onClose={handleDrawerToggle}
                    ModalProps={{ keepMounted: true }}
                    sx={{
                        '& .MuiDrawer-paper': {
                            width: drawerWidth,
                            boxSizing: 'border-box',
                            bgcolor: 'background.paper',
                            borderRight: '1px solid #ddd',
                        },
                    }}
                >
                    {drawer}
                </Drawer>
            )}

            <Box
                component="main"
                onClick={handleDrawerToggleComponent}
                sx={{
                    flexGrow: 1,
                    mr: '5px',
                    minHeight: 'calc(100vh - 64px)',
                    bgcolor: 'background.default',
                    ml: { md: sidebarOpen ? `${drawerWidth}px` : 0 },
                    transition: 'margin-left 0.3s',
                    overflowX: 'auto',
                }}
            >
                <Fade in={true} timeout={400} key={selectedMenu}>
                    <Box sx={{ p: 2 }}>
                        {renderContent()}
                    </Box>
                </Fade>
            </Box>
        </Box>
    );
}
