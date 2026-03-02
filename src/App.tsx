/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Truck, Scale, Factory, TrendingUp, History, ArrowRight, Users, Clock, Home, Plus, Zap, Sun, Coins, 
  Wrench, Landmark, Receipt, AlertTriangle, ChevronRight, Gavel, CreditCard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Vehicle, VehicleStatus, GameState, ProcessingUnit, Worker, Loan, Bank, Offer, Bale, SeedBatch, JCB, LaborGroup, FarmerHistory
} from './types';
import { 
  BASE_RATE, MOISTURE_THRESHOLD, MOISTURE_PENALTY, PROCESSING_CAPACITY, BASE_PROCESSING_TIME,
  BALE_WEIGHT, SEED_RATIO, LINT_RATIO, BALE_PRICE, SEED_PRICE, VEHICLE_TYPES,
  WAREHOUSE_CAPACITY_PER_LEVEL, WAREHOUSE_UPGRADE_COST, MACHINE_UPGRADE_COST, NEW_MACHINE_COST,
  WORKER_NAMES, FARMER_NAMES, VILLAGE_NAMES, INITIAL_SALARY, SALARY_INCREASE_RATE, DAY_DURATION, MINUTE_DURATION, MONTHLY_BILLS,
  JCB_MAINTENANCE_COST, JCB_WEAR_PER_USE, WORKER_HIRE_COST, NEW_JCB_COST,
  MAX_JCBS, MAX_MACHINES, BANKS, DESTINATIONS, LABOR_GROUPS, TRUCK_OPTIONS, STORAGE_CONTRACTS
} from './constants';

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    money: 500000, cottonDumped: 0, cottonInProcessing: 0, bales: [], seeds: [],
    vehicles: [],
    processingUnits: [{ id: '1', status: 'IDLE', inputAmount: 0, progress: 0, level: 1, efficiency: 1.0 }],
    workers: WORKER_NAMES.slice(0, 6).map((name, i) => ({
      id: `w-${i}`, name, shift: i < 3 ? 'Day' : 'Night', salary: INITIAL_SALARY,
      unpaidSalary: 0, efficiency: 1.0, isPresent: true, speedBoost: 1.0, lastClickTime: 0
    })),
    loans: [], offers: [], warehouseLevel: 1, 
    warehouseConstruction: null,
    jcbs: [{ id: 'jcb-1', name: 'JCB 3DX', condition: 100, efficiency: 1.0, mode: 'NORMAL' }],
    unpaidBills: 0,
    isAutomated: false,
    automation: { jcb: false, yard: false, weighment: false },
    laborGroups: LABOR_GROUPS.map(lg => ({ ...lg, isBusy: false, busyUntil: 0 })),
    incomingVehicleOffers: [],
    farmerHistory: {},
    gameTime: { minutes: 0, hours: 8, days: 1, months: 1, years: 2024 },
    scaleOccupiedBy: null,
    lastSavedTime: Date.now(),
    stats: { totalCottonProcessed: 0, totalBalesSold: 0, totalSeedsSold: 0, totalRevenue: 0 }
  });

  const [activeVehicleId, setActiveVehicleId] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>(["Welcome to Cotton Tycoon!"]);
  const [isJcbMoving, setIsJcbMoving] = useState(false);
  const [showFinance, setShowFinance] = useState(false);
  const [showHR, setShowHR] = useState(false);
  const [showMarket, setShowMarket] = useState(false);
  const [showBaleDetails, setShowBaleDetails] = useState(false);
  const [showFarmerHistory, setShowFarmerHistory] = useState<string | null>(null);
  const [showStorageContracts, setShowStorageContracts] = useState(false);
  const [selectedBankId, setSelectedBankId] = useState<string | null>(null);
  const [pendingOfferId, setPendingOfferId] = useState<string | null>(null);
  const [selectedTruckId, setSelectedTruckId] = useState<string | null>(null);
  const [selectedLaborGroupId, setSelectedLaborGroupId] = useState<string | null>(null);
  const [farePerKm, setFarePerKm] = useState<number>(20);

  const isDarkMode = gameState.gameTime.hours >= 20 || gameState.gameTime.hours < 6;

  const addLog = (msg: string) => setLogs(prev => [msg, ...prev].slice(0, 6));

  const toggleJcbMode = (id: string) => {
    setGameState(prev => ({
      ...prev,
      jcbs: prev.jcbs.map(j => {
        if (j.id !== id) return j;
        const modes: ('ECO' | 'NORMAL' | 'POWER')[] = ['ECO', 'NORMAL', 'POWER'];
        const nextIdx = (modes.indexOf(j.mode) + 1) % modes.length;
        return { ...j, mode: modes[nextIdx] };
      })
    }));
  };

  // Offline Income Simulation
  useEffect(() => {
    if (gameState.isAutomated) {
      const now = Date.now();
      const diff = now - gameState.lastSavedTime;
      const secondsPassed = Math.floor(diff / 1000);
      
      if (secondsPassed > 60) { // Only if more than a minute passed
        const cycles = Math.floor(secondsPassed / 10); // Assume 1 cycle every 10s
        const incomePerCycle = 500; // Simplified average profit per cycle
        const totalOfflineIncome = cycles * incomePerCycle;
        
        if (totalOfflineIncome > 0) {
          setGameState(prev => ({
            ...prev,
            money: prev.money + totalOfflineIncome,
            lastSavedTime: now
          }));
          addLog(`Welcome back! Automation earned you ₹${totalOfflineIncome.toLocaleString()} while you were away.`);
        }
      }
    }
    
    // Update lastSavedTime periodically
    const interval = setInterval(() => {
      setGameState(prev => ({ ...prev, lastSavedTime: Date.now() }));
    }, 30000);
    
    return () => clearInterval(interval);
  }, [gameState.isAutomated]);
  useEffect(() => {
    if (!gameState.isAutomated && !gameState.automation.weighment && !gameState.automation.yard && !gameState.automation.jcb) return;
    
    const interval = setInterval(() => {
      // 1. Process vehicles in queue (Weighment & Yard Automation)
      setGameState(prev => {
        let nextScaleOccupiedBy = prev.scaleOccupiedBy;
        const updatedVehicles = prev.vehicles.map(v => {
          if ([VehicleStatus.GROSS_WEIGHING, VehicleStatus.TARE_WEIGHING].includes(v.status) && nextScaleOccupiedBy && nextScaleOccupiedBy !== v.id) {
            return v;
          }

          // Auto-advance status based on specific automation flags
          switch (v.status) {
            case VehicleStatus.ENTERING: 
              if (prev.automation.weighment && !nextScaleOccupiedBy) {
                nextScaleOccupiedBy = v.id;
                return { ...v, status: VehicleStatus.GROSS_WEIGHING };
              }
              return v;
            case VehicleStatus.GROSS_WEIGHING: 
              if (prev.automation.weighment) {
                nextScaleOccupiedBy = null;
                return { ...v, status: VehicleStatus.DUMPING };
              }
              return v;
            case VehicleStatus.DUMPING: 
              if (prev.automation.yard) {
                return { ...v, status: VehicleStatus.MOISTURE_CHECK, moisture: Math.floor(Math.random() * 8) + 4 };
              }
              return v;
            case VehicleStatus.MOISTURE_CHECK: 
              if (prev.automation.yard) {
                return { ...v, status: VehicleStatus.RATE_FIXING, rate: BASE_RATE - (v.moisture > MOISTURE_THRESHOLD ? (v.moisture - MOISTURE_THRESHOLD) * MOISTURE_PENALTY : 0) };
              }
              return v;
            case VehicleStatus.RATE_FIXING: 
              if (prev.automation.yard) {
                return { ...v, status: VehicleStatus.EMPTYING };
              }
              return v;
            case VehicleStatus.EMPTYING: 
              if (prev.automation.weighment && !nextScaleOccupiedBy) {
                nextScaleOccupiedBy = v.id;
                return { ...v, status: VehicleStatus.TARE_WEIGHING, tareWeight: v.type === 'Tractor' ? 1200 : 4500, cottonAmount: v.grossWeight - (v.type === 'Tractor' ? 1200 : 4500) };
              }
              return v;
            case VehicleStatus.TARE_WEIGHING: 
              if (prev.automation.weighment) {
                nextScaleOccupiedBy = null;
                return { ...v, status: VehicleStatus.PATTI_GENERATION };
              }
              return v;
            default: return v;
          }
        });

        return { ...prev, vehicles: updatedVehicles, scaleOccupiedBy: nextScaleOccupiedBy };
      });

      // 2. Start processing if JCB automation is on
      if (gameState.automation.jcb) {
        const idleUnit = gameState.processingUnits.find(u => u.status === 'IDLE');
        if (idleUnit && gameState.cottonDumped > 0) {
          startProcessing();
        }
      }

      // 3. Auto-pay bills (General Automation)
      if (gameState.isAutomated && gameState.money > gameState.unpaidBills && gameState.unpaidBills > 0) {
        payBills();
      }

    }, 2000);

    return () => clearInterval(interval);
  }, [gameState.isAutomated, gameState.automation, gameState.money, gameState.cottonDumped, gameState.unpaidBills]);
  useEffect(() => {
    const interval = setInterval(() => {
      setGameState(prev => {
        const currentDay = prev.gameTime.days + (prev.gameTime.months * 30);
        const validOffers = prev.offers.filter(o => o.expiresAt > currentDay);
        
        if (validOffers.length < 5 && Math.random() > 0.4) {
          const type = Math.random() > 0.6 ? 'BALES' : 'SEEDS';
          // Realistic amounts based on warehouse capacity and production
          const amount = type === 'BALES' 
            ? Math.floor(Math.random() * 50) + 20 
            : Math.floor(Math.random() * 10000) + 5000;
          
          const basePrice = type === 'BALES' ? BALE_PRICE : SEED_PRICE;
          // Price fluctuates based on "market demand" (random but centered)
          const pricePerUnit = basePrice * (0.95 + Math.random() * 0.15);
          const destination = DESTINATIONS[Math.floor(Math.random() * DESTINATIONS.length)];
          
          const newOffer: Offer = {
            id: `off-${Date.now()}`,
            type,
            amount,
            pricePerUnit,
            destination,
            expiresAt: currentDay + Math.floor(Math.random() * 10) + 5
          };
          return { ...prev, offers: [...validOffers, newOffer] };
        }
        return { ...prev, offers: validOffers };
      });
    }, DAY_DURATION * 3);
    return () => clearInterval(interval);
  }, []);

  // Game Time & Bills
  useEffect(() => {
    const interval = setInterval(() => {
      setGameState(prev => {
        let { minutes, hours, days, months, years } = prev.gameTime;
        minutes++;
        
        if (minutes >= 60) {
          minutes = 0;
          hours++;
        }

        if (hours >= 24) {
          hours = 0;
          days++;
          
          // Construction progress
          let construction = prev.warehouseConstruction;
          if (construction) {
            construction = { ...construction, daysRemaining: construction.daysRemaining - 1 };
            if (construction.daysRemaining <= 0) {
              addLog(`Warehouse construction completed! New capacity: ${construction.totalCapacity.toLocaleString()}kg`);
              return {
                ...prev,
                gameTime: { minutes, hours, days, months, years },
                warehouseLevel: prev.warehouseLevel + 1, // Simplified
                warehouseConstruction: null
              };
            }
          }
        }

        if (days > 30) {
          days = 1; months++;
          const loanInterest = prev.loans.reduce((acc, l) => acc + (l.remainingAmount * l.monthlyInterest), 0);
          const totalBills = MONTHLY_BILLS + loanInterest;
          
          const updatedWorkers = prev.workers.map(w => ({
            ...w,
            unpaidSalary: w.unpaidSalary + w.salary,
            efficiency: Math.max(0.2, w.efficiency - 0.1)
          }));

          addLog(`New monthly bills generated: ₹${totalBills.toLocaleString()}. Please pay manually.`);
          return { 
            ...prev, 
            gameTime: { minutes, hours, days, months, years }, 
            unpaidBills: prev.unpaidBills + totalBills,
            workers: updatedWorkers
          };
        }
        if (months > 12) { months = 1; years++; }
        return { ...prev, gameTime: { minutes, hours, days, months, years } };
      });
    }, MINUTE_DURATION);
    return () => clearInterval(interval);
  }, []);

  // Labor Group Release Effect
  useEffect(() => {
    const interval = setInterval(() => {
      setGameState(prev => {
        const currentTime = prev.gameTime.minutes + (prev.gameTime.hours * 60) + (prev.gameTime.days * 1440);
        const updatedGroups = prev.laborGroups.map(lg => {
          if (lg.isBusy && currentTime >= lg.busyUntil) {
            return { ...lg, isBusy: false, busyUntil: 0 };
          }
          return lg;
        });
        return { ...prev, laborGroups: updatedGroups };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Processing & JCB Wear
  useEffect(() => {
    const interval = setInterval(() => {
      setGameState(prev => {
        const currentShift = (prev.gameTime.days % 2 === 0) ? 'Night' : 'Day';
        const activeWorkers = prev.workers.filter(w => w.shift === currentShift);
        const avgEfficiency = activeWorkers.reduce((acc, w) => acc + w.efficiency, 0) / (activeWorkers.length || 1);
        const totalBoost = (activeWorkers.reduce((acc, w) => acc + w.speedBoost, 0) / (activeWorkers.length || 1)) * avgEfficiency;
        
        const avgJcbCondition = prev.jcbs.reduce((acc, j) => acc + j.condition, 0) / (prev.jcbs.length || 1);
        const modeMultiplier = prev.jcbs.reduce((acc, j) => {
          if (j.mode === 'ECO') return acc + 0.7;
          if (j.mode === 'POWER') return acc + 1.5;
          return acc + 1.0;
        }, 0) / (prev.jcbs.length || 1);
        
        const jcbPenalty = (avgJcbCondition < 30 ? 0.5 : 1.0) * modeMultiplier;

        const newUnits = prev.processingUnits.map(unit => {
          if (unit.status === 'PROCESSING') {
            // Machine Efficiency Check
            if (unit.efficiency < 0.1) {
              if (unit.status === 'PROCESSING') {
                addLog(`Machine ${unit.id} stopped due to low efficiency! Repair needed.`);
              }
              return { ...unit, status: 'IDLE' as const, progress: 0 };
            }
            if (unit.efficiency < 0.5 && Math.random() > 0.99) {
              addLog(`Warning: Machine ${unit.id} efficiency is below 50%!`);
            }

            const speed = (100 / (BASE_PROCESSING_TIME / (unit.level * totalBoost * jcbPenalty * unit.efficiency * 100)));
            const newProgress = unit.progress + speed;
            
            // Decrease efficiency over time
            const newEfficiency = Math.max(0, unit.efficiency - 0.0001);

            if (newProgress >= 100) return { ...unit, status: 'IDLE' as const, progress: 0, inputAmount: 0, efficiency: newEfficiency };
            return { ...unit, progress: newProgress, efficiency: newEfficiency };
          }
          return unit;
        });

        const finishedIdx = prev.processingUnits.findIndex((u, i) => u.status === 'PROCESSING' && newUnits[i].status === 'IDLE');
        if (finishedIdx !== -1) {
          const finished = prev.processingUnits[finishedIdx];
          const numBales = Math.floor((finished.inputAmount * LINT_RATIO) / BALE_WEIGHT);
          const seedWeight = finished.inputAmount * SEED_RATIO;
          
          const currentShift = (prev.gameTime.days % 2 === 0) ? 'Night' : 'Day';
          const activeWorker = prev.workers.find(w => w.shift === currentShift) || prev.workers[0];
          const activeJcb = prev.jcbs[0]; // Simplified for now

          const newBales: Bale[] = Array.from({ length: numBales }).map((_, i) => ({
            id: `bale-${Date.now()}-${i}`,
            workerName: activeWorker.name,
            jcbId: activeJcb.id,
            weight: BALE_WEIGHT,
            timestamp: Date.now()
          }));

          const newSeedBatch: SeedBatch = {
            id: `seed-${Date.now()}`,
            workerName: activeWorker.name,
            jcbId: activeJcb.id,
            weight: seedWeight,
            timestamp: Date.now()
          };

          addLog(`Produced ${numBales} Bales and ${Math.floor(seedWeight)}kg Seeds!`);
          return { 
            ...prev, 
            processingUnits: newUnits, 
            bales: [...prev.bales, ...newBales], 
            seeds: [...prev.seeds, newSeedBatch] 
          };
        }
        return { ...prev, processingUnits: newUnits };
      });
    }, 100);
    return () => clearInterval(interval);
  }, []);

  const acceptVehicleOffer = (id: string) => {
    setGameState(prev => {
      const offer = prev.incomingVehicleOffers.find(v => v.id === id);
      if (!offer) return prev;
      return {
        ...prev,
        vehicles: [...prev.vehicles, offer],
        incomingVehicleOffers: prev.incomingVehicleOffers.filter(v => v.id !== id)
      };
    });
    addLog("Vehicle offer accepted!");
  };

  const handleVehicleAction = (id: string) => {
    setGameState(prev => {
      const v = prev.vehicles.find(v => v.id === id);
      if (!v) return prev;
      
      // Labor Group Check for Dumping/Emptying
      if ([VehicleStatus.DUMPING, VehicleStatus.EMPTYING].includes(v.status)) {
        const labor = prev.laborGroups.find(lg => !lg.isBusy);
        if (!labor) {
          addLog("No labor group available for this task!");
          return prev;
        }
      }

      if ([VehicleStatus.GROSS_WEIGHING, VehicleStatus.TARE_WEIGHING].includes(v.status) && prev.scaleOccupiedBy && prev.scaleOccupiedBy !== id) {
        addLog("Scale is busy!"); return prev;
      }

      const newVehicles = prev.vehicles.map(v => {
        if (v.id !== id) return v;
        switch (v.status) {
          case VehicleStatus.ENTERING: return { ...v, status: VehicleStatus.GROSS_WEIGHING };
          case VehicleStatus.GROSS_WEIGHING: return { ...v, status: VehicleStatus.DUMPING };
          case VehicleStatus.DUMPING: return { ...v, status: VehicleStatus.MOISTURE_CHECK, moisture: Math.floor(Math.random() * 10) + 5 };
          case VehicleStatus.MOISTURE_CHECK: return { ...v, status: VehicleStatus.RATE_FIXING, rate: BASE_RATE - (v.moisture > MOISTURE_THRESHOLD ? (v.moisture - MOISTURE_THRESHOLD) * MOISTURE_PENALTY : 0) };
          case VehicleStatus.RATE_FIXING: return { ...v, status: VehicleStatus.EMPTYING };
          case VehicleStatus.EMPTYING: return { ...v, status: VehicleStatus.TARE_WEIGHING, tareWeight: v.type === 'Tractor' ? 1200 : 4500, cottonAmount: v.grossWeight - (v.type === 'Tractor' ? 1200 : 4500) };
          case VehicleStatus.TARE_WEIGHING: return { ...v, status: VehicleStatus.PATTI_GENERATION };
          case VehicleStatus.PATTI_GENERATION: return prev.money >= (v.cottonAmount / 100) * v.rate ? { ...v, status: VehicleStatus.PAYMENT } : v;
          case VehicleStatus.PAYMENT: return { ...v, status: VehicleStatus.COMPLETED };
          default: return v;
        }
      });

      const updatedV = newVehicles.find(v => v.id === id)!;
      
      // Mark labor group as busy if task started
      let updatedLaborGroups = prev.laborGroups;
      if ([VehicleStatus.DUMPING, VehicleStatus.EMPTYING].includes(v.status)) {
        const laborIdx = prev.laborGroups.findIndex(lg => !lg.isBusy);
        if (laborIdx !== -1) {
          const duration = 10; // 10 game minutes
          const busyUntil = prev.gameTime.minutes + (prev.gameTime.hours * 60) + (prev.gameTime.days * 1440) + duration;
          updatedLaborGroups = [...prev.laborGroups];
          updatedLaborGroups[laborIdx] = { ...updatedLaborGroups[laborIdx], isBusy: true, busyUntil };
        }
      }

      let scale = [VehicleStatus.GROSS_WEIGHING, VehicleStatus.TARE_WEIGHING].includes(updatedV.status) ? id : (prev.scaleOccupiedBy === id ? null : prev.scaleOccupiedBy);

      if (updatedV.status === VehicleStatus.COMPLETED) {
        const cost = (updatedV.cottonAmount / 100) * updatedV.rate;
        const totalWeight = prev.cottonDumped + (prev.seeds.reduce((acc, s) => acc + s.weight, 0)) + (prev.bales.length * BALE_WEIGHT);
        const capacity = prev.warehouseLevel * WAREHOUSE_CAPACITY_PER_LEVEL;
        
        if (totalWeight + updatedV.cottonAmount > capacity) { addLog("Warehouse full!"); return prev; }
        
        addLog(`Paid ₹${cost.toLocaleString()} to ${updatedV.farmerName} for ${updatedV.cottonAmount}kg cotton.`);
        
        const historyEntry: FarmerHistory = {
          villageName: updatedV.villageName,
          amount: updatedV.cottonAmount,
          date: `${prev.gameTime.days}/${prev.gameTime.months}/${prev.gameTime.years}`,
          time: `${prev.gameTime.hours}:${prev.gameTime.minutes.toString().padStart(2, '0')}`
        };

        const newHistory = { ...prev.farmerHistory };
        if (!newHistory[updatedV.farmerName]) newHistory[updatedV.farmerName] = [];
        newHistory[updatedV.farmerName].push(historyEntry);

        return { 
          ...prev, 
          money: prev.money - cost, 
          cottonDumped: prev.cottonDumped + updatedV.cottonAmount, 
          vehicles: prev.vehicles.filter(v => v.id !== id), 
          scaleOccupiedBy: null,
          farmerHistory: newHistory,
          laborGroups: updatedLaborGroups
        };
      }
      return { ...prev, vehicles: newVehicles, scaleOccupiedBy: scale, laborGroups: updatedLaborGroups };
    });
  };

  const rejectVehicle = (id: string) => {
    setGameState(prev => {
      const v = prev.vehicles.find(v => v.id === id);
      if (!v) return prev;
      addLog(`Farmer ${v.farmerName}'s vehicle rejected due to high moisture.`);
      return {
        ...prev,
        vehicles: prev.vehicles.filter(v => v.id !== id),
        scaleOccupiedBy: prev.scaleOccupiedBy === id ? null : prev.scaleOccupiedBy
      };
    });
    setActiveVehicleId(null);
  };

  const negotiateRate = (id: string) => {
    setGameState(prev => ({
      ...prev,
      vehicles: prev.vehicles.map(v => {
        if (v.id !== id || v.negotiationCount >= 3) return v;
        const success = Math.random() > 0.5;
        if (success) {
          addLog(`Negotiation successful with ${v.farmerName}! Rate lowered.`);
          return { ...v, rate: v.rate - 200, negotiationCount: v.negotiationCount + 1 };
        }
        addLog(`${v.farmerName} refused to lower the rate.`);
        return { ...v, negotiationCount: v.negotiationCount + 1 };
      })
    }));
  };

  const takeLoan = (bankId: string, amount: number) => {
    const bank = BANKS.find(b => b.id === bankId);
    if (!bank || amount > bank.maxLoan) return;
    
    const existingLoan = gameState.loans.find(l => l.bankId === bankId);
    if (existingLoan) {
      addLog(`You already have an active loan from ${bank.name}!`);
      return;
    }
    
    const newLoan: Loan = {
      id: `l-${Date.now()}`,
      bankId,
      amount,
      remainingAmount: amount,
      monthlyInterest: bank.interestRate
    };
    
    setGameState(prev => ({
      ...prev,
      money: prev.money + amount,
      loans: [...prev.loans, newLoan]
    }));
    addLog(`Loan of ₹${amount.toLocaleString()} taken from ${bank.name}`);
  };

  const acceptOffer = (offerId: string) => {
    setPendingOfferId(offerId);
  };

  const finalizeOffer = () => {
    if (!pendingOfferId || !selectedTruckId || !selectedLaborGroupId) return;

    setGameState(prev => {
      const offer = prev.offers.find(o => o.id === pendingOfferId);
      const truck = TRUCK_OPTIONS.find(t => t.id === selectedTruckId);
      const labor = LABOR_GROUPS.find(l => l.id === selectedLaborGroupId);
      
      if (!offer || !truck || !labor) return prev;
      
      const inventory = offer.type === 'BALES' ? prev.bales.length : prev.seeds.reduce((acc, s) => acc + s.weight, 0);
      if (inventory < offer.amount) {
        addLog(`Not enough ${offer.type.toLowerCase()} for this offer!`);
        return prev;
      }

      const distance = Math.floor(Math.random() * 500) + 100; // Random distance for realism
      const transportCost = distance * farePerKm;
      const laborCost = offer.amount * labor.costPerUnit;
      
      // Driver Approval check
      const driverApproved = Math.random() > 0.15; // 85% chance of approval
      if (!driverApproved) {
        addLog(`Driver rejected the shipment to ${offer.destination}! Try another truck or fare.`);
        return prev;
      }

      const revenue = offer.amount * offer.pricePerUnit;
      const profit = revenue - transportCost - laborCost;

      if (prev.money < (transportCost + laborCost)) {
        addLog("Not enough money to cover transport and labor costs!");
        return prev;
      }

      const newBales = offer.type === 'BALES' ? prev.bales.slice(0, prev.bales.length - offer.amount) : prev.bales;
      
      // Better seed reduction logic
      let remainingToSell = offer.amount;
      const updatedSeeds = offer.type === 'SEEDS' ? prev.seeds.map(s => {
        if (remainingToSell <= 0) return s;
        const sellAmount = Math.min(s.weight, remainingToSell);
        remainingToSell -= sellAmount;
        return { ...s, weight: s.weight - sellAmount };
      }).filter(s => s.weight > 0) : prev.seeds;

      addLog(`Sold ${offer.amount} ${offer.type.toLowerCase()} to ${offer.destination}! Profit: ₹${profit.toLocaleString()}`);
      
      return {
        ...prev,
        money: prev.money + profit,
        bales: newBales,
        seeds: updatedSeeds,
        offers: prev.offers.filter(o => o.id !== pendingOfferId),
        stats: {
          ...prev.stats,
          totalRevenue: prev.stats.totalRevenue + revenue,
          totalBalesSold: offer.type === 'BALES' ? prev.stats.totalBalesSold + offer.amount : prev.stats.totalBalesSold,
          totalSeedsSold: offer.type === 'SEEDS' ? prev.stats.totalSeedsSold + offer.amount : prev.stats.totalSeedsSold
        }
      };
    });

    setPendingOfferId(null);
    setSelectedTruckId(null);
    setSelectedLaborGroupId(null);
  };

  // Dynamic Worker Assignment
  const getJcbDriver = () => {
    const shiftHours = 6;
    const totalHours = gameState.gameTime.hours + (gameState.gameTime.days * 24);
    const workerIdx = Math.floor(totalHours / shiftHours) % Math.max(1, gameState.workers.length);
    return gameState.workers[workerIdx];
  };

  const getWeighbridgeWorker = () => {
    const shiftHours = 8;
    const totalHours = gameState.gameTime.hours + (gameState.gameTime.days * 24);
    const workerIdx = Math.floor(totalHours / shiftHours) % Math.max(1, gameState.workers.length);
    return gameState.workers[workerIdx];
  };
  const startConstruction = (contractId: string) => {
    const contract = STORAGE_CONTRACTS.find(c => c.id === contractId);
    if (!contract || gameState.money < contract.cost) return;

    setGameState(prev => ({
      ...prev,
      money: prev.money - contract.cost,
      warehouseConstruction: {
        daysRemaining: contract.days,
        type: contract.name,
        totalCapacity: contract.capacity
      }
    }));
    addLog(`Started warehouse expansion with ${contract.name}`);
    setShowStorageContracts(false);
  };

  const fireWorker = (id: string) => {
    setGameState(prev => ({
      ...prev,
      workers: prev.workers.filter(w => w.id !== id)
    }));
    addLog("Worker fired!");
  };

  const hireWorker = () => {
    if (gameState.money >= WORKER_HIRE_COST && gameState.workers.length < WORKER_NAMES.length) {
      const nextName = WORKER_NAMES[gameState.workers.length];
      const newWorker: Worker = {
        id: `w-${gameState.workers.length}`,
        name: nextName,
        shift: gameState.workers.length % 2 === 0 ? 'Day' : 'Night',
        salary: INITIAL_SALARY,
        unpaidSalary: 0,
        efficiency: 1.0,
        isPresent: true,
        speedBoost: 1.0,
        lastClickTime: 0
      };
      setGameState(prev => ({
        ...prev,
        money: prev.money - WORKER_HIRE_COST,
        workers: [...prev.workers, newWorker]
      }));
      addLog(`Hired ${nextName}!`);
    }
  };

  const payWorker = (id: string, amount: number) => {
    setGameState(prev => {
      const worker = prev.workers.find(w => w.id === id);
      if (!worker || prev.money < amount) return prev;
      
      const newUnpaid = Math.max(0, worker.unpaidSalary - amount);
      const efficiencyGain = (amount / (worker.salary || 1)) * 0.2;
      
      return {
        ...prev,
        money: prev.money - amount,
        workers: prev.workers.map(w => w.id === id ? { 
          ...w, 
          unpaidSalary: newUnpaid,
          efficiency: Math.min(1.2, w.efficiency + efficiencyGain)
        } : w)
      };
    });
  };

  const buyJcb = () => {
    if (gameState.money >= NEW_JCB_COST && gameState.jcbs.length < MAX_JCBS) {
      const newJcb: JCB = {
        id: `jcb-${gameState.jcbs.length + 1}`,
        name: `JCB ${gameState.jcbs.length + 1}`,
        condition: 100,
        efficiency: 1.0,
        mode: 'NORMAL'
      };
      setGameState(prev => ({
        ...prev,
        money: prev.money - NEW_JCB_COST,
        jcbs: [...prev.jcbs, newJcb]
      }));
      addLog("New JCB added to the fleet!");
    }
  };

  const buyNewMachine = () => {
    if (gameState.money >= NEW_MACHINE_COST && gameState.processingUnits.length < MAX_MACHINES) {
      setGameState(prev => ({
        ...prev,
        money: prev.money - NEW_MACHINE_COST,
        processingUnits: [...prev.processingUnits, { id: (prev.processingUnits.length + 1).toString(), status: 'IDLE', inputAmount: 0, progress: 0, level: 1 }]
      }));
      addLog("New processing machine installed!");
    }
  };

  const startProcessing = (startType: 'QUICK' | 'STANDARD' | 'CAREFUL' = 'STANDARD') => {
    const avgCondition = gameState.jcbs.reduce((acc, j) => acc + j.condition, 0) / (gameState.jcbs.length || 1);
    
    // Storage Capacity Check
    const totalWeight = gameState.cottonDumped + (gameState.seeds.reduce((acc, s) => acc + s.weight, 0)) + (gameState.bales.length * BALE_WEIGHT);
    const capacity = gameState.warehouseLevel * WAREHOUSE_CAPACITY_PER_LEVEL;
    if (totalWeight >= capacity) {
      addLog("Production stopped: Warehouse is full!");
      return;
    }

    // Labor Group Check
    const labor = gameState.laborGroups.find(lg => !lg.isBusy);
    if (!labor) {
      addLog("No labor group available for processing!");
      return;
    }

    if (gameState.cottonDumped > 0 && avgCondition > 0) {
      setIsJcbMoving(true);
      
      let speedMult = 1.0;
      let wearMult = 1.0;
      
      if (startType === 'QUICK') { speedMult = 1.5; wearMult = 2.0; }
      if (startType === 'CAREFUL') { speedMult = 0.7; wearMult = 0.5; }

      const transferTime = (1000 / gameState.jcbs.length) / speedMult;
      
      setTimeout(() => {
        setIsJcbMoving(false);
        setGameState(prev => {
          const idx = prev.processingUnits.findIndex(u => u.status === 'IDLE');
          if (idx === -1) return prev;
          const amountToProcess = Math.min(prev.cottonDumped, PROCESSING_CAPACITY);
          const units = [...prev.processingUnits];
          units[idx] = { ...units[idx], status: 'PROCESSING', inputAmount: amountToProcess, progress: 0 };
          
          const updatedJcbs = prev.jcbs.map(j => {
            let modeWearMult = 1.0;
            if (j.mode === 'ECO') modeWearMult = 0.5;
            if (j.mode === 'POWER') modeWearMult = 2.0;
            return {
              ...j,
              condition: Math.max(0, j.condition - (JCB_WEAR_PER_USE / prev.jcbs.length) * modeWearMult * wearMult)
            };
          });

          // Mark labor group as busy
          const laborIdx = prev.laborGroups.findIndex(lg => !lg.isBusy);
          let updatedLaborGroups = prev.laborGroups;
          if (laborIdx !== -1) {
            const duration = 15; // 15 game minutes
            const busyUntil = prev.gameTime.minutes + (prev.gameTime.hours * 60) + (prev.gameTime.days * 1440) + duration;
            updatedLaborGroups = [...prev.laborGroups];
            updatedLaborGroups[laborIdx] = { ...updatedLaborGroups[laborIdx], isBusy: true, busyUntil };
          }

          return { ...prev, cottonDumped: prev.cottonDumped - amountToProcess, processingUnits: units, jcbs: updatedJcbs, laborGroups: updatedLaborGroups };
        });
      }, transferTime);
    } else if (avgCondition <= 0) addLog("JCB fleet needs repair!");
    else if (gameState.cottonDumped <= 0) addLog("No cotton in yard to process!");
  };

  const repairJcb = (id: string) => {
    if (gameState.money >= JCB_MAINTENANCE_COST) {
      setGameState(prev => ({
        ...prev,
        money: prev.money - JCB_MAINTENANCE_COST,
        jcbs: prev.jcbs.map(j => j.id === id ? { ...j, condition: 100 } : j)
      }));
      addLog("JCB repaired to perfect condition!");
    }
  };

  const repairMachine = (id: string) => {
    const cost = 50000;
    if (gameState.money < cost) {
      addLog("Not enough money to repair machine!");
      return;
    }
    setGameState(prev => ({
      ...prev,
      money: prev.money - cost,
      processingUnits: prev.processingUnits.map(u => u.id === id ? { ...u, efficiency: 1.0 } : u)
    }));
    addLog(`Machine ${id} repaired for ₹${cost.toLocaleString()}!`);
  };

  const payBills = () => {
    if (gameState.money >= gameState.unpaidBills && gameState.unpaidBills > 0) {
      setGameState(prev => ({
        ...prev,
        money: prev.money - prev.unpaidBills,
        unpaidBills: 0
      }));
      addLog("All pending bills and interests paid!");
    } else if (gameState.unpaidBills === 0) {
      addLog("No pending bills!");
    } else {
      addLog("Not enough money to pay bills!");
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      if (gameState.incomingVehicleOffers.length < 5) {
        const type = VEHICLE_TYPES[Math.floor(Math.random() * 2)];
        const v: Vehicle = {
          id: Math.random().toString(36).substr(2, 4).toUpperCase(), 
          type: type.type,
          farmerName: FARMER_NAMES[Math.floor(Math.random() * FARMER_NAMES.length)],
          villageName: VILLAGE_NAMES[Math.floor(Math.random() * VILLAGE_NAMES.length)],
          grossWeight: Math.floor(Math.random() * (type.maxWeight - type.minWeight) + type.minWeight),
          tareWeight: 0, moisture: 0, 
          rate: BASE_RATE + (Math.floor(Math.random() * 500) - 250), // Non-negotiable fixed rate
          status: VehicleStatus.ENTERING, arrivalTime: Date.now(), cottonAmount: 0, negotiationCount: 0
        };
        setGameState(prev => ({ ...prev, incomingVehicleOffers: [...prev.incomingVehicleOffers, v] }));
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [gameState.incomingVehicleOffers.length]);

  return (
    <div className={`min-h-screen font-sans overflow-hidden flex flex-col transition-colors duration-500 ${isDarkMode ? 'bg-[#111827] text-white' : 'bg-[#F3F4F6] text-[#1F2937]'}`}>
      {/* Top Bar */}
      <div className={`${isDarkMode ? 'bg-[#1F2937] border-[#374151]' : 'bg-white border-[#1F2937]'} border-b-4 p-4 flex justify-between items-center shadow-sm z-50 transition-colors`}>
        <div className="flex items-center gap-4">
          <div className="bg-[#F59E0B] p-2 rounded-xl border-2 border-[#1F2937]"><Factory size={24} /></div>
          <h1 className="text-2xl font-black uppercase tracking-tighter">Cotton Tycoon</h1>
        </div>
        <div className="flex gap-4">
          <div className={`px-4 py-1 rounded-full border-2 border-[#1F2937] flex items-center gap-2 font-bold transition-colors ${isDarkMode ? 'bg-[#78350F] text-yellow-100' : 'bg-[#FEF3C7]'}`}>
            <Coins className={isDarkMode ? 'text-yellow-300' : 'text-[#D97706]'} size={18} /> ₹{gameState.money.toLocaleString()}
          </div>
          <div className={`px-4 py-1 rounded-full border-2 border-[#1F2937] flex items-center gap-2 font-bold transition-colors ${isDarkMode ? 'bg-[#0C4A6E] text-blue-100' : 'bg-[#E0F2FE]'}`}>
            <Clock className={isDarkMode ? 'text-blue-300' : 'text-[#0284C7]'} size={18} /> 
            <span>{gameState.gameTime.hours.toString().padStart(2, '0')}:{gameState.gameTime.minutes.toString().padStart(2, '0')}</span>
            <span className="opacity-40 ml-1">D{gameState.gameTime.days} M{gameState.gameTime.months} Y{gameState.gameTime.years}</span>
          </div>
          {gameState.unpaidBills > 0 && (
            <button onClick={payBills} className="bg-red-500 text-white px-4 py-1 rounded-full border-2 border-[#1F2937] flex items-center gap-2 font-bold shadow-[0_2px_0_0_#1F2937] active:translate-y-0.5 active:shadow-none">
              <Receipt size={16} /> Pay ₹{gameState.unpaidBills.toLocaleString()}
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 grid grid-cols-12 overflow-hidden">
        {/* Left: Queue */}
        <div className={`col-span-2 border-r-4 ${isDarkMode ? 'bg-[#1F2937] border-[#374151]' : 'bg-white border-[#1F2937]'} overflow-y-auto p-4 space-y-6 transition-colors`}>
          <div className="space-y-4">
            <h2 className="font-black uppercase text-xs opacity-50 flex items-center gap-2"><Sun size={14} /> Incoming Offers</h2>
            <AnimatePresence>
              {gameState.incomingVehicleOffers.map(v => (
                <motion.div key={v.id} layout initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
                  className={`p-3 rounded-xl border-2 transition-all ${isDarkMode ? 'bg-[#374151] border-[#4B5563]' : 'bg-white border-[#1F2937]'} shadow-[0_4px_0_0_#1F2937] hover:-translate-y-1`}>
                  <div className="flex justify-between text-[10px] font-black"><span>{v.villageName}</span><span>{v.farmerName}</span></div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-[10px] font-black">₹{v.rate.toLocaleString()}</span>
                    <button onClick={() => acceptVehicleOffer(v.id)} className="bg-[#10B981] text-white px-2 py-0.5 rounded text-[8px] font-black uppercase">Accept</button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="space-y-4">
            <h2 className="font-black uppercase text-xs opacity-50 flex items-center gap-2"><Truck size={14} /> In Yard</h2>
            <AnimatePresence>
              {gameState.vehicles.map(v => (
                <motion.div key={v.id} layout initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} onClick={() => setActiveVehicleId(v.id)}
                  className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${activeVehicleId === v.id ? 'bg-[#F59E0B] border-[#1F2937] shadow-none translate-y-1' : (isDarkMode ? 'bg-[#374151] border-[#4B5563]' : 'bg-white border-[#1F2937]') + ' shadow-[0_4px_0_0_#1F2937] hover:-translate-y-1'}`}>
                  <div className="flex justify-between text-[10px] font-black"><span>{v.villageName}</span><span>{v.farmerName}</span></div>
                  <div className="text-[8px] font-bold mt-1 uppercase opacity-60">{v.status.replace('_', ' ')}</div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Center: Factory Map */}
        <div className={`col-span-7 relative overflow-hidden p-8 transition-colors ${isDarkMode ? 'bg-[#064E3B]' : 'bg-[#ECFDF5]'}`}>
          <div className={`absolute inset-0 opacity-10 pointer-events-none ${isDarkMode ? 'invert' : ''}`} style={{ backgroundImage: 'radial-gradient(#1F2937 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
          
          <div className={`absolute top-10 left-1/2 -translate-x-1/2 w-48 h-24 border-4 rounded-2xl flex flex-col items-center justify-center shadow-[0_8px_0_0_#1F2937] transition-colors ${isDarkMode ? 'bg-[#475569] border-[#334155]' : 'bg-[#94A3B8] border-[#1F2937]'}`}>
            <span className="text-[10px] font-black uppercase">Weighbridge</span>
            <div className="flex items-center gap-1">
              <span className="text-[8px] font-bold opacity-60">Operator: {getWeighbridgeWorker()?.name || 'None'}</span>
              <button onClick={() => setShowHR(true)} className={`text-[6px] font-black underline uppercase ${isDarkMode ? 'text-blue-300' : 'text-blue-800'}`}>Hire</button>
            </div>
            {gameState.scaleOccupiedBy ? <motion.div animate={{ y: [0, -2, 0] }} transition={{ repeat: Infinity }}><Truck size={32} /></motion.div> : <Scale size={32} className="opacity-20" />}
          </div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 grid grid-cols-4 gap-4">
            {gameState.processingUnits.map((u, i) => (
              <div key={u.id} className={`w-28 h-40 border-4 rounded-[24px] p-3 flex flex-col items-center shadow-[0_6px_0_0_#1F2937] transition-colors ${isDarkMode ? 'bg-[#1F2937] border-[#374151]' : 'bg-white border-[#1F2937]'}`}>
                <Factory size={24} className={u.status === 'PROCESSING' ? 'animate-bounce' : ''} />
                <span className="text-[8px] font-black mt-1">UNIT {u.id}</span>
                <div className="mt-1 text-[8px] font-bold flex flex-col items-center">
                  <span className={u.efficiency < 0.5 ? 'text-red-500' : 'text-green-500'}>Eff: {Math.floor(u.efficiency * 100)}%</span>
                  {u.efficiency < 0.1 ? (
                    <button onClick={() => repairMachine(u.id)} className="bg-red-500 text-white px-2 py-0.5 rounded text-[6px] font-black uppercase mt-1">Repair (₹50k)</button>
                  ) : (
                    u.efficiency < 0.5 && <span className="text-[6px] text-yellow-500 animate-pulse">LOW EFFICIENCY</span>
                  )}
                </div>
                <div className="w-full h-2 bg-gray-200 rounded-full mt-auto border-2 border-[#1F2937] overflow-hidden">
                  <motion.div className="h-full bg-[#3B82F6]" animate={{ width: `${u.progress}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className={`absolute bottom-10 left-10 w-40 h-40 border-4 border-dashed border-[#1F2937] rounded-3xl flex flex-col items-center justify-center transition-colors ${isDarkMode ? 'bg-[#D97706]/10' : 'bg-[#D97706]/20'}`}>
            <span className="text-[10px] font-black uppercase opacity-40">Cotton Yard</span>
            <p className="font-black text-xl">{gameState.cottonDumped.toLocaleString()}kg</p>
            <AnimatePresence>
              {isJcbMoving && <motion.div initial={{ x: 0 }} animate={{ x: [0, 100, 0] }} className="absolute"><Zap size={40} className="text-yellow-500" /></motion.div>}
            </AnimatePresence>
          </div>

          <div className="absolute bottom-10 right-10 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[8px] font-black uppercase opacity-50">JCB Start Options</span>
              <div className="flex gap-1">
                <button onClick={() => startProcessing('QUICK')} className="bg-red-500 text-white p-2 rounded-lg shadow-[0_2px_0_0_#000] active:translate-y-0.5 active:shadow-none font-black uppercase text-[8px]">Quick</button>
                <button onClick={() => startProcessing('STANDARD')} className="bg-[#1F2937] text-white p-2 rounded-lg shadow-[0_2px_0_0_#000] active:translate-y-0.5 active:shadow-none font-black uppercase text-[8px]">Std</button>
                <button onClick={() => startProcessing('CAREFUL')} className="bg-green-600 text-white p-2 rounded-lg shadow-[0_2px_0_0_#000] active:translate-y-0.5 active:shadow-none font-black uppercase text-[8px]">Careful</button>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowFinance(!showFinance)} className="flex-1 bg-[#10B981] text-white p-4 rounded-2xl shadow-[0_4px_0_0_#065F46] active:translate-y-1 active:shadow-none font-black uppercase text-xs flex items-center gap-2">
                <Landmark size={16} /> Finance
              </button>
              <button onClick={() => setShowHR(!showHR)} className="flex-1 bg-[#3B82F6] text-white p-4 rounded-2xl shadow-[0_4px_0_0_#1E3A8A] active:translate-y-1 active:shadow-none font-black uppercase text-xs flex items-center gap-2">
                <Users size={16} /> HR
              </button>
              <button onClick={() => setShowMarket(!showMarket)} className="flex-1 bg-[#F59E0B] text-white p-4 rounded-2xl shadow-[0_4px_0_0_#92400E] active:translate-y-1 active:shadow-none font-black uppercase text-xs flex items-center gap-2">
                <TrendingUp size={16} /> Market
              </button>
            </div>
          </div>

          <AnimatePresence>
            {activeVehicleId && (
              <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="absolute bottom-32 left-1/2 -translate-x-1/2 w-80 bg-white border-4 border-[#1F2937] p-6 rounded-[40px] shadow-[0_12px_0_0_#1F2937]">
                {(() => {
                  const v = gameState.vehicles.find(v => v.id === activeVehicleId);
                  if (!v) return null;
                  return (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="font-black uppercase text-sm">{v.status.replace('_', ' ')}</h3>
                        <div className="text-right">
                          <p className="text-[10px] font-black uppercase leading-tight">{v.farmerName}</p>
                          <p className="text-[8px] font-bold opacity-50 uppercase leading-tight">{v.villageName} | {v.type}</p>
                          <button onClick={() => setShowFarmerHistory(v.farmerName)} className="text-[8px] font-black text-blue-600 underline uppercase">View History</button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                        <div className="bg-gray-100 p-2 rounded-xl">TRUCK WT: {v.grossWeight}kg</div>
                        <div className="bg-gray-100 p-2 rounded-xl">RATE: ₹{v.rate || '--'}</div>
                        {v.moisture > 0 && <div className="bg-blue-50 text-blue-700 p-2 rounded-xl col-span-2 flex justify-between"><span>MOISTURE:</span> <span>{v.moisture}%</span></div>}
                      </div>
                      <div className="flex flex-col gap-2">
                        {v.status === VehicleStatus.PAYMENT && (v.cottonAmount / 100) * v.rate > 20000000 && (
                          <button onClick={() => { addLog("Online payment initiated..."); handleVehicleAction(v.id); }} className="w-full bg-blue-600 text-white py-2 rounded-xl font-black text-[10px] uppercase flex items-center justify-center gap-1"><CreditCard size={12} /> Pay Online</button>
                        )}
                        <div className="flex gap-2">
                          {v.status === VehicleStatus.RATE_FIXING && v.negotiationCount < 3 && (
                            <button onClick={() => negotiateRate(v.id)} className="flex-1 bg-[#FCD34D] border-2 border-[#1F2937] py-2 rounded-xl font-black text-[10px] uppercase flex items-center justify-center gap-1"><Gavel size={12} /> Negotiate</button>
                          )}
                          {(v.status === VehicleStatus.MOISTURE_CHECK || v.status === VehicleStatus.RATE_FIXING) && (
                            <button onClick={() => rejectVehicle(v.id)} className="flex-1 bg-red-500 text-white border-2 border-[#1F2937] py-2 rounded-xl font-black text-[10px] uppercase flex items-center justify-center gap-1"><AlertTriangle size={12} /> Reject</button>
                          )}
                          <button onClick={() => handleVehicleAction(v.id)} className="flex-1 bg-[#1F2937] text-white py-2 rounded-xl font-black text-[10px] uppercase flex items-center justify-center gap-1">
                            {v.status === VehicleStatus.PAYMENT ? 'Pay Cash' : 'Next'} <ChevronRight size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

          <div className={`col-span-3 border-l-4 ${isDarkMode ? 'bg-[#1F2937] border-[#374151]' : 'bg-white border-[#1F2937]'} p-4 space-y-6 overflow-y-auto transition-colors`}>
            <div className="space-y-4">
              <h2 className="font-black uppercase text-xs flex items-center gap-2"><Zap size={14} /> Automation</h2>
              <div className="grid grid-cols-1 gap-2">
                <div className={`p-3 border-2 rounded-xl flex justify-between items-center ${isDarkMode ? 'bg-[#374151] border-[#4B5563]' : 'bg-gray-50 border-[#1F2937]'}`}>
                  <span className="text-[10px] font-black uppercase">General Auto</span>
                  <button onClick={() => setGameState(prev => ({ ...prev, isAutomated: !prev.isAutomated }))} className={`w-10 h-5 rounded-full border-2 border-[#1F2937] relative transition-colors ${gameState.isAutomated ? 'bg-[#10B981]' : 'bg-gray-300'}`}>
                    <motion.div className="absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full border border-[#1F2937]" animate={{ x: gameState.isAutomated ? 20 : 0 }} />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'weighment', label: 'Scale' },
                    { key: 'yard', label: 'Yard' },
                    { key: 'jcb', label: 'JCB' }
                  ].map(auto => (
                    <div key={auto.key} className={`p-2 border-2 rounded-xl flex flex-col items-center gap-1 ${isDarkMode ? 'bg-[#374151] border-[#4B5563]' : 'bg-gray-50 border-[#1F2937]'}`}>
                      <span className="text-[8px] font-black uppercase">{auto.label}</span>
                      <button onClick={() => setGameState(prev => ({ ...prev, automation: { ...prev.automation, [auto.key]: !prev.automation[auto.key as keyof typeof prev.automation] } }))} 
                        className={`w-8 h-4 rounded-full border-2 border-[#1F2937] relative transition-colors ${gameState.automation[auto.key as keyof typeof gameState.automation] ? 'bg-[#10B981]' : 'bg-gray-300'}`}>
                        <motion.div className="absolute top-0.25 left-0.25 w-2.5 h-2.5 bg-white rounded-full border border-[#1F2937]" animate={{ x: gameState.automation[auto.key as keyof typeof gameState.automation] ? 14 : 0 }} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-black uppercase text-xs flex items-center gap-2"><Users size={14} /> Labor Groups</h2>
              <div className="space-y-2">
                {gameState.laborGroups.map(lg => (
                  <div key={lg.id} className={`p-2 border-2 rounded-xl flex justify-between items-center ${isDarkMode ? 'bg-[#374151] border-[#4B5563]' : 'bg-gray-50 border-[#1F2937]'}`}>
                    <div>
                      <p className="text-[10px] font-black uppercase">{lg.name}</p>
                      <p className="text-[8px] font-bold opacity-50">₹{lg.costPerUnit}/unit</p>
                    </div>
                    <div className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase border-2 border-[#1F2937] ${lg.isBusy ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
                      {lg.isBusy ? 'Busy' : 'Idle'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-black uppercase text-xs flex items-center gap-2"><Wrench size={14} /> Fleet & Factory</h2>
              <div className="grid grid-cols-1 gap-2">
                <div className={`p-3 border-2 rounded-xl ${isDarkMode ? 'bg-[#374151] border-[#4B5563]' : 'bg-gray-50 border-[#1F2937]'}`}>
                  <div className="flex justify-between text-[10px] font-black uppercase mb-1">
                    <span>JCB Fleet ({gameState.jcbs.length})</span>
                    <button onClick={() => setShowHR(true)} className={`text-[8px] font-black underline ${isDarkMode ? 'text-blue-300' : 'text-blue-600'}`}>Hire Driver</button>
                  </div>
                  <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                    {gameState.jcbs.map(j => (
                      <div key={j.id} className="flex flex-col gap-1">
                        <div className="flex justify-between text-[8px] font-bold uppercase">
                          <span>{j.name} | Driver: {getJcbDriver()?.name || 'None'}</span>
                          <span>{Math.floor(j.condition)}%</span>
                        </div>
                        <div className="h-1.5 bg-gray-200 rounded-full border border-[#1F2937] overflow-hidden flex">
                          <motion.div className={`h-full ${j.condition < 30 ? 'bg-red-500' : 'bg-yellow-400'}`} animate={{ width: `${j.condition}%` }} />
                        </div>
                        <div className="flex gap-2 mt-2">
                          <button onClick={() => repairJcb(j.id)} className={`border border-[#1F2937] py-0.5 rounded text-[6px] font-black uppercase self-end px-2 ${isDarkMode ? 'bg-[#4B5563]' : 'bg-white'}`}>Repair</button>
                          <button onClick={() => toggleJcbMode(j.id)} className="bg-[#1F2937] text-white border border-[#1F2937] py-0.5 rounded text-[6px] font-black uppercase self-end px-2">{j.mode}</button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button onClick={buyJcb} disabled={gameState.jcbs.length >= MAX_JCBS} className={`w-full border-2 border-[#1F2937] py-1 rounded-lg text-[8px] font-black uppercase disabled:opacity-30 mt-2 ${isDarkMode ? 'bg-[#4B5563]' : 'bg-white'}`}>+ Buy JCB</button>
                </div>
                <div className={`p-3 border-2 rounded-xl ${isDarkMode ? 'bg-[#374151] border-[#4B5563]' : 'bg-gray-50 border-[#1F2937]'}`}>
                  <div className="flex justify-between text-[10px] font-black uppercase mb-1"><span>Machines ({gameState.processingUnits.length})</span></div>
                  <button onClick={buyNewMachine} disabled={gameState.processingUnits.length >= MAX_MACHINES} className={`w-full border-2 border-[#1F2937] py-1 rounded-lg text-[8px] font-black uppercase disabled:opacity-30 ${isDarkMode ? 'bg-[#4B5563]' : 'bg-white'}`}>+ New Machine</button>
                </div>
                <div className={`p-3 border-2 rounded-xl ${isDarkMode ? 'bg-[#374151] border-[#4B5563]' : 'bg-gray-50 border-[#1F2937]'}`}>
                  <div className="flex justify-between text-[10px] font-black uppercase mb-1"><span>Warehouse (Lv.{gameState.warehouseLevel})</span></div>
                  <div className="flex justify-between text-[8px] font-bold opacity-60 mb-1">
                    <span>{(gameState.warehouseLevel * WAREHOUSE_CAPACITY_PER_LEVEL).toLocaleString()} kg Capacity</span>
                    <span>{Math.floor(gameState.cottonDumped + (gameState.seeds.reduce((acc, s) => acc + s.weight, 0)) + (gameState.bales.length * BALE_WEIGHT)).toLocaleString()} kg Total</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full border border-[#1F2937] overflow-hidden mb-2">
                    <motion.div className="h-full bg-green-500" animate={{ width: `${((gameState.cottonDumped + (gameState.seeds.reduce((acc, s) => acc + s.weight, 0)) + (gameState.bales.length * BALE_WEIGHT)) / (gameState.warehouseLevel * WAREHOUSE_CAPACITY_PER_LEVEL)) * 100}%` }} />
                  </div>
                  {gameState.warehouseConstruction ? (
                    <div className="bg-blue-50 p-2 rounded-lg border border-blue-200">
                      <p className="text-[8px] font-black uppercase text-blue-800">Construction: {gameState.warehouseConstruction.type}</p>
                      <p className="text-[10px] font-bold text-blue-600">{gameState.warehouseConstruction.daysRemaining} days left</p>
                    </div>
                  ) : (
                    <button 
                      onClick={() => {
                        if (gameState.warehouseLevel * WAREHOUSE_CAPACITY_PER_LEVEL >= 1000000) {
                          setShowStorageContracts(true);
                        } else {
                          if (gameState.money >= WAREHOUSE_UPGRADE_COST) {
                            setGameState(prev => ({ ...prev, money: prev.money - WAREHOUSE_UPGRADE_COST, warehouseLevel: prev.warehouseLevel + 1 }));
                            addLog("Warehouse expanded!");
                          }
                        }
                      }} 
                      disabled={gameState.warehouseLevel >= 10} 
                      className={`w-full border-2 border-[#1F2937] py-1 rounded-lg text-[8px] font-black uppercase disabled:opacity-30 ${isDarkMode ? 'bg-[#4B5563]' : 'bg-white'}`}
                    >
                      {gameState.warehouseLevel * WAREHOUSE_CAPACITY_PER_LEVEL >= 1000000 ? 'Build Storage' : 'Expand Storage'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-black uppercase text-xs flex items-center gap-2"><TrendingUp size={14} /> Market</h2>
              <div className="grid grid-cols-2 gap-2">
                <div onClick={() => setShowBaleDetails(true)} className={`border-2 border-[#1F2937] p-2 rounded-xl text-center shadow-[0_4px_0_0_#1F2937] active:translate-y-1 active:shadow-none cursor-pointer transition-colors ${isDarkMode ? 'bg-[#1E3A8A]' : 'bg-[#E0F2FE]'}`}>
                  <p className="text-[8px] font-black opacity-50">BALES</p><p className="font-black">{gameState.bales.length}</p>
                </div>
                <div onClick={() => {
                  if (gameState.seeds.length > 0) {
                    const last = gameState.seeds[gameState.seeds.length - 1];
                    addLog(`Last Seed Batch: Processed by ${last.workerName} using ${last.jcbId}`);
                  }
                }} className={`border-2 border-[#1F2937] p-2 rounded-xl text-center shadow-[0_4px_0_0_#1F2937] active:translate-y-1 active:shadow-none cursor-pointer transition-colors ${isDarkMode ? 'bg-[#064E3B]' : 'bg-[#F0FDF4]'}`}>
                  <p className="text-[8px] font-black opacity-50">SEEDS</p><p className="font-black">{Math.floor(gameState.seeds.reduce((acc, s) => acc + s.weight, 0)).toLocaleString()}kg</p>
                </div>
              </div>
            </div>

            <div className={`p-4 rounded-3xl h-40 overflow-hidden transition-colors ${isDarkMode ? 'bg-[#111827] border-2 border-[#374151]' : 'bg-[#1F2937] text-white'}`}>
              <h3 className="text-[8px] font-black uppercase opacity-40 mb-2">Radio</h3>
              <div className="space-y-1">{logs.map((l, i) => <p key={i} className={`text-[10px] font-bold ${i === 0 ? 'text-white' : 'opacity-30'}`}>{`> ${l}`}</p>)}</div>
            </div>
          </div>
      </div>

      <AnimatePresence>
        {showFinance && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/50 backdrop-blur flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className={`border-8 border-[#1F2937] rounded-[48px] p-8 max-w-2xl w-full shadow-[0_20px_0_0_#000] max-h-[80vh] overflow-y-auto ${isDarkMode ? 'bg-[#1F2937] text-white' : 'bg-white text-[#1F2937]'}`}>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-black uppercase">Banking & Finance</h2>
                <button onClick={() => setShowFinance(false)} className="bg-red-500 text-white p-2 rounded-full border-4 border-[#1F2937]"><Zap size={20} /></button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-black uppercase text-xs opacity-50">Select Bank</h3>
                  <div className="space-y-2">
                    {BANKS.map(bank => (
                      <button 
                        key={bank.id} 
                        onClick={() => setSelectedBankId(bank.id)}
                        className={`w-full p-4 rounded-2xl border-4 transition-all text-left ${selectedBankId === bank.id ? 'border-[#1F2937] bg-gray-100 shadow-none translate-y-1' : 'border-transparent bg-white shadow-[0_4px_0_0_#1F2937] hover:-translate-y-1'}`}
                        style={{ borderLeftColor: bank.color }}
                      >
                        <p className="font-black text-sm">{bank.name}</p>
                        <p className="text-[10px] font-bold opacity-60">Interest: {(bank.interestRate * 100).toFixed(1)}% / mo</p>
                        <p className="text-[10px] font-bold opacity-60">Max Loan: ₹{bank.maxLoan.toLocaleString()}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-black uppercase text-xs opacity-50">Loan Amount</h3>
                  {selectedBankId ? (
                    <div className="space-y-2">
                      {[0.25, 0.5, 0.75, 1].map(multiplier => {
                        const bank = BANKS.find(b => b.id === selectedBankId)!;
                        const amount = bank.maxLoan * multiplier;
                        return (
                          <button 
                            key={multiplier}
                            onClick={() => takeLoan(selectedBankId, amount)}
                            className="w-full bg-[#10B981] text-white p-4 rounded-2xl border-4 border-[#1F2937] font-black uppercase text-xs shadow-[0_4px_0_0_#065F46] active:translate-y-1 active:shadow-none"
                          >
                            Apply for ₹{amount.toLocaleString()}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center border-4 border-dashed border-gray-200 rounded-3xl p-8 text-center">
                      <p className="text-xs font-bold opacity-40 uppercase">Select a bank to see loan options</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 space-y-4">
                <h3 className="font-black uppercase text-xs opacity-50">Active Loans</h3>
                {gameState.loans.length > 0 ? (
                  <div className="space-y-2">
                    {gameState.loans.map(loan => (
                      <div key={loan.id} className="bg-gray-50 border-4 border-[#1F2937] p-4 rounded-3xl flex justify-between items-center">
                        <div>
                          <p className="font-black">₹{loan.remainingAmount.toLocaleString()}</p>
                          <p className="text-[10px] font-bold opacity-50">{(loan.monthlyInterest * 100).toFixed(1)}% Interest</p>
                        </div>
                        <button 
                          onClick={() => {
                            const payAmount = Math.min(gameState.money, loan.remainingAmount);
                            if (payAmount > 0) {
                              setGameState(prev => ({
                                ...prev,
                                money: prev.money - payAmount,
                                loans: prev.loans.map(l => l.id === loan.id ? { ...l, remainingAmount: l.remainingAmount - payAmount } : l).filter(l => l.remainingAmount > 0)
                              }));
                              addLog(`Paid ₹${payAmount.toLocaleString()} towards loan.`);
                            }
                          }}
                          disabled={gameState.money <= 0}
                          className="bg-white border-2 border-[#1F2937] px-4 py-2 rounded-xl font-black text-xs uppercase disabled:opacity-30"
                        >
                          Repay
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs font-bold opacity-40 uppercase italic">No active loans</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Market Modal */}
      <AnimatePresence>
        {showMarket && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/50 backdrop-blur flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className={`border-8 border-[#1F2937] rounded-[48px] p-8 max-w-2xl w-full shadow-[0_20px_0_0_#000] max-h-[80vh] overflow-y-auto ${isDarkMode ? 'bg-[#1F2937] text-white' : 'bg-white text-[#1F2937]'}`}>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-black uppercase">Market Offers</h2>
                <button onClick={() => setShowMarket(false)} className="bg-red-500 text-white p-2 rounded-full border-4 border-[#1F2937]"><Zap size={20} /></button>
              </div>
              
              <div className="space-y-4">
                {gameState.offers.length > 0 ? (
                  gameState.offers.map(offer => (
                    <div key={offer.id} className={`border-4 border-[#1F2937] p-6 rounded-[32px] flex justify-between items-center ${offer.type === 'BALES' ? 'bg-blue-50' : 'bg-green-50'}`}>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase border-2 border-[#1F2937] ${offer.type === 'BALES' ? 'bg-blue-200' : 'bg-green-200'}`}>
                            {offer.type}
                          </span>
                          <span className="text-[10px] font-black opacity-40 uppercase">Expires in {offer.expiresAt - (gameState.gameTime.days + (gameState.gameTime.months * 30))} days</span>
                        </div>
                        <h3 className="text-xl font-black">{offer.amount.toLocaleString()}{offer.type === 'BALES' ? ' Bales' : 'kg Seeds'}</h3>
                        <p className="text-xs font-bold opacity-60 flex items-center gap-1"><ArrowRight size={12} /> {offer.destination}</p>
                        <p className="text-sm font-black text-[#1F2937]">Offer: ₹{(offer.amount * offer.pricePerUnit).toLocaleString()}</p>
                        <p className="text-[10px] font-bold opacity-40">Rate: ₹{offer.pricePerUnit.toFixed(2)} / unit</p>
                      </div>
                      <button 
                        onClick={() => acceptOffer(offer.id)}
                        disabled={(offer.type === 'BALES' ? gameState.bales.length : gameState.seeds.reduce((acc, s) => acc + s.weight, 0)) < offer.amount}
                        className="bg-[#1F2937] text-white px-8 py-3 rounded-2xl font-black uppercase text-sm shadow-[0_4px_0_0_#000] active:translate-y-1 active:shadow-none disabled:opacity-30"
                      >
                        Accept
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 border-4 border-dashed border-gray-200 rounded-[32px]">
                    <TrendingUp size={48} className="mx-auto opacity-20 mb-4" />
                    <p className="font-black uppercase text-sm opacity-40">No active offers. Check back soon!</p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HR Modal */}
      <AnimatePresence>
        {showHR && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/50 backdrop-blur flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className={`border-8 border-[#1F2937] rounded-[48px] p-8 max-w-2xl w-full shadow-[0_20px_0_0_#000] max-h-[80vh] overflow-y-auto ${isDarkMode ? 'bg-[#1F2937] text-white' : 'bg-white text-[#1F2937]'}`}>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-black uppercase">HR & Payroll</h2>
                <button onClick={() => setShowHR(false)} className="bg-red-500 text-white p-2 rounded-full border-4 border-[#1F2937]"><Zap size={20} /></button>
              </div>
              
              <div className="space-y-6">
                <div className="flex justify-between items-center bg-blue-50 p-4 rounded-3xl border-4 border-[#1F2937]">
                  <div>
                    <p className="font-black uppercase text-sm">Workforce</p>
                    <p className="text-xs font-bold opacity-60">{gameState.workers.length} Employees</p>
                  </div>
                  <button onClick={hireWorker} disabled={gameState.workers.length >= WORKER_NAMES.length} className="bg-[#3B82F6] text-white px-6 py-2 rounded-2xl border-2 border-[#1F2937] font-black uppercase text-xs disabled:opacity-30">Hire New (₹{WORKER_HIRE_COST.toLocaleString()})</button>
                </div>

                <div className="space-y-3">
                  <h3 className="font-black uppercase text-xs opacity-50">Employee List</h3>
                  {gameState.workers.map(w => (
                    <div key={w.id} className="bg-gray-50 border-4 border-[#1F2937] p-4 rounded-3xl flex justify-between items-center">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-black">{w.name}</p>
                          <span className={`text-[8px] font-black px-1 rounded border border-[#1F2937] ${w.shift === 'Day' ? 'bg-yellow-100' : 'bg-indigo-100'}`}>{w.shift}</span>
                        </div>
                        <div className="flex items-center gap-4 mt-1">
                          <p className="text-[10px] font-bold opacity-60">Salary: ₹{w.salary.toLocaleString()}/mo</p>
                          <p className={`text-[10px] font-bold ${w.unpaidSalary > 0 ? 'text-red-500' : 'text-green-600'}`}>Unpaid: ₹{w.unpaidSalary.toLocaleString()}</p>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-[8px] font-black uppercase opacity-40">Efficiency</span>
                          <div className="flex-1 h-2 bg-gray-200 rounded-full border border-[#1F2937] overflow-hidden">
                            <motion.div className={`h-full ${w.efficiency < 0.5 ? 'bg-red-500' : 'bg-green-500'}`} animate={{ width: `${w.efficiency * 100}%` }} />
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 ml-4">
                        <button onClick={() => payWorker(w.id, w.unpaidSalary)} disabled={w.unpaidSalary <= 0 || gameState.money < w.unpaidSalary} className="bg-[#10B981] text-white px-4 py-1 rounded-xl border-2 border-[#1F2937] font-black text-[10px] uppercase disabled:opacity-30">Pay All</button>
                        <button onClick={() => fireWorker(w.id)} className="bg-red-500 text-white border-2 border-[#1F2937] px-4 py-1 rounded-xl font-black text-[10px] uppercase">Fire</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Farmer History Modal */}
      <AnimatePresence>
        {showFarmerHistory && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[120] bg-black/50 backdrop-blur flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className={`border-8 border-[#1F2937] rounded-[48px] p-8 max-w-xl w-full shadow-[0_20px_0_0_#000] max-h-[80vh] overflow-y-auto ${isDarkMode ? 'bg-[#1F2937] text-white' : 'bg-white text-[#1F2937]'}`}>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black uppercase">Farmer History: {showFarmerHistory}</h2>
                <button onClick={() => setShowFarmerHistory(null)} className="bg-red-500 text-white p-2 rounded-full border-4 border-[#1F2937]"><Zap size={20} /></button>
              </div>
              <div className="space-y-2">
                {gameState.farmerHistory[showFarmerHistory]?.map((h, i) => (
                  <div key={i} className="p-3 bg-gray-50 border-2 border-[#1F2937] rounded-xl flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-black uppercase">{h.villageName}</p>
                      <p className="text-[8px] font-bold opacity-50">{h.date} at {h.time}</p>
                    </div>
                    <p className="font-black text-sm">{h.amount.toLocaleString()}kg</p>
                  </div>
                )) || <p className="text-center opacity-50">No history found.</p>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bale Details Modal */}
      <AnimatePresence>
        {showBaleDetails && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[120] bg-black/50 backdrop-blur flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className={`border-8 border-[#1F2937] rounded-[48px] p-8 max-w-2xl w-full shadow-[0_20px_0_0_#000] max-h-[80vh] overflow-y-auto ${isDarkMode ? 'bg-[#1F2937] text-white' : 'bg-white text-[#1F2937]'}`}>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black uppercase">Bale Inventory Details</h2>
                <button onClick={() => setShowBaleDetails(false)} className="bg-red-500 text-white p-2 rounded-full border-4 border-[#1F2937]"><Zap size={20} /></button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {gameState.bales.map((b, i) => (
                  <div key={b.id} className="p-3 bg-blue-50 border-2 border-[#1F2937] rounded-xl flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-black uppercase">Bale #{i + 1}</p>
                      <p className="text-[8px] font-bold opacity-50">Worker: {b.workerName} | JCB: {b.jcbId}</p>
                    </div>
                    <p className="font-black text-sm">{b.weight}kg</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Storage Contracts Modal */}
      <AnimatePresence>
        {showStorageContracts && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[120] bg-black/50 backdrop-blur flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className={`border-8 border-[#1F2937] rounded-[48px] p-8 max-w-xl w-full shadow-[0_20px_0_0_#000] ${isDarkMode ? 'bg-[#1F2937] text-white' : 'bg-white text-[#1F2937]'}`}>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black uppercase">Storage Expansion Contracts</h2>
                <button onClick={() => setShowStorageContracts(false)} className="bg-red-500 text-white p-2 rounded-full border-4 border-[#1F2937]"><Zap size={20} /></button>
              </div>
              <div className="space-y-4">
                {STORAGE_CONTRACTS.map(contract => (
                  <button 
                    key={contract.id}
                    onClick={() => startConstruction(contract.id)}
                    disabled={gameState.money < contract.cost}
                    className={`w-full p-4 rounded-2xl border-4 text-left transition-all ${gameState.money >= contract.cost ? 'border-[#1F2937] bg-gray-50 hover:bg-gray-100' : 'border-gray-200 opacity-50'}`}
                  >
                    <div className="flex justify-between items-center">
                      <p className="font-black text-lg">{contract.name}</p>
                      <p className="font-black text-blue-600">₹{contract.cost.toLocaleString()}</p>
                    </div>
                    <p className="text-[10px] font-bold opacity-60 uppercase">Completion: {contract.days} Days | New Capacity: {contract.capacity.toLocaleString()}kg</p>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {pendingOfferId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[110] bg-black/50 backdrop-blur flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className={`border-8 border-[#1F2937] rounded-[48px] p-8 max-w-2xl w-full shadow-[0_20px_0_0_#000] max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-[#1F2937] text-white' : 'bg-white text-[#1F2937]'}`}>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-black uppercase">Finalize Shipment</h2>
                <button onClick={() => setPendingOfferId(null)} className="bg-red-500 text-white p-2 rounded-full border-4 border-[#1F2937]"><Zap size={20} /></button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <h3 className="font-black uppercase text-xs opacity-50 mb-3">1. Select Truck</h3>
                    <div className="space-y-2">
                      {TRUCK_OPTIONS.map(truck => (
                        <button 
                          key={truck.id}
                          onClick={() => setSelectedTruckId(truck.id)}
                          className={`w-full p-4 rounded-2xl border-4 text-left transition-all ${selectedTruckId === truck.id ? 'border-[#1F2937] bg-gray-100' : 'border-transparent bg-gray-50'}`}
                        >
                          <p className="font-black text-sm">{truck.name}</p>
                          <p className="text-[10px] font-bold opacity-60">Capacity: {truck.capacity.toLocaleString()}kg | ₹{truck.costPerKm}/km</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-black uppercase text-xs opacity-50 mb-3">2. Set Fare (₹/km)</h3>
                    <input 
                      type="range" min="10" max="100" step="5"
                      value={farePerKm} onChange={(e) => setFarePerKm(parseInt(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1F2937]"
                    />
                    <div className="flex justify-between text-[10px] font-black mt-1">
                      <span>₹10</span>
                      <span className="text-sm">₹{farePerKm}</span>
                      <span>₹100</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <h3 className="font-black uppercase text-xs opacity-50 mb-3">3. Select Labor Group</h3>
                    <div className="space-y-2">
                      {LABOR_GROUPS.map(group => (
                        <button 
                          key={group.id}
                          onClick={() => setSelectedLaborGroupId(group.id)}
                          className={`w-full p-4 rounded-2xl border-4 text-left transition-all ${selectedLaborGroupId === group.id ? 'border-[#1F2937] bg-gray-100' : 'border-transparent bg-gray-50'}`}
                        >
                          <p className="font-black text-sm">{group.name}</p>
                          <p className="text-[10px] font-bold opacity-60">Cost: ₹{group.costPerUnit}/unit | Speed: {group.speed}x</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#F59E0B]/10 border-4 border-dashed border-[#F59E0B] p-6 rounded-[32px] space-y-4">
                    <h4 className="font-black uppercase text-xs">Shipment Summary</h4>
                    <div className="space-y-1 text-[10px] font-bold">
                      <div className="flex justify-between"><span>Transport:</span> <span>₹{(farePerKm * 250).toLocaleString()} (est.)</span></div>
                      <div className="flex justify-between"><span>Labor:</span> <span>₹{(selectedLaborGroupId ? (LABOR_GROUPS.find(l => l.id === selectedLaborGroupId)!.costPerUnit * 100) : 0).toLocaleString()} (est.)</span></div>
                    </div>
                    <button 
                      onClick={finalizeOffer}
                      disabled={!selectedTruckId || !selectedLaborGroupId}
                      className="w-full bg-[#1F2937] text-white py-4 rounded-2xl font-black uppercase text-sm shadow-[0_4px_0_0_#000] active:translate-y-1 active:shadow-none disabled:opacity-30"
                    >
                      Confirm Shipment
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
