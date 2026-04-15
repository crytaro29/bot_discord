// portfolio.js - Portfolio Management System
import fs from 'fs';
import path from 'path';

export class PortfolioManager {
  constructor(dataPath = './data/portfolios.json') {
    this.dataPath = dataPath;
    this.ensureDataDirectory();
    this.portfolios = this.loadPortfolios();
  }

  ensureDataDirectory() {
    const dir = path.dirname(this.dataPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(this.dataPath)) {
      fs.writeFileSync(this.dataPath, JSON.stringify({}));
    }
  }

  loadPortfolios() {
    try {
      const data = fs.readFileSync(this.dataPath, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      console.error('Erreur chargement portfolios:', err);
      return {};
    }
  }

  savePortfolios() {
    try {
      fs.writeFileSync(this.dataPath, JSON.stringify(this.portfolios, null, 2));
    } catch (err) {
      console.error('Erreur sauvegarde portfolios:', err);
    }
  }

  getPortfolio(userId) {
    if (!this.portfolios[userId]) {
      this.portfolios[userId] = { 
        assets: [],
        createdAt: new Date().toISOString()
      };
      this.savePortfolios();
    }
    return this.portfolios[userId];
  }

  addAsset(userId, asset) {
    const portfolio = this.getPortfolio(userId);
    
    // Vérifier si l'actif existe déjà
    const existingIndex = portfolio.assets.findIndex(
      a => a.symbol.toLowerCase() === asset.symbol.toLowerCase() && a.type === asset.type
    );

    if (existingIndex !== -1) {
      // Mettre à jour l'actif existant avec prix moyen
      const existing = portfolio.assets[existingIndex];
      const totalCost = (existing.buyPrice * existing.quantity) + (asset.buyPrice * asset.quantity);
      const totalQuantity = existing.quantity + asset.quantity;
      
      portfolio.assets[existingIndex] = {
        ...existing,
        quantity: totalQuantity,
        buyPrice: totalCost / totalQuantity, // Prix d'achat moyen
        lastUpdated: new Date().toISOString()
      };
    } else {
      // Ajouter un nouvel actif
      portfolio.assets.push({
        type: asset.type,
        symbol: asset.symbol.toLowerCase(),
        quantity: asset.quantity,
        buyPrice: asset.buyPrice,
        addedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString()
      });
    }

    this.portfolios[userId] = portfolio;
    this.savePortfolios();
    return portfolio;
  }

  removeAsset(userId, symbol) {
    const portfolio = this.getPortfolio(userId);
    portfolio.assets = portfolio.assets.filter(
      a => a.symbol.toLowerCase() !== symbol.toLowerCase()
    );
    this.portfolios[userId] = portfolio;
    this.savePortfolios();
    return portfolio;
  }

  updateAsset(userId, symbol, updates) {
    const portfolio = this.getPortfolio(userId);
    const assetIndex = portfolio.assets.findIndex(
      a => a.symbol.toLowerCase() === symbol.toLowerCase()
    );
    
    if (assetIndex !== -1) {
      portfolio.assets[assetIndex] = {
        ...portfolio.assets[assetIndex],
        ...updates,
        lastUpdated: new Date().toISOString()
      };
      this.portfolios[userId] = portfolio;
      this.savePortfolios();
    }
    
    return portfolio;
  }

  calculatePortfolioValue(portfolio, priceData) {
    let totalValue = 0;
    let totalCost = 0;

    for (const asset of portfolio.assets) {
      const currentPrice = priceData[asset.symbol] || asset.buyPrice;
      const value = currentPrice * asset.quantity;
      const cost = asset.buyPrice * asset.quantity;
      
      totalValue += value;
      totalCost += cost;
    }

    const totalProfit = totalValue - totalCost;
    const profitPercent = totalCost > 0 ? (totalProfit / totalCost) * 100 : 0;

    return {
      totalValue,
      totalCost,
      totalProfit,
      profitPercent
    };
  }

  getAssetsByType(userId, type) {
    const portfolio = this.getPortfolio(userId);
    return portfolio.assets.filter(a => a.type === type);
  }

  getAllPortfolios() {
    return this.portfolios;
  }

  clearPortfolio(userId) {
    this.portfolios[userId] = { 
      assets: [],
      createdAt: new Date().toISOString()
    };
    this.savePortfolios();
  }

  getPortfolioStats(userId) {
    const portfolio = this.getPortfolio(userId);
    
    const cryptoAssets = portfolio.assets.filter(a => a.type === 'crypto');
    const stockAssets = portfolio.assets.filter(a => a.type === 'stock');
    
    return {
      totalAssets: portfolio.assets.length,
      cryptoCount: cryptoAssets.length,
      stockCount: stockAssets.length,
      createdAt: portfolio.createdAt
    };
  }

  exportPortfolio(userId) {
    const portfolio = this.getPortfolio(userId);
    return JSON.stringify(portfolio, null, 2);
  }

  importPortfolio(userId, portfolioData) {
    try {
      const parsed = typeof portfolioData === 'string' 
        ? JSON.parse(portfolioData) 
        : portfolioData;
      
      this.portfolios[userId] = {
        ...parsed,
        lastUpdated: new Date().toISOString()
      };
      this.savePortfolios();
      return true;
    } catch (err) {
      console.error('Erreur import portfolio:', err);
      return false;
    }
  }
}