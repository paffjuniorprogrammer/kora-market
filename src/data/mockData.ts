import type { Shop, Product, Rider, Order, WholesaleAccount, DeliveryRuleConfig, RiderWithdrawalRequest, StaffMember, MarketplaceAd, SettlementRecord } from '../types';

export const INITIAL_SETTLEMENT_RECORDS: SettlementRecord[] = [
  {
    id: 'SETTLE-901',
    shopId: 'shop-fresh-market',
    shopCode: 'SHP-101',
    shopName: 'Fresh Market Musanze',
    amount: 45000,
    type: 'delivery_fees',
    settledAt: '2026-11-23 15:30',
    recordedBy: 'Jean-Luc (Super Admin)',
    status: 'Paid',
    referenceNote: 'Remitted cash delivery fees for 30 weekend motorbike trips'
  },
  {
    id: 'SETTLE-902',
    shopId: 'shop-fresh-market',
    shopCode: 'SHP-101',
    shopName: 'Fresh Market Musanze',
    amount: 32000,
    type: 'commission',
    settledAt: '2026-11-22 11:15',
    recordedBy: 'Jean-Luc (Super Admin)',
    status: 'Paid',
    referenceNote: '5% platform commission settled via MoMo Pay'
  },
  {
    id: 'SETTLE-903',
    shopId: 'shop-tech-corner',
    shopCode: 'SHP-102',
    shopName: 'Tech Corner Remera',
    amount: 25000,
    type: 'delivery_fees',
    settledAt: '2026-11-21 17:40',
    recordedBy: 'Super Admin Brain',
    status: 'Paid',
    referenceNote: 'Remitted delivery fees returned for Gasabo express dispatches'
  }
];

