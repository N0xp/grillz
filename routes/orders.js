/*
 * Order Routes
 */
const express = require('express');
const router = express.Router();
const db = require('../db/connection');
const { requireAdmin } = require('../middleware/auth');

function parsePositiveInt(value) {
    const num = Number.parseInt(value, 10);
    return Number.isInteger(num) && num > 0 ? num : null;
}

// POST /api/orders — place order from cart
router.post('/', async (req, res) => {
    const address = String(req.body.address || '').trim();
    const phone = String(req.body.phone || '').trim();
    if (!address || !phone) {
        return res.status(400).json({ error: 'Address and phone are required.' });
    }
    if (address.length < 5) {
        return res.status(400).json({ error: 'Please provide a valid address.' });
    }
    if (!/^[0-9]{10,}$/.test(phone)) {
        return res.status(400).json({ error: 'Please provide a valid phone number.' });
    }

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [cartItems] = await connection.query(
            `SELECT ci.*, m.price, m.name, m.is_available FROM cart_items ci
             JOIN menu_items m ON ci.menu_item_id = m.id
             WHERE ci.user_id = ?`,
            [req.session.user.id]
        );

        if (cartItems.length === 0) {
            await connection.rollback();
            return res.status(400).json({ error: 'Cart is empty.' });
        }

        const unavailable = cartItems.filter(item => !item.is_available);
        if (unavailable.length > 0) {
            await connection.rollback();
            return res.status(400).json({
                error: `Some items are currently unavailable: ${unavailable.map(i => i.name).join(', ')}`
            });
        }

        const totalPrice = cartItems.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);

        const [orderResult] = await connection.query(
            'INSERT INTO orders (customer_id, total_price, address, phone) VALUES (?, ?, ?, ?)',
            [req.session.user.id, totalPrice, address, phone]
        );
        const orderId = orderResult.insertId;

        for (const item of cartItems) {
            await connection.query(
                'INSERT INTO order_items (order_id, menu_item_id, item_name, quantity, price) VALUES (?, ?, ?, ?, ?)',
                [orderId, item.menu_item_id, item.name, item.quantity, item.price]
            );
        }

        await connection.query('DELETE FROM cart_items WHERE user_id = ?', [req.session.user.id]);

        await connection.commit();
        res.status(201).json({ message: 'Order placed successfully!', orderId });
    } catch (err) {
        if (connection) {
            try { await connection.rollback(); } catch (_) { /* ignore */ }
        }
        console.error('Order error:', err);
        res.status(500).json({ error: 'Failed to place order.' });
    } finally {
        if (connection) connection.release();
    }
});

// GET /api/orders — get user's orders (admin sees all)
router.get('/', async (req, res) => {
    try {
        let orderSql, orderParams;
        if (req.session.user.is_admin) {
            orderSql = `SELECT o.*, u.name AS customer_name FROM orders o LEFT JOIN users u ON o.customer_id = u.id ORDER BY o.created_at DESC`;
            orderParams = [];
        } else {
            orderSql = `SELECT o.*, u.name AS customer_name FROM orders o LEFT JOIN users u ON o.customer_id = u.id WHERE o.customer_id = ? ORDER BY o.created_at DESC`;
            orderParams = [req.session.user.id];
        }

        const [orders] = await db.query(orderSql, orderParams);
        if (orders.length === 0) return res.json([]);

        const orderIds = orders.map(o => o.id);
        const [allItems] = await db.query(
            `SELECT oi.*, COALESCE(m.image_url, NULL) AS image_url FROM order_items oi
             LEFT JOIN menu_items m ON oi.menu_item_id = m.id
             WHERE oi.order_id IN (${orderIds.map(() => '?').join(',')})`,
            orderIds
        );

        const itemsByOrder = {};
        allItems.forEach(item => {
            if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
            itemsByOrder[item.order_id].push(item);
        });

        orders.forEach(order => {
            order.items = itemsByOrder[order.id] || [];
        });

        res.json(orders);
    } catch (err) {
        console.error('Order history error:', err);
        res.status(500).json({ error: 'Failed to fetch orders.' });
    }
});

// PATCH /api/orders/:id/status — update order status (admin only)
router.patch('/:id/status', requireAdmin, async (req, res) => {
    try {
        const orderId = parsePositiveInt(req.params.id);
        if (!orderId) {
            return res.status(400).json({ error: 'Invalid order ID.' });
        }
        const validStatuses = ['pending', 'preparing', 'ready', 'delivered', 'cancelled'];
        const status = req.body.status;
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status value.' });
        }
        const [existing] = await db.query('SELECT id FROM orders WHERE id = ?', [orderId]);
        if (existing.length === 0) return res.status(404).json({ error: 'Order not found.' });
        await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
        res.json({ message: `Order status updated to "${status}".` });
    } catch (err) {
        console.error('Order status update error:', err);
        res.status(500).json({ error: 'Failed to update order status.' });
    }
});

// DELETE /api/orders/:id — admin delete
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const orderId = parsePositiveInt(req.params.id);
        if (!orderId) {
            return res.status(400).json({ error: 'Invalid order ID.' });
        }
        const [existing] = await db.query('SELECT id FROM orders WHERE id = ?', [orderId]);
        if (existing.length === 0) return res.status(404).json({ error: 'Order not found.' });
        await db.query('DELETE FROM orders WHERE id = ?', [orderId]);
        res.json({ message: 'Order deleted successfully.' });
    } catch (err) {
        console.error('Order delete error:', err);
        res.status(500).json({ error: 'Failed to delete order.' });
    }
});

module.exports = router;
