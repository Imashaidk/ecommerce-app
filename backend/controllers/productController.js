const db = require('../config/db');

const getAllProducts = (req, res) => {
  const { category, search } = req.query;
  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }
  if (search) {
    query += ' AND (name LIKE ? OR description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  query += ' ORDER BY created_at DESC';
  db.query(query, params, (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.json(results);
  });
};

const getProductById = (req, res) => {
  const query = 'SELECT * FROM products WHERE id = ?';
  db.query(query, [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    if (results.length === 0)
      return res.status(404).json({ message: 'Product not found.' });
    res.json(results[0]);
  });
};

const createProduct = (req, res) => {
  const { name, description, price, stock, category, image_url } = req.body;
  if (!name || !price)
    return res.status(400).json({ message: 'Name and price required.' });

  const query = 'INSERT INTO products (name, description, price, stock, category, image_url) VALUES (?, ?, ?, ?, ?, ?)';
  db.query(query, [name, description, price, stock, category, image_url], (err, result) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.status(201).json({ message: 'Product created!', id: result.insertId });
  });
};

const updateProduct = (req, res) => {
  const { name, description, price, stock, category, image_url } = req.body;
  const query = 'UPDATE products SET name=?, description=?, price=?, stock=?, category=?, image_url=? WHERE id=?';
  db.query(query, [name, description, price, stock, category, image_url, req.params.id], (err) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.json({ message: 'Product updated!' });
  });
};

const deleteProduct = (req, res) => {
  const query = 'DELETE FROM products WHERE id = ?';
  db.query(query, [req.params.id], (err) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.json({ message: 'Product deleted!' });
  });
};

module.exports = { getAllProducts, getProductById, createProduct, updateProduct, deleteProduct };