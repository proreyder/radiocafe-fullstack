import unittest
from app import analyze

class LogisticsTests(unittest.TestCase):
    def test_replenishment_accounts_for_demand_and_stock(self):
        result = analyze({'productos': [{'idProducto': 1, 'nombre': 'Café', 'stock': 2, 'unidadesUltimos7Dias': 10}, {'idProducto': 2, 'nombre': 'Pan', 'stock': 8, 'unidadesUltimos7Dias': 1}]})
        self.assertEqual(result[0]['cantidadSugerida'], 8)
        self.assertEqual(len(result), 1)

    def test_rejects_negative_stock(self):
        with self.assertRaises(ValueError):
            analyze({'productos': [{'idProducto': 1, 'nombre': 'Café', 'stock': -1, 'unidadesUltimos7Dias': 1}]})

if __name__ == '__main__':
    unittest.main()
