# ShopSmart — Online Shopping Database Management System

A beginner-friendly **MySQL database project** for managing customers, products, orders, and inventory in an online shopping system.

## Project Overview

ShopSmart demonstrates how a relational database can support common e-commerce operations. It includes table creation, sample data, CRUD queries, foreign-key relationships, read-only user permissions, and transaction management.

## Features

- Store customer and product information.
- Create orders and connect them to customers.
- Record the products included in each order.
- Add products and update prices or stock quantities.
- Demonstrate deleting an outdated customer record.
- Create a database user with read-only access.
- Use transactions to group order and inventory operations.

## Technology Stack

| Tool | Purpose |
| --- | --- |
| MySQL | Relational database |
| MySQL Workbench | SQL editor and database client |
| SQL | Schema definition and data operations |

## Database Schema

Database name: `ShopSmart`

| Table | Purpose |
| --- | --- |
| `Customers` | Customer names and email addresses |
| `Products` | Product names, prices, and available quantities |
| `Orders` | Orders placed by customers |
| `OrderDetails` | Products and quantities belonging to each order |

Relationships:
- One customer can place many orders.
- Each order belongs to one customer.
- An order can contain multiple products through `OrderDetails`.
- Each order-detail row references one product.

## Getting Started

### Prerequisites

- MySQL Server 8.0 or a compatible MySQL version.
- MySQL Workbench (or another MySQL client).

### Run the project

1. Start MySQL Server and open MySQL Workbench.
2. Connect to your MySQL instance.
3. Open a new SQL query tab.
4. Run the SQL sections below in order.
5. Check the created tables with `SHOW TABLES;`.

## SQL Implementation

### 1. Create the database

```sql
CREATE DATABASE ShopSmart;
USE ShopSmart;
```

### 2. Create tables

```sql
CREATE TABLE Customers (
    customer_id INT PRIMARY KEY,
    customer_name VARCHAR(100),
    email VARCHAR(100)
);

CREATE TABLE Products (
    product_id INT PRIMARY KEY,
    product_name VARCHAR(100),
    price DECIMAL(10,2),
    quantity INT
);

CREATE TABLE Orders (
    order_id INT PRIMARY KEY,
    customer_id INT,
    order_date DATE,
    FOREIGN KEY (customer_id) REFERENCES Customers(customer_id)
);

CREATE TABLE OrderDetails (
    detail_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT,
    product_id INT,
    quantity INT,
    FOREIGN KEY (order_id) REFERENCES Orders(order_id),
    FOREIGN KEY (product_id) REFERENCES Products(product_id)
);
```

### 3. Insert sample customers and products

```sql
INSERT INTO Customers (customer_id, customer_name, email) VALUES
(101, 'Rahul', 'rahul@gmail.com'),
(102, 'Amit', 'amit@gmail.com'),
(105, 'Neha', 'neha@gmail.com');

INSERT INTO Products (product_id, product_name, price, quantity) VALUES
(1, 'Laptop', 55000.00, 10),
(2, 'Mouse', 500.00, 50),
(3, 'Keyboard', 1000.00, 20);
```

### 4. Add a product

```sql
INSERT INTO Products (product_id, product_name, price, quantity)
VALUES (4, 'Monitor', 12000.00, 15);
```

### 5. Update product price and stock

```sql
UPDATE Products
SET price = 50000.00, quantity = 30
WHERE product_id = 1;
```

### 6. Delete an outdated customer

```sql
DELETE FROM Customers
WHERE customer_id = 105;
```

> **Note:** The sample customer can only be deleted if no order references that customer. The foreign key prevents deleting a customer who still has related orders unless those orders are handled first.

### 7. Give junior analysts read-only access

Run this section with an account that has permission to create users and grant privileges. Replace the example password with a secure password.

```sql
CREATE USER 'junior'@'localhost'
IDENTIFIED BY 'replace_with_a_strong_password';

GRANT SELECT ON ShopSmart.*
TO 'junior'@'localhost';
```

The `SELECT` grant allows the user to read data in the database, but does not grant insert, update, or delete privileges.

### 8. Transaction example: create an order and reduce stock

```sql
START TRANSACTION;

INSERT INTO Orders (order_id, customer_id, order_date)
VALUES (201, 101, CURDATE());

UPDATE Products
SET quantity = quantity - 2
WHERE product_id = 1 AND quantity >= 2;

INSERT INTO OrderDetails (order_id, product_id, quantity)
VALUES (201, 1, 2);

COMMIT;
```

**Important:** This is an introductory transaction example. In an application, check that the inventory update affected exactly one row before inserting the order details and committing. If stock is insufficient or any step fails, use `ROLLBACK` instead of `COMMIT`. Also ensure the order ID is unused before running the example again.

## Verify the Database

```sql
USE ShopSmart;

SHOW TABLES;

SELECT * FROM Customers;
SELECT * FROM Products;
SELECT * FROM Orders;
SELECT * FROM OrderDetails;
```

## Learning Outcomes

By completing this project, you can practise:

- Creating databases and relational tables.
- Defining primary keys and foreign keys.
- Performing SQL `INSERT`, `UPDATE`, `DELETE`, and `SELECT` operations.
- Managing database permissions with `CREATE USER` and `GRANT`.
- Understanding transaction commands such as `START TRANSACTION`, `COMMIT`, and `ROLLBACK`.
- Running and verifying SQL statements in MySQL Workbench.

## Future Improvements

- Add `NOT NULL`, `CHECK`, and other data-integrity constraints.
- Add indexes for frequently queried columns.
- Validate available stock and order quantities in a stored procedure or application.
- Add timestamps and more realistic order-status fields.
- Add test data and repeatable setup scripts.

## Author

**Garv Korat**

---

This project is intended for learning and practising SQL and relational database fundamentals.
