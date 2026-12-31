package com.quickmart.model;

public class OrderItem {
    private String productId;
    private String name;
    private String imageUrl;
    private String category;
    private String unit;
    private double price;
    private int quantity;
    private double lineTotal;

    public OrderItem() {}

    public OrderItem(String productId, String name, String imageUrl, String category,
                     String unit, double price, int quantity) {
        this.productId = productId;
        this.name = name;
        this.imageUrl = imageUrl;
        this.category = category;
        this.unit = unit;
        this.price = price;
        this.quantity = quantity;
        this.lineTotal = Math.round(price * quantity * 100.0) / 100.0;
    }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public double getLineTotal() { return lineTotal; }
    public void setLineTotal(double lineTotal) { this.lineTotal = lineTotal; }
}
