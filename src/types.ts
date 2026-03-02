
export enum VehicleStatus {
  ENTERING = 'ENTERING',
  GROSS_WEIGHING = 'GROSS_WEIGHING',
  DUMPING = 'DUMPING',
  MOISTURE_CHECK = 'MOISTURE_CHECK',
  RATE_FIXING = 'RATE_FIXING',
  EMPTYING = 'EMPTYING',
  TARE_WEIGHING = 'TARE_WEIGHING',
  PATTI_GENERATION = 'PATTI_GENERATION',
  PAYMENT = 'PAYMENT',
  COMPLETED = 'COMPLETED'
}

export interface Vehicle {
  id: string;
  type: 'Tractor' | 'Truck';
  farmerName: string;
  villageName: string;
  grossWeight: number;
  tareWeight: number;
  moisture: number;
  rate: number;
  status: VehicleStatus;
  arrivalTime: number;
  cottonAmount: number;
  negotiationCount: number;
}

export interface ProcessingUnit {
  id: string;
  status: 'IDLE' | 'PROCESSING';
  inputAmount: number;
  progress: number;
  level: number;
  efficiency: number; // 0.0 to 1.0
}

export interface Worker {
  id: string;
  name: string;
  shift: 'Day' | 'Night';
  salary: number;
  unpaidSalary: number;
  efficiency: number; // 0.0 to 1.0
  isPresent: boolean;
  speedBoost: number;
  lastClickTime: number;
}

export interface Loan {
  id: string;
  bankId: string;
  amount: number;
  remainingAmount: number;
  monthlyInterest: number;
}

export interface Bank {
  id: string;
  name: string;
  interestRate: number;
  maxLoan: number;
  color: string;
}

export interface Offer {
  id: string;
  type: 'BALES' | 'SEEDS';
  amount: number;
  pricePerUnit: number;
  destination: string;
  expiresAt: number; // game days
}

export interface Bale {
  id: string;
  workerName: string;
  jcbId: string;
  weight: number;
  timestamp: number;
}

export interface SeedBatch {
  id: string;
  workerName: string;
  jcbId: string;
  weight: number;
  timestamp: number;
}

export interface JCB {
  id: string;
  name: string;
  condition: number;
  efficiency: number;
  mode: 'ECO' | 'NORMAL' | 'POWER';
}

export interface LaborGroup {
  id: string;
  name: string;
  costPerUnit: number;
  speed: number;
  isBusy: boolean;
  busyUntil: number; // game minutes
}

export interface FarmerHistory {
  villageName: string;
  amount: number;
  date: string;
  time: string;
}

export interface GameState {
  money: number;
  cottonDumped: number;
  cottonInProcessing: number;
  bales: Bale[];
  seeds: SeedBatch[];
  vehicles: Vehicle[];
  processingUnits: ProcessingUnit[];
  workers: Worker[];
  loans: Loan[];
  offers: Offer[];
  warehouseLevel: number;
  warehouseConstruction: { daysRemaining: number; type: string; totalCapacity: number } | null;
  jcbs: JCB[];
  unpaidBills: number;
  isAutomated: boolean;
  automation: {
    jcb: boolean;
    yard: boolean;
    weighment: boolean;
  };
  laborGroups: LaborGroup[];
  incomingVehicleOffers: Vehicle[];
  farmerHistory: Record<string, FarmerHistory[]>;
  gameTime: {
    minutes: number;
    hours: number;
    days: number;
    months: number;
    years: number;
  };
  scaleOccupiedBy: string | null;
  lastSavedTime: number;
  stats: {
    totalCottonProcessed: number;
    totalBalesSold: number;
    totalSeedsSold: number;
    totalRevenue: number;
  };
}
