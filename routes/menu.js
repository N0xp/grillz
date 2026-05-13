/*
 * Menu Routes — CRUD for menu items
 * Admin-only create/update/delete. Public read.
 */
const express = require('express');
const router = express.Router();
const db = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { validateMenuItem } = require('../middleware/sanitize');

function parsePositiveInt(value) {
    const num = Number.parseInt(value, 10);
    return Number.isInteger(num) && num > 0 ? num : null;
}

async function categoryExists(categoryId) {
    const [rows] = await db.query('SELECT id FROM categories WHERE id = ?', [categoryId]);
    return rows.length > 0;
}

// GET /api/menu — list all available items (with optional filters)
router.get('/', async (req, res) => {
    try {
        const { category, search, sort } = req.query;
        let sql = `SELECT m.*, c.name AS category_name
                   FROM menu_items m
                   JOIN categories c ON m.category_id = c.id`;
        const params = [];
        const where = [];

        // Admin can see all items including unavailable
        const showAll = req.query.all === 'true' && req.session?.user?.is_admin;
        if (!showAll) {
            where.push('m.is_available = TRUE');
        }

        if (category && category !== 'all') {
            const categoryId = parsePositiveInt(category);
            if (!categoryId) {
                return res.status(400).json({ error: 'Invalid category.' });
            }
            where.push('m.category_id = ?');
            params.push(categoryId);
        }
        if (search) {
            const cleanSearch = String(search).trim();
            if (cleanSearch) {
                where.push('(m.name LIKE ? OR m.description LIKE ?)');
                params.push(`%${cleanSearch}%`, `%${cleanSearch}%`);
            }
        }
        if (where.length > 0) {
            sql += ` WHERE ${where.join(' AND ')}`;
        }
        if (sort === 'price_asc') {
            sql += ' ORDER BY m.price ASC';
        } else if (sort === 'price_desc') {
            sql += ' ORDER BY m.price DESC';
        } else {
            sql += ' ORDER BY m.created_at DESC';
        }

        const [rows] = await db.query(sql, params);
        res.json(rows);
    } catch (err) {
        console.error('Menu list error:', err);
        res.status(500).json({ error: 'Failed to fetch menu.' });
    }
});

// GET /api/menu/:id — single menu item
router.get('/:id', async (req, res) => {
    try {
        const itemId = parsePositiveInt(req.params.id);
        if (!itemId) {
            return res.status(400).json({ error: 'Invalid item ID.' });
        }
        const [rows] = await db.query(
            `SELECT m.*, c.name AS category_name
             FROM menu_items m
             JOIN categories c ON m.category_id = c.id
             WHERE m.id = ?`,
            [itemId]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Menu item not found.' });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error('Menu item detail error:', err);
        res.status(500).json({ error: 'Failed to fetch menu item.' });
    }
});

// POST /api/menu — create new item (admin only)
router.post('/', requireAuth, requireAdmin, validateMenuItem, async (req, res) => {
    try {
        const { name, description, price, category_id, image_url } = req.body;
        if (!(await categoryExists(category_id))) {
            return res.status(400).json({ error: 'Invalid category.' });
        }
        const [result] = await db.query(
            'INSERT INTO menu_items (category_id, name, description, price, image_url) VALUES (?, ?, ?, ?, ?)',
            [category_id, name, description, price, image_url || null]
        );
        res.status(201).json({ message: 'Menu item added successfully.', itemId: result.insertId });
    } catch (err) {
        console.error('Menu create error:', err);
        res.status(500).json({ error: 'Failed to create menu item.' });
    }
});

// PUT /api/menu/:id — update item (admin only)
router.put('/:id', requireAuth, requireAdmin, validateMenuItem, async (req, res) => {
    try {
        const itemId = parsePositiveInt(req.params.id);
        if (!itemId) {
            return res.status(400).json({ error: 'Invalid item ID.' });
        }
        const [existing] = await db.query('SELECT id FROM menu_items WHERE id = ?', [itemId]);
        if (existing.length === 0) return res.status(404).json({ error: 'Menu item not found.' });

        const { name, description, price, category_id, image_url } = req.body;
        if (!(await categoryExists(category_id))) {
            return res.status(400).json({ error: 'Invalid category.' });
        }
        await db.query(
            'UPDATE menu_items SET name=?, description=?, price=?, category_id=?, image_url=? WHERE id=?',
            [name, description, price, category_id, image_url || null, itemId]
        );
        res.json({ message: 'Menu item updated successfully.' });
    } catch (err) {
        console.error('Menu update error:', err);
        res.status(500).json({ error: 'Failed to update menu item.' });
    }
});

// PATCH /api/menu/:id/availability — toggle availability (admin only)
router.patch('/:id/availability', requireAuth, requireAdmin, async (req, res) => {
    try {
        const itemId = parsePositiveInt(req.params.id);
        if (!itemId) {
            return res.status(400).json({ error: 'Invalid item ID.' });
        }
        const isAvailable = req.body.is_available === true || req.body.is_available === 1;
        await db.query('UPDATE menu_items SET is_available = ? WHERE id = ?', [isAvailable, itemId]);
        res.json({ message: `Item marked as ${isAvailable ? 'available' : 'unavailable'}.` });
    } catch (err) {
        console.error('Availability toggle error:', err);
        res.status(500).json({ error: 'Failed to update availability.' });
    }
});

// DELETE /api/menu/:id — delete item (admin only)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
        const itemId = parsePositiveInt(req.params.id);
        if (!itemId) {
            return res.status(400).json({ error: 'Invalid item ID.' });
        }
        const [existing] = await db.query('SELECT id FROM menu_items WHERE id = ?', [itemId]);
        if (existing.length === 0) return res.status(404).json({ error: 'Menu item not found.' });
        await db.query('DELETE FROM menu_items WHERE id = ?', [itemId]);
        res.json({ message: 'Menu item deleted successfully.' });
    } catch (err) {
        console.error('Menu delete error:', err);
        res.status(500).json({ error: 'Failed to delete menu item.' });
    }
});

module.exports = router;
