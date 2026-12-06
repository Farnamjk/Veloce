using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Veloce.Application.Interfaces;
using Veloce.Domain.Entities;
using Veloce.Infrastructure.Persistence;

namespace Veloce.Infrastructure.Persistence.Seed;

/// <summary>
/// Seeds the catalog, configurator, vehicles, demo users and demo orders
/// from SPEC §2. Idempotent: every part checks for existing rows first,
/// so re-running startup never duplicates data.
/// Demo logins (local dev defaults): admin@veloce.local / Admin123! (Admin),
/// user@veloce.local / User123! (Customer).
/// The seeded passwords are overridable via configuration —
/// Seed:AdminPassword / Seed:CustomerPassword (env vars Seed__AdminPassword
/// / Seed__CustomerPassword) — and a public deploy MUST set strong random
/// values. The override only applies when the user is first created; an
/// existing database keeps the password it was seeded with.
/// </summary>
public class DbSeeder(AppDbContext db, IPasswordHasher hasher, IConfiguration configuration)
{
    private string AdminPassword => configuration["Seed:AdminPassword"] is { Length: > 0 } p ? p : "Admin123!";
    private string CustomerPassword => configuration["Seed:CustomerPassword"] is { Length: > 0 } p ? p : "User123!";
    public async Task SeedAsync(CancellationToken ct = default)
    {
        await SeedCategoriesAsync(ct);
        await SeedVehiclesAsync(ct);
        await SeedProductsAsync(ct);
        await SeedConfiguratorAsync(ct);
        var demoUser = await SeedUsersAsync(ct);
        await SeedDemoOrdersAsync(demoUser, ct);
    }

    private async Task SeedCategoriesAsync(CancellationToken ct)
    {
        var categories = new[]
        {
            ("braking", "Braking"),
            ("chassis", "Chassis"),
            ("powertrain", "Powertrain"),
            ("aero", "Aero"),
            ("cockpit", "Cockpit")
        };
        var order = 0;
        foreach (var (slug, name) in categories)
        {
            if (!await db.Categories.AnyAsync(c => c.Slug == slug, ct))
                db.Categories.Add(new Category { Slug = slug, Name = name, SortOrder = order });
            order++;
        }
        if (!await db.Categories.AnyAsync(c => c.Slug == "lighting", ct))
            db.Categories.Add(new Category { Slug = "lighting", Name = "Lighting", SortOrder = 6 });
        await db.SaveChangesAsync(ct);
    }

    private async Task SeedVehiclesAsync(CancellationToken ct)
    {
        var vehicles = new[]
        {
            ("gt", "GT Coupé"),
            ("roadster", "Roadster"),
            ("suv", "Sport SUV"),
            ("track", "Track Special")
        };
        var order = 0;
        foreach (var (slug, name) in vehicles)
        {
            if (!await db.Vehicles.AnyAsync(v => v.Slug == slug, ct))
                db.Vehicles.Add(new Vehicle { Slug = slug, Name = name, SortOrder = order });
            order++;
        }
        await db.SaveChangesAsync(ct);
    }

