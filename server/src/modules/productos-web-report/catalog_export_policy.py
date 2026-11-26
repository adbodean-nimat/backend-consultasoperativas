"""Exportación manual del reporte. SQL requiere pyodbc y un controlador ODBC de SQL Server.
Para reproducir la exportación desde un Excel del mismo reporte se requiere openpyxl.
"""
import argparse
import json
import os
import tempfile
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path


def filas_sql():
    import pyodbc

    consulta = Path(__file__).with_name("productos-web-completo.sql").read_text(encoding="utf-8-sig")
    with pyodbc.connect(os.environ["NIMAT_REPORT_ODBC"]) as conexion:
        cursor = conexion.execute(consulta)
        while cursor.description is None:
            if not cursor.nextset():
                raise ValueError("El reporte no devolvió columnas")
        campos = [col[0] for col in cursor.description]
        for fila in cursor:
            yield dict(zip(campos, fila))


def filas_excel(archivo):
    from openpyxl import load_workbook

    libro = load_workbook(archivo, read_only=True, data_only=True)
    try:
        filas = libro.active.values
        campos = next(filas)
        for fila in filas:
            yield dict(zip(campos, fila))
    finally:
        libro.close()


def lista(fila, campo):
    valores = json.loads(fila[campo] or "[]")
    if not isinstance(valores, list):
        raise ValueError(f"{campo} inválido en producto {fila['ProductId']}")
    return valores


def precio_outlet(base, descuentos):
    # El precio público por una unidad solo es reproducible con una regla directa
    # sin condiciones de carrito, cupón, fechas ni competencia entre promociones.
    if len(descuentos) != 1:
        return None
    d = descuentos[0]
    if (d["DesdeUtc"] or d["HastaUtc"] or d["RequiereCupon"] or d["Requisitos"] != []
        or d["TipoLimiteUsos"] != "sin_limite" or d["MaxUnidadesConDescuento"] == 0):
        return None
    base = Decimal(str(base))
    if d["Tipo"] == "porcentaje" and d["Porcentaje"] is not None:
        rebaja = base * Decimal(str(d["Porcentaje"])) / 100
        if d["TopeMonetario"] is not None:
            rebaja = min(rebaja, Decimal(str(d["TopeMonetario"])))
    elif d["Tipo"] == "monto_fijo" and d["MontoFijo"] is not None:
        rebaja = Decimal(str(d["MontoFijo"]))
    else:
        return None
    if rebaja <= 0:
        return None
    return max(Decimal(0), base - rebaja).quantize(Decimal(".01"), rounding=ROUND_HALF_UP)


def producto(fila):
    fecha = fila["ExportadoUtc"]
    if not (fila["Published"] and fila["VisibleIndividually"]) or any(
        fila[k] for k in ("Deleted", "SubjectToAcl", "LimitedToStores")
    ):
        return None
    if (fila["AvailableStartDateTimeUtc"] and fecha < fila["AvailableStartDateTimeUtc"]
        or fila["AvailableEndDateTimeUtc"] and fecha > fila["AvailableEndDateTimeUtc"]):
        return None
    sku = fila["Sku"]
    if not sku:
        return None
    if not isinstance(sku, str) or not sku.strip():
        raise ValueError(f"SKU inválido en ProductId {fila['ProductId']}")
    categorias = [c["Name"] for c in lista(fila, "Categorias")]
    outlet = any("outlet" in c.casefold() for c in categorias)
    precio = fila["Price"] if not outlet and not fila["CallForPrice"] and fila["Price"] > 0 else None
    descuentos = lista(fila, "DescuentosDirectos")
    final_outlet = None
    if outlet and not fila["CallForPrice"] and fila["Price"] > 0 and not lista(fila, "PreciosPorCantidad"):
        final_outlet = precio_outlet(fila["Price"], descuentos)
        precio = final_outlet
    atributos = lista(fila, "Atributos")
    factores = [a.get("TextPrompt") for a in atributos if a["Atributo"] == "UC-M2"]
    rendimiento = None
    if len(factores) == 1:
        try:
            valor = Decimal(str(factores[0]).replace(",", "."))
            if valor.is_finite() and valor > 0:
                rendimiento = valor
        except InvalidOperation:
            pass
    precio_m2 = None
    if rendimiento and precio is not None:
        precio_m2 = (Decimal(str(precio)) / rendimiento).quantize(Decimal(".01"), rounding=ROUND_HALF_UP)
    stock = None
    if fila["DisableBuyButton"]:
        stock = False
    elif fila["ManageInventoryMethodId"] == 1 and not fila["UseMultipleWarehouses"]:
        if fila["StockQuantity"] > 0 or fila["BackorderModeId"] == 0:
            stock = fila["StockQuantity"] > 0
    especificaciones = [e for e in lista(fila, "Especificaciones") if e["ShowOnProductPage"]]
    return {
        "productId": fila["ProductId"], "sku": sku.strip(), "nombre": fila["ProductName"],
        "publicado": True, "categoria": " | ".join(categorias), "outlet": outlet,
        "marca": " | ".join(f["Name"] for f in lista(fila, "Fabricantes")),
        "descripcion": fila["FullDescription"], "descripcion_corta": fila["ShortDescription"],
        "especificaciones": " | ".join(f"{e['Atributo']}: {e['CustomValue'] or e['Opcion']}" for e in especificaciones),
        "url": fila["url"], "imageUrl": fila["imageUrl"], "precio": precio, "stock": stock,
        "m2_por_caja": rendimiento, "precio_por_m2": precio_m2,
        "precio_final_outlet": final_outlet, "descuentos_directos": descuentos,
        "exportado_utc": fecha.replace(tzinfo=timezone.utc).isoformat(),
    }


def numero(valor):
    if isinstance(valor, Decimal):
        return float(valor)
    raise TypeError(type(valor).__name__)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    origen = parser.add_mutually_exclusive_group(required=True)
    origen.add_argument("--excel", type=Path)
    origen.add_argument("--sql", action="store_true", help="Usar la conexión de la variable NIMAT_REPORT_ODBC")
    parser.add_argument("--salida", required=True, type=Path)
    args = parser.parse_args()
    registros = []
    skus = set()
    for fila in filas_excel(args.excel) if args.excel else filas_sql():
        registro = producto(fila)
        if registro is None:
            continue
        if registro["sku"] in skus:
            raise ValueError(f"SKU repetido: {registro['sku']}")
        skus.add(registro["sku"])
        registros.append(registro)
    if not registros:
        raise ValueError("La exportación quedó vacía")
    args.salida.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=args.salida.parent, delete=False) as temporal:
        ruta = Path(temporal.name)
    try:
        ruta.write_text(json.dumps(registros, ensure_ascii=False, default=numero, allow_nan=False), encoding="utf-8")
        ruta.replace(args.salida)
    finally:
        ruta.unlink(missing_ok=True)
    print(f"{len(registros)} productos exportados a {args.salida}")


if __name__ == "__main__":
    main()
