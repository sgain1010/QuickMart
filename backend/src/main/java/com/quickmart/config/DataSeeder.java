package com.quickmart.config;

import com.quickmart.model.*;
import com.quickmart.repository.OrderRepository;
import com.quickmart.repository.ProductRepository;
import com.quickmart.repository.ReviewRepository;
import com.quickmart.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final ReviewRepository reviewRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            UserRepository userRepository,
            ProductRepository productRepository,
            ReviewRepository reviewRepository,
            OrderRepository orderRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.reviewRepository = reviewRepository;
        this.orderRepository = orderRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        User customer = seedUsers();
        if (productRepository.count() == 0) {
            List<Product> seeded = productRepository.saveAll(buildProducts());
            log.info("Seeded {} QuickMart products into MongoDB.", seeded.size());
            seedReviews(seeded, customer);
            seedSampleOrders(seeded, customer);
        } else {
            log.info("QuickMart catalog already contains {} products; skipping seed.", productRepository.count());
        }
    }

    private User seedUsers() {
        User admin = userRepository.findByEmailIgnoreCase("admin@quickmart.com").orElseGet(() -> {
            User u = new User("QuickMart Admin", "admin@quickmart.com", passwordEncoder.encode("Admin@123"), "ADMIN");
            u.setPhone("+91 98765 00001");
            u.setAddress("42 Commerce Park, MG Road");
            u.setCity("Bengaluru");
            u.setState("Karnataka");
            u.setPostalCode("560001");
            return userRepository.save(u);
        });

        User customer = userRepository.findByEmailIgnoreCase("user@quickmart.com").orElseGet(() -> {
            User u = new User("Aarav Sharma", "user@quickmart.com", passwordEncoder.encode("User@123"), "USER");
            u.setPhone("+91 98765 43210");
            u.setAddress("18 Lakeview Residency, Indiranagar");
            u.setCity("Bengaluru");
            u.setState("Karnataka");
            u.setPostalCode("560038");
            return userRepository.save(u);
        });

        log.info("Ensured demo accounts exist: {} and {}", admin.getEmail(), customer.getEmail());
        return customer;
    }

    private void seedReviews(List<Product> products, User customer) {
        if (reviewRepository.count() > 0 || products.isEmpty()) return;

        List<Review> sample = List.of(
                review(products.get(0).getId(), customer.getId(), "Aarav Sharma", 5,
                        "Crystal clear sound!", "Noise cancellation is seriously impressive during daily commutes and battery lasts all week."),
                review(products.get(0).getId(), "guest-1", "Priya Nair", 5,
                        "Worth every rupee", "Comfortable ear cushions even after 4 hours of calls. Fast delivery from QuickMart!"),
                review(products.get(1).getId(), "guest-2", "Rohan Verma", 5,
                        "Accurate fitness tracking", "Heart rate, sleep stages, and GPS lock quickly. AMOLED screen is bright outdoors."),
                review(products.get(4).getId(), customer.getId(), "Aarav Sharma", 5,
                        "Super fresh produce", "Crisp and ripe right out of the box. Much better quality than local shops."),
                review(products.get(8).getId(), "guest-3", "Ananya Mehta", 4,
                        "Very comfortable fit", "Great stitching and breathable fabric. True to size and washes nicely."),
                review(products.get(12).getId(), "guest-4", "Vikram Joshi", 5,
                        "Game changer for morning coffee", "Brews rich espresso-style coffee quickly and cleans up in under a minute.")
        );
        reviewRepository.saveAll(sample);
        log.info("Seeded {} sample reviews.", sample.size());
    }

    private void seedSampleOrders(List<Product> products, User customer) {
        if (orderRepository.count() > 0 || products.size() < 6) return;

        Product p1 = products.get(0);
        Product p2 = products.get(4);
        Product p3 = products.get(12);

        Order delivered = new Order();
        delivered.setOrderNumber("QM-482190");
        delivered.setUserId(customer.getId());
        delivered.setCustomerName(customer.getName());
        delivered.setCustomerEmail(customer.getEmail());
        delivered.setCustomerPhone(customer.getPhone());
        delivered.setItems(List.of(
                new OrderItem(p1.getId(), p1.getName(), p1.getImageUrl(), p1.getCategory(), p1.getUnit(), p1.getPrice(), 1),
                new OrderItem(p2.getId(), p2.getName(), p2.getImageUrl(), p2.getCategory(), p2.getUnit(), p2.getPrice(), 2)
        ));
        double sub1 = p1.getPrice() + p2.getPrice() * 2;
        delivered.setSubtotal(sub1);
        delivered.setDeliveryFee(0);
        delivered.setDiscount(150);
        delivered.setTotal(Math.round((sub1 - 150) * 100.0) / 100.0);
        delivered.setPromoCode("WELCOME15");
        delivered.setStatus("DELIVERED");
        delivered.setShippingAddress("18 Lakeview Residency, Indiranagar, Bengaluru, Karnataka 560038");
        delivered.setPaymentMethod("UPI");
        delivered.setPaymentStatus("PAID");
        delivered.setCreatedAt(Instant.now().minus(5, ChronoUnit.DAYS));
        delivered.setUpdatedAt(Instant.now().minus(3, ChronoUnit.DAYS));

        Order transit = new Order();
        transit.setOrderNumber("QM-519042");
        transit.setUserId(customer.getId());
        transit.setCustomerName(customer.getName());
        transit.setCustomerEmail(customer.getEmail());
        transit.setCustomerPhone(customer.getPhone());
        transit.setItems(List.of(
                new OrderItem(p3.getId(), p3.getName(), p3.getImageUrl(), p3.getCategory(), p3.getUnit(), p3.getPrice(), 1)
        ));
        transit.setSubtotal(p3.getPrice());
        transit.setDeliveryFee(0);
        transit.setDiscount(0);
        transit.setTotal(p3.getPrice());
        transit.setPromoCode("");
        transit.setStatus("OUT_FOR_DELIVERY");
        transit.setShippingAddress("18 Lakeview Residency, Indiranagar, Bengaluru, Karnataka 560038");
        transit.setPaymentMethod("CARD");
        transit.setPaymentStatus("PAID");
        transit.setCreatedAt(Instant.now().minus(1, ChronoUnit.DAYS));
        transit.setUpdatedAt(Instant.now().minus(2, ChronoUnit.HOURS));

        orderRepository.saveAll(List.of(delivered, transit));
        log.info("Seeded 2 sample orders.");
    }

    private Review review(String pid, String uid, String name, int rating, String title, String comment) {
        Review r = new Review();
        r.setProductId(pid);
        r.setUserId(uid);
        r.setUserName(name);
        r.setRating(rating);
        r.setTitle(title);
        r.setComment(comment);
        r.setCreatedAt(Instant.now().minus(2, ChronoUnit.DAYS));
        return r;
    }

    private List<Product> buildProducts() {
        return List.of(
                // Electronics
                product("SonicPro ANC Wireless Headphones", "sonicpro-anc-wireless-headphones",
                        "Over-ear active noise cancelling Bluetooth headphones with 40-hour battery life, spatial audio, and plush memory foam cushions.",
                        "Electronics", "SonicPro", 3999, 5999, 34, "1 unit",
                        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
                        4.8, 184, true, "Bestseller",
                        List.of("audio", "wireless", "headphones", "anc", "bluetooth"),
                        List.of("40 hrs playtime with fast charge", "Hybrid Active Noise Cancellation", "Dual-device Bluetooth 5.3")),

                product("PulseFit Amoled Smart Watch", "pulsefit-amoled-smart-watch",
                        "1.43-inch vivid AMOLED smartwatch featuring built-in GPS, heart rate & SpO2 monitoring, 100+ workout modes, and 10-day battery.",
                        "Electronics", "PulseFit", 2999, 4499, 28, "1 unit",
                        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
                        4.7, 142, true, "Hot Deal",
                        List.of("smartwatch", "fitness", "wearable", "gps"),
                        List.of("1.43\" Always-On AMOLED", "5ATM Water Resistant", "Built-in GPS & Bluetooth calling")),

                product("EchoMini Portable Bluetooth Speaker", "echomini-portable-bluetooth-speaker",
                        "Compact IP67 waterproof speaker delivering punchy 360° stereo sound, deep bass, and 18 hours of outdoor playback.",
                        "Electronics", "SoundCraft", 1499, 2299, 45, "1 unit",
                        "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80",
                        4.6, 96, false, "Trending",
                        List.of("speaker", "bluetooth", "portable", "waterproof"),
                        List.of("IP67 dust & waterproof", "18-hour battery life", "Stereo pairing support")),

                product("VoltX 65W GaN Fast Charger", "voltx-65w-gan-fast-charger",
                        "Ultra-compact 3-port GaN charger (2× USB-C, 1× USB-A) capable of fast-charging laptops, tablets, and phones simultaneously.",
                        "Electronics", "VoltX", 1299, 1999, 60, "1 unit",
                        "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80",
                        4.5, 73, false, "New",
                        List.of("charger", "gan", "usb-c", "laptop"),
                        List.of("65W PD 3.0 fast charging", "Charge 3 devices at once", "Surge & thermal protection")),

                // Groceries
                product("FarmFresh Organic Avocados", "farmfresh-organic-avocados",
                        "Hand-picked creamy Hass avocados ripened naturally for toast, salads, and guacamole. Rich in healthy fats and potassium.",
                        "Groceries", "FarmFresh", 249, 320, 40, "Pack of 3",
                        "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=900&q=80",
                        4.9, 211, true, "Organic",
                        List.of("fresh", "organic", "fruit", "avocado", "healthy"),
                        List.of("100% certified organic", "Zero chemical ripening", "Delivered fresh daily")),

                product("Artisan Cold-Brew Coffee Beans", "artisan-cold-brew-coffee-beans",
                        "Small-batch medium-dark roasted Chikmagalur Arabica beans with smooth dark chocolate and caramel tasting notes.",
                        "Groceries", "RoastHaus", 449, 599, 35, "250 g",
                        "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=900&q=80",
                        4.8, 128, true, "Bestseller",
                        List.of("coffee", "beans", "arabica", "roast"),
                        List.of("Single-origin Arabica", "Roasted within 48 hrs of dispatch", "Ideal for pour-over & cold brew")),

                product("Raw Himalayan Multiflora Honey", "raw-himalayan-multiflora-honey",
                        "Unprocessed, NMR-tested pure golden honey harvested from Himalayan wildflowers with zero added sugar or preservatives.",
                        "Groceries", "PureHive", 399, 520, 50, "500 g jar",
                        "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=900&q=80",
                        4.7, 89, false, "Organic",
                        List.of("honey", "natural", "immunity", "pantry"),
                        List.of("Raw & unfiltered", "NMR purity verified", "Glass jar packaging")),

                product("Roasted Almond & Dark Chocolate Granola", "roasted-almond-dark-chocolate-granola",
                        "Crunchy rolled oats baked with California almonds, 70% dark cocoa chunks, chia seeds, and pure maple syrup.",
                        "Groceries", "MorningCraft", 329, 449, 8, "400 g pack",
                        "https://images.unsplash.com/photo-1517673132405-a56a62b18caf?auto=format&fit=crop&w=900&q=80",
                        4.6, 64, false, "Limited",
                        List.of("breakfast", "granola", "oats", "healthy"),
                        List.of("No refined sugar", "High fiber whole oats", "Ready in 30 seconds")),

                // Fashion
                product("CloudStride Running Sneakers", "cloudstride-running-sneakers",
                        "Lightweight knit-mesh running shoes engineered with responsive foam cushioning and high-traction rubber outsoles.",
                        "Fashion", "CloudStride", 2499, 3999, 22, "1 pair",
                        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
                        4.7, 165, true, "Hot Deal",
                        List.of("shoes", "sneakers", "running", "footwear"),
                        List.of("Breathable fly-knit upper", "Shock-absorbing EVA sole", "30-day easy size exchange")),

                product("Classic Minimalist Leather Backpack", "classic-minimalist-leather-backpack",
                        "Water-resistant vegan leather everyday backpack with padded 16-inch laptop sleeve and hidden anti-theft pocket.",
                        "Fashion", "UrbanCarry", 1899, 2999, 18, "22L capacity",
                        "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
                        4.6, 112, true, "Trending",
                        List.of("backpack", "bag", "laptop", "travel"),
                        List.of("Fits up to 16\" laptop", "Water-resistant outer shell", "Ergonomic padded straps")),

                product("Heritage Cotton Overshirt Jacket", "heritage-cotton-overshirt-jacket",
                        "Tailored 100% organic cotton twill overshirt designed for effortless layering across seasons with horn buttons.",
                        "Fashion", "NorthThread", 1599, 2399, 26, "1 piece",
                        "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
                        4.5, 58, false, "New",
                        List.of("jacket", "cotton", "casual", "menswear"),
                        List.of("100% organic twill cotton", "Relaxed tailored fit", "Pre-washed for softness")),

                product("Polarized Aviator UV400 Sunglasses", "polarized-aviator-uv400-sunglasses",
                        "Lightweight stainless-steel frame sunglasses with scratch-resistant polarized lenses blocking 100% UVA/UVB rays.",
                        "Fashion", "Solis", 899, 1499, 38, "1 pair",
                        "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=900&q=80",
                        4.6, 77, false, "Value Pick",
                        List.of("sunglasses", "eyewear", "uv400", "summer"),
                        List.of("UV400 polarized lenses", "Includes hard travel case", "Adjustable nose pads")),

                // Home & Kitchen
                product("BaristaMate Electric Coffee Maker", "baristamate-electric-coffee-maker",
                        "Programmable 600ml drip coffee brewer with reusable stainless filter, keep-warm plate, and auto shut-off safety.",
                        "Home & Kitchen", "BaristaMate", 2799, 3999, 14, "1 unit",
                        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80",
                        4.8, 134, true, "Bestseller",
                        List.of("coffee", "maker", "kitchen", "appliance"),
                        List.of("Brews 4–6 cups in 5 mins", "Reusable mesh filter", "Keep-warm thermal base")),

                product("Nordic Matte Ceramic Dinner Set", "nordic-matte-ceramic-dinner-set",
                        "12-piece stoneware dining set featuring dinner plates, side plates, and soup bowls in a timeless speckled matte glaze.",
                        "Home & Kitchen", "HearthStone", 2199, 3299, 9, "12-piece set",
                        "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=80",
                        4.7, 68, false, "Limited",
                        List.of("dinnerware", "ceramic", "plates", "kitchen"),
                        List.of("Microwave & dishwasher safe", "Lead-free artisan glaze", "Includes 4 bowls & 8 plates")),

                product("AuraGlow Minimalist Desk Lamp", "auraglow-minimalist-desk-lamp",
                        "Dimmable LED architect lamp with 3 color temperature modes, touch controls, and flexible matte aluminum arm.",
                        "Home & Kitchen", "AuraGlow", 1199, 1799, 30, "1 unit",
                        "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",
                        4.6, 82, false, "New",
                        List.of("lamp", "lighting", "desk", "study"),
                        List.of("3000K–6000K color modes", "Eye-care flicker-free LED", "USB-C powered")),

                product("FreshLock Borosilicate Storage Jars", "freshlock-borosilicate-storage-jars",
                        "Set of 4 airtight glass pantry jars with sustainably sourced bamboo lids to keep grains, spices, and snacks crisp.",
                        "Home & Kitchen", "ClearSpace", 799, 1199, 42, "Set of 4",
                        "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=900&q=80",
                        4.5, 51, false, "Trending",
                        List.of("storage", "jars", "kitchen", "organizer"),
                        List.of("BPA-free borosilicate glass", "Silicone airtight seal", "Stackable bamboo lids")),

                // Beauty & Care
                product("Botaniq Vitamin C Glow Serum", "botaniq-vitamin-c-glow-serum",
                        "Dermatologist-tested 15% Vitamin C + Hyaluronic Acid brightening serum that boosts radiance and evens skin tone.",
                        "Beauty & Care", "Botaniq", 699, 999, 48, "30 ml",
                        "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80",
                        4.8, 193, true, "Bestseller",
                        List.of("skincare", "serum", "vitamin c", "glow"),
                        List.of("15% stabilized Vitamin C", "Fragrance & paraben free", "Cruelty-free & vegan")),

                product("VelvetHydra Daily SPF50 Sunscreen", "velvethydra-daily-spf50-sunscreen",
                        "Weightless gel-cream broad-spectrum SPF 50 PA++++ sunscreen leaving zero white cast with niacinamide hydration.",
                        "Beauty & Care", "DermaPure", 549, 749, 55, "50 g",
                        "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=900&q=80",
                        4.7, 146, false, "Hot Deal",
                        List.of("sunscreen", "spf50", "skincare", "hydration"),
                        List.of("No white cast formula", "PA++++ broad spectrum", "Suitable for oily & sensitive skin")),

                product("Cedarwood & Vetiver Eau de Parfum", "cedarwood-vetiver-eau-de-parfum",
                        "Crisp botanical fragrance blending bergamot top notes with warm cedarwood, vetiver, and subtle amber base.",
                        "Beauty & Care", "MaisonVerte", 1499, 2199, 19, "100 ml",
                        "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=80",
                        4.6, 87, false, "New",
                        List.of("perfume", "fragrance", "edp", "gift"),
                        List.of("Long-lasting 10-hour sillage", "IFRA certified ingredients", "Gift-ready minimalist box")),

                product("Herbal Argan Repair Hair Oil", "herbal-argan-repair-hair-oil",
                        "Lightweight cold-pressed Moroccan argan and rosemary blend that tames frizz, nourishes roots, and restores shine.",
                        "Beauty & Care", "Botaniq", 499, 699, 32, "100 ml",
                        "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=80",
                        4.5, 62, false, "Value Pick",
                        List.of("haircare", "oil", "argan", "natural"),
                        List.of("Cold-pressed Moroccan argan", "Zero mineral oil or silicones", "Heat & frizz protection")),

                // Sports & Fitness
                product("ZenGrip Pro Cork Yoga Mat", "zengrip-pro-cork-yoga-mat",
                        "Extra-wide 6mm natural cork and TPE alignment yoga mat offering superior sweat-activated grip and joint cushioning.",
                        "Sports & Fitness", "ZenGrip", 1399, 2099, 24, "1 mat + strap",
                        "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?auto=format&fit=crop&w=900&q=80",
                        4.9, 118, true, "Bestseller",
                        List.of("yoga", "mat", "fitness", "eco"),
                        List.of("Non-slip natural cork surface", "6mm high-density cushion", "Includes carry strap")),

                product("HydroPeak Insulated Steel Bottle", "hydropeak-insulated-steel-bottle",
                        "Double-wall vacuum insulated stainless steel flask keeping drinks ice-cold for 24 hours or piping hot for 12 hours.",
                        "Sports & Fitness", "HydroPeak", 699, 999, 65, "750 ml",
                        "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80",
                        4.7, 154, false, "Trending",
                        List.of("bottle", "flask", "insulated", "gym"),
                        List.of("18/8 food-grade steel", "Leakproof sipper cap", "Condensation-free matte coat")),

                product("FlexForce Resistance Band Set", "flexforce-resistance-band-set",
                        "5-level color-coded natural latex workout bands with door anchor, ankle straps, and cushioned handles for home training.",
                        "Sports & Fitness", "FlexForce", 899, 1499, 7, "11-piece kit",
                        "https://images.unsplash.com/photo-1598289431512-b97b0917affc?auto=format&fit=crop&w=900&q=80",
                        4.6, 91, false, "Limited",
                        List.of("gym", "bands", "workout", "strength"),
                        List.of("10–50 lbs stackable tension", "Anti-snap natural latex", "Portable travel pouch")),

                product("AeroGrip Adjustable Dumbbell Pair", "aerogrip-adjustable-dumbbell-pair",
                        "Compact knurled-grip hex dumbbells ideal for full-body strength circuits, HIIT sessions, and home gyms.",
                        "Sports & Fitness", "IronCore", 2299, 3199, 15, "2 × 5 kg",
                        "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=900&q=80",
                        4.8, 79, false, "Hot Deal",
                        List.of("dumbbell", "weights", "strength", "gym"),
                        List.of("Anti-roll hex rubber heads", "Ergonomic chrome handles", "Floor-safe coating"))
        );
    }

    private Product product(
            String name, String slug, String description, String category, String brand,
            double price, double originalPrice, int stock, String unit, String imageUrl,
            double rating, int reviewCount, boolean featured, String badge,
            List<String> tags, List<String> highlights
    ) {
        Product p = new Product();
        p.setName(name);
        p.setSlug(slug);
        p.setDescription(description);
        p.setCategory(category);
        p.setBrand(brand);
        p.setPrice(price);
        p.setOriginalPrice(originalPrice);
        p.setDiscountPercent(originalPrice > price ? (int) Math.round(((originalPrice - price) / originalPrice) * 100) : 0);
        p.setStock(stock);
        p.setUnit(unit);
        p.setImageUrl(imageUrl);
        p.setRating(rating);
        p.setReviewCount(reviewCount);
        p.setFeatured(featured);
        p.setBadge(badge);
        p.setTags(tags);
        p.setHighlights(highlights);
        p.setCreatedAt(Instant.now());
        return p;
    }
}
