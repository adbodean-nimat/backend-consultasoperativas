"""Offline compatibility checks against the reviewed chatbot Decimal exporter."""
import copy
from decimal import Decimal
import json
import unittest
from catalog_policy_worker import project


def discount(**changes):
    return {'Tipo': 'porcentaje', 'Porcentaje': 5, 'MontoFijo': None, 'TopeMonetario': None,
            'DesdeUtc': None, 'HastaUtc': None, 'RequiereCupon': False, 'Requisitos': [],
            'TipoLimiteUsos': 'sin_limite', 'MaxUnidadesConDescuento': None,
            'MaxUsos': None, 'EstadoTemporalAlExportar': 'dentro_del_periodo', **changes}


def row(price='32524.86', factor='2.2500', discounts=None, outlet=True, **changes):
    return {'ProductId': 1, 'ProductName': 'Fixture', 'Sku': '00123', 'Published': True,
            'VisibleIndividually': True, 'Deleted': False, 'SubjectToAcl': False,
            'LimitedToStores': False, 'ExportadoUtc': '2026-11-26T13:07:19.946Z',
            'AvailableStartDateTimeUtc': None, 'AvailableEndDateTimeUtc': None,
            'CallForPrice': False, 'Price': Decimal(price), 'DisableBuyButton': False,
            'ManageInventoryMethodId': 1, 'UseMultipleWarehouses': False, 'StockQuantity': 3,
            'BackorderModeId': 0, 'OrderMinimumQuantity': 1, 'AllowedQuantities': None,
            'Categorias': json.dumps([{'Name': 'OUTLET' if outlet else 'Pisos'}]),
            'Atributos': json.dumps([] if factor is None else [{'ProductId': 1, 'Atributo': 'UC-M2', 'TextPrompt': factor}]),
            'DescuentosDirectos': json.dumps([discount()] if discounts is None else discounts),
            'PreciosPorCantidad': None, 'Especificaciones': None, 'Fabricantes': None,
            'FullDescription': '', 'ShortDescription': '', 'url': 'https://www.nimat.com.ar/fixture',
            'imageUrl': None, **changes}


class CatalogPolicyTests(unittest.TestCase):
    def test_reviewed_26_nov_examples_are_data_not_runtime_constants(self):
        for price, percent, factor, final, m2 in [
            ('32524.86', 5, '2.2500', '30898.62', '13732.72'),
            ('33346.82', 11.07, '1.5800', '29655.33', '18769.20'),
            ('25308.91', 9.05, '1.8400', '23018.45', '12510.03'),
        ]:
            result = project(row(price, factor, [discount(Porcentaje=percent)]))
            self.assertEqual(result['precio_final_outlet'], Decimal(final))
            self.assertEqual(result['precio_por_m2'], Decimal(m2))
        regular = project(row('47931.06', '1.8000', [], outlet=False))
        self.assertIsNone(regular['precio_final_outlet'])
        self.assertEqual(regular['precio_por_m2'], Decimal('26628.37'))

    def test_percentage_and_fixed_amount_caps(self):
        for d in [discount(Porcentaje=50, TopeMonetario=10),
                  discount(Tipo='monto_fijo', MontoFijo=30, Porcentaje=None, TopeMonetario=10)]:
            self.assertEqual(project(row('100', '2.00', [d]))['precio_final_outlet'], Decimal('90.00'))

    def test_conditioned_discounts_never_invent_public_prices(self):
        for d in [discount(RequiereCupon=True), discount(DesdeUtc='2026-01-01T00:00:00Z'),
                  discount(Requisitos=[{'Regla': 'requires_customer_role'}]), discount(TipoLimiteUsos='por_cliente'),
                  discount(MaxUsos=1), discount(MaxUnidadesConDescuento=0),
                  discount(EstadoTemporalAlExportar='fuera_del_periodo')]:
            result = project(row(discounts=[d]))
            self.assertIsNone(result['precio_final_outlet'])
            self.assertIsNone(result['precio_por_m2'])
        self.assertIsNone(project(row(discounts=[discount(), discount()]))['precio_final_outlet'])

    def test_call_for_price_and_tiered_or_multi_unit_price(self):
        for changes in [{'CallForPrice': True}, {'PreciosPorCantidad': '[{"Quantity": 2}]'}, {'OrderMinimumQuantity': 2}]:
            result = project(row(**changes))
            self.assertIsNone(result['precio_final_outlet'])
            self.assertIsNone(result['precio_por_m2'])

    def test_missing_invalid_ambiguous_or_duplicate_m2_is_null(self):
        for factor in [None, '', '0', '-1', 'NaN', 'Infinity', '2 m2', '1,234', '1.234', '1.200,50']:
            result = project(row(factor=factor))
            self.assertIsNone(result['m2_por_caja'])
            self.assertIsNone(result['precio_por_m2'])
        r = row(); r['Atributos'] = json.dumps(json.loads(r['Atributos']) * 2)
        self.assertIsNone(project(r)['m2_por_caja'])
        self.assertEqual(project(row(factor='2,25'))['m2_por_caja'], Decimal('2.25'))

    def test_attributes_must_belong_to_same_product(self):
        r = row(); r['Atributos'] = json.dumps([{'ProductId': 999, 'Atributo': 'UC-M2', 'TextPrompt': '2.25'}])
        with self.assertRaisesRegex(ValueError, 'ATTRIBUTE_CONFLICT'):
            project(r)

    def test_unpublished_deleted_restricted_and_unavailable_products_are_excluded(self):
        for changes in [{'Published': False}, {'Deleted': True}, {'SubjectToAcl': True},
                        {'LimitedToStores': True}, {'VisibleIndividually': False},
                        {'AvailableStartDateTimeUtc': '2027-01-01T00:00:00Z'}]:
            self.assertIsNone(project(row(**changes)))


if __name__ == '__main__':
    unittest.main()
