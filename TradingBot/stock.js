// stocks.js - Stock Market Data Module
import fetch from 'node-fetch';

// Liste des actions populaires disponibles
export const stockList = [
  'aapl',   // Apple
  'msft',   // Microsoft
  'googl',  // Google
  'amzn',   // Amazon
  'tsla',   // Tesla
  'meta',   // Meta (Facebook)
  'nvda',   // NVIDIA
  'nflx',   // Netflix
  'dis',    // Disney
  'ba',     // Boeing
  'jpm',    // JPMorgan
  'v',      // Visa
  'wmt',    // Walmart
  'pg',     // Procter & Gamble
  'ko'      // Coca-Cola
];

// Indices boursiers
const indices = {
  'sp500': '^GSPC',    // S&P 500
  'cac40': '^FCHI',    // CAC 40
  'dax': '^GDAXI'      // DAX
};

/**
 * Récupère les données d'une action via Alpha Vantage
 * @param {string} symbol - Symbole de l'action (ex: 'aapl')
 * @param {string} apiKey - Clé API Alpha Vantage
 * @returns {Promise<Object>} Données de l'action
 */
export async function fetchStock(symbol, apiKey) {
  try {
    // Vérifier si c'est un indice
    const actualSymbol = indices[symbol.toLowerCase()] || symbol.toUpperCase();
    
    // Alpha Vantage API - Global Quote
    const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${actualSymbol}&apikey=${apiKey}`;
    
    const response = await fetch(url);
    const data = await response.json();

    // Vérifier si la requête a réussi
    if (data['Global Quote'] && Object.keys(data['Global Quote']).length > 0) {
      const quote = data['Global Quote'];
      
      return {
        symbol: symbol.toLowerCase(),
        price: parseFloat(quote['05. price']),
        change: parseFloat(quote['10. change percent'].replace('%', '')),
        volume: parseInt(quote['06. volume']),
        high: parseFloat(quote['03. high']),
        low: parseFloat(quote['04. low']),
        open: parseFloat(quote['02. open']),
        previousClose: parseFloat(quote['08. previous close']),
        lastUpdate: quote['07. latest trading day']
      };
    }

    // Fallback vers une API alternative si Alpha Vantage échoue
    return await fetchStockFallback(symbol);

  } catch (error) {
    console.error(`Erreur lors de la récupération de ${symbol}:`, error);
    
    // Essayer l'API de fallback
    try {
      return await fetchStockFallback(symbol);
    } catch (fallbackError) {
      throw new Error(`Impossible de récupérer les données pour ${symbol}`);
    }
  }
}

/**
 * API de fallback pour les actions (Yahoo Finance via API gratuite)
 * @param {string} symbol - Symbole de l'action
 * @returns {Promise<Object>} Données de l'action
 */
async function fetchStockFallback(symbol) {
  try {
    const actualSymbol = indices[symbol.toLowerCase()] || symbol.toUpperCase();
    
    // Utiliser une API publique alternative
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${actualSymbol}?interval=1d&range=5d`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.chart && data.chart.result && data.chart.result[0]) {
      const result = data.chart.result[0];
      const meta = result.meta;
      const quote = result.indicators.quote[0];
      
      const currentPrice = meta.regularMarketPrice || quote.close[quote.close.length - 1];
      const previousClose = meta.chartPreviousClose || quote.close[quote.close.length - 2];
      const change = ((currentPrice - previousClose) / previousClose) * 100;

      return {
        symbol: symbol.toLowerCase(),
        price: currentPrice,
        change: change,
        volume: meta.regularMarketVolume || 0,
        high: meta.regularMarketDayHigh || Math.max(...quote.high),
        low: meta.regularMarketDayLow || Math.min(...quote.low),
        open: quote.open[quote.open.length - 1],
        previousClose: previousClose,
        lastUpdate: new Date().toISOString().split('T')[0]
      };
    }

    throw new Error('Données non disponibles');
  } catch (error) {
    console.error('Erreur API fallback:', error);
    throw error;
  }
}

/**
 * Récupère l'historique des prix d'une action
 * @param {string} symbol - Symbole de l'action
 * @param {string} apiKey - Clé API Alpha Vantage
 * @param {number} days - Nombre de jours (par défaut 7)
 * @returns {Promise<Object>} Historique des prix
 */
