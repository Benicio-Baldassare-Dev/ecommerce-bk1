import { Router } from "express";
import Cart from "../models/cart.model.js";

const router = Router();

router.post("/", async(req, res) => {
    try {
        const cart = new Cart();
        await cart.save();

        res.status(201).json({ status: "success", payload: cart });
    } catch (error) {
        res.status(500).json({ status: "error", message: error.message });
    }
});

router.post("/:cid/product/:pid", async(req, res) => {
    try {
        const { cid, pid } = req.params;
        const { quantity } = req.body;

        const updateCart = await Cart.findByIdAndUpdate(cid, { $push:{ products:{ product: pid, quantity }}}, { new: true, runValidators: true });
        res.status(200).json({ status: "success", payload: updateCart });
    } catch (error) {
        res.status(500).json({ status: "error", message: error.message });
    }
});

export default router