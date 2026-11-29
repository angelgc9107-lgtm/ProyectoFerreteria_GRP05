import { Catalogo } from "../models/Catalogo.js";

/**
 * Servicio que proporciona los productos en oferta.
 */
export class ServicioOfertas {

    /**
     * Obtiene las ofertas vigentes a partir de los productos del catálogo.
     * @param {Catalogo} catalogo Catálogo de productos.
     * @returns {Array<object>} Productos en oferta.
     * @throws {TypeError} Si el catálogo no es válido.
     */
    static obtenerOfertas(catalogo) {
        if (!(catalogo instanceof Catalogo)) {
            throw new TypeError("El catálogo no es válido.");
        }

        return catalogo.obtenerProductos()
            .filter(producto =>
                producto.precioAnterior !== null &&
                producto.precioAnterior > producto.precio
            )
            .map(producto => ({
                codigo: producto.codigo,
                nombre: producto.nombre,
                descripcion: producto.descripcion,
                precioActual: producto.precio,
                precioAnterior: producto.precioAnterior,
                imagen: producto.imagen
            }));
    }
}