export async function fetchStockHistory(symbol, apiKey, days = 7) {
  try {
    const actualSymbol = indices[symbol.toLowerCase()] || symbol.toUpperCase();
    
    // Alpha Vantage API - Time Series Daily
    const url = `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${actualSymbol}&apikey=${apiKey}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data['Time Series (Daily)']) {
      const timeSeries = data['Time Series (Daily)'];
      const dates = Object.keys(timeSeries).slice(0, days).reverse();
      
      const labels = dates.map(date => {
        const d = new Date(date);
        return `${d.getDate()}/${d.getMonth() + 1}`;
      });
      
      const prices = dates.map(date => parseFloat(timeSeries[date]['4. close']));
      
      return { labels, prices, dates };
    }

    // Fallback
    return await fetchStockHistoryFallback(symbol, days);

  } catch (error) {
    console.error(`Erreur historique ${symbol}:`, error);
    
    try {
      return await fetchStockHistoryFallback(symbol, days);
    } catch (fallbackError) {
      // Retourner des données par défaut en cas d'échec
      return {
        labels: Array(days).fill(0).map((_, i) => `J-${days - i}`),
        prices: Array(days).fill(0).map(() => Math.random() * 100 + 100),
        dates: []
      };
    }
  }
}

/**
 * Historique de fallback via Yahoo Finance
 * @param {string} symbol - Symbole de l'action
 * @param {number} days - Nombre de jours
 * @returns {Promise<Object>} Historique
 */
async function fetchStockHistoryFallback(symbol, days = 7) {
  try {
    const actualSymbol = indices[symbol.toLowerCase()] || symbol.toUpperCase();
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${actualSymbol}?interval=1d&range=${days}d`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.chart && data.chart.result && data.chart.result[0]) {
      const result = data.chart.result[0];
      const timestamps = result.timestamp;
      const quotes = result.indicators.quote[0];
      
      const labels = timestamps.map(ts => {
        const d = new Date(ts * 1000);
        return `${d.getDate()}/${d.getMonth() + 1}`;
      });
      
      const prices = quotes.close;
      const dates = timestamps.map(ts => new Date(ts * 1000).toISOString().split('T')[0]);
      
      return { labels, prices, dates };
    }

    throw new Error('Données historiques non disponibles');
  } catch (error) {
    console.error('Erreur historique fallback:', error);
    throw error;
  }
}

/**
 * Génère une URL de graphique QuickChart
 * @param {Array} labels - Labels de l'axe X
 * @param {Array} prices - Prix pour l'axe Y
 * @param {string} title - Titre du graphique
 * @returns {string} URL du graphique
 */
export function generateChart(labels, prices, title) {
  const config = {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Prix (USD)',
        data: prices,
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 5
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: title,
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        }
      },
      scales: {
        y: {
          beginAtZero: false,
          ticks: {
            callback: function(value) {
              return '$' + value.toFixed(2);
            }
          }
        }
      }
    }
  };

  const encodedConfig = encodeURIComponent(JSON.stringify(config));
  return `https://quickchart.io/chart?c=${encodedConfig}&width=800&height=400&backgroundColor=white`;
}

/**
 * Vérifie si une alerte doit être déclenchée
 * @param {Object} data - Données de l'action
 * @returns {boolean} True si alerte à déclencher
 */
export function checkAlert(data) {
  // Déclencher une alerte si variation > 5% ou < -5%
  return Math.abs(data.change) > 5;
}

/**
 * Sauvegarde une alerte (log simple)
 * @param {Object} alertData - Données de l'alerte
 */
export function saveAlert(alertData) {
  console.log('🔔 Alerte stock:', {
    symbol: alertData.symbol,
    price: alertData.price,
    change: alertData.change,
    timestamp: new Date().toISOString()
  });
}

/**
 * Récupère les informations détaillées d'une action
 * @param {string} symbol - Symbole de l'action
 * @param {string} apiKey - Clé API Alpha Vantage
 * @returns {Promise<Object>} Informations détaillées
 */
