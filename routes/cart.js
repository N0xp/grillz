/*
 * Cart Routes
 */
const express = require('express');
const router = express.Router();
const db = require('../db/connection');
const { validateCartAdd, validateCartUpdate } = require('../middleware/sanitize');

// GET /api/cart — get current user's cart
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT ci.id, ci.quantity, m.id AS menu_item_id, m.name, m.price, m.image_url,
                    m.is_available, c.name AS category_name
             FROM cart_items ci
             JOIN menu_items m ON ci.menu_item_id = m.id
             JOIN categories c ON m.category_id = c.id
             WHERE ci.user_id = ?`,
            [req.session.user.id]
        );
        res.json(rows);
    } catch (err) {
        console.error('Cart fetch error:', err);
        res.status(500).json({ error: 'Failed to fetch cart.' });
    }
});

// POST /api/cart — add item to cart
router.post('/', validateCartAdd, async (req, res) => {
    try {
        const { menu_item_id, quantity } = req.body;

        const [item] = await db.query(
            'SELECT id, is_available FROM menu_items WHERE id = ?',
            [menu_item_id]
        );
        if (item.length === 0) {
            return res.status(404).json({ error: 'Menu item not found.' });
        }
        if (!item[0].is_available) {
            return res.status(400).json({ error: 'This item is currently unavailable.' });
        }

        const [existing] = await db.query(
            'SELECT id, quantity FROM cart_items WHERE user_id = ? AND menu_item_id = ?',
            [req.session.user.id, menu_item_id]
        );
        if (existing.length > 0) {
            const newQty = Math.min(existing[0].quantity + quantity, 20);
            await db.query(
                'UPDATE cart_items SET quantity = ? WHERE id = ?',
                [newQty, existing[0].id]
            );
        } else {
            await db.query(
                'INSERT INTO cart_items (user_id, menu_item_id, quantity) VALUES (?, ?, ?)',
                [req.session.user.id, menu_item_id, quantity]
            );
        }
        res.status(201).json({ message: 'Item added to cart.' });
    } catch (err) {
        console.error('Cart add error:', err);
        res.status(500).json({ error: 'Failed to add to cart.' });
    }
});

// PUT /api/cart/:id — update cart item quantity
router.put('/:id', validateCartUpdate, async (req, res) => {
    try {
        const { quantity } = req.body;
        await db.query(
            'UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?',
            [quantity, req.params.id, req.session.user.id]
        );
        res.json({ message: 'Cart updated.' });
    } catch (err) {
        console.error('Cart update error:', err);
        res.status(500).json({ error: 'Failed to update cart.' });
    }
});

// DELETE /api/cart/:id — remove item from cart
router.delete('/:id', async (req, res) => {
    try {
        await db.query(
            'DELETE FROM cart_items WHERE id = ? AND user_id = ?',
            [req.params.id, req.session.user.id]
        );
        res.json({ message: 'Item removed from cart.' });
    } catch (err) {
        console.error('Cart delete error:', err);
        res.status(500).json({ error: 'Failed to remove from cart.' });
    }
});

module.exports = router;
