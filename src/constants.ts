
export const BASE_RATE = 7500;
export const MOISTURE_THRESHOLD = 8;
export const MOISTURE_PENALTY = 100;

export const PROCESSING_CAPACITY = 500;
export const BASE_PROCESSING_TIME = 10000;

export const BALE_WEIGHT = 150;
export const SEED_RATIO = 0.64;
export const LINT_RATIO = 0.33;

export const BALE_PRICE = 60000;
export const SEED_PRICE = 3500;

export const VEHICLE_TYPES = [
  { type: 'Tractor', minWeight: 2000, maxWeight: 5000 },
  { type: 'Truck', minWeight: 8000, maxWeight: 15000 }
] as const;

export const WAREHOUSE_CAPACITY_PER_LEVEL = 500000; // 5,000,000 at level 10
export const WAREHOUSE_UPGRADE_COST = 200000;

export const LABOR_GROUPS = [
  { id: 'LG1', name: 'Shakti Group', costPerUnit: 50, speed: 1.0 },
  { id: 'LG2', name: 'Jai Hind Group', costPerUnit: 40, speed: 0.8 },
  { id: 'LG3', name: 'Bharat Group', costPerUnit: 60, speed: 1.2 }
];

export const TRUCK_OPTIONS = [
  { id: 'T1', name: 'Small Truck', capacity: 5000, costPerKm: 15 },
  { id: 'T2', name: 'Medium Truck', capacity: 10000, costPerKm: 25 },
  { id: 'T3', name: 'Large Truck', capacity: 20000, costPerKm: 45 }
];

export const MACHINE_UPGRADE_COST = 150000;
export const NEW_MACHINE_COST = 300000;
export const MAX_MACHINES = 8;

export const WORKER_NAMES = ["Ramesh", "Suresh", "Arjun", "Vijay", "Deepak", "Sunil", "Amit", "Rahul", "Karan", "Om", "Prakash", "Raj", "Sanjay"];
export const FARMER_NAMES = ["Babulal", "Dhansingh", "Kishore", "Maganlal", "Nanuram", "Patiram", "Ratanlal", "Shivcharan", "Tulsiram", "Umedsingh"];
export const VILLAGE_NAMES = ["Pipariya", "Khargone", "Anjad", "Barwani", "Sendhwa", "Dhar", "Kukshi", "Manawar", "Badnawar", "Sardarpur"];
export const INITIAL_SALARY = 15000;
export const SALARY_INCREASE_RATE = 1.1;
export const WORKER_HIRE_COST = 25000;

export const MONTHLY_BILLS = 50000;
export const JCB_MAINTENANCE_COST = 25000;
export const JCB_WEAR_PER_USE = 5;
export const NEW_JCB_COST = 500000;
export const MAX_JCBS = 2;

export const BANKS = [
  { id: 'SBI', name: 'State Bank of India', interestRate: 0.008, maxLoan: 2000000, color: '#1E3A8A' },
  { id: 'HDFC', name: 'HDFC Bank', interestRate: 0.01, maxLoan: 5000000, color: '#DC2626' },
  { id: 'ICICI', name: 'ICICI Bank', interestRate: 0.012, maxLoan: 10000000, color: '#F97316' },
  { id: 'KOTAK', name: 'Kotak Mahindra', interestRate: 0.015, maxLoan: 25000000, color: '#8B5CF6' }
];

export const DESTINATIONS = [
  "Mumbai Textile Hub",
  "Surat Export Zone",
  "Coimbatore Mills",
  "Ahmedabad Garment Park",
  "Ludhiana Hosiery Market",
  "Indore Oil Refinery",
  "Nagpur Seed Processing"
];

export const STORAGE_CONTRACTS = [
  { id: 'C1', name: 'Local Contractor', days: 15, cost: 500000, capacity: 1000000 },
  { id: 'C2', name: 'Professional Builder', days: 10, cost: 800000, capacity: 1500000 },
  { id: 'C3', name: 'Industrial Expert', days: 7, cost: 1200000, capacity: 2500000 }
];

export const DAY_DURATION = 1440000; // 24 minutes per day (1 min real = 1 hour game)
export const HOUR_DURATION = 60000; // 1 minute real = 1 hour game
export const MINUTE_DURATION = 1000; // 1 second real = 1 minute game
