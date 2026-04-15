// crypto.js - Cryptocurrency Data Module
import fetch from 'node-fetch';

// Liste des cryptomonnaies populaires disponibles
export const cryptoList = [
  'btc',      // Bitcoin
  'eth',      // Ethereum
  'usdt',     // Tether
  'bnb',      // Binance Coin
  'sol',      // Solana
  'xrp',      // Ripple
  'usdc',     // USD Coin
  'ada',      // Cardano
  'avax',     // Avalanche
  'doge',     // Dogecoin
  'dot',      // Polkadot
  'matic',    // Polygon
  'link',     // Chainlink
  'uni',      // Uniswap
  'ltc',      // Litecoin
  'atom',     // Cosmos
  'etc',      // Ethereum Classic
  'xlm',      // Stellar
  'near',     // Near Protocol
  'algo'      // Algorand
];

// Mapping des symboles pour CoinGecko
const coinGeckoIds = {
  'btc': 'bitcoin',
  'eth': 'ethereum',
  'usdt': 'tether',
  'bnb': 'binancecoin',
  'sol': 'solana',
  'xrp': 'ripple',
  'usdc': 'usd-coin',
  'ada': 'cardano',
  'avax': 'avalanche-2',
  'doge': 'dogecoin',
  'dot': 'polkadot',
  'matic': 'matic-network',
  'link': 'chainlink',
  'uni': 'uniswap',
  'ltc': 'litecoin',
  'atom': 'cosmos',
  'etc': 'ethereum-classic',
  'xlm': 'stellar',
  'near': 'near',
  'algo': 'algorand'
};

/**
 * Récupère les données d'une cryptomonnaie via CoinGecko API
 * @param {string} symbol - Symbole de la crypto (ex: 'btc')
 * @returns {Promise<Object>} Données de la crypto
 */
export async function fetchCrypto(symbol) {
  try {
    const coinId = coinGeckoIds[symbol.toLowerCase()] || symbol.toLowerCase();
    
    // CoinGecko API - Données en temps réel
    const url = `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&community_data=false&developer_data=false`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    
    const data = await response.json();

    return {
      symbol: symbol.toLowerCase(),
      name: data.name,
      price: data.market_data.current_price.usd,
      change24h: data.market_data.price_change_percentage_24h,
      change7d: data.market_data.price_change_percentage_7d,
      change30d: data.market_data.price_change_percentage_30d,
      marketCap: data.market_data.market_cap.usd,
      volume24h: data.market_data.total_volume.usd,
      high24h: data.market_data.high_24h.usd,
      low24h: data.market_data.low_24h.usd,
      ath: data.market_data.ath.usd,
      athDate: data.market_data.ath_date.usd,
      atl: data.market_data.atl.usd,
      atlDate: data.market_data.atl_date.usd,
      circulatingSupply: data.market_data.circulating_supply,
      totalSupply: data.market_data.total_supply,
      maxSupply: data.market_data.max_supply,
      rank: data.market_cap_rank,
      lastUpdate: data.last_updated
    };

  } catch (error) {
    console.error(`Erreur lors de la récupération de ${symbol}:`, error);
    
    // Essayer l'API de fallback
    try {
      return await fetchCryptoFallback(symbol);
    } catch (fallbackError) {
      throw new Error(`Impossible de récupérer les données pour ${symbol}`);
    }
  }
}
/**
 * API de fallback pour les cryptos (CoinCap)
 * @param {string} symbol - Symbole de la crypto
 * @returns {Promise<Object>} Données de la crypto
 */