    private async Task SeedProductsAsync(CancellationToken ct)
    {
        var products = new[]
        {
            new Product
            {
                Slug = "ccb-x", Sku = "VLC—BRK—410X",
                Name = "CCB—X Carbon Ceramic Brake System", Short = "CCB—X Brake System",
                CategorySlug = "braking", System = "SYS.01", Price = 8490, Unit = "Axle set",
                Material = "Carbon ceramic", WeightKg = 4.45, Stock = 12,
                Desc = "410 mm C/SiC rotors, 6-piston monobloc calipers, pads and braided lines for one axle.",
                Overview = "The CCB—X is built around a long-fibre carbon-ceramic (C/SiC) rotor that is cast, machined and balanced as one piece, then paired with a caliper milled from a single aluminium billet. Forty consecutive stops from 300 km/h at Nardò produced no measurable fade and 0.3 mm of total pad wear.",
                CompareAgainst = "Cast-iron system",
                SpecStatValue = "1,150", SpecStatUnit = "°C", SpecStatLabel = "Thermal ceiling",
                ModelType = "brake", SortOrder = 0,
                Finishes = new List<ProductFinish>
                {
                    F("rosso", "Rosso Veloce", "#D92323", 0),
                    F("giallo", "Giallo Modena", "#FFC400", 0),
                    F("blu", "Blu Notte", "#2456C8", 150),
                    F("nero", "Nero Opaco", "#232326", 0),
                    F("argento", "Argento Grezzo", "#D8D9DE", 250)
                }
            },
            new Product
            {
                Slug = "vf-1", Sku = "VLC—CHS—VF1",
                Name = "VF—1 Forged Wheel", Short = "VF—1 Forged Wheel",
                CategorySlug = "chassis", System = "SYS.02", Price = 1890, Unit = "Per corner",
                Material = "Forged aluminium", WeightKg = 8.9, Stock = 24,
                Desc = "One-piece forged 6061—T6 wheel with flow-formed barrel. 19, 20 and 21-inch fitments.",
                Overview = "Each VF—1 starts as a 6061—T6 billet, forged under 8,000 tonnes, then flow-formed so the barrel's grain follows the load path. The spoke faces are machined last — that is why they catch light the way they do — and every wheel is X-rayed before it is boxed.",
                CompareAgainst = "Cast alloy wheel",
                SpecStatValue = "−38", SpecStatUnit = "%", SpecStatLabel = "Unsprung mass vs. cast",
                ModelType = "wheel", SortOrder = 1,
                Finishes = new List<ProductFinish>
                {
                    F("nero", "Nero Opaco", "#232326", 0),
                    F("argento", "Argento Grezzo", "#D8D9DE", 0),
                    F("bronzo", "Bronzo Satinato", "#8C6A3F", 180),
                    F("rosso", "Rosso Veloce", "#D92323", 220)
                }
            },
            new Product
            {
                Slug = "ti-race", Sku = "VLC—PWR—TIR",
                Name = "Ti—Race Titanium Exhaust", Short = "Ti—Race Exhaust",
                CategorySlug = "powertrain", System = "SYS.04", Price = 4290, Unit = "Full system",
                Material = "Grade-5 titanium", WeightKg = 11.4, Stock = 8,
                Desc = "Full grade-5 titanium system with active valve. Hand-welded, 214 joints, no filler shortcuts.",
                Overview = "Two hundred and fourteen welds, one pair of hands, zero filler rod shortcuts. The Ti—Race is TIG-welded under argon from 1.0 mm grade-5 sheet, so the whole system weighs less than the stock muffler it replaces — and the valve gives you quiet mornings and honest noise on demand.",
                CompareAgainst = "Stainless steel system",
                SpecStatValue = "214", SpecStatUnit = "", SpecStatLabel = "Hand TIG welds",
                ModelType = "exhaust", SortOrder = 2,
                Finishes = new List<ProductFinish>
                {
                    F("natural", "Natural Titanium", "#D8D9DB", 0),
                    F("burnt", "Burnt Blue Tint", "#3D5A99", 240),
                    F("nero-ceramic", "Nero Ceramic Coat", "#232326", 390)
                }
            },
            new Product
            {
                Slug = "t-works", Sku = "VLC—PWR—TW2",
                Name = "T—Works Turbocharger", Short = "T—Works Turbocharger",
                CategorySlug = "powertrain", System = "SYS.04", Price = 5620, Unit = "Unit",
                Material = "Billet aluminium / Inconel", WeightKg = 13.6, Stock = 6,
                Desc = "Twin-scroll turbo with billet compressor wheel and ceramic ball bearings. Spool from 2,100 rpm.",
                Overview = "A twin-scroll turbine housing keeps exhaust pulses divided all the way to the Inconel wheel, so boost builds from 2,100 rpm instead of 3,400. The billet compressor wheel is cut to a 0.02 mm tolerance and the ceramic ball-bearing core cuts spool friction by 40%.",
                CompareAgainst = "Journal-bearing turbo",
                SpecStatValue = "+18", SpecStatUnit = "%", SpecStatLabel = "Low-end torque",
                ModelType = "turbo", SortOrder = 3,
                Finishes = new List<ProductFinish>
                {
                    F("polished", "Polished Housing", "#C9C9CE", 0),
                    F("nero", "Nero Coat", "#232326", 160),
                    F("rosso", "Rosso Housing", "#D92323", 210)
                }
            },
            new Product
            {
                Slug = "aero-gt", Sku = "VLC—AER—GT1",
                Name = "Aero GT Rear Wing", Short = "Aero GT Wing",
                CategorySlug = "aero", System = "SYS.03", Price = 3150, Unit = "Assembly",
                Material = "Dry carbon", WeightKg = 3.9, Stock = 10,
                Desc = "Dry-carbon swan-neck wing, three-position adjustable. 412 kg of downforce at 250 km/h.",
                Overview = "Shaped over 214 wind-tunnel hours and refined in CFD until the wake stopped arguing. The swan-neck mounts keep the wing's working underside clean, and three indexed positions — Road, Track, Attack — change with two bolts in four minutes.",
                CompareAgainst = "Wet-lay carbon wing",
                SpecStatValue = "0.021", SpecStatUnit = "", SpecStatLabel = "ΔCd drag penalty",
                ModelType = "wing", SortOrder = 4,
                Finishes = new List<ProductFinish>
                {
                    F("gloss", "Gloss Carbon", "#2A2A2E", 0),
                    F("matte", "Matte Carbon", "#17171A", 0),
                    F("rosso", "Rosso Accent Stripe", "#D92323", 140)
                }
            },
            new Product
            {
                Slug = "cs-1", Sku = "VLC—COK—CS1",
                Name = "CS—1 Carbon Bucket Seat", Short = "CS—1 Bucket Seat",
                CategorySlug = "cockpit", System = "SYS.05", Price = 2740, Unit = "Per seat",
                Material = "Carbon monocoque", WeightKg = 5.8, Stock = 14,
                Desc = "One-piece carbon shell with Alcantara contact zones and harness pass-throughs. FIA 8855.",
                Overview = "You read the road through your hips long before the steering wheel speaks. The CS—1 shell is moulded to hold you exactly where the information arrives — firm at the ribs, open at the shoulders — and it stays silent over a six-hour drive.",
                CompareAgainst = "Steel-frame sport seat",
                SpecStatValue = "−11", SpecStatUnit = "kg", SpecStatLabel = "Versus the OEM seat",
                ModelType = "seat", SortOrder = 5,
                Finishes = new List<ProductFinish>
                {
                    F("nero", "Nero Alcantara", "#232326", 0),
                    F("rosso", "Rosso Stitching", "#D92323", 120),
                    F("cognac", "Cognac Leather Zones", "#9A5B33", 480)
                }
            },
            new Product
            {
                Slug = "coil-x", Sku = "VLC—CHS—CLX",
                Name = "COIL—X Coilover Suspension", Short = "COIL—X Coilover Suspension",
                CategorySlug = "chassis", System = "SYS.02", Price = 3480, Unit = "Axle set",
                Material = "Anodised aluminium / Steel", WeightKg = 18.2, Stock = 9,
                Desc = "Two-way adjustable coilovers with remote reservoirs and 24 clicks of damping.",
                Overview = "Thirty millimetres of ride-height range, twenty-four clicks of damping, and a remote reservoir that keeps the oil cool when the road gets serious. The COIL—X is valved for the street first and the track second — firm when you ask, never punishing when you don't.",
                CompareAgainst = "Fixed-rate suspension",
                SpecStatValue = "24", SpecStatUnit = "", SpecStatLabel = "Damping clicks",
                ModelType = "coilover", SortOrder = 6,
                Finishes = new List<ProductFinish>
                {
                    F("racing-green", "Racing Green Anodise", "#0C2E26", 0),
                    F("brass", "Brass Anodise", "#B08D57", 180),
                    F("nero", "Nero Opaco", "#232326", 0),
                    F("molten", "Molten Orange", "#E4572E", 220)
                }
            },
            new Product
            {
                Slug = "sw-1", Sku = "VLC—COK—SW1",
                Name = "SW—1 Carbon Steering Wheel", Short = "SW—1 Steering Wheel",
                CategorySlug = "cockpit", System = "SYS.05", Price = 1640, Unit = "Unit",
                Material = "Carbon / Alcantara", WeightKg = 1.9, Stock = 16,
                Desc = "Carbon wheel with Alcantara grips, shift lights and a flat bottom. 350 mm.",
                Overview = "Three hundred and fifty millimetres of carbon, Alcantara where your hands actually live, and a shift-light strip you read in your peripheral vision. The flat bottom is not a styling cue — it is how you know where straight ahead is without looking down.",
                CompareAgainst = "OEM leather wheel",
                SpecStatValue = "350", SpecStatUnit = "mm", SpecStatLabel = "Wheel diameter",
                ModelType = "steering-wheel", SortOrder = 7,
                Finishes = new List<ProductFinish>
                {
                    F("nero", "Nero Alcantara", "#232326", 0),
                    F("rosso-stitching", "Rosso Stitching", "#D92323", 120),
                    F("cognac", "Cognac Leather", "#9A5B33", 380)
                }
            },
            new Product
            {
                Slug = "ic-1", Sku = "VLC—PWR—IC1",
                Name = "IC—1 Front-Mount Intercooler", Short = "IC—1 Intercooler",
                CategorySlug = "powertrain", System = "SYS.04", Price = 1980, Unit = "Unit",
                Material = "Bar-and-plate aluminium", WeightKg = 7.6, Stock = 11,
                Desc = "Bar-and-plate front-mount intercooler, 620 mm core, cast end tanks.",
                Overview = "A 620 mm bar-and-plate core with cast end tanks, built to hold intake temperatures within eight degrees of ambient on a full-throttle pull. The core is pressure-tested to 4 bar before it leaves the bench — boost leaks are someone else's problem.",
                CompareAgainst = "Tube-and-fin intercooler",
                SpecStatValue = "8", SpecStatUnit = "°C", SpecStatLabel = "Above ambient at full boost",
                ModelType = "intercooler", SortOrder = 8,
                Finishes = new List<ProductFinish>
                {
                    F("natural", "Natural Aluminium", "#D8D9DE", 0),
                    F("nero", "Nero Coat", "#232326", 140),
                    F("brass", "Brass End Tanks", "#B08D57", 260)
                }
            },
            new Product
            {
                Slug = "im-1", Sku = "VLC—PWR—IM1",
                Name = "IM—1 Intake Manifold", Short = "IM—1 Intake Manifold",
                CategorySlug = "powertrain", System = "SYS.04", Price = 2260, Unit = "Unit",
                Material = "Cast aluminium", WeightKg = 6.4, Stock = 7,
                Desc = "Cast plenum manifold with velocity stacks and equal-length runners.",
                Overview = "Equal-length runners, a cast plenum shaped by flow-bench hours, and velocity stacks inside the plenum where nobody sees them — because the air does not care about appearances, only about the path. Throttle response you feel in the first ten metres.",
                CompareAgainst = "Stamped-steel manifold",
                SpecStatValue = "+12", SpecStatUnit = "%", SpecStatLabel = "Mid-range airflow",
                ModelType = "manifold", SortOrder = 9,
                Finishes = new List<ProductFinish>
                {
                    F("natural", "Natural Cast", "#C9C9CE", 0),
                    F("nero-ceramic", "Nero Ceramic", "#232326", 160),
                    F("molten", "Molten Orange", "#E4572E", 200)
                }
            },
            new Product
            {
                Slug = "lsd-1", Sku = "VLC—PWR—LSD",
                Name = "LSD—1 Limited-Slip Differential", Short = "LSD—1 Differential",
                CategorySlug = "powertrain", System = "SYS.04", Price = 2890, Unit = "Unit",
                Material = "Forged steel / Carbon clutch", WeightKg = 14.8, Stock = 8,
                Desc = "Clutch-type limited-slip differential with carbon plates and 40% lockup.",
                Overview = "Carbon clutch plates, a 40% lockup under power, and a ramp angle tuned so the car rotates on corner entry instead of pushing wide. The LSD—1 does not shout about itself — you notice it the first time you get back on the power early and the car simply goes.",
                CompareAgainst = "Open differential",
                SpecStatValue = "40", SpecStatUnit = "%", SpecStatLabel = "Lockup under power",
                ModelType = "differential", SortOrder = 10,
                Finishes = new List<ProductFinish>
                {
                    F("natural", "Natural Steel", "#C9C9CE", 0),
                    F("nero", "Nero Coat", "#232326", 120),
                    F("brass", "Brass Plates", "#B08D57", 240)
                }
            },
            new Product
            {
                Slug = "led-1", Sku = "VLC—LGT—LED",
                Name = "LED—1 Matrix Headlight", Short = "LED—1 Matrix Headlight",
                CategorySlug = "lighting", System = "SYS.06", Price = 3190, Unit = "Pair",
                Material = "Polycarbonate / Aluminium", WeightKg = 4.2, Stock = 10,
                Desc = "Matrix LED pair with adaptive beam, 84 segments per lamp, DRL signature.",
                Overview = "Eighty-four individually addressed LED segments per lamp, an adaptive beam that carves around oncoming traffic, and a daytime signature you recognise from a hundred metres. Sealed, vented, and tested through a thousand thermal cycles before it earns the badge.",
                CompareAgainst = "Halogen headlight",
                SpecStatValue = "84", SpecStatUnit = "", SpecStatLabel = "LED segments per lamp",
                ModelType = "headlight", SortOrder = 11,
                Finishes = new List<ProductFinish>
                {
                    F("clear", "Clear Lens", "#D8D9DE", 0),
                    F("smoked", "Smoked Lens", "#232326", 180),
                    F("brass", "Brass Accent", "#B08D57", 240)
                }
            }
        };

        foreach (var product in products)
        {
            if (await db.Products.AnyAsync(p => p.Slug == product.Slug, ct))
                continue;
            var order = 0;
            foreach (var finish in product.Finishes)
                finish.SortOrder = order++;
            db.Products.Add(product);
        }
        await db.SaveChangesAsync(ct);
    }

