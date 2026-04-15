// commands.js - Enhanced Command Definitions
export const commands = [
  {
    name: 'marcher',
    description: '📊 Consulter les marchés financiers en temps réel',
  },
  {
    name: 'portfolio',
    description: '📂 Gérer votre portfolio d\'investissement',
    options: [
      {
        name: 'action',
        description: 'Action à effectuer',
        type: 3,
        required: true,
        choices: [
          { name: '👀 Voir mon portfolio', value: 'voir' },
          { name: '➕ Ajouter un actif', value: 'ajouter' },
          { name: '➖ Supprimer un actif', value: 'supprimer' }
        ]
      },
      {
        name: 'type',
        description: 'Type d\'actif',
        type: 3,
        required: false,
        choices: [
          { name: 'Crypto', value: 'crypto' },
          { name: 'Action', value: 'stock' }
        ]
      },
      {
        name: 'symbol',
        description: 'Symbole de l\'actif (ex: btc, aapl)',
        type: 3,
        required: false
      },
      {
        name: 'quantite',
        description: 'Quantité possédée',
        type: 10,
        required: false
      },
      {
        name: 'prix_achat',
        description: 'Prix d\'achat unitaire en USD',
        type: 10,
        required: false
      }
    ]
  },
  {
    name: 'alerte',
    description: '🔔 Gérer vos alertes de prix',
    options: [
      {
        name: 'action',
        description: 'Action à effectuer',
        type: 3,
        required: true,
        choices: [
          { name: '➕ Créer une alerte', value: 'creer' },
          { name: '📋 Voir mes alertes', value: 'liste' }
        ]
      },
      {
        name: 'type',
        description: 'Type d\'actif',
        type: 3,
        required: false,
        choices: [
          { name: 'Crypto', value: 'crypto' },
          { name: 'Action', value: 'stock' }
        ]
      },
      {
        name: 'symbol',
        description: 'Symbole de l\'actif',
        type: 3,
        required: false
      },
      {
        name: 'prix',
        description: 'Prix cible en USD',
        type: 10,
        required: false
      },
      {
        name: 'condition',
        description: 'Condition de déclenchement',
        type: 3,
        required: false,
        choices: [
          { name: '📈 Au-dessus du prix', value: 'above' },
          { name: '📉 En-dessous du prix', value: 'below' }
        ]
      }
    ]
  },
  {
    name: 'analyse',
    description: '🔬 Analyse technique approfondie d\'un actif',
    options: [
      {
        name: 'type',
        description: 'Type d\'actif',
        type: 3,
        required: true,
        choices: [
          { name: 'Crypto', value: 'crypto' },
          { name: 'Action', value: 'stock' }
        ]
      },
      {
        name: 'symbol',
        description: 'Symbole de l\'actif (ex: btc, aapl)',
        type: 3,
        required: true
      }
    ]
  },
  {
    name: 'comparer',
    description: '⚖️ Comparer deux actifs',
    options: [
      {
        name: 'type',
        description: 'Type d\'actif',
        type: 3,
        required: true,
        choices: [
          { name: 'Crypto', value: 'crypto' },
          { name: 'Action', value: 'stock' }
        ]
      },
      {
        name: 'symbole1',
        description: 'Premier actif',
        type: 3,
        required: true
      },
      {
        name: 'symbole2',
        description: 'Deuxième actif',
        type: 3,
        required: true
      }
    ]
  },
  {
    name: 'calcul',
    description: '💰 Calculer la valeur d\'un actif',
    options: [
      {
        name: 'type',
        description: 'Type d\'actif',
        type: 3,
        required: true,
        choices: [
          { name: 'Crypto', value: 'crypto' },
          { name: 'Action', value: 'stock' }
        ]
      },
      {
        name: 'symbol',
        description: 'Symbole de l\'actif',
        type: 3,
        required: true
      },
      {
        name: 'quantite',
        description: 'Quantité',
        type: 10,
        required: true
      },
      {
        name: 'devise',
        description: 'Devise de conversion',
        type: 3,
        required: true,
        choices: [
          { name: 'USD', value: 'usd' },
          { name: 'EUR', value: 'eur' }
        ]
      }
    ]
  },
  {
    name: 'notifs',
    description: '🔔 Gérer les notifications du bot'
  },
  {
    name: 'investissement',
    description: '📚 Guide et conseils pour investir intelligemment'
  }
];