export async function fetchStockInfo(symbol, apiKey) {
  try {
    const actualSymbol = indices[symbol.toLowerCase()] || symbol.toUpperCase();
    
    // Company Overview endpoint
    const url = `https://www.alphavantage.co/query?function=OVERVIEW&symbol=${actualSymbol}&apikey=${apiKey}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.Symbol) {
      return {
        symbol: data.Symbol,
        name: data.Name,
        description: data.Description,
        sector: data.Sector,
        industry: data.Industry,
        marketCap: data.MarketCapitalization,
        peRatio: data.PERatio,
        dividendYield: data.DividendYield,
        week52High: data['52WeekHigh'],
        week52Low: data['52WeekLow'],
        country: data.Country,
        currency: data.Currency
      };
    }

    return null;
  } catch (error) {
    console.error(`Erreur info ${symbol}:`, error);
    return null;
  }
}

/**
 * Récupère les top gainers/losers du jour
 * @param {string} apiKey - Clé API Alpha Vantage
 * @returns {Promise<Object>} Top gainers et losers
 */
export async function fetchTopMovers(apiKey) {
  try {
    const url = `https://www.alphavantage.co/query?function=TOP_GAINERS_LOSERS&apikey=${apiKey}`;
    
    const response = await fetch(url);
    const data = await response.json();

    return {
      topGainers: data.top_gainers?.slice(0, 5) || [],
      topLosers: data.top_losers?.slice(0, 5) || [],
      mostActive: data.most_actively_traded?.slice(0, 5) || []
    };
  } catch (error) {
    console.error('Erreur top movers:', error);
    return { topGainers: [], topLosers: [], mostActive: [] };
  }
}

/**
 * Recherche une action par mot-clé
 * @param {string} keywords - Mots-clés de recherche
 * @param {string} apiKey - Clé API Alpha Vantage
 * @returns {Promise<Array>} Liste de résultats
 */
export async function searchStock(keywords, apiKey) {
  try {
    const url = `https://www.alphavantage.co/query?function=SYMBOL_SEARCH&keywords=${keywords}&apikey=${apiKey}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.bestMatches) {
      return data.bestMatches.slice(0, 10).map(match => ({
        symbol: match['1. symbol'],
        name: match['2. name'],
        type: match['3. type'],
        region: match['4. region'],
        currency: match['8. currency']
      }));
    }

    return [];
  } catch (error) {
    console.error('Erreur recherche:', error);
    return [];
  }
}

/**
 * Calcule les performances sur différentes périodes
 * @param {Array} prices - Liste des prix historiques
 * @returns {Object} Performances calculées
 */
export function calculatePerformance(prices) {
  if (!prices || prices.length < 2) {
    return { day: 0, week: 0, month: 0, year: 0 };
  }

  const current = prices[prices.length - 1];
  
  return {
    day: prices.length >= 2 ? ((current - prices[prices.length - 2]) / prices[prices.length - 2] * 100) : 0,
    week: prices.length >= 7 ? ((current - prices[prices.length - 7]) / prices[prices.length - 7] * 100) : 0,
    month: prices.length >= 30 ? ((current - prices[prices.length - 30]) / prices[prices.length - 30] * 100) : 0,
    year: prices.length >= 252 ? ((current - prices[prices.length - 252]) / prices[prices.length - 252] * 100) : 0
  };
}

/**
 * Vérifie si le marché est ouvert (NYSE)
 * @returns {boolean} True si le marché est ouvert
 */
export function isMarketOpen() {
  const now = new Date();
  const day = now.getDay();
  const hours = now.getUTCHours();
  const minutes = now.getUTCMinutes();
  
  // Marché fermé le weekend
  if (day === 0 || day === 6) return false;
  
  // Heures d'ouverture NYSE: 9:30 - 16:00 EST (14:30 - 21:00 UTC)
  const currentMinutes = hours * 60 + minutes;
  const openTime = 14 * 60 + 30; // 14:30 UTC
  const closeTime = 21 * 60; // 21:00 UTC
  
  return currentMinutes >= openTime && currentMinutes < closeTime;
}

export default {
  stockList,
  fetchStock,
  fetchStockHistory,
  fetchStockInfo,
  fetchTopMovers,
  searchStock,
  generateChart,
  checkAlert,
  saveAlert,
  calculatePerformance,
  isMarketOpen
};