    private static ProductFinish F(string key, string name, string color, int delta)
        => new() { Key = key, Name = name, Color = color, Delta = delta };

    private async Task SeedConfiguratorAsync(CancellationToken ct)
    {
        var groups = new[]
        {
            ("finish", "Caliper finish", new[]
            {
                ("rosso", "Rosso Veloce", "The signature VELOCE red", 0),
                ("giallo", "Giallo Modena", "A nod to the home of Italian racing", 0),
                ("blu", "Blu Notte", "Deep night blue, metallic flake", 150),
                ("nero", "Nero Opaco", "Matte black, understatement as a statement", 0),
                ("argento", "Argento Grezzo", "Raw machined aluminium, clear-coated", 250)
            }),
            ("rotor", "Rotor", new[]
            {
                ("r410", "410 mm rotor", "Maximum thermal mass for heavy cars and long tracks", 0),
                ("r390", "390 mm rotor", "Lighter, for cars under 1,350 kg — saves $700", -700)
            }),
            ("pads", "Pad compound", new[]
            {
                ("street", "Street compound", "Quiet, low dust, kind to rotors", 0),
                ("endurance", "Endurance compound", "Fast-road and track-day balance", 320),
                ("sprint", "Sprint compound", "Maximum bite, race use — expect dust and voice", 540)
            }),
            ("lines", "Brake lines", new[]
            {
                ("steel", "Braided steel lines", "The proven standard, PTFE core", 0),
                ("ti", "Titanium lines", "42% lighter, zero corrosion, firmer pedal", 410)
            }),
            ("service", "Fluid & service", new[]
            {
                ("std", "Standard fill", "DOT 4 fluid, fitting guide included", 0),
                ("race", "Race fluid + bedding-in service", "600°F dry boiling point; the studio beds the pads for you", 190)
            })
        };

        var order = 0;
        foreach (var (key, label, options) in groups)
        {
            if (await db.ConfiguratorGroups.AnyAsync(g => g.Key == key, ct))
            {
                order++;
                continue;
            }
            var group = new ConfiguratorGroup { Key = key, Label = label, SortOrder = order };
            var optionOrder = 0;
            foreach (var (optKey, name, sub, delta) in options)
            {
                group.Options.Add(new ConfiguratorOption
                {
                    Key = optKey, Name = name, Sub = sub,
                    PriceDelta = delta, Code = optKey, SortOrder = optionOrder++
                });
            }
            db.ConfiguratorGroups.Add(group);
            order++;
        }
        await db.SaveChangesAsync(ct);
    }