export const INITIAL_SHOPS: Shop[] = [
  {
    id: 'shop-fresh-market',
    code: 'SHP-101',
    name: 'Fresh Market',
    tagline: 'Fresh products, better life',
    letter: 'F',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
    gradient: 'from-[#00A896] to-[#028090]',
    location: 'Musanze, Rwanda',
    district: 'Musanze',
    category: 'Groceries',
    rating: 4.8,
    reviewsCount: 1240,
    openHours: '07:00 - 21:00',
    openTime: '07:00',
    closeTime: '21:00',
    isOpen: true,
    momoCode: '543210',
    momoName: 'FRESH MARKET MUSANZE LTD',
    momoPhone: '+250 788 123 456',
    promoBadge: '-20% on fresh produce',
    status: 'Active',
    productsCount: 48,
    phone: '+250 788 123 456',
    ownerName: 'Jean-Paul Mugisha',
    email: 'mugisha.jp@freshmarket.rw',
    totalEarnings: 3850000,
    unremittedDeliveryFees: 28500, // To return to agency for riders
    unpaidCommission: 42000, // To pay to agency
    commissionRate: 5,
    locationDetails: {
      province: 'Northern Province',
      district: 'Musanze',
      sector: 'Muhoza',
      cell: 'Kigombe',
      street: 'NM 14 St, Block B #12',
      landmark: 'Near Musanze Modern Market & BK Branch',
      gpsCoordinates: '-1.4989, 29.6345'
    },
    isVerified: true
  },
  {
    id: 'shop-tech-corner',
    code: 'SHP-102',
    name: 'Tech Corner',
    tagline: 'Smart tech, smart choice',
    letter: 'T',
    image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-[#028090] to-[#00A896]',
    location: 'Kigali (Remera)',
    district: 'Gasabo',
    category: 'Electronics',
    rating: 4.7,
    reviewsCount: 980,
    openHours: 'Open 8:00 to 21:30',
    promoBadge: '-25% on accessories',
    status: 'Active',
    productsCount: 32,
    phone: '+250 788 345 678',
    ownerName: 'Emmanuel Habimana',
    email: 'habimana@techcorner.rw',
    totalEarnings: 5210000,
    unremittedDeliveryFees: 15000,
    unpaidCommission: 65000,
    commissionRate: 5,
    locationDetails: {
      province: 'Kigali City',
      district: 'Gasabo',
      sector: 'Remera',
      cell: 'Rukiri I',
      street: 'KG 17 Ave #45',
      landmark: 'Opposite BK Arena main gate',
      gpsCoordinates: '-1.9536, 30.1127'
    },
    isVerified: true
  },
  {
    id: 'shop-style-hub',
    code: 'SHP-103',
    name: 'Style Hub Rwanda',
    tagline: 'Fashion for everyone',
    letter: 'S',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-[#059669] to-[#10B981]',
    location: 'Kigali (Nyarugenge)',
    district: 'Nyarugenge',
    category: 'Fashion',
    rating: 4.6,
    reviewsCount: 720,
    openHours: 'Open 8:30 to 20:00',
    promoBadge: '-15% this weekend',
    status: 'Active',
    productsCount: 54,
    phone: '+250 788 234 567',
    ownerName: 'Claire Uwase',
    email: 'uwase.claire@stylehub.rw',
    totalEarnings: 2940000,
    unremittedDeliveryFees: 36000,
    unpaidCommission: 38000,
    commissionRate: 5,
    locationDetails: {
      province: 'Kigali City',
      district: 'Nyarugenge',
      sector: 'Nyarugenge',
      cell: 'Kiyovu',
      street: 'KN 3 Ave, Floor 2, Shop #204',
      landmark: 'Downtown Commercial Building',
      gpsCoordinates: '-1.9441, 30.0619'
    },
    isVerified: true
  },
  {
    id: 'shop-home-plus',
    code: 'SHP-104',
    name: 'Home Care Plus',
    tagline: 'Modern living & essentials',
    letter: 'H',
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-[#00A896] to-[#059669]',
    location: 'Kigali (Gisozi)',
    district: 'Gasabo',
    category: 'Home',
    rating: 4.5,
    reviewsCount: 410,
    openHours: 'Open 8:00 to 19:30',
    promoBadge: '-10% on bundles',
    status: 'Suspended',
    pausedReason: 'Auditing pending delivery fee remittance',
    productsCount: 26,
    phone: '+250 788 456 789',
    ownerName: 'Patrick Nshimiyimana',
    email: 'patrick@homecareplus.rw',
    totalEarnings: 1680000,
    unremittedDeliveryFees: 48000,
    unpaidCommission: 24000,
    commissionRate: 5,
    locationDetails: {
      province: 'Kigali City',
      district: 'Gasabo',
      sector: 'Gisozi',
      cell: 'Musezero',
      street: 'KG 33 Ave, Gisozi Complex',
      landmark: 'Near ULK University Gate',
      gpsCoordinates: '-1.9215, 30.0652'
    },
    isVerified: true
  },
  {
    id: 'shop-green-pharmacy',
    code: 'SHP-105',
    name: 'Green Pharmacy & Wellness',
    tagline: 'Health & personal care',
    letter: 'G',
    image: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-[#028090] to-[#14B8A6]',
    location: 'Musanze, Rwanda',
    district: 'Musanze',
    category: 'Beauty',
    rating: 4.9,
    reviewsCount: 390,
    openHours: 'Open 24/7',
    promoBadge: 'Free delivery over 20,000 RWF',
    status: 'Pending',
    appliedAt: '2026-11-23 09:15',
    productsCount: 65,
    phone: '+250 788 567 890',
    ownerName: 'Dr. Diane Keza',
    email: 'diane.keza@greenpharm.rw',
    totalEarnings: 0,
    unremittedDeliveryFees: 0,
    unpaidCommission: 0,
    commissionRate: 5,
    locationDetails: {
      province: 'Northern Province',
      district: 'Musanze',
      sector: 'Muhoza',
      cell: 'Ruhengeri',
      street: 'NM 7 St, Ground Floor',
      landmark: 'Opposite Ruhengeri Referral Hospital',
      gpsCoordinates: '-1.4998, 29.6312'
    },
    documents: [
      {
        id: 'doc-1',
        title: 'RDB Full Certificate of Registration',
        type: 'rdb',
        fileUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
        verified: true,
        submittedAt: '2026-11-23 09:15'
      },
      {
        id: 'doc-2',
        title: 'National ID Managing Director (Dr. Diane Keza)',
        type: 'id_card',
        fileUrl: 'https://images.unsplash.com/photo-1633409361618-c73427e4e206?auto=format&fit=crop&w=600&q=80',
        verified: true,
        submittedAt: '2026-11-23 09:16'
      },
      {
        id: 'doc-3',
        title: 'Rwanda Pharmacy Council License (Ministry of Health)',
        type: 'license',
        fileUrl: 'https://images.unsplash.com/photo-1554415707-9e4466a8775e?auto=format&fit=crop&w=600&q=80',
        verified: true,
        submittedAt: '2026-11-23 09:18'
      },
      {
        id: 'doc-4',
        title: 'Pharmacy Physical Storefront Photo',
        type: 'store_photo',
        fileUrl: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=600&q=80',
        verified: true,
        submittedAt: '2026-11-23 09:19'
      }
    ],
    isVerified: false
  },
  {
    id: 'shop-kigali-organic',
    code: 'SHP-106',
    name: 'Kigali Organic Harvest',
    tagline: 'Farm fresh organic fruits & vegetables',
    letter: 'K',
    image: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-[#00A896] to-[#028090]',
    location: 'Kigali (Kimironko)',
    district: 'Gasabo',
    category: 'Groceries',
    rating: 5.0,
    reviewsCount: 12,
    openHours: '06:00 - 20:00',
    promoBadge: 'Farm Fresh Direct',
    status: 'Pending',
    appliedAt: '2026-11-24 08:30',
    productsCount: 28,
    phone: '+250 788 912 345',
    ownerName: 'Aline Mukamana',
    email: 'aline@kigaliorganic.rw',
    totalEarnings: 0,
    unremittedDeliveryFees: 0,
    unpaidCommission: 0,
    commissionRate: 5,
    locationDetails: {
      province: 'Kigali City',
      district: 'Gasabo',
      sector: 'Kimironko',
      cell: 'Kibagabaga',
      street: 'KG 154 St, Kimironko Market Gate 2',
      landmark: 'Next to Kimironko Taxi Park',
      gpsCoordinates: '-1.9423, 30.1287'
    },
    documents: [
      {
        id: 'doc-10',
        title: 'RDB Certificate of Business Registration',
        type: 'rdb',
        fileUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
        verified: true,
        submittedAt: '2026-11-24 08:30'
      },
      {
        id: 'doc-11',
        title: 'National Identity Card (Aline Mukamana)',
        type: 'id_card',
        fileUrl: 'https://images.unsplash.com/photo-1633409361618-c73427e4e206?auto=format&fit=crop&w=600&q=80',
        verified: true,
        submittedAt: '2026-11-24 08:31'
      },
      {
        id: 'doc-12',
        title: 'RRA TIN Certificate (9-digit Tax ID)',
        type: 'tin',
        fileUrl: 'https://images.unsplash.com/photo-1554415707-9e4466a8775e?auto=format&fit=crop&w=600&q=80',
        verified: true,
        submittedAt: '2026-11-24 08:32'
      },
      {
        id: 'doc-13',
        title: 'Storefront & Cold Room Photos',
        type: 'store_photo',
        fileUrl: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=600&q=80',
        verified: true,
        submittedAt: '2026-11-24 08:33'
      }
    ],
    isVerified: false
  },
  {
    id: 'shop-daily-bakery',
    code: 'SHP-107',
    name: 'Daily Bakery & Cafe',
    tagline: 'Oven fresh every morning',
    letter: 'D',
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-[#059669] to-[#34D399]',
    location: 'Rubavu, Rwanda',
    district: 'Rubavu',
    category: 'Drinks',
    rating: 4.4,
    reviewsCount: 280,
    openHours: 'Open 6:30 to 20:00',
    promoBadge: 'Fresh coffee & pastry',
    status: 'Suspended',
    pausedReason: 'Temporarily closed for renovation',
    productsCount: 20,
    phone: '+250 788 678 901',
    ownerName: 'Fabrice Nzeyimana',
    email: 'fabrice@dailybakery.rw',
    totalEarnings: 820000,
    unremittedDeliveryFees: 8000,
    unpaidCommission: 12000,
    commissionRate: 5,
    locationDetails: {
      province: 'Western Province',
      district: 'Rubavu',
      sector: 'Gisenyi',
      cell: 'Kivumu',
      street: 'Avenue de la Coopération #18',
      landmark: 'Near Lake Kivu Serena Hotel',
      gpsCoordinates: '-1.6987, 29.2564'
    },
    isVerified: false
  }
];

export const INITIAL_PRODUCTS: Product[] = [
  // Products seen directly in KORA MARKET image:
  {
    id: 'prod-kora-1',
    name: 'Fresh Fruits Basket',
    category: 'Fruits',
    price: 4500,
    purchasePrice: 3200,
    stock: 50,
    unit: '1 woven basket',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=80',
    imageLetter: 'F',
    status: 'Enabled',
    discount: '-15%',
    description: 'Farm-fresh assorted seasonal Rwandan fruits including bananas, sweet pineapple, passion fruits, and oranges.',
    rating: 4.8,
    reviewsCount: 120,
    isPopular: true
  },
  {
    id: 'prod-kora-2',
    name: 'Wireless Earbuds',
    category: 'Electronics',
    price: 18000,
    stock: 25,
    unit: '1 pair with charging case',
    shopId: 'shop-tech-corner',
    shopName: 'Tech Corner',
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80',
    imageLetter: 'W',
    status: 'Enabled',
    discount: '-10%',
    description: 'Noise-cancelling ergonomic Bluetooth 5.3 true wireless earbuds with deep bass and 28-hour battery.',
    rating: 4.7,
    reviewsCount: 85,
    isPopular: true
  },
  {
    id: 'prod-kora-3',
    name: 'Rwanda Rice 5kg',
    category: 'Grains',
    price: 6500,
    purchasePrice: 4800,
    stock: 80,
    unit: '5 kg bag',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80',
    imageLetter: 'R',
    status: 'Enabled',
    description: 'Premium aromatic long grain Rwandan white rice grown in Bugarama marshlands, clean and stone-free.',
    rating: 4.7,
    reviewsCount: 70,
    isPopular: true
  },
  {
    id: 'prod-kora-4',
    name: 'Electric Blender',
    category: 'Home',
    price: 32000,
    stock: 15,
    unit: '1.5 L glass jar',
    shopId: 'shop-home-plus',
    shopName: 'Home Care Plus',
    image: 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=600&q=80',
    imageLetter: 'E',
    status: 'Enabled',
    discount: '-20%',
    description: 'High-speed 6-blade stainless steel smoothie maker and electric blender with pulse function.',
    rating: 4.6,
    reviewsCount: 60,
    isPopular: true
  },

  // Additional grocery items
  {
    id: 'prod-5',
    name: 'Organic Tomatoes 1 kg',
    category: 'Vegetables',
    price: 1200,
    purchasePrice: 850,
    stock: 80,
    unit: '1 kg',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80',
    imageLetter: 'T',
    status: 'Enabled',
    discount: '-20%',
    description: 'Fresh farm-picked organic ripe red tomatoes from Musanze volcanic soils.',
    rating: 4.8,
    reviewsCount: 95
  },
  {
    id: 'prod-6',
    name: 'Hass Avocados 6 pcs',
    category: 'Fruits',
    price: 3000,
    purchasePrice: 2100,
    stock: 35,
    unit: '6 pieces',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    image: 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=600&q=80',
    imageLetter: 'A',
    status: 'Enabled',
    description: 'Buttery, rich Hass avocados packed with nutrition.',
    rating: 4.9,
    reviewsCount: 64
  },
  {
    id: 'prod-7',
    name: 'Pure Cooking Oil 3L',
    category: 'Pantry',
    price: 7800,
    stock: 20,
    unit: '3 Liters',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80',
    imageLetter: 'O',
    status: 'Enabled',
    description: 'Refined vegetable oil fortified with vitamins A & D, ideal for all cooking.',
    rating: 4.6,
    reviewsCount: 42
  },
  {
    id: 'prod-8',
    name: 'City Runner Sneakers',
    category: 'Fashion',
    price: 34000,
    stock: 12,
    unit: '1 pair',
    shopId: 'shop-style-hub',
    shopName: 'Style Hub',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80',
    imageLetter: 'S',
    status: 'Enabled',
    discount: '-15%',
    description: 'Breathable lightweight sneakers designed for daily urban walking.',
    rating: 4.8,
    reviewsCount: 52
  }
];

export const INITIAL_RIDERS: Rider[] = [
  {
    id: 'rider-1',
    name: 'Jean Claude Nshimiyimana',
    letter: 'J',
    motorcyclePlate: 'RA 000 A',
    rating: 4.9,
    tripsCount: 480,
    status: 'On Delivery',
    phone: '+250 788 901 234',
    isVerified: true,
    walletBalance: 48500,
    totalEarnings: 720000,
    applicationStatus: 'Approved',
    joinedDate: '12 Jan 2025',
    nationalIdNumber: '1 1994 8 0039281 0 45',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    documents: [
      {
        title: 'National Identity Card (NIDA)',
        type: 'nationalId',
        documentNumber: '1199480039281045',
        issueDate: '2020-03-15',
        status: 'Verified',
        fileUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'
      },
      {
        title: 'Rwanda Driving License (Category A)',
        type: 'drivingLicense',
        documentNumber: 'DL-KGL-48902',
        issueDate: '2021-06-10',
        expiryDate: '2026-06-10',
        status: 'Verified',
        fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80'
      },
      {
        title: 'RNP Police Clearance Certificate (Extrait de Casier)',
        type: 'policeClearance',
        documentNumber: 'RNP-CLR-2024-991',
        issueDate: '2024-11-01',
        status: 'Verified',
        fileUrl: 'https://images.unsplash.com/photo-1568214379698-8aeb8c6c6ac8?auto=format&fit=crop&w=600&q=80'
      },
      {
        title: 'Radiant Motorcycle Comprehensive Insurance',
        type: 'insurance',
        documentNumber: 'RAD-MOTO-8812',
        issueDate: '2024-08-01',
        expiryDate: '2025-08-01',
        status: 'Verified',
        fileUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=600&q=80'
      }
    ]
  },
  {
    id: 'rider-2',
    name: 'Patrick Mugisha',
    letter: 'P',
    motorcyclePlate: 'RB 145 C',
    rating: 4.8,
    tripsCount: 312,
    status: 'Active',
    phone: '+250 788 555 111',
    isVerified: true,
    walletBalance: 32000,
    totalEarnings: 495000,
    applicationStatus: 'Approved',
    joinedDate: '04 Mar 2025',
    nationalIdNumber: '1 1996 8 0041829 1 12',
    documents: [
      {
        title: 'National Identity Card (NIDA)',
        type: 'nationalId',
        documentNumber: '1199680041829112',
        issueDate: '2021-02-18',
        status: 'Verified',
        fileUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'
      },
      {
        title: 'Rwanda Driving License (Category A)',
        type: 'drivingLicense',
        documentNumber: 'DL-KGL-51203',
        issueDate: '2022-01-14',
        expiryDate: '2027-01-14',
        status: 'Verified',
        fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80'
      }
    ]
  },
  {
    id: 'rider-kalisa',
    name: 'Kalisa Innocent',
    letter: 'K',
    motorcyclePlate: 'RAD 512 E',
    rating: 4.9,
    tripsCount: 420,
    status: 'Active',
    phone: '+250 788 333 444',
    isVerified: true,
    walletBalance: 18500,
    totalEarnings: 610000,
    applicationStatus: 'Approved',
    joinedDate: '15 Feb 2025',
    nationalIdNumber: '1 1992 8 0019284 0 99',
    documents: [
      {
        title: 'National Identity Card (NIDA)',
        type: 'nationalId',
        documentNumber: '1199280019284099',
        issueDate: '2019-09-02',
        status: 'Verified',
        fileUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'
      }
    ]
  },
  {
    id: 'rider-applicant-1',
    name: 'Emmanuel Habineza',
    letter: 'E',
    motorcyclePlate: 'RAF 890 B',
    rating: 5.0,
    tripsCount: 0,
    status: 'Offline',
    phone: '+250 788 777 999',
    isVerified: false,
    walletBalance: 0,
    totalEarnings: 0,
    applicationStatus: 'Pending',
    joinedDate: 'Applied 2 hrs ago',
    nationalIdNumber: '1 1998 8 0055123 1 20',
    documents: [
      {
        title: 'National Identity Card (NIDA)',
        type: 'nationalId',
        documentNumber: '1199880055123120',
        issueDate: '2022-04-10',
        status: 'Pending Verification',
        fileUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'
      },
      {
        title: 'Rwanda Driving License (Category A)',
        type: 'drivingLicense',
        documentNumber: 'DL-MSZ-10492',
        issueDate: '2023-08-11',
        expiryDate: '2028-08-11',
        status: 'Pending Verification',
        fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80'
      },
      {
        title: 'RNP Police Clearance Certificate',
        type: 'policeClearance',
        documentNumber: 'RNP-CLR-2025-014',
        issueDate: '2025-02-01',
        status: 'Pending Verification',
        fileUrl: 'https://images.unsplash.com/photo-1568214379698-8aeb8c6c6ac8?auto=format&fit=crop&w=600&q=80'
      }
    ]
  },
  {
    id: 'rider-applicant-2',
    name: 'David Mugabo',
    letter: 'D',
    motorcyclePlate: 'RAE 431 D',
    rating: 5.0,
    tripsCount: 0,
    status: 'Offline',
    phone: '+250 788 222 888',
    isVerified: false,
    walletBalance: 0,
    totalEarnings: 0,
    applicationStatus: 'Pending',
    joinedDate: 'Applied yesterday',
    nationalIdNumber: '1 1995 8 0081290 0 11',
    documents: [
      {
        title: 'National Identity Card (NIDA)',
        type: 'nationalId',
        documentNumber: '1199580081290011',
        issueDate: '2021-11-20',
        status: 'Pending Verification',
        fileUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'
      },
      {
        title: 'Rwanda Driving License (Category A)',
        type: 'drivingLicense',
        documentNumber: 'DL-KGL-90812',
        issueDate: '2022-09-01',
        expiryDate: '2027-09-01',
        status: 'Pending Verification',
        fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80'
      }
    ]
  }
];

export const INITIAL_WITHDRAWAL_REQUESTS: RiderWithdrawalRequest[] = [
  {
    id: 'wdr-201',
    riderId: 'rider-1',
    riderName: 'Jean Claude Nshimiyimana',
    riderPhone: '+250 788 901 234',
    amount: 30000,
    momoNumber: '+250 788 901 234',
    requestedAt: 'Today at 10:15',
    status: 'Pending'
  },
  {
    id: 'wdr-202',
    riderId: 'rider-2',
    riderName: 'Patrick Mugisha',
    riderPhone: '+250 788 555 111',
    amount: 25000,
    momoNumber: '+250 788 555 111',
    requestedAt: 'Today at 08:30',
    status: 'Pending'
  },
  {
    id: 'wdr-199',
    riderId: 'rider-kalisa',
    riderName: 'Kalisa Innocent',
    riderPhone: '+250 788 333 444',
    amount: 15000,
    momoNumber: '+250 788 333 444',
    requestedAt: 'Yesterday at 16:00',
    status: 'Approved',
    transactionRef: 'MTN-RW-908234-KOR',
    proofUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    processedAt: 'Yesterday at 16:45'
  }
];

export const INITIAL_STAFF_MEMBERS: StaffMember[] = [
  {
    id: 'staff-1',
    name: 'Cedric Gasana',
    email: 'cedric@marketplace.rw',
    phone: '+250 788 111 222',
    role: 'Super Admin',
    status: 'Active',
    createdAt: '01 Jan 2025',
    lastLogin: 'Just now',
    permissions: ['overview', 'orders', 'riders', 'shops', 'ads', 'staff', 'settings']
  },
  {
    id: 'staff-2',
    name: 'Sandrine Uwase',
    email: 'sandrine@marketplace.rw',
    phone: '+250 788 123 456',
    role: 'Dispatcher',
    status: 'Active',
    createdAt: '15 Jan 2025',
    lastLogin: 'Today at 11:20',
    permissions: ['overview', 'orders', 'riders']
  },
  {
    id: 'staff-3',
    name: 'Olivier Munyaneza',
    email: 'olivier@marketplace.rw',
    phone: '+250 788 987 654',
    role: 'Support Agent',
    status: 'Active',
    createdAt: '01 Feb 2025',
    lastLogin: 'Today at 09:15',
    permissions: ['overview', 'orders', 'shops']
  },
  {
    id: 'staff-4',
    name: 'Ange Mukamana',
    email: 'ange@marketplace.rw',
    phone: '+250 788 654 321',
    role: 'Finance Auditor',
    status: 'Active',
    createdAt: '10 Feb 2025',
    lastLogin: 'Yesterday at 17:30',
    permissions: ['overview', 'orders', 'shops', 'settings']
  }
];

export const INITIAL_MARKETPLACE_ADS: MarketplaceAd[] = [
  {
    id: 'ad-1',
    title: 'Fresh Organic Harvest Weekend',
    subtitle: 'Up to 25% OFF fresh local fruits and vegetables from verified farms',
    badge: 'Special Promo',
    imageUrl: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80',
    targetType: 'category',
    targetValue: 'Groceries',
    active: true,
    clicks: 1420
  },
  {
    id: 'ad-2',
    title: 'Pay with MTN MoMo & Win Free Deliveries',
    subtitle: 'Zero transaction charges on your first 3 shop orders this month',
    badge: 'Payment Offer',
    imageUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=80',
    targetType: 'shop',
    targetValue: 'shop-fresh-market',
    active: true,
    clicks: 890
  },
  {
    id: 'ad-3',
    title: 'Musanze Irish Potato Festival Deals',
    subtitle: 'Bulk sacks delivered directly from local farm cooperatives',
    badge: 'Seasonal',
    imageUrl: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80',
    targetType: 'category',
    targetValue: 'Vegetables',
    active: false,
    clicks: 340
  }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord-1044',
    orderNumber: '1044',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    customerName: 'Patrick Nshuti',
    customerPhone: '+250 788 555 777',
    deliveryAddress: 'KG 201 St, Near Volcano Park HQ, Musanze',
    items: [
      { product: INITIAL_PRODUCTS[0], quantity: 2, price: 4500 }, // Fresh fruits basket
      { product: INITIAL_PRODUCTS[3], quantity: 1, price: 8500 }, // Organic Honey 1kg
    ],
    itemsSubtotal: 17500,
    deliveryFee: 1500,
    totalPrice: 19000,
    placedTime: '15 mins ago',
    status: 'Received',
    paymentStatus: 'Pending verification',
    paymentProofUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    rider: INITIAL_RIDERS[0]
  },
  {
    id: 'ord-1042',
    orderNumber: '1042',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    customerName: 'Aline Mugisha',
    customerPhone: '+250 788 444 888',
    deliveryAddress: 'Street 14, Musanze, Rwanda',
    items: [
      { product: INITIAL_PRODUCTS[0], quantity: 1, price: 4500 }, // Fresh fruits basket
      { product: INITIAL_PRODUCTS[2], quantity: 1, price: 6500 }, // Rwanda Rice 5kg
      { product: INITIAL_PRODUCTS[5], quantity: 1, price: 3000 }, // Hass Avocados
    ],
    itemsSubtotal: 14000,
    deliveryFee: 2000,
    totalPrice: 16000,
    placedTime: 'Today at 14:20',
    status: 'Rider assigned',
    paymentStatus: 'Pending verification',
    paymentProofUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    rider: INITIAL_RIDERS[0]
  },
  {
    id: 'ord-1040',
    orderNumber: '1040',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    customerName: 'Claire Umutoni',
    customerPhone: '+250 788 222 333',
    deliveryAddress: 'Musanze Modern Market, Block C-12',
    items: [
      { product: INITIAL_PRODUCTS[0], quantity: 3, price: 4500 },
      { product: INITIAL_PRODUCTS[2], quantity: 2, price: 6500 },
      { product: INITIAL_PRODUCTS[4], quantity: 1, price: 2000 }
    ],
    itemsSubtotal: 28500,
    deliveryFee: 2000,
    totalPrice: 30500,
    placedTime: 'Yesterday at 16:45',
    status: 'Delivered',
    paymentStatus: 'Paid',
    paymentProofUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    rider: INITIAL_RIDERS[0]
  },
  {
    id: 'ord-1038',
    orderNumber: '1038',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    customerName: 'Emmanuel Bizimana',
    customerPhone: '+250 788 888 999',
    deliveryAddress: 'RN4 Road near INES Ruhengeri University',
    items: [
      { product: INITIAL_PRODUCTS[3], quantity: 2, price: 8500 },
      { product: INITIAL_PRODUCTS[4], quantity: 1, price: 2000 }
    ],
    itemsSubtotal: 19000,
    deliveryFee: 1500,
    totalPrice: 20500,
    placedTime: '2 days ago',
    status: 'Delivered',
    paymentStatus: 'Paid',
    paymentProofUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    rider: INITIAL_RIDERS[1] || INITIAL_RIDERS[0]
  },
  {
    id: 'ord-1035',
    orderNumber: '1035',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    customerName: 'Dr. Jean Bosco',
    customerPhone: '+250 788 333 111',
    deliveryAddress: 'Ruhengeri Referral Hospital Quarter',
    items: [
      { product: INITIAL_PRODUCTS[0], quantity: 4, price: 4500 },
      { product: INITIAL_PRODUCTS[2], quantity: 2, price: 6500 },
      { product: INITIAL_PRODUCTS[5], quantity: 1, price: 3000 }
    ],
    itemsSubtotal: 34000,
    deliveryFee: 2500,
    totalPrice: 36500,
    placedTime: '4 days ago',
    status: 'Delivered',
    paymentStatus: 'Paid',
    paymentProofUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    rider: INITIAL_RIDERS[0]
  },
  {
    id: 'ord-1031',
    orderNumber: '1031',
    shopId: 'shop-tech-corner',
    shopName: 'Tech Corner',
    customerName: 'Aline M.',
    customerPhone: '+250 788 444 888',
    deliveryAddress: 'Street 14, Musanze, Rwanda',
    items: [
      { product: INITIAL_PRODUCTS[1], quantity: 1, price: 18000 }
    ],
    itemsSubtotal: 18000,
    deliveryFee: 2000,
    totalPrice: 20000,
    placedTime: '12 Nov · 1 item',
    status: 'Delivered',
    paymentStatus: 'Paid'
  }
];

export const INITIAL_SHOP_NOTIFICATIONS: import('../types').ShopNotification[] = [
  {
    id: 'notif-1',
    title: 'New Order #1044 Received!',
    message: 'Patrick Nshuti placed an order for 2 items (19,000 RWF). Please review and accept.',
    timestamp: '15 mins ago',
    type: 'order',
    read: false,
    orderId: 'ord-1044'
  },
  {
    id: 'notif-2',
    title: 'MoMo Payment Proof Uploaded',
    message: 'Payment screenshot uploaded for Order #1042 (16,000 RWF). Verify before dispatching.',
    timestamp: '1 hour ago',
    type: 'payment',
    read: false,
    orderId: 'ord-1042'
  },
  {
    id: 'notif-3',
    title: 'Low Stock Warning',
    message: 'Irish Potatoes (Kinigi) stock has reached 12 units. Consider restocking soon.',
    timestamp: 'Today at 09:15',
    type: 'stock',
    read: false
  },
  {
    id: 'notif-4',
    title: 'Express Rider Assigned',
    message: 'Kalisa Innocent accepted dispatch for Order #1042 (Motorcycle plate RAD 512 E).',
    timestamp: 'Today at 14:22',
    type: 'order',
    read: true,
    orderId: 'ord-1042'
  }
];

export const INITIAL_WHOLESALE: WholesaleAccount[] = [
  {
    id: 'ws-1',
    customerName: 'Chez Aline Mart (Musanze)',
    shopId: 'shop-fresh-market',
    purchasesRecorded: 350000,
    paymentsRecorded: 150000,
    outstandingBalance: 200000,
    approvedCreditLimit: 500000,
    dueDate: 'In 18 days (10 Dec)',
    status: 'Good standing'
  },
  {
    id: 'ws-2',
    customerName: 'Volcano View Restaurant',
    shopId: 'shop-fresh-market',
    purchasesRecorded: 720000,
    paymentsRecorded: 600000,
    outstandingBalance: 120000,
    approvedCreditLimit: 400000,
    dueDate: 'In 5 days (25 Nov)',
    status: 'Good standing'
  }
];

export const DEFAULT_DELIVERY_CONFIG: DeliveryRuleConfig = {
  salesCommissionPercent: 5.0,
  deliveryBaseFee: 1500,
  ratePerKm: 350,
  ratePerKg: 150,
  supportPhone: '+250 788 999 000',
  supportWhatsapp: '+250 788 999 001',
  supportEmail: 'support@koramarket.rw',
  termsUrl: 'https://koramarket.rw/terms-and-conditions',
  privacyUrl: 'https://koramarket.rw/privacy-policy',
  refundPolicyUrl: 'https://koramarket.rw/refund-policy'
};

export const DEMO_USERS: Record<string, import('../types').User> = {
  client: {
    id: 'user-client-1',
    name: 'Aline Mugisha',
    email: 'aline@kora.rw',
    phone: '+250 788 444 888',
    role: 'client',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    momoNumber: '+250 788 444 888',
    momoName: 'ALINE MUGISHA',
    gpsAddress: 'KG 125 St, Kimironko, Kigali'
  },
  seller: {
    id: 'user-seller-1',
    name: 'Jean-Luc Habimana',
    email: 'seller@freshmarket.rw',
    phone: '+250 788 123 456',
    role: 'seller',
    shopId: 'shop-fresh-market',
    shopName: 'Fresh Market',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'
  },
  admin: {
    id: 'user-admin-1',
    name: 'Eric Manzi (Super Admin)',
    email: 'admin@kora.rw',
    phone: '+250 788 999 000',
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80'
  }
};