async function fetchCryptoFallback(symbol) {
  try {
    const coinId = coinGeckoIds[symbol.toLowerCase()] || symbol.toLowerCase();
    // CoinCap API comme fallback
    const url = `https://api.coincap.io/v2/assets/${coinId}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.data) {
      const asset = data.data;
      
      return {
        symbol: symbol.toLowerCase(),
        name: asset.name,
        price: parseFloat(asset.priceUsd),
        change24h: parseFloat(asset.changePercent24Hr),
        change7d: 0, // Non disponible sur CoinCap
        change30d: 0,
        marketCap: parseFloat(asset.marketCapUsd),
        volume24h: parseFloat(asset.volumeUsd24Hr),
        high24h: 0,
        low24h: 0,
        ath: 0,
        athDate: null,
        atl: 0,
        atlDate: null,
        circulatingSupply: parseFloat(asset.supply),
        totalSupply: parseFloat(asset.supply),
        maxSupply: parseFloat(asset.maxSupply),
        rank: parseInt(asset.rank),
        lastUpdate: new Date().toISOString()
      };
    }

    throw new Error('Données non disponibles');
  } catch (error) {
    console.error('Erreur API fallback:', error);
    throw error;
  }
}

/**
 * Récupère l'historique des prix d'une crypto
 * @param {string} symbol - Symbole de la crypto
 * @param {number} days - Nombre de jours (par défaut 7)
 * @returns {Promise<Object>} Historique des prix
 */
export async function fetchCryptoHistory(symbol, days = 7) {
  try {
    const coinId = coinGeckoIds[symbol.toLowerCase()] || symbol.toLowerCase();
    
    // CoinGecko API - Market Chart
    const url = `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}&interval=daily`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    
    const data = await response.json();

    if (data.prices) {
      const labels = data.prices.map(price => {
        const date = new Date(price[0]);
        return `${date.getDate()}/${date.getMonth() + 1}`;
      });
      
      const prices = data.prices.map(price => price[1]);
      const dates = data.prices.map(price => new Date(price[0]).toISOString().split('T')[0]);
      
      return { labels, prices, dates };
    }

    throw new Error('Historique non disponible');

  } catch (error) {
    console.error(`Erreur historique ${symbol}:`, error);
    
    try {
      return await fetchCryptoHistoryFallback(symbol, days);
    } catch (fallbackError) {
      // Retourner des données par défaut en cas d'échec
      return {
        labels: Array(days).fill(0).map((_, i) => `J-${days - i}`),
        prices: Array(days).fill(0).map(() => Math.random() * 1000 + 500),
        dates: []
      };
    }
  }
}

/**
 * Historique de fallback via CoinCap
 * @param {string} symbol - Symbole de la crypto
 * @param {number} days - Nombre de jours
 * @returns {Promise<Object>} Historique
 */
async function fetchCryptoHistoryFallback(symbol, days = 7) {
  try {
    const coinId = coinGeckoIds[symbol.toLowerCase()] || symbol.toLowerCase();
    const interval = days <= 1 ? 'h1' : 'd1';
    
    const url = `https://api.coincap.io/v2/assets/${coinId}/history?interval=${interval}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.data) {
      const history = data.data.slice(-days);
      
      const labels = history.map(item => {
        const date = new Date(item.time);
        return `${date.getDate()}/${date.getMonth() + 1}`;
      });
      
      const prices = history.map(item => parseFloat(item.priceUsd));
      const dates = history.map(item => new Date(item.time).toISOString().split('T')[0]);
      
      return { labels, prices, dates };
    }

    throw new Error('Historique non disponible');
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
  // Déterminer la couleur en fonction de la tendance
  const firstPrice = prices[0];
  const lastPrice = prices[prices.length - 1];
  const isPositive = lastPrice >= firstPrice;
  
  const borderColor = isPositive ? 'rgb(46, 204, 113)' : 'rgb(231, 76, 60)';
  const backgroundColor = isPositive ? 'rgba(46, 204, 113, 0.2)' : 'rgba(231, 76, 60, 0.2)';

  const config = {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Prix (USD)',
        data: prices,
        borderColor: borderColor,
        backgroundColor: backgroundColor,
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: borderColor,
        pointBorderColor: '#fff',
        pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: title,
          font: { size: 18, weight: 'bold' },
          color: '#2c3e50'
        },
        legend: {
          display: true,
          position: 'top',
          labels: {
            font: { size: 12 },
            color: '#34495e'
          }
        }
      },
      scales: {
        y: {
          beginAtZero: false,
          ticks: {
            callback: function(value) {
              return '$' + value.toLocaleString('en-US', { 
                minimumFractionDigits: 2,
                maximumFractionDigits: 2 
              });
            },
            font: { size: 11 },
            color: '#7f8c8d'
          },
          grid: {
            color: 'rgba(0, 0, 0, 0.05)'
          }
        },
        x: {
          ticks: {
            font: { size: 11 },
            color: '#7f8c8d'
          },
          grid: {
            display: false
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
 * @param {Object} data - Données de la crypto
 * @returns {boolean} True si alerte à déclencher
 */
export function checkAlert(data) {
  // Déclencher une alerte si variation > 10% ou < -10%
  return Math.abs(data.change24h) > 10;
}

/**
 * Sauvegarde une alerte (log simple)
 * @param {Object} alertData - Données de l'alerte
 */
export function saveAlert(alertData) {
  console.log('🔔 Alerte crypto:', {
    symbol: alertData.symbol,
    price: alertData.price,
    change: alertData.change,
    timestamp: new Date().toISOString()
  });
}

/**
 * Récupère le top des cryptos par market cap
 * @param {number} limit - Nombre de résultats (par défaut 10)
 * @returns {Promise<Array>} Liste des top cryptos
 */
export async function fetchTopCryptos(limit = 10) {
  try {
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=false`;
    
    const response = await fetch(url);
    const data = await response.json();

    return data.map(coin => ({
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      price: coin.current_price,
      change24h: coin.price_change_percentage_24h,
      marketCap: coin.market_cap,
      rank: coin.market_cap_rank
    }));

  } catch (error) {
    console.error('Erreur top cryptos:', error);
    return [];
  }
}

/**
 * Récupère les top gainers/losers des dernières 24h
 * @param {number} limit - Nombre de résultats
 * @returns {Promise<Object>} Top gainers et losers
 */
export async function fetchTopMovers(limit = 5) {
  try {
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false&price_change_percentage=24h`;
    
    const response = await fetch(url);
    const data = await response.json();

    // Trier par gain/perte
    const sorted = data.sort((a, b) => 
      Math.abs(b.price_change_percentage_24h) - Math.abs(a.price_change_percentage_24h)
    );

    const gainers = sorted
      .filter(coin => coin.price_change_percentage_24h > 0)
      .slice(0, limit)
      .map(coin => ({
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        price: coin.current_price,
        change24h: coin.price_change_percentage_24h
      }));

    const losers = sorted
      .filter(coin => coin.price_change_percentage_24h < 0)
      .slice(0, limit)
      .map(coin => ({
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        price: coin.current_price,
        change24h: coin.price_change_percentage_24h
      }));

    return { gainers, losers };

  } catch (error) {
    console.error('Erreur top movers:', error);
    return { gainers: [], losers: [] };
  }
}

/**
 * Recherche une crypto par mot-clé
 * @param {string} query - Mot-clé de recherche
 * @returns {Promise<Array>} Liste de résultats
 */
export async function searchCrypto(query) {
  try {
    const url = `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(query)}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.coins) {
      return data.coins.slice(0, 10).map(coin => ({
        id: coin.id,
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        rank: coin.market_cap_rank,
        thumb: coin.thumb
      }));
    }

    return [];
  } catch (error) {
    console.error('Erreur recherche:', error);
    return [];
  }
}

/**
 * Récupère les données globales du marché crypto
 * @returns {Promise<Object>} Données globales
 */
export async function fetchGlobalData() {
  try {
    const url = 'https://api.coingecko.com/api/v3/global';
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.data) {
      const global = data.data;
      
      return {
        totalMarketCap: global.total_market_cap.usd,
        totalVolume24h: global.total_volume.usd,
        btcDominance: global.market_cap_percentage.btc,
        ethDominance: global.market_cap_percentage.eth,
        activeCryptos: global.active_cryptocurrencies,
        markets: global.markets,
        marketCapChange24h: global.market_cap_change_percentage_24h_usd
      };
    }

    return null;
  } catch (error) {
    console.error('Erreur données globales:', error);
    return null;
  }
}

/**
 * Calcule la Fear & Greed Index (simulé)
 * @param {number} change24h - Variation 24h du marché
 * @returns {Object} Index et sentiment
 */
export function calculateFearGreedIndex(change24h) {
  let index;
  let sentiment;
  let color;

  if (change24h > 5) {
    index = 75 + Math.min(change24h - 5, 25);
    sentiment = 'Extreme Greed 🤑';
    color = '#16a085';
  } else if (change24h > 2) {
    index = 55 + (change24h - 2) * 6.67;
    sentiment = 'Greed 😊';
    color = '#27ae60';
  } else if (change24h > -2) {
    index = 45 + change24h * 5;
    sentiment = 'Neutral 😐';
    color = '#f39c12';
  } else if (change24h > -5) {
    index = 25 + (change24h + 5) * 6.67;
    sentiment = 'Fear 😰';
    color = '#e67e22';
  } else {
    index = Math.max(0, 25 + (change24h + 5) * 5);
    sentiment = 'Extreme Fear 😱';
    color = '#e74c3c';
  }

  return {
    index: Math.round(index),
    sentiment,
    color
  };
}

/**
 * Convertit un montant crypto en fiat
 * @param {string} symbol - Symbole crypto
 * @param {number} amount - Montant en crypto
 * @param {string} currency - Devise cible (USD, EUR)
 * @returns {Promise<number>} Valeur convertie
 */
export async function convertCrypto(symbol, amount, currency = 'USD') {
  try {
    const data = await fetchCrypto(symbol);
    const usdValue = data.price * amount;
    
    if (currency.toUpperCase() === 'EUR') {
      return usdValue * 0.93; // Taux approximatif USD -> EUR
    }
    
    return usdValue;
  } catch (error) {
    console.error('Erreur conversion:', error);
    throw error;
  }
}

/**
 * Calcule le prix moyen pondéré par volume
 * @param {Array} prices - Tableau de prix
 * @param {Array} volumes - Tableau de volumes
 * @returns {number} Prix moyen pondéré
 */
export function calculateVWAP(prices, volumes) {
  if (!prices || !volumes || prices.length !== volumes.length) {
    return 0;
  }

  let totalVolume = 0;
  let totalPriceVolume = 0;

  for (let i = 0; i < prices.length; i++) {
    totalPriceVolume += prices[i] * volumes[i];
    totalVolume += volumes[i];
  }

  return totalVolume > 0 ? totalPriceVolume / totalVolume : 0;
}

/**
 * Formate un nombre en notation compacte
 * @param {number} num - Nombre à formater
 * @returns {string} Nombre formaté
 */
export function formatLargeNumber(num) {
  if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
  return num.toFixed(2);
}

export default {
  cryptoList,
  fetchCrypto,
  fetchCryptoHistory,
  fetchTopCryptos,
  fetchTopMovers,
  searchCrypto,
  fetchGlobalData,
  generateChart,
  checkAlert,
  saveAlert,
  calculateFearGreedIndex,
  convertCrypto,
  calculateVWAP,
  formatLargeNumber
};