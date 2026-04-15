// technical.js - Technical Analysis Module
export class TechnicalAnalysis {
  
  // Simple Moving Average
  calculateSMA(prices, period) {
    if (prices.length < period) return null;
    const slice = prices.slice(-period);
    return slice.reduce((sum, price) => sum + price, 0) / period;
  }

  // Exponential Moving Average
  calculateEMA(prices, period) {
    if (prices.length < period) return null;
    
    const multiplier = 2 / (period + 1);
    let ema = this.calculateSMA(prices.slice(0, period), period);
    
    for (let i = period; i < prices.length; i++) {
      ema = (prices[i] - ema) * multiplier + ema;
    }
    
    return ema;
  }

  // Relative Strength Index
  calculateRSI(prices, period = 14) {
    if (prices.length < period + 1) return null;

    const changes = [];
    for (let i = 1; i < prices.length; i++) {
      changes.push(prices[i] - prices[i - 1]);
    }

    const gains = changes.map(c => c > 0 ? c : 0);
    const losses = changes.map(c => c < 0 ? Math.abs(c) : 0);

    const avgGain = gains.slice(-period).reduce((a, b) => a + b, 0) / period;
    const avgLoss = losses.slice(-period).reduce((a, b) => a + b, 0) / period;

    if (avgLoss === 0) return 100;
    
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  }

  // MACD (Moving Average Convergence Divergence)
  calculateMACD(prices) {
    const ema12 = this.calculateEMA(prices, 12);
    const ema26 = this.calculateEMA(prices, 26);
    
    if (!ema12 || !ema26) return null;
    
    const macdLine = ema12 - ema26;
    return { macdLine, ema12, ema26 };
  }

  // Bollinger Bands
  calculateBollingerBands(prices, period = 20, stdDev = 2) {
    const sma = this.calculateSMA(prices, period);
    if (!sma) return null;

    const slice = prices.slice(-period);
    const variance = slice.reduce((sum, price) => sum + Math.pow(price - sma, 2), 0) / period;
    const standardDeviation = Math.sqrt(variance);

    return {
      upper: sma + (standardDeviation * stdDev),
      middle: sma,
      lower: sma - (standardDeviation * stdDev)
    };
  }

  // Volatility (Standard Deviation)
  calculateVolatility(prices, period = 20) {
    if (prices.length < period) return null;

    const slice = prices.slice(-period);
    const mean = slice.reduce((sum, price) => sum + price, 0) / period;
    const variance = slice.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / period;
    
    return Math.sqrt(variance);
  }

  // Trend Detection
  detectTrend(prices, shortPeriod = 10, longPeriod = 30) {
    const shortSMA = this.calculateSMA(prices, shortPeriod);
    const longSMA = this.calculateSMA(prices, longPeriod);

    if (!shortSMA || !longSMA) return 'NEUTRAL';

    if (shortSMA > longSMA) return 'HAUSSIER';
    if (shortSMA < longSMA) return 'BAISSIER';
    return 'NEUTRAL';
  }

  // Support and Resistance Levels
  findSupportResistance(prices, lookback = 20) {
    if (prices.length < lookback) return { support: null, resistance: null };

    const recentPrices = prices.slice(-lookback);
    const support = Math.min(...recentPrices);
    const resistance = Math.max(...recentPrices);

    return { support, resistance };
  }

  // Comprehensive Analysis
  analyze(prices) {
    const currentPrice = prices[prices.length - 1];
    const sma20 = this.calculateSMA(prices, 20);
    const sma50 = this.calculateSMA(prices, 50);
    const ema12 = this.calculateEMA(prices, 12);
    const ema26 = this.calculateEMA(prices, 26);
    const rsi = this.calculateRSI(prices);
    const volatility = this.calculateVolatility(prices);
    const trend = this.detectTrend(prices);
    const { support, resistance } = this.findSupportResistance(prices);

    // Generate trading signal
    let signal = 'HOLD';
    let recommendation = '';

    // RSI-based signals
    if (rsi < 30) {
      signal = 'ACHAT';
      recommendation = '📈 **Signal d\'achat**: Le RSI indique une condition de survente. Opportunité d\'achat potentielle.';
    } else if (rsi > 70) {
      signal = 'VENTE';
      recommendation = '📉 **Signal de vente**: Le RSI indique une condition de surachat. Considérez de prendre des bénéfices.';
    } else {
      recommendation = '⏸️ **Position neutre**: Les indicateurs ne montrent pas de signal fort. Attendez une meilleure opportunité.';
    }

    // Trend confirmation
    if (trend === 'HAUSSIER' && signal === 'HOLD') {
      recommendation += '\n🟢 Tendance haussière confirmée.';
    } else if (trend === 'BAISSIER' && signal === 'HOLD') {
      recommendation += '\n🔴 Tendance baissière confirmée.';
    }

    // Volatility warning
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    const volatilityPercent = (volatility / avgPrice) * 100;

    if (volatilityPercent > 5) {
      recommendation += '\n⚠️ **Haute volatilité**: Faites preuve de prudence.';
    }

    return {
      currentPrice,
      sma20: sma20 || 0,
      sma50: sma50 || 0,
      ema12: ema12 || 0,
      ema26: ema26 || 0,
      rsi: rsi || 50,
      volatility: volatilityPercent || 0,
      trend,
      signal,
      recommendation,
      support: support || 0,
      resistance: resistance || 0
    };
  }

  // Price Prediction (simple linear regression)
  predictNextPrice(prices, periods = 1) {
    const n = prices.length;
    if (n < 2) return null;

    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;

    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += prices[i];
      sumXY += i * prices[i];
      sumX2 += i * i;
    }

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    return slope * (n + periods - 1) + intercept;
  }

  // Money Flow Index (MFI)
  calculateMFI(prices, volumes, period = 14) {
    if (!volumes || prices.length < period + 1) return null;

    const typicalPrices = prices.map((price, i) => price);
    const moneyFlow = typicalPrices.map((tp, i) => tp * (volumes[i] || 1));

    let positiveFlow = 0, negativeFlow = 0;

    for (let i = 1; i < period + 1; i++) {
      if (typicalPrices[i] > typicalPrices[i - 1]) {
        positiveFlow += moneyFlow[i];
      } else {
        negativeFlow += moneyFlow[i];
      }
    }

    if (negativeFlow === 0) return 100;
    
    const moneyRatio = positiveFlow / negativeFlow;
    return 100 - (100 / (1 + moneyRatio));
  }
}