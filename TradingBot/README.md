# 🤖 Trading Bot

Bot Discord professionnel pour le suivi des marchés financiers avec analyse technique, gestion de portfolio et système d'alertes.

## 🎯 Nouvelles Fonctionnalités

### 1. **Gestion de Portfolio** 📂
- Ajout/suppression d'actifs
- Calcul automatique des profits/pertes
- Suivi en temps réel de la valeur
- Prix d'achat moyen pour positions multiples
- Vue complète avec performance de chaque actif

**Commandes:**
```
/portfolio action:voir
/portfolio action:ajouter type:crypto symbol:btc quantite:0.5 prix_achat:45000
/portfolio action:supprimer symbol:btc
```

### 2. **Système d'Alertes de Prix** 🔔
- Alertes personnalisées par actif
- Conditions "au-dessus" ou "en-dessous"
- Vérification automatique toutes les minutes
- Notifications directes en mention
- Gestion complète des alertes actives

**Commandes:**
```
/alerte action:creer type:crypto symbol:eth prix:3000 condition:above
/alerte action:liste
```

### 3. **Analyse Technique Avancée** 🔬
- **Indicateurs techniques:**
  - SMA (Simple Moving Average) 20 & 50 périodes
  - EMA (Exponential Moving Average) 12 & 26 périodes
  - RSI (Relative Strength Index)
  - MACD (Moving Average Convergence Divergence)
  - Bandes de Bollinger
  - Support et Résistance
  - Volatilité

- **Signaux de trading:**
  - ACHAT (conditions de survente)
  - VENTE (conditions de surachat)
  - HOLD (neutre)

- **Détection de tendance:**
  - Haussière 📈
  - Baissière 📉
  - Neutre ⏸️

**Commandes:**
```
/analyse type:crypto symbol:btc
/analyse type:stock symbol:aapl
```

### 4. **Comparaison d'Actifs** ⚖️
- Comparaison côte à côte de 2 actifs
- Prix et variations en temps réel
- Utile pour arbitrage ou choix d'investissement

**Commandes:**
```
/comparer type:crypto symbole1:btc symbole2:eth
/comparer type:stock symbole1:aapl symbole2:msft
```

### 5. **Interface Améliorée** ✨
- Embeds colorés selon performance (vert/rouge)
- Emojis contextuels (📈📉💰🔔)
- Navigation par boutons avec pagination
- 3 pages d'info par actif:
  - 📋 Informations générales
  - 📊 Graphique 7 jours
  - 🔬 Analyse technique

- Menus déroulants organisés
- Timeouts automatiques des collecteurs
- Messages éphémères pour commandes privées

### 6. **Système de Stockage Robuste** 💾
- Portfolios sauvegardés en JSON
- Alertes persistantes
- Moyenne des prix d'achat automatique
- Nettoyage automatique des vieilles alertes

### 7. **Gestion d'Erreurs Avancée** 🛡️
- Try-catch sur toutes les opérations
- Messages d'erreur clairs et informatifs
- Logs détaillés côté serveur
- Gestion des timeouts et rejections
- Validation des interactions utilisateur

### 8. **Calculateur Amélioré** 💰
- Affichage enrichi avec tous les détails
- Variation 24h incluse
- Prix unitaire visible
- Support USD et EUR

## 📋 Commandes Complètes

| Commande | Description |
|----------|-------------|
| `/marcher` | Consulter les marchés (crypto, actions, indices) |
| `/portfolio` | Gérer votre portfolio d'investissement |
| `/alerte` | Créer et gérer des alertes de prix |
| `/analyse` | Analyse technique approfondie |
| `/comparer` | Comparer deux actifs |
| `/calcul` | Calculer la valeur d'une position |
| `/investissement` | Guide d'investissement |
| `/notifs` | Info sur le système de notifications |

## 🚀 Installation

### Prérequis
```bash
npm install discord.js dotenv
```

### Structure des Dossiers
```
bot-trading/
├── index.js           # Fichier principal
├── commands.js        # Définitions des commandes
├── crypto.js          # Module crypto (existant)
├── stocks.js          # Module actions (existant)
├── portfolio.js       # 🆕 Gestion portfolio
├── alerts.js          # 🆕 Système d'alertes
├── technical.js       # 🆕 Analyse technique
├── .env              # Variables d'environnement
└── data/             # 🆕 Données persistantes
    ├── portfolios.json
    └── alerts.json
```

