const db = require('../config/db');

const placeOrder = (req, res) => {
  const user_id = req.user.id;

  const cartQuery = `
    SELECT cart.quantity, products.id as product_id, 
           products.price, products.stock, products.name
    FROM cart 
    JOIN products ON cart.product_id = products.id
    WHERE cart.user_id = ?`;

  db.query(cartQuery, [user_id], (err, cartItems) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    if (cartItems.length === 0)
      return res.status(400).json({ message: 'Cart is empty.' });

    for (let item of cartItems) {
      if (item.quantity > item.stock)
        return res.status(400).json({ message: `Insufficient stock for ${item.name}.` });
    }

    const total_price = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const orderQuery = 'INSERT INTO orders (user_id, total_price) VALUES (?, ?)';
    db.query(orderQuery, [user_id, total_price], (err, orderResult) => {
      if (err) return res.status(500).json({ message: 'Server error.' });

      const order_id = orderResult.insertId;
      const orderItems = cartItems.map(item => [order_id, item.product_id, item.quantity, item.price]);

      const itemsQuery = 'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ?';
      db.query(itemsQuery, [orderItems], (err) => {
        if (err) return res.status(500).json({ message: 'Server error.' });

        const updateStockPromises = cartItems.map(item => {
          return new Promise((resolve, reject) => {
            const stockQuery = 'UPDATE products SET stock = stock - ? WHERE id = ?';
            db.query(stockQuery, [item.quantity, item.product_id], (err) => {
              if (err) reject(err);
              else resolve();
            });
          });
        });

        Promise.all(updateStockPromises).then(() => {
          db.query('DELETE FROM cart WHERE user_id = ?', [user_id], (err) => {
            if (err) return res.status(500).json({ message: 'Server error.' });
            res.status(201).json({ message: 'Order placed successfully!', order_id });
          });
        }).catch(() => res.status(500).json({ message: 'Stock update failed.' }));
      });
    });
  });
};

const getMyOrders = (req, res) => {
  const query = `
    SELECT orders.id, orders.total_price, orders.status, orders.created_at,
           JSON_ARRAYAGG(
             JSON_OBJECT(
               'product_id', order_items.product_id,
               'name', products.name,
               'quantity', order_items.quantity,
               'price', order_items.price,
               'image_url', products.image_url
             )
           ) as items
    FROM orders
    JOIN order_items ON orders.id = order_items.order_id
    JOIN products ON order_items.product_id = products.id
    WHERE orders.user_id = ?
    GROUP BY orders.id
    ORDER BY orders.created_at DESC`;

  db.query(query, [req.user.id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.json(results);
  });
};

const getAllOrders = (req, res) => {
  const query = `
    SELECT orders.id, orders.total_price, orders.status, orders.created_at,
           users.name as customer_name, users.email
    FROM orders
    JOIN users ON orders.user_id = users.id
    ORDER BY orders.created_at DESC`;

  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.json(results);
  });
};

const updateOrderStatus = (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'shipped', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status))
    return res.status(400).json({ message: 'Invalid status.' });

  const query = 'UPDATE orders SET status = ? WHERE id = ?';
  db.query(query, [status, req.params.id], (err) => {
    if (err) return res.status(500).json({ message: 'Server error.' });
    res.json({ message: 'Order status updated!' });
  });
};

module.exports = { placeOrder, getMyOrders, getAllOrders, updateOrderStatus };