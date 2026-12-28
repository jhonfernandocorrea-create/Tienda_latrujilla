CREATE DATABASE IF NOT EXISTS la_trujilla;
USE la_trujilla;

CREATE TABLE IF NOT EXISTS productos (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(60) NOT NULL,
  price INT NOT NULL,
  image VARCHAR(255),
  short_desc TEXT,
  badge VARCHAR(80),
  available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pedidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  delivery_type ENUM('domicilio', 'recoger', 'presencial') NOT NULL DEFAULT 'domicilio',
  neighborhood VARCHAR(120),
  address VARCHAR(255),
  notes TEXT,
  payment_method VARCHAR(30),
  cash_with VARCHAR(30),
  total INT NOT NULL,
  status ENUM('nuevo', 'preparando', 'en_camino', 'entregado', 'cancelado') DEFAULT 'nuevo',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pedido_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pedido_id INT NOT NULL,
  producto_id VARCHAR(100) NOT NULL,
  quantity INT NOT NULL,
  unit_price INT NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
);