### Configuration .env
```env
TOKEN=votre_token_discord
CLIENT_ID=votre_client_id
GUILD_ID=votre_guild_id
ALPHA_VANTAGE_KEY=votre_cle_alpha_vantage
```

### Lancement
```bash
node index.js
```

## 🔧 Améliorations Techniques

### Architecture Modulaire
- Classes ES6 pour portfolio et alertes
- Séparation des responsabilités
- Code réutilisable et maintenable

### Performance
- Mise en cache des données
- Requêtes asynchrones optimisées
- Collecteurs avec timeout automatique
- Nettoyage automatique de la mémoire

### Sécurité
- Validation des interactions utilisateur
- Vérification des permissions
- Données utilisateur isolées
- Pas d'exposition de données sensibles

### Expérience Utilisateur
- Messages de chargement
- Feedback instantané
- Navigation intuitive
- Messages éphémères pour vie privée
- Design cohérent et moderne

## 📊 Exemples d'Utilisation

### Créer un Portfolio Complet
```
1. /portfolio action:ajouter type:crypto symbol:btc quantite:0.5 prix_achat:45000
2. /portfolio action:ajouter type:crypto symbol:eth quantite:2 prix_achat:2800
3. /portfolio action:ajouter type:stock symbol:aapl quantite:10 prix_achat:175
4. /portfolio action:voir
```

### Configurer des Alertes Stratégiques
```
1. /alerte action:creer type:crypto symbol:btc prix:50000 condition:above
2. /alerte action:creer type:crypto symbol:btc prix:40000 condition:below
3. /alerte action:creer type:stock symbol:aapl prix:200 condition:above
```

### Analyse Complète d'un Actif
```
1. /marcher → Sélectionner Crypto → BTC
2. Naviguer avec les boutons 📋 📊 🔬
3. /analyse type:crypto symbol:btc
4. /comparer type:crypto symbole1:btc symbole2:eth
```

## 🎨 Personnalisation

### Couleurs des Embeds
- 🟢 Vert (#2ecc71) : Positif, achat, succès
- 🔴 Rouge (#e74c3c) : Négatif, vente, erreur
- 🔵 Bleu (#3498db) : Neutre, info
- 🟡 Jaune (#f1c40f) : Chargement, attention
- 🟣 Violet (#9b59b6) : Comparaison

### Emojis Contextuels
- 📈 Hausse / Tendance haussière
- 📉 Baisse / Tendance baissière
- 💰 Argent / Calculs
- 🔔 Alertes / Notifications
- 📊 Graphiques / Données
- 🔬 Analyse technique
- ⚖️ Comparaison
- 📂 Portfolio

## 🔮 Évolutions Futures Possibles

1. **Trading Paper** 📝
   - Simulation de trading avec argent virtuel
   - Leaderboard des meilleurs traders
   - Historique des transactions

2. **Analyses Avancées** 📈
   - Patterns de chandelier
   - Fibonacci retracements
   - Ichimoku Cloud
   - Volume profile

3. **Intégrations** 🔗
   - TradingView webhooks
   - News API pour actualités
   - Sentiment analysis Twitter
   - Multi-exchange support

4. **Social Trading** 👥
   - Partage de portfolios
   - Copie de trades
   - Discussions de marché
   - Concours de trading

5. **Automatisation** 🤖
   - DCA automatique
   - Stop-loss / Take-profit
   - Rebalancing de portfolio
   - Bot de trading algorithmique

## 📞 Support

Pour toute question ou amélioration :
- Utilisez le bouton 👎 sous les réponses du bot
- Consultez la documentation des modules
- Vérifiez les logs serveur en cas d'erreur

## ⚠️ Disclaimer

**Ce bot est à usage éducatif uniquement.**
- Ne constitue pas un conseil financier
- Les performances passées ne garantissent pas les résultats futurs
- Investissez uniquement ce que vous pouvez vous permettre de perdre
- Faites vos propres recherches (DYOR)

---

Made with ❤️ pour la communauté trading Discord