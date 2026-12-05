import { Ban, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { IconButton } from "@/components/ui/IconButton";
import type { MetodoPagoDTO } from "@/lib/api/business-metodos-pago";
import { TIPO_METODO_LABEL } from "./metodo-pago-utils";

interface MetodosPagoTableProps {
  metodos: MetodoPagoDTO[];
  onEdit?: (metodo: MetodoPagoDTO) => void;
  /** Activa o desactiva el método. */
  onToggleActivo?: (metodo: MetodoPagoDTO) => void;
  /** Solo para métodos que ningún aficionado usa. */
  onDelete?: (metodo: MetodoPagoDTO) => void;
}

/** HU-GC-10: catálogo de métodos de pago para el administrador. */
export function MetodosPagoTable({ metodos, onEdit, onToggleActivo, onDelete }: MetodosPagoTableProps) {
  const columns: Column<MetodoPagoDTO>[] = [
    { key: "nombre", header: "Nombre", cell: (item) => <span className="font-medium">{item.nombre}</span> },
    { key: "tipo", header: "Tipo", cell: (item) => TIPO_METODO_LABEL[item.tipo] },
    {
      key: "uso",
      header: "En uso",
      cell: (item) =>
        item.total_registros === 0
          ? "Sin aficionados"
          : `${item.total_registros} ${item.total_registros === 1 ? "registro" : "registros"}`,
    },
    {
      key: "estado",
      header: "Estado",
      cell: (item) => (
        <Badge tone={item.activo ? "success" : "neutral"}>{item.activo ? "Activo" : "Inactivo"}</Badge>
      ),
    },
  ];

  if (onEdit || onToggleActivo || onDelete) {
    columns.push({
      key: "acciones",
      header: <span className="sr-only">Acciones</span>,
      className: "text-right",
      cell: (item) => (
        <div className="flex justify-end gap-0.5">
          {onEdit && (
            <IconButton label={`Editar ${item.nombre}`} tone="blue" onClick={() => onEdit(item)}>
              <Pencil />
            </IconButton>
          )}
          {onToggleActivo && (
            <IconButton
              label={item.activo ? `Desactivar ${item.nombre}` : `Activar ${item.nombre}`}
              tone={item.activo ? "red" : "blue"}
              onClick={() => onToggleActivo(item)}
            >
              {item.activo ? <Ban /> : <CheckCircle2 />}
            </IconButton>
          )}
          {onDelete && item.total_registros === 0 && (
            <IconButton label={`Eliminar ${item.nombre}`} tone="red" onClick={() => onDelete(item)}>
              <Trash2 />
            </IconButton>
          )}
        </div>
      ),
    });
  }

  return (
    <DataTable
      columns={columns}
      data={metodos}
      rowKey={(item) => item.id}
      emptyTitle="No hay métodos de pago"
      emptyDescription="Crea los métodos que los aficionados podrán registrar."
    />
  );
}
