import { Router } from "express";
import Product from "../models/product.model.js";

const router = Router();

// Obtener todos los productos (con filtros y paginación)
router.get("/", async (req, res) => {
    try {
        const { category, price, minPrice, maxPrice, limit, page } = req.query;

        const query = {};

        // Filtro por categoría exacta
        if (category) {
            query.category = category;
        }

        // Filtro por precio exacto o por rango
        if (price !== undefined) {
            const n = Number(price);
            if (Number.isNaN(n)) {
                return res.status(400).json({ status: "error", message: "El parámetro 'price' debe ser numérico" });
            }
            query.price = n;
        } else {
            const priceRange = {};
            if (minPrice !== undefined) {
                const n = Number(minPrice);
                if (Number.isNaN(n)) {
                    return res.status(400).json({ status: "error", message: "El parámetro 'minPrice' debe ser numérico" });
                }
                priceRange.$gte = n;
            }
            if (maxPrice !== undefined) {
                const n = Number(maxPrice);
                if (Number.isNaN(n)) {
                    return res.status(400).json({ status: "error", message: "El parámetro 'maxPrice' debe ser numérico" });
                }
                priceRange.$lte = n;
            }
            if (Object.keys(priceRange).length > 0) {
                query.price = priceRange;
            }
        }

        // Paginación: limit y page
        const limitNum = limit !== undefined ? Number(limit) : 10;
        const pageNum = page !== undefined ? Number(page) : 1;

        if (Number.isNaN(limitNum) || limitNum <= 0) {
            return res.status(400).json({ status: "error", message: "El parámetro 'limit' debe ser un número mayor a 0" });
        }
        if (Number.isNaN(pageNum) || pageNum <= 0) {
            return res.status(400).json({ status: "error", message: "El parámetro 'page' debe ser un número mayor a 0" });
        }

        const options = {
            limit: limitNum,
            page: pageNum
        };

        const result = await Product.paginate(query, options);

        res.status(200).json({
            status: "success",
            payload: result.docs,
            totalDocs: result.totalDocs,
            totalPages: result.totalPages,
            page: result.page,
            limit: result.limit,
            hasPrevPage: result.hasPrevPage,
            hasNextPage: result.hasNextPage,
            prevPage: result.prevPage,
            nextPage: result.nextPage
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Eliminar un producto
router.delete("/:pid", async(req, res) => {
    try {
        const pid = req.params.pid;
        const deletedProduct = await Product.findByIdAndDelete( pid );
        if(!deletedProduct) return res.status(404).json({ status: "error", message: "Producto no encontrado" });

        res.json({message: "Producto Eliminado", payload: deletedProduct});
    } catch (error) {
        res.status(404).json({ error: error.message });
    }
});

// Agregar un producto
router.post("/", async(req, res) => {
    try {
        const {title, description, thumbnail, category, code, price, stock} = req.body;
        const product = new Product({ title, description, thumbnail, category, code, price, stock });

        await product.save();

        res.status(201).json({ status: "success", payload: product });
    } catch (error) {
       res.status(500).json({ status: "error", message: "Error al agregar un producto" })
    }
});

// Actualizar un producto
router.put("/:pid", async(req, res) => {
    try {
        const pid = req.params.pid;
        const updates = req.body;

        const updateProduct = await Product.findByIdAndUpdate( pid, updates, {new: true, runValidators: true});
        if(!updateProduct) return res.status(404).json({ status: "error", message: "Producto no encontrado" });

        res.status(201).json({ message: "Se actualizó el producto", payload: updateProduct})
    } catch (error) {
        res.status(404).json({ error: error.message });
    }
});

export default router;