    private async Task<User> SeedUsersAsync(CancellationToken ct)
    {
        if (!await db.Users.AnyAsync(u => u.Email == "admin@veloce.local", ct))
        {
            db.Users.Add(new User
            {
                Name = "Veloce Admin",
                Email = "admin@veloce.local",
                PasswordHash = hasher.Hash(AdminPassword),
                Role = UserRole.Admin
            });
        }

        var demoUser = await db.Users.FirstOrDefaultAsync(u => u.Email == "user@veloce.local", ct);
        if (demoUser is null)
        {
            demoUser = new User
            {
                Name = "Demo Customer",
                Email = "user@veloce.local",
                PasswordHash = hasher.Hash(CustomerPassword),
                Role = UserRole.Customer
            };
            db.Users.Add(demoUser);
        }
        await db.SaveChangesAsync(ct);
        return demoUser;
    }

    private async Task SeedDemoOrdersAsync(User demoUser, CancellationToken ct)
    {
        var year = DateTime.UtcNow.Year;
        var now = DateTime.UtcNow;

        if (!await db.Orders.AnyAsync(o => o.Number == $"VLC-{year}-0001", ct))
        {
            var placed = now.AddDays(-12);
            db.Orders.Add(new Order
            {
                Number = $"VLC-{year}-0001",
                UserId = demoUser.Id,
                Status = OrderStatus.Delivered,
                Total = 12270,
                ShippingFullName = "Demo Customer",
                ShippingEmail = "user@veloce.local",
                AddressLine1 = "1 Veloce Way",
                City = "Modena",
                PostalCode = "41121",
                Country = "Italy",
                PaymentStatus = "SandboxApproved",
                PaymentTransactionId = "SANDBOX-DEMO000001",
                CardLast4 = "4242",
                CreatedAt = placed,
                UpdatedAt = now.AddDays(-7),
                PlacedAt = placed,
                InProductionAt = placed.AddDays(1),
                QualityCheckAt = placed.AddDays(2),
                ShippedAt = placed.AddDays(3),
                DeliveredAt = placed.AddDays(5),
                Items = new List<OrderItem>
                {
                    new() { ProductSlug = "ccb-x", Name = "CCB—X Carbon Ceramic Brake System", Finish = "Rosso Veloce", UnitPrice = 8490, Qty = 1, LineTotal = 8490 },
                    new() { ProductSlug = "vf-1", Name = "VF—1 Forged Wheel", Finish = "Nero Opaco", UnitPrice = 1890, Qty = 2, LineTotal = 3780 }
                }
            });
        }

        if (!await db.Orders.AnyAsync(o => o.Number == $"VLC-{year}-0002", ct))
        {
            var placed = now.AddDays(-2);
            db.Orders.Add(new Order
            {
                Number = $"VLC-{year}-0002",
                UserId = demoUser.Id,
                Status = OrderStatus.InProduction,
                Total = 4290,
                ShippingFullName = "Demo Customer",
                ShippingEmail = "user@veloce.local",
                AddressLine1 = "1 Veloce Way",
                City = "Modena",
                PostalCode = "41121",
                Country = "Italy",
                PaymentStatus = "SandboxApproved",
                PaymentTransactionId = "SANDBOX-DEMO000002",
                CardLast4 = "4242",
                CreatedAt = placed,
                UpdatedAt = now.AddDays(-1),
                PlacedAt = placed,
                InProductionAt = placed.AddDays(1),
                Items = new List<OrderItem>
                {
                    new() { ProductSlug = "ti-race", Name = "Ti—Race Titanium Exhaust", Finish = "Natural Titanium", UnitPrice = 4290, Qty = 1, LineTotal = 4290 }
                }
            });
        }
        await db.SaveChangesAsync(ct);
    }
}
