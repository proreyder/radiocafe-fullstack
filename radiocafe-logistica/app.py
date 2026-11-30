"""Servicio local de recomendaciones de abastecimiento para RadioCafé."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os

def analyze(data):
    products = data.get('productos', [])
    if not isinstance(products, list) or len(products) > 5000:
        raise ValueError('Lista de productos inválida')
    result = []
    for product in products:
        stock = int(product['stock'])
        demand = int(product['unidadesUltimos7Dias'])
        if stock < 0 or demand < 0:
            raise ValueError('Cantidades inválidas')
        # Seven-day coverage, with a minimum buffer of five items.
        target = max(5, math.ceil(demand))
        suggested = max(0, target - stock)
        if suggested:
            result.append({'idProducto': product['idProducto'], 'nombre': product['nombre'],
                           'stock': stock, 'demanda7Dias': demand,
                           'cantidadSugerida': suggested})
    return sorted(result, key=lambda p: (-p['cantidadSugerida'], p['nombre']))

class Handler(BaseHTTPRequestHandler):
    def respond(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self.respond(200, {'servicio': 'logistica', 'estado': 'ok'}) if self.path == '/health' else self.respond(404, {'error': 'No encontrado'})

    def do_POST(self):
        if self.path != '/recomendaciones':
            return self.respond(404, {'error': 'No encontrado'})
        try:
            limit = 1024 * 1024
            if self.headers.get('Transfer-Encoding', '').lower() == 'chunked':
                chunks = bytearray()
                while True:
                    size = int(self.rfile.readline(128).split(b';', 1)[0].strip(), 16)
                    if size == 0:
                        self.rfile.readline(2)
                        break
                    if len(chunks) + size > limit:
                        raise ValueError('Tamaño inválido')
                    chunks.extend(self.rfile.read(size))
                    if self.rfile.read(2) != b'\r\n':
                        raise ValueError('Bloque inválido')
                body = bytes(chunks)
            else:
                size = int(self.headers.get('Content-Length', '0'))
                if size <= 0 or size > limit:
                    raise ValueError('Tamaño inválido')
                body = self.rfile.read(size)
            self.respond(200, {'recomendaciones': analyze(json.loads(body))})
        except (KeyError, TypeError, ValueError, json.JSONDecodeError) as exc:
            self.log_error('Solicitud de análisis inválida: %s', exc)
            self.respond(400, {'error': 'Solicitud inválida'})

if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', int(os.environ.get('LOGISTICS_PORT', '8091'))), Handler)
    print('Servicio de logística disponible en http://127.0.0.1:8091', flush=True)
    server.serve_forever()
