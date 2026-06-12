const db = require('../config/db');

const getCart = (req, res) => {
  const query = `
    SELECT cart.id, cart.quantity, 
           products.id as product_id, products.name, 
           products.price, products.image_url, products.stock
    FROM cart 
    JOIN products ON cart.product_id = products.id
    WHERE cart.user_id = ?`;

  db.query(query, [req.user.id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.json(results);
  });
};

const addToCart = (req, res) => {
  const { product_id, quantity = 1 } = req.body;
  if (!product_id)
    return res.status(400).json({ message: 'Product ID required.' });

  const checkQuery = 'SELECT * FROM cart WHERE user_id = ? AND product_id = ?';
  db.query(checkQuery, [req.user.id, product_id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error.' });

    if (results.length > 0) {
      const updateQuery = 'UPDATE cart SET quantity = quantity + ? WHERE user_id = ? AND product_id = ?';
      db.query(updateQuery, [quantity, req.user.id, product_id], (err) => {
        if (err) return res.status(500).json({ message: 'Server error.' });
        res.json({ message: 'Cart updated!' });
      });
    } else {
      const insertQuery = 'INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)';
      db.query(insertQuery, [req.user.id, product_id, quantity], (err) => {
        if (err) return res.status(500).json({ message: 'Server error.' });
        res.status(201).json({ message: 'Added to cart!' });
      });
    }
  });
};

const updateCartItem = (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1)
    return res.status(400).json({ message: 'Valid quantity required.' });

  const query = 'UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?';
  db.query(query, [quantity, req.params.id, req.user.id], (err) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.json({ message: 'Cart item updated!' });
  });
};

const removeFromCart = (req, res) => {
  const query = 'DELETE FROM cart WHERE id = ? AND user_id = ?';
  db.query(query, [req.params.id, req.user.id], (err) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.json({ message: 'Item removed from cart!' });
  });
};

const clearCart = (req, res) => {
  const query = 'DELETE FROM cart WHERE user_id = ?';
  db.query(query, [req.user.id], (err) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.json({ message: 'Cart cleared!' });
  });
};

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };