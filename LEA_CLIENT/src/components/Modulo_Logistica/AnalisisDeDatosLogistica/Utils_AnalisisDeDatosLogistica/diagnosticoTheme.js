import { useMemo } from 'react';
import { createTheme, useTheme } from '@mui/material/styles';

const DARK = {
  '#101827': '#101827',
  '#23345c': '#e2e8f0',
  '#98e4c0': '#52c9a0', '#f7a29c': '#ef7d83', '#b9c6d6': '#8091a7', '#f1ce86': '#e9bc68',
  '#376b9d': '#70a9e8', '#715b98': '#b5a0ef', '#397e68': '#57cbb1',
  '#175cd3': '#70a9e8',
  '#f3f6fb': '#101827', '#eef3fa': '#182334', '#f5f8fc': '#243247',
  '#fff': '#202d40', '#ffffff': '#202d40', '#f8fafc': '#182334', '#fafbfd': '#182334',
  '#f3f7fd': '#293e58', '#f8fbff': '#2a394e', '#e4edf9': '#304765', '#e6eef9': '#2c405b',
  '#f7faff': '#26374d', '#eaf2fd': '#304765', '#f7f9fc': '#192639', '#f3f7fc': '#29384d',
  '#fafcfe': '#192639', '#fbfcfe': '#233145', '#f1f6fc': '#2a394e', '#f5f7fa': '#182334',
  '#edf3fc': '#2a394e', '#eaf0f8': '#29384d', '#eaf1fc': '#243247', '#edf3fa': '#24364c',
  '#f1f5f9': '#263448', '#f0f4fa': '#28374a', '#eff3f8': '#27364a', '#f2f5f9': '#253448',
  '#f2f6fa': '#27364a', '#f0f5fc': '#243247', '#f2f6fb': '#29384d', '#edf2f8': '#29384d',
  '#e6ebf2': '#36465a', '#e9eef4': '#334155', '#e9eef5': '#334155', '#e4e9f1': '#36465a', '#e2e7ed': '#334155',
  '#e7effc': '#263a53', '#d2e1f8': '#304765', '#f8faff': '#1b283b', '#edf3fb': '#202f44', '#e0eafb': '#293e58',
  '#dbe4ef': '#334155', '#dce6f2': '#3b4d65', '#dce6f0': '#334155', '#d9e1eb': '#3b4b60',
  '#dee5ed': '#3b4b60', '#dfe7f1': '#334155', '#dde5ef': '#3b4b60', '#d7e1ee': '#41536b',
  '#edf1f6': '#334155', '#d8e2ef': '#3b4b60', '#d4dfed': '#41536b', '#e0e8f2': '#334155',
  '#e8edf4': '#334155', '#e2e8f0': '#334155', '#c3cfe0': '#536780', '#dce4ef': '#334155',
  '#e1e8f1': '#334155', '#cdd7e3': '#41536b', '#d9e4f2': '#334155', '#d5e0ef': '#41536b',
  '#cbd8e8': '#41536b', '#aebdce': '#566b85', '#dce5f2': '#41536b', '#e5eaf1': '#334155',
  '#8daed6': '#70a9e8', '#91b1d6': '#82b6f0', '#c1cfdd': '#536780',
  '#667085': '#aab8ca', '#526176': '#bac8d9', '#536d90': '#9ab8df', '#53657c': '#bac8d9',
  '#5b7089': '#b2c2d6', '#7086a3': '#9cb4d1', '#586981': '#b2c2d6', '#697b90': '#aab8ca',
  '#718096': '#aab8ca', '#65768a': '#aab8ca', '#465b76': '#c2d0e0', '#607187': '#aab8ca',
  '#435571': '#c2d0e0', '#4b617a': '#c2d0e0', '#56789d': '#9ab8df', '#708097': '#aab8ca',
  '#79899e': '#aab8ca', '#435570': '#c2d0e0', '#526579': '#bac8d9', '#475467': '#c2d0e0',
  '#8491a3': '#aab8ca', '#5f6f86': '#bac8d9', '#8993a0': '#aab8ca', '#344563': '#cbd5e1',
  '#44566f': '#bac8d9', '#182334': '#e2e8f0', '#c5d3e9': '#c5d3e9', '#344054': '#101827',
  '#eaf6ef': '#1c3832', '#edf6f0': '#1c3832', '#f0f8f3': '#1c3832', '#eaf8ef': '#1c3832', '#dceee0': '#1c3832',
  '#c5e2d2': '#356550', '#d2e8d9': '#356550', '#b6d5c3': '#356550',
  '#347158': '#69d6ac', '#36755b': '#69d6ac', '#166534': '#69d6ac', '#467963': '#69d6ac',
  '#fbf0ee': '#412d38', '#fcf4f2': '#412d38', '#fbefed': '#412d38', '#fff4f1': '#412d38',
  '#feecec': '#412d38', '#fdeaea': '#412d38', '#fbe3e1': '#412d38', '#faf2f0': '#412d38',
  '#ebcfc9': '#75434a', '#efd8d3': '#75434a', '#e5c6c0': '#75434a', '#ddb7b0': '#75434a',
  '#99584f': '#f09a9a', '#9a5b51': '#f09a9a', '#a26156': '#f09a9a', '#a34d47': '#f09a9a',
  '#8f554d': '#f09a9a', '#92554d': '#f09a9a', '#b42318': '#f09a9a', '#b91c1c': '#f09a9a', '#991b1b': '#f09a9a',
  '#fff6e5': '#403629', '#fff7db': '#403629', '#fff4db': '#403629', '#f9f2e8': '#403629',
  '#efdab0': '#735d3a', '#dfc9a8': '#735d3a', '#886226': '#e9bc68', '#8a6700': '#e9bc68', '#92400e': '#e9bc68', '#83653f': '#e9bc68',
  '#de938c': '#ef7d83', '#78a8d6': '#70a9e8', '#76a4d5': '#70a9e8', '#b58a54': '#e9bc68',
  '#d4a017': '#e9bc68', '#64748b': '#8091a7', '#16a34a': '#52c9a0', '#f59e0b': '#e6a953',
  '#06b6d4': '#54c7dc', '#0e7490': '#7ed8e7', '#e6fafd': '#1c3843',
  '#3b82f6': '#70a9e8', '#1d4ed8': '#91bbf4', '#eaf2ff': '#24364c',
  '#8b5cf6': '#b5a0ef', '#6d28d9': '#c3b3f4', '#f3eeff': '#342e4c',
  '#ec4899': '#e88bb8', '#be185d': '#f3a3c9', '#fdecf5': '#402d45', '#ef4444': '#ef7d83', '#dc2626': '#df6973',
  '#94a3b8': '#8091a7', '#eef2f6': '#263448', '#1f5fbf': '#70a9e8', '#244d91': '#91bbf4', '#315ca8': '#91bbf4',
  '#65c354': '#63d2a8', '#4ba63c': '#3eaf87', '#fa8181': '#f39398', '#ec6267': '#d86270',
  '#55b946': '#52c9a0', '#ef6c6c': '#ef7d83', '#b8bec4': '#8091a7', '#b8b8b8': '#8091a7', '#263238': '#b2c2d6',
  '#344d7c': '#344d7c', '#a9675f': '#81464b', '#95574f': '#925058', '#548d76': '#316c56',
  '#71869f': '#4a607a', '#5e7289': '#40556e', '#5d7189': '#b2c2d6', '#a77d3e': '#775a30',
  '#ffffff40': '#ffffff40', '#f4f7fb': '#243247'
};

export function diagnosticColor(value, role = 'auto', mode = 'dark') {
  if (mode !== 'dark' || typeof value !== 'string') return value;
  return value.replace(/#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi, token => {
    const key = token.toLowerCase();
    if (key === '#23345c' && ['fill', 'border', 'tooltip'].includes(role)) return '#293e58';
    if ((key === '#fff' || key === '#ffffff') && role === 'text') return token;
    if ((key === '#fff' || key === '#ffffff') && role === 'chartBorder') return '#202d40';
    if (key === '#467963' && role === 'fill') return '#285943';
    if (key === '#344054' && role === 'text') return '#101827';
    if (key === '#edf1f6' && role === 'grid') return '#334155';
    return DARK[key] || token;
  });
}

export function useDiagnosticColors() {
  const theme = useTheme();
  const mode = theme.palette.mode;
  return useMemo(() => ({ mode, paint: (value, role) => diagnosticColor(value, role, mode) }), [mode]);
}

export function createDiagnosticTheme(parent, mode) {
  const dark = mode === 'dark';
  if (!dark && parent.palette.mode === 'light') return parent;
  const palette = createTheme({ palette: {
    mode,
    primary: { main: dark ? '#70a9e8' : '#23345c', contrastText: dark ? '#101827' : '#fff' },
    ...(dark ? {
      background: { default: '#101827', paper: '#202d40' },
      text: { primary: '#e2e8f0', secondary: '#aab8ca' },
      divider: '#334155',
      success: { main: '#52c9a0' }, error: { main: '#ef7d83' }, warning: { main: '#e9bc68' }, info: { main: '#70a9e8' }
    } : {})
  } }).palette;
  return createTheme(parent, {
    palette,
    ...(dark ? { components: {
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiDialog: { styleOverrides: { paper: { backgroundColor: '#182334', color: '#e2e8f0', colorScheme: 'dark' } } },
      MuiTableCell: { styleOverrides: { root: { borderColor: '#334155' } } },
      MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: '#293e58', color: '#e2e8f0' }, arrow: { color: '#293e58' } } }
    } } : {})
  });
}

export function useDiagnosticChartOptions(options, cartesian) {
  const { mode } = useDiagnosticColors();
  if (mode !== 'dark') return options;
  const original = options || {};
  const plugins = original.plugins || {};
  const legend = plugins.legend ?? {};
  const tooltip = plugins.tooltip ?? {};
  const scales = cartesian ? Object.fromEntries(Object.entries(original.scales || { x: {}, y: {} }).map(([key, axis]) => [key, {
    ...axis,
    ticks: { color: '#aab8ca', ...axis.ticks },
    grid: { color: '#334155', ...axis.grid },
    border: { color: '#41536b', ...axis.border },
    title: { color: '#bac8d9', ...axis.title }
  }])) : original.scales;
  return {
    ...original,
    color: '#aab8ca',
    ...(cartesian ? { scales } : {}),
    plugins: {
      ...plugins,
      legend: legend === false ? false : { ...legend, labels: { color: '#bac8d9', ...legend.labels } },
      tooltip: tooltip === false ? false : { backgroundColor: '#293e58', titleColor: '#e2e8f0', bodyColor: '#e2e8f0', ...tooltip },
      datalabels: plugins.datalabels === false ? false : { color: '#101827', ...plugins.datalabels }
    }
  };
}
