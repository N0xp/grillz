/*
 * Input Validation & Sanitization Middleware
 */

function stripHtml(str) {
    if (typeof str !== 'string') return str;
    return str.replace(/<[^>]*>/g, '').trim();
}

function sanitizeImageUrl(value) {
    if (!value) return null;
    if (typeof value !== 'string') return null;
    const url = value.trim();
    if (!url) return null;
    if (url.length > 255) return null;
    try {
        const parsed = new URL(url);
        return ['http:', 'https:'].includes(parsed.protocol) ? url : null;
    } catch (_) {
        return null;
    }
}

// Validate menu item input (admin only)
function validateMenuItem(req, res, next) {
    const { name, description, price, category_id } = req.body;
    if (!name || !description || !price || !category_id) {
        return res.status(400).json({ error: 'Name, description, price, and category are required.' });
    }
    const cleanName = stripHtml(name);
    const cleanDescription = stripHtml(description);
    const numPrice = parseFloat(price);
    if (isNaN(numPrice) || numPrice <= 0) {
        return res.status(400).json({ error: 'Price must be a positive number.' });
    }
    const numCategory = parseInt(category_id);
    if (isNaN(numCategory) || numCategory <= 0) {
        return res.status(400).json({ error: 'Invalid category.' });
    }
    if (cleanName.length < 3 || cleanName.length > 150) {
        return res.status(400).json({ error: 'Name must be between 3 and 150 characters.' });
    }
    if (cleanDescription.length < 10) {
        return res.status(400).json({ error: 'Description must be at least 10 characters.' });
    }
    req.body.name = cleanName;
    req.body.description = cleanDescription;
    req.body.price = numPrice;
    req.body.category_id = numCategory;
    req.body.image_url = sanitizeImageUrl(req.body.image_url);
    next();
}

// Validate cart add input
function validateCartAdd(req, res, next) {
    const { menu_item_id, quantity } = req.body;
    if (!menu_item_id) {
        return res.status(400).json({ error: 'Menu item ID is required.' });
    }
    const numItemId = parseInt(menu_item_id);
    if (isNaN(numItemId) || numItemId <= 0) {
        return res.status(400).json({ error: 'Invalid menu item ID.' });
    }
    const numQty = parseInt(quantity) || 1;
    if (numQty < 1 || numQty > 20) {
        return res.status(400).json({ error: 'Quantity must be between 1 and 20.' });
    }
    req.body.menu_item_id = numItemId;
    req.body.quantity = numQty;
    next();
}

// Validate cart update
function validateCartUpdate(req, res, next) {
    const { quantity } = req.body;
    const numQty = parseInt(quantity);
    if (isNaN(numQty) || numQty < 1 || numQty > 20) {
        return res.status(400).json({ error: 'Quantity must be between 1 and 20.' });
    }
    req.body.quantity = numQty;
    next();
}

module.exports = { validateMenuItem, validateCartAdd, validateCartUpdate, stripHtml };
