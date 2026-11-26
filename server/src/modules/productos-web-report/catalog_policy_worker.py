"""Decimal policy adapter, no network or filesystem writes.

catalog_export_policy.py is an unchanged copy of the chatbot exporter:
SHA256 b02b8ac4daef9c5f8e4f6eb077a1091847d67fb0958560bf3603355510c24959.
Only the safety checks documented below extend its producto/precio_outlet logic.
"""
from datetime import datetime
from decimal import Decimal, InvalidOperation
import json
import re
import sys
from catalog_export_policy import producto, numero


def project(row):
    row = dict(row)
    for field in ('ExportadoUtc', 'AvailableStartDateTimeUtc', 'AvailableEndDateTimeUtc'):
        if row.get(field):
            row[field] = datetime.fromisoformat(row[field].replace('Z', '+00:00'))
    # Never borrow UC-M2 from another ProductId. Ambiguous formatting is absent,
    # rather than guessed (the source normally provides '1.8400').
    attributes = json.loads(row.get('Atributos') or '[]')
    for a in attributes:
        if a.get('ProductId') != row['ProductId']:
            raise ValueError('REPORT_CATALOG_ATTRIBUTE_CONFLICT')
        if a.get('Atributo') == 'UC-M2':
            text = str(a.get('TextPrompt') or '').strip()
            if not re.fullmatch(r'\d+(?:[.,]\d+)?', text) or re.fullmatch(r'\d{1,3}[.,]\d{3}', text):
                a['TextPrompt'] = None
    row['Atributos'] = json.dumps(attributes)
    discounts = json.loads(row.get('DescuentosDirectos') or '[]')
    # The original exporter caps percentage reductions. Apply the same monetary
    # cap to fixed reductions, without changing or dropping the original JSON.
    for d in discounts:
        if d.get('Tipo') == 'monto_fijo' and d.get('MontoFijo') is not None and d.get('TopeMonetario') is not None:
            d['MontoFijo'] = str(min(Decimal(str(d['MontoFijo'])), Decimal(str(d['TopeMonetario']))))
    row['DescuentosDirectos'] = json.dumps(discounts)
    result = producto(row)
    if result is None:
        return None
    # Unknown limits/temporal states and multi-unit-only offers must not be
    # advertised as a public one-box price. The full discount list is retained
    # independently by the backend document builder.
    unresolved = any(d.get('MaxUsos') is not None or d.get('EstadoTemporalAlExportar') != 'dentro_del_periodo'
                     for d in discounts)
    unresolved = unresolved or row.get('OrderMinimumQuantity', 1) != 1 or bool(row.get('AllowedQuantities'))
    if result['outlet'] and unresolved:
        result['precio_final_outlet'] = None
        result['precio_por_m2'] = None
    return {k: result[k] for k in ('productId', 'm2_por_caja', 'precio_por_m2', 'precio_final_outlet', 'stock')}


def main():
    try:
        data = sys.stdin.buffer.read(40 * 1024 * 1024 + 1)
        if len(data) > 40 * 1024 * 1024:
            raise ValueError('REPORT_CATALOG_SOURCE_LIMIT')
        rows = json.loads(data)['rows']
        if not isinstance(rows, list) or len(rows) > 250000:
            raise ValueError('REPORT_CATALOG_SOURCE_LIMIT')
        result = [value for row in rows if (value := project(row)) is not None]
        print(json.dumps({'ok': True, 'result': result}, default=numero, allow_nan=False))
        return 0
    except Exception as error:
        code = str(error) if re.fullmatch(r'REPORT_CATALOG_[A-Z_]+', str(error)) else 'REPORT_CATALOG_POLICY_FAILED'
        print(json.dumps({'ok': False, 'code': code}))
        return 1


if __name__ == '__main__':
    sys.exit(main())
