# ShopSmart -- Online Shopping Database Management System

## 1. Project Overview

ShopSmart is an online shopping database management system developed
using MySQL. It helps manage customer details, product information,
orders, and inventory.

The project demonstrates basic SQL operations and database management
concepts.

## 2. Objectives

-   Create a structured database for online shopping.
-   Store and manage customer information.
-   Add new products to the database.
-   Update product prices and inventory.
-   Delete outdated customer records.
-   Provide read-only access to junior analysts.
-   Manage orders using database transactions.

## 3. Technologies Used

-   **Database:** MySQL
-   **Database Tool:** MySQL Workbench
-   **Language:** SQL

## 4. Database Structure

Database Name: `ShopSmart`

  Table Name     Description
  -------------- ------------------------------------
  Customers      Stores customer information
  Products       Stores product details and stock
  Orders         Stores customer orders
  OrderDetails   Stores products included in orders

## 5. SQL Operations

### Create Database

``` sql
CREATE DATABASE ShopSmart;
USE ShopSmart;
```

### Create Tables

``` sql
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

### Insert Sample Data

``` sql
INSERT INTO Customers VALUES
(101, 'Rahul', 'rahul@gmail.com'),
(102, 'Amit', 'amit@gmail.com'),
(105, 'Neha', 'neha@gmail.com');

INSERT INTO Products VALUES
(1, 'Laptop', 55000, 10),
(2, 'Mouse', 500, 50),
(3, 'Keyboard', 1000, 20);
```

### Add a New Product

``` sql
INSERT INTO Products
VALUES (4, 'Monitor', 12000, 15);
```

### Update Product Price and Stock

``` sql
UPDATE Products
SET price = 50000, quantity = 30
WHERE product_id = 1;
```

### Delete an Outdated Customer

``` sql
DELETE FROM Customers
WHERE customer_id = 105;
```

### Give Read-Only Access to Junior Analysts

``` sql
CREATE USER 'junior'@'localhost'
IDENTIFIED BY 'junior123';

GRANT SELECT ON ShopSmart.*
TO 'junior'@'localhost';
```

This permission allows junior analysts to view database records but not
insert, update, or delete data.

## 6. Transaction Management

Transactions ensure that order creation and inventory updates are
handled together.

-   `START TRANSACTION` begins a transaction.
-   `COMMIT` saves all changes.
-   `ROLLBACK` cancels changes if an operation fails.

Example:

``` sql
START TRANSACTION;

INSERT INTO Orders
VALUES (201, 101, CURDATE());

UPDATE Products
SET quantity = quantity - 2
WHERE product_id = 1 AND quantity >= 2;

INSERT INTO OrderDetails
(order_id, product_id, quantity)
VALUES (201, 1, 2);

COMMIT;
```

**Important:** This is a basic transaction example. For production use,
check that the inventory update affected a row before inserting order
details and committing. Otherwise, execute `ROLLBACK`.

## 7. How to Run the Project

1.  Install MySQL Server and MySQL Workbench.
2.  Open MySQL Workbench.
3.  Connect to your MySQL server.
4.  Open a new SQL Query tab.
5.  Copy and paste the SQL queries.
6.  Execute the queries using the lightning bolt button.
7.  Run `SHOW TABLES;` to verify the tables.
8.  Use `SELECT * FROM Customers;` and `SELECT * FROM Products;` to view
    the records.

## 8. Verify Database

``` sql
USE ShopSmart;

SHOW TABLES;

SELECT * FROM Customers;

SELECT * FROM Products;

SELECT * FROM Orders;

SELECT * FROM OrderDetails;
```

## 9. Learning Outcomes

Through this project, I learned:

-   Database creation and table management.
-   Primary keys and foreign keys.
-   SQL CRUD operations.
-   User permissions using GRANT.
-   Transaction management using COMMIT and ROLLBACK.
-   Executing SQL queries in MySQL Workbench.

## 10. Conclusion

The ShopSmart project demonstrates how MySQL can be used to manage an
online shopping database. It provides a structured way to manage
customers, products, orders, inventory, and user permissions while
introducing important database transaction concepts.
