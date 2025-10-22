// Top-level (no pertenece a método/clase)
import express from "express"
import { Server } from "socket.io";
import { engine } from "express-handlebars";
import { fileURLToPath } from "url";
import handlebars from "express-handlebars";
import { dirname, join } from "path";
import __dirname from "../dirname.js";
import dotenv from 'dotenv';
import connectMongoDB from "./config/db.js";
import path from "path";

import ProductManager from "./managers/productManager.js";
import CartManager from "./managers/cartManager.js";

// Importar rutas
import viewsRouter from "./routes/views.routes.js";
import productsRouter from "./routes/products.routes.js";
import cartsRouter from "./routes/carts.routes.js";

const app = express();

// configuracion variables de entorno
dotenv.config();
const PORT = process.env.PORT;
connectMongoDB();

// Configuración de Handlebars
app.engine("handlebars", handlebars.engine({
    defaultLayout: "main",
    layoutsDir: path.join(__dirname, "src", "views", "layouts"),
}));
app.set("view engine", "handlebars");
// Aseguramos que apunte a src/views
app.set("views", path.join(__dirname, "src", "views"));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(join(__dirname, "public")));

const productManager = new ProductManager("./src/data.json");
const cartManager = new CartManager("./src/cart.json");


// Configuración de rutas
app.use("/", viewsRouter);
app.use("/api/products", productsRouter);
app.use("/api/carts", cartsRouter);


// Configuración del servidor HTTP y WebSocket
const httpServer = app.listen(PORT, () => {
    console.log("El servidor inició correctamente en el puerto 8080")
});

// Configuración de Socket.io
const io = new Server(httpServer);

// Configuración de Socket.io
io.on("connection", async (socket) => {
    console.log("Nuevo cliente conectado");
    
    // Enviar lista de productos al cliente cuando se conecta
    const products = await productManager.getProducts();
    socket.emit("updateProducts", products);
    
    // Escuchar evento para solicitar productos
    socket.on("requestProducts", async () => {
        try {
            const products = await productManager.getProducts();
            socket.emit("updateProducts", products);
        } catch (error) {
            console.error("Error al obtener productos:", error.message);
        }
    });
    
    // Escuchar evento para agregar un producto
    socket.on("addProduct", async (product) => {
        try {
            console.log("Producto recibido para agregar:", product);
            await productManager.addProduct(product);
            const updatedProducts = await productManager.getProducts();
            // Emitir a todos los clientes
            io.emit("updateProducts", updatedProducts);
        } catch (error) {
            console.error("Error al agregar producto:", error.message);
        }
    });
    
    // Escuchar evento para eliminar un producto
    socket.on("deleteProduct", async (productId) => {
        try {
            await productManager.deleteProductById(productId);
            const updatedProducts = await productManager.getProducts();
            // Emitir a todos los clientes
            io.emit("updateProducts", updatedProducts);
        } catch (error) {
            console.error("Error al eliminar producto:", error.message);
        }
    });
    
    // Escuchar evento para actualizar un producto
    socket.on("updateProduct", async (productData) => {
        try {
            await productManager.setProductById(productData.id, productData.updates);
            const updatedProducts = await productManager.getProducts();
            io.emit("updateProducts", updatedProducts);
        } catch (error) {
            console.error("Error al actualizar producto:", error);
        }
    });
});