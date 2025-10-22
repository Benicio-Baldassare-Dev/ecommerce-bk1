// Top-level (importaciones y declaraciones únicas)
import { Router } from "express";
import CartManager from "../managers/cartManager.js";
import Product from "../models/product.model.js";

const router = Router();
const cartManager = new CartManager("./src/cart.json");

// Ruta principal - Lista de productos (con paginación y filtros)
router.get("/", async (req, res) => {
    try {
        const { category, price, minPrice, maxPrice, limit, page } = req.query;

        // Construir query de Mongoose según filtros
        const query = {};

        if (category) {
            query.category = category;
        }

        if (price !== undefined && price !== "") {
            const n = Number(price);
            if (Number.isNaN(n)) {
                return res.status(400).render("error", { error: "El parámetro 'price' debe ser numérico" });
            }
            query.price = n;
        } else {
            const range = {};
            if (minPrice !== undefined && minPrice !== "") {
                const n = Number(minPrice);
                if (Number.isNaN(n)) {
                    return res.status(400).render("error", { error: "El parámetro 'minPrice' debe ser numérico" });
                }
                range.$gte = n;
            }
            if (maxPrice !== undefined && maxPrice !== "") {
                const n = Number(maxPrice);
                if (Number.isNaN(n)) {
                    return res.status(400).render("error", { error: "El parámetro 'maxPrice' debe ser numérico" });
                }
                range.$lte = n;
            }
            if (Object.keys(range).length > 0) {
                query.price = range;
            }
        }

        // Paginación
        const limitNum = Number(limit) > 0 ? Number(limit) : 10;
        const pageNum = Number(page) > 0 ? Number(page) : 1;

        const result = await Product.paginate(query, { limit: limitNum, page: pageNum, lean: true });

        // Construir URLs de paginación preservando filtros y limit
        const baseParams = new URLSearchParams();
        if (category) baseParams.append("category", category);
        if (price !== undefined && price !== "") baseParams.append("price", String(price));
        if (minPrice !== undefined && minPrice !== "") baseParams.append("minPrice", String(minPrice));
        if (maxPrice !== undefined && maxPrice !== "") baseParams.append("maxPrice", String(maxPrice));
        baseParams.append("limit", String(limitNum));
        const baseStr = baseParams.toString();

        const prevUrl = result.hasPrevPage ? `/?${baseStr}&page=${result.prevPage}` : null;
        const nextUrl = result.hasNextPage ? `/?${baseStr}&page=${result.nextPage}` : null;

        res.render("home", {
            products: result.docs,
            page: result.page,
            totalPages: result.totalPages,
            hasPrevPage: result.hasPrevPage,
            hasNextPage: result.hasNextPage,
            prevPage: result.prevPage,
            nextPage: result.nextPage,
            limit: result.limit,
            // valores actuales de filtros para mantenerlos en el formulario
            category: category || "",
            price: price || "",
            minPrice: minPrice || "",
            maxPrice: maxPrice || "",
            // links de navegación
            prevUrl,
            nextUrl
        });
    } catch (error) {
        res.status(500).render("error", { error: error.message });
    }
});

// Ruta de productos en tiempo real
router.get("/realtimeproducts", async (req, res) => {
    try {
        res.render("realTimeProducts");
    } catch (error) {
        res.status(500).render("error", { error: error.message });
    }
});

// Ruta de carrito
router.get("/cart/:cid", async (req, res) => {
    try {
        const cartId = req.params.cid;
        const cart = await cartManager.getCartById(cartId);
        res.render("cart", { carts: [cart] });
    } catch (error) {
        res.status(404).render("error", { error: error.message });
    }
});

export default router;