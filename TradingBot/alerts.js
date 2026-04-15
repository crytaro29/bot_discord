// alerts.js - Price Alert Management System
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export class AlertManager {
  constructor(dataPath = './data/alerts.json') {
    this.dataPath = dataPath;
    this.ensureDataDirectory();
    this.alerts = this.loadAlerts();
  }

  ensureDataDirectory() {
    const dir = path.dirname(this.dataPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(this.dataPath)) {
      fs.writeFileSync(this.dataPath, JSON.stringify([]));
    }
  }

  loadAlerts() {
    try {
      const data = fs.readFileSync(this.dataPath, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      console.error('Erreur chargement alertes:', err);
      return [];
    }
  }

  saveAlerts() {
    try {
      fs.writeFileSync(this.dataPath, JSON.stringify(this.alerts, null, 2));
    } catch (err) {
      console.error('Erreur sauvegarde alertes:', err);
    }
  }

  createAlert(alertData) {
    const alert = {
      id: crypto.randomUUID(),
      userId: alertData.userId,
      channelId: alertData.channelId,
      type: alertData.type,
      symbol: alertData.symbol.toLowerCase(),
      targetPrice: alertData.targetPrice,
      condition: alertData.condition, // 'above' ou 'below'
      createdAt: new Date().toISOString(),
      triggered: false,
      active: true
    };

    this.alerts.push(alert);
    this.saveAlerts();
    console.log(`✅ Alerte créée: ${alert.symbol} ${alert.condition} ${alert.targetPrice}`);
    return alert;
  }

  removeAlert(alertId) {
    const alertIndex = this.alerts.findIndex(a => a.id === alertId);
    if (alertIndex !== -1) {
      const alert = this.alerts[alertIndex];
      this.alerts.splice(alertIndex, 1);
      this.saveAlerts();
      console.log(`🗑️ Alerte supprimée: ${alert.symbol}`);
      return true;
    }
    return false;
  }

  getUserAlerts(userId) {
    return this.alerts.filter(a => a.userId === userId && !a.triggered && a.active);
  }

  getActiveAlerts() {
    return this.alerts.filter(a => !a.triggered && a.active);
  }

  shouldTrigger(alert, currentPrice) {
    if (!alert.active || alert.triggered) return false;

    if (alert.condition === 'above') {
      return currentPrice >= alert.targetPrice;
    } else if (alert.condition === 'below') {
      return currentPrice <= alert.targetPrice;
    }
    return false;
  }

  markAsTriggered(alertId) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.triggered = true;
      alert.triggeredAt = new Date().toISOString();
      this.saveAlerts();
      console.log(`🔔 Alerte déclenchée: ${alert.symbol} à ${alert.targetPrice}`);
      return true;
    }
    return false;
  }

  clearUserAlerts(userId) {
    const beforeCount = this.alerts.length;
    this.alerts = this.alerts.filter(a => a.userId !== userId);
    this.saveAlerts();
    const deletedCount = beforeCount - this.alerts.length;
    console.log(`🗑️ ${deletedCount} alertes supprimées pour l'utilisateur ${userId}`);
    return deletedCount;
  }

  getAlertsBySymbol(symbol) {
    return this.alerts.filter(
      a => a.symbol.toLowerCase() === symbol.toLowerCase() && !a.triggered && a.active
    );
  }

  updateAlert(alertId, updates) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      Object.assign(alert, updates);
      alert.lastUpdated = new Date().toISOString();
      this.saveAlerts();
      return alert;
    }
    return null;
  }

  getAllAlerts() {
    return this.alerts;
  }

  getTriggeredAlerts(userId) {
    return this.alerts.filter(a => a.userId === userId && a.triggered);
  }

  deleteOldTriggeredAlerts(daysOld = 7) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const beforeCount = this.alerts.length;
    this.alerts = this.alerts.filter(a => {
      if (a.triggered && a.triggeredAt) {
        return new Date(a.triggeredAt) > cutoffDate;
      }
      return true;
    });

    const deletedCount = beforeCount - this.alerts.length;
    if (deletedCount > 0) {
      this.saveAlerts();
      console.log(`🧹 ${deletedCount} anciennes alertes nettoyées`);
    }
    return deletedCount;
  }

  disableAlert(alertId) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.active = false;
      alert.disabledAt = new Date().toISOString();
      this.saveAlerts();
      return true;
    }
    return false;
  }

  enableAlert(alertId) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert && !alert.triggered) {
      alert.active = true;
      alert.enabledAt = new Date().toISOString();
      this.saveAlerts();
      return true;
    }
    return false;
  }

  getAlertStats(userId = null) {
    const userAlerts = userId 
      ? this.alerts.filter(a => a.userId === userId)
      : this.alerts;

    return {
      total: userAlerts.length,
      active: userAlerts.filter(a => a.active && !a.triggered).length,
      triggered: userAlerts.filter(a => a.triggered).length,
      disabled: userAlerts.filter(a => !a.active && !a.triggered).length,
      byType: {
        crypto: userAlerts.filter(a => a.type === 'crypto').length,
        stock: userAlerts.filter(a => a.type === 'stock').length
      },
      byCondition: {
        above: userAlerts.filter(a => a.condition === 'above').length,
        below: userAlerts.filter(a => a.condition === 'below').length
      }
    };
  }

  exportAlerts(userId) {
    const userAlerts = this.getUserAlerts(userId);
    return JSON.stringify(userAlerts, null, 2);
  }

  importAlerts(userId, channelId, alertsData) {
    try {
      const parsed = typeof alertsData === 'string' 
        ? JSON.parse(alertsData) 
        : alertsData;
      
      const imported = [];
      for (const alertData of parsed) {
        const newAlert = this.createAlert({
          ...alertData,
          userId,
          channelId
        });
        imported.push(newAlert);
      }
      
      console.log(`📥 ${imported.length} alertes importées`);
      return imported;
    } catch (err) {
      console.error('Erreur import alertes:', err);
      return null;
    }
  }
}