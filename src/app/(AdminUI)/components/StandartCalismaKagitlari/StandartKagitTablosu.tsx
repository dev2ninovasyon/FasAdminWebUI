import type { ReactNode } from "react";
import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from "@mui/material";

interface Column {
  label: string;
  width?: number;
  align?: "left" | "center" | "right";
}

export default function StandartKagitTablosu({
  label, columns, children,
}: {
  label: string;
  columns: Column[];
  children: ReactNode;
}) {
  const minWidth = columns.reduce((width, column) => width + (column.width ?? 180), 0);

  return (
    <TableContainer component={Paper} variant="outlined" tabIndex={0} role="region" aria-label={label}>
      <Table
        size="small"
        aria-label={label}
        sx={{
          minWidth,
          tableLayout: "fixed",
          "& th, & td": { verticalAlign: "top", overflowWrap: "anywhere" },
          "& thead th": { bgcolor: "action.hover", color: "text.primary", fontWeight: 600 },
        }}
      >
        <TableHead>
          <TableRow>
            {columns.map((column, index) => (
              <TableCell key={index} scope="col" align={column.align} sx={{ width: column.width }}>
                {column.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>{children}</TableBody>
      </Table>
    </TableContainer>
  );
}
