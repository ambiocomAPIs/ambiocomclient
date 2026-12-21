import ExcelJS from "exceljs";

const PARAMETROS = [
  2, 3, 4, 5, 8, 11, 14, 15, 16, 17, 18, 19,
];

const RED_FILL = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFFCE1E1" },
};

function toNumber(value) {
  const texto = String(value ?? "")
    .trim()
    .replace(",", ".");

  if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(texto)) {
    return null;
  }

  const numero = Number(texto);

  return Number.isFinite(numero) ? numero : null;
}

function normalizeRule(rule) {
  return String(rule ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(",", ".")
    .trim()
    .toLowerCase();
}

function evaluateValue(value, rule) {
  const number = toNumber(value);
  const normalized = normalizeRule(rule);

  if (number === null || !normalized) {
    return null;
  }

  const limite = normalized.match(
    /^(max|min|<=|>=|<|>)\s*(-?\d+(?:\.\d+)?)$/
  );

  if (limite) {
    const operator = limite[1];
    const limit = Number(limite[2]);

    if (operator === "max" || operator === "<=") {
      return number <= limit;
    }

    if (operator === "min" || operator === ">=") {
      return number >= limit;
    }

    if (operator === "<") return number < limit;
    if (operator === ">") return number > limit;
  }

  const range = normalized.match(
    /^(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)$/
  );

  if (range) {
    return (
      number >= Number(range[1]) &&
      number <= Number(range[2])
    );
  }

  return null;
}

function parseRecordDate(fecha) {
  const [day, month, year] = String(fecha).split("-");

  return new Date(`${year}-${month}-${day}T00:00:00Z`);
}

function paintRed(cell) {
  cell.fill = RED_FILL;
  cell.font = {
    name: "Calibri",
    color: { argb: "FFB91C1C" },
    bold: true,
  };
}

export async function exportAnalisisAguaRangoExcel({
  registros,
  fechaInicio,
  fechaFin,
  analysisColumns,
  getSampleCode,
  getPermittedRuleBySampleCode,
}) {
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "Ambiocom S.A.S.";

  const sheet = workbook.addWorksheet("Análisis histórico");

  const headers = [
    "FECHA",
    ...analysisColumns.map((column, index) =>
      index === 1
        ? "TIPO DE MUESTRA"
        : column.replace(/\n/g, " ")
    ),
  ];

  const columnCount = headers.length;

  // Encabezado corporativo
  sheet.mergeCells(1, 1, 1, columnCount);

  const title = sheet.getCell("A1");

  title.value = "AMBIOCOM S.A.S. | ANÁLISIS HISTÓRICO DE AGUA";

  title.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF245B40" },
  };

  title.font = {
    name: "Calibri",
    size: 16,
    bold: true,
    color: { argb: "FFFFFFFF" },
  };

  title.alignment = {
    vertical: "middle",
    horizontal: "left",
  };

  sheet.getRow(1).height = 32;

  sheet.mergeCells(2, 1, 2, columnCount);

  sheet.getCell("A2").value =
    `Periodo: ${fechaInicio} a ${fechaFin}`;

  sheet.getRow(2).height = 23;

  sheet.mergeCells(3, 1, 3, columnCount);

  sheet.getCell("A3").value =
    "Rojo: fuera de especificación. PARCIAL: mediciones aplicables pendientes de evaluación.";

  // Encabezados de la tabla
  const headerRow = sheet.getRow(4);

  headerRow.values = headers;
  headerRow.height = 35;

  headerRow.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE4EBE7" },
    };

    cell.font = {
      name: "Calibri",
      bold: true,
      color: { argb: "FF245B40" },
    };

    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
  });

  // Consolidar todos los días en una sola tabla
  const filas = registros
    .flatMap((registro) =>
      (Array.isArray(registro.data) ? registro.data : [])
        .filter(
          (row) =>
            String(row.col_0 ?? "").trim() ||
            String(row.col_1 ?? "").trim() ||
            PARAMETROS.some((index) =>
              String(row[`col_${index}`] ?? "").trim()
            )
        )
        .map((row) => ({
          fecha: parseRecordDate(registro.fechaRegistro),
          row,
        }))
    )
    .sort((a, b) => {
      const muestraA = String(a.row.col_1 ?? "");
      const muestraB = String(b.row.col_1 ?? "");

      return (
        muestraA.localeCompare(muestraB, "es", {
          numeric: true,
        }) || a.fecha - b.fecha
      );
    });

  if (!filas.length) {
    throw new Error(
      "El periodo seleccionado no contiene muestras para exportar."
    );
  }

  filas.forEach(({ fecha, row }, index) => {
    const sampleCode = getSampleCode(row.col_1);

    const evaluaciones = PARAMETROS
      .map((column) => {
        const rule = getPermittedRuleBySampleCode(
          sampleCode,
          column
        );

        return { column, rule };
      })
      .filter(({ rule }) => {
        const normalized = normalizeRule(rule);

        return (
          normalized &&
          normalized !== "n.a" &&
          normalized !== "na"
        );
      })
      .map(({ column, rule }) => ({
        column,
        result: evaluateValue(
          row[`col_${column}`],
          rule
        ),
      }));

    const incumplimientos = evaluaciones
      .filter((item) => item.result === false)
      .map((item) => item.column);

    const evaluados = evaluaciones.filter(
      (item) => item.result !== null
    );

    let cumple;

    if (incumplimientos.length) {
      cumple = "NO";
    } else if (!evaluaciones.length) {
      cumple = "SIN CRITERIO";
    } else if (!evaluados.length) {
      cumple = "SIN EVALUAR";
    } else if (evaluados.length < evaluaciones.length) {
      cumple = "PARCIAL";
    } else {
      cumple = "SI";
    }

    const observaciones = incumplimientos
      .map((column) =>
        analysisColumns[column].replace(/\n/g, " ")
      )
      .join(", ");

    const values = [
      fecha,
      ...analysisColumns.map((_, column) => {
        if (column === 20) return cumple;
        if (column === 22) return observaciones;

        const value = row[`col_${column}`] ?? "";

        if (column >= 2 && column <= 19) {
          return toNumber(value) ?? value;
        }

        return value;
      }),
    ];

    const excelRow = sheet.addRow(values);

    excelRow.height = 23;

    excelRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = {
        name: "Calibri",
        size: 11,
      };

      cell.alignment = {
        vertical: "middle",
        horizontal: "center",
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb: index % 2 === 0
            ? "FFFFFFFF"
            : "FFF4F7F5",
        },
      };
    });

    excelRow.getCell(1).numFmt = "dd/mm/yyyy";

    excelRow.getCell(3).alignment = {
      horizontal: "left",
      vertical: "middle",
    };

    // Rojo solamente en parámetros que incumplen
    incumplimientos.forEach((column) => {
      paintRed(excelRow.getCell(column + 2));
    });

    // Columna de cumplimiento general
    const complianceCell = excelRow.getCell(22);

    if (cumple === "NO") {
      paintRed(complianceCell);
    } else if (cumple === "SI") {
      complianceCell.font = {
        bold: true,
        color: { argb: "FF166534" },
      };

      complianceCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFDCFCE7" },
      };
    }
  });

  // Configuración visual de las columnas
  sheet.columns.forEach((column) => {
    column.width = 16;
  });

  sheet.getColumn(1).width = 15;
  sheet.getColumn(2).width = 18;
  sheet.getColumn(3).width = 42;
  sheet.getColumn(22).width = 18;
  sheet.getColumn(23).width = 25;
  sheet.getColumn(24).width = 45;

  // Filtros sobre toda la tabla
  sheet.autoFilter = {
    from: { row: 4, column: 1 },
    to: {
      row: sheet.rowCount,
      column: columnCount,
    },
  };

  // Inmovilizar encabezados, fecha y tipo de muestra
  sheet.views = [
    {
      state: "frozen",
      xSplit: 3,
      ySplit: 4,
    },
  ];

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download =
    `Analisis_Agua_${fechaInicio}_${fechaFin}.xlsx`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}