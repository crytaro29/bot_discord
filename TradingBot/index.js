import 'dotenv/config';
import fs from 'fs';
import {
  Client,
  GatewayIntentBits,
  Partials,
  REST,
  Routes,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  PermissionFlagsBits
} from 'discord.js';

import { commands } from './commands.js';
import * as cryptoModule from './crypto.js';
import * as stockModule from './stock.js';
import { PortfolioManager } from './portfolio.js';
import { AlertManager } from './alerts.js';
import { TechnicalAnalysis } from './technical.js';

// ----------------------
// Configuration & Validation
// ----------------------
const TOKEN = process.env.trader;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;
const ALPHA_KEY = process.env.ALPHA_VANTAGE_KEY || '';

if (!TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error('❌ Veuillez définir TOKEN, CLIENT_ID et GUILD_ID dans .env');
  process.exit(1);
}

// ----------------------
// Managers Initialization
// ----------------------
const portfolioManager = new PortfolioManager('./data/portfolios.json');
const alertManager = new AlertManager('./data/alerts.json');
const technicalAnalysis = new TechnicalAnalysis();

// ----------------------
// Command Registration
// ----------------------
const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
  try {
    console.log('📝 Enregistrement des commandes...');
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
    console.log('✅ Commandes enregistrées avec succès');
  } catch (err) {
    console.error('❌ Erreur lors de l\'enregistrement des commandes :', err);
  }
})();

// ----------------------
// Client Initialization
// ----------------------
const client = new Client({ 
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages
  ], 
  partials: [Partials.Channel] 
});

client.once('ready', () => {
  console.log(`✅ Bot connecté : ${client.user.tag}`);
  console.log(`📊 Serveurs actifs : ${client.guilds.cache.size}`);
  
  // Start alert checking system
  startAlertSystem();
});

// ----------------------
// Alert System (Background)
// ----------------------
function startAlertSystem() {
  setInterval(async () => {
    const alerts = alertManager.getActiveAlerts();
    for (const alert of alerts) {
      try {
        let currentPrice;
        if (alert.type === 'crypto') {
          const data = await cryptoModule.fetchCrypto(alert.symbol);
          currentPrice = data.price;
        } else {
          const data = await stockModule.fetchStock(alert.symbol, ALPHA_KEY);
          currentPrice = data.price;
        }

        if (alertManager.shouldTrigger(alert, currentPrice)) {
          const channel = await client.channels.fetch(alert.channelId);
          const embed = new EmbedBuilder()
            .setTitle('🔔 Alerte de prix déclenchée !')
            .setDescription(`**${alert.symbol.toUpperCase()}** a atteint ${currentPrice.toFixed(2)} USD`)
            .addFields(
              { name: 'Prix cible', value: `${alert.targetPrice} USD`, inline: true },
              { name: 'Condition', value: alert.condition === 'above' ? '📈 Au-dessus' : '📉 En-dessous', inline: true }
            )
            .setColor(alert.condition === 'above' ? 0x2ecc71 : 0xe74c3c)
            .setTimestamp();
          
          await channel.send({ content: `<@${alert.userId}>`, embeds: [embed] });
          alertManager.removeAlert(alert.id);
        }
      } catch (err) {
        console.error(`Erreur lors de la vérification de l'alerte ${alert.id}:`, err);
      }
    }
  }, 60000); // Check every minute
}

// ----------------------
// Interaction Handler
// ----------------------
client.on('interactionCreate', async (interaction) => {
  try {
    
    // ----------------------
    // /marcher - Aperçu du marché
    // ----------------------
    if (interaction.isChatInputCommand() && interaction.commandName === 'marcher') {
      const embed = new EmbedBuilder()
        .setTitle('📊 Marchés Financiers')
        .setDescription('Sélectionnez un marché pour consulter les données en temps réel')
        .addFields(
          { name: '🪙 Crypto', value: 'Bitcoin, Ethereum, et plus', inline: true },
          { name: '📈 Actions', value: 'Entreprises cotées en bourse', inline: true },
          { name: '📊 Indices', value: 'S&P 500, CAC 40, DAX', inline: true }
        )
        .setColor(0x1f8b4c)
        .setFooter({ text: 'Données mises à jour en temps réel' })
        .setTimestamp();

      const menu = new StringSelectMenuBuilder()
        .setCustomId('select_market')
        .setPlaceholder('🔍 Sélectionnez un marché...')
        .addOptions([
          { label: '🪙 Crypto-monnaies', value: 'crypto', description: 'Bitcoin, Ethereum, Altcoins' },
          { label: '📊 Indices boursiers', value: 'indices', description: 'S&P 500, CAC 40, DAX' },
          { label: '📈 Actions', value: 'stocks', description: 'Actions individuelles' }
        ]);

      return await interaction.reply({ 
        embeds: [embed], 
        components: [new ActionRowBuilder().addComponents(menu)], 
        ephemeral: false 
      });
    }

    // ----------------------
    // /portfolio - Portfolio Management
    // ----------------------
    if (interaction.isChatInputCommand() && interaction.commandName === 'portfolio') {
      const action = interaction.options.getString('action');
      const userId = interaction.user.id;

      if (action === 'voir') {
        const portfolio = portfolioManager.getPortfolio(userId);
        if (!portfolio || portfolio.assets.length === 0) {
          return await interaction.reply({ 
            embeds: [new EmbedBuilder()
              .setTitle('📂 Portfolio vide')
              .setDescription('Vous n\'avez pas encore d\'actifs. Utilisez `/portfolio action:ajouter` pour commencer.')
              .setColor(0x95a5a6)
            ], 
            ephemeral: true 
          });
        }

        let totalValue = 0;
        const assetFields = [];

        for (const asset of portfolio.assets) {
          try {
            let currentPrice;
            if (asset.type === 'crypto') {
              const data = await cryptoModule.fetchCrypto(asset.symbol);
              currentPrice = data.price;
            } else {
              const data = await stockModule.fetchStock(asset.symbol, ALPHA_KEY);
              currentPrice = data.price;
            }

            const value = currentPrice * asset.quantity;
            const profit = value - (asset.buyPrice * asset.quantity);
            const profitPercent = ((currentPrice - asset.buyPrice) / asset.buyPrice * 100).toFixed(2);
            
            totalValue += value;

            assetFields.push({
              name: `${asset.symbol.toUpperCase()} (${asset.type})`,
              value: `Quantité: ${asset.quantity}\nPrix d'achat: ${asset.buyPrice.toFixed(2)} USD\nPrix actuel: ${currentPrice.toFixed(2)} USD\nValeur: ${value.toFixed(2)} USD\nP&L: ${profit >= 0 ? '📈' : '📉'} ${profit.toFixed(2)} USD (${profitPercent}%)`,
              inline: true
            });
          } catch (err) {
            console.error(`Erreur pour ${asset.symbol}:`, err);
          }
        }
        const embed = new EmbedBuilder()
          .setTitle('📂 Votre Portfolio')
          .setDescription(`Valeur totale: **${totalValue.toFixed(2)} USD**`)
          .addFields(assetFields)
          .setColor(0x3498db)
          .setTimestamp();

        return await interaction.reply({ embeds: [embed], ephemeral: true });
      }
      if (action === 'ajouter') {
        const type = interaction.options.getString('type');
        const symbol = interaction.options.getString('symbol').toLowerCase();
        const quantity = interaction.options.getNumber('quantite');
        const buyPrice = interaction.options.getNumber('prix_achat');

        portfolioManager.addAsset(userId, { type, symbol, quantity, buyPrice });

        return await interaction.reply({
          embeds: [new EmbedBuilder()
            .setTitle('✅ Actif ajouté')
            .setDescription(`${quantity} ${symbol.toUpperCase()} ajouté à votre portfolio`)
            .setColor(0x2ecc71)
          ],
          ephemeral: true
        });
      }
      if (action === 'supprimer') {
        const symbol = interaction.options.getString('symbol').toLowerCase();
        portfolioManager.removeAsset(userId, symbol);

        return await interaction.reply({
          embeds: [new EmbedBuilder()
            .setTitle('🗑️ Actif supprimé')
            .setDescription(`${symbol.toUpperCase()} retiré de votre portfolio`)
            .setColor(0xe74c3c)
          ],
          ephemeral: true
        });
      }
    }

    // ----------------------
    // /alerte - Price Alerts
    // ----------------------
    if (interaction.isChatInputCommand() && interaction.commandName === 'alerte') {
      const action = interaction.options.getString('action');

      if (action === 'creer') {
        const type = interaction.options.getString('type');
        const symbol = interaction.options.getString('symbol').toLowerCase();
        const targetPrice = interaction.options.getNumber('prix');
        const condition = interaction.options.getString('condition');

        alertManager.createAlert({
          userId: interaction.user.id,
          channelId: interaction.channelId,
          type,
          symbol,
          targetPrice,
          condition
        });
        return await interaction.reply({
          embeds: [new EmbedBuilder()
            .setTitle('✅ Alerte créée')
            .setDescription(`Vous serez notifié quand ${symbol.toUpperCase()} sera ${condition === 'above' ? 'au-dessus' : 'en-dessous'} de ${targetPrice} USD`)
            .setColor(0x3498db)
          ],
          ephemeral: true
        });
      }
      if (action === 'liste') {
        const alerts = alertManager.getUserAlerts(interaction.user.id);
        if (alerts.length === 0) {
          return await interaction.reply({
            embeds: [new EmbedBuilder()
              .setTitle('📋 Aucune alerte')
              .setDescription('Créez une alerte avec `/alerte action:creer`')
              .setColor(0x95a5a6)
            ],
            ephemeral: true
          });
        }
        const embed = new EmbedBuilder()
          .setTitle('📋 Vos alertes actives')
          .setColor(0x3498db);

        alerts.forEach(alert => {
          embed.addFields({
            name: `${alert.symbol.toUpperCase()} (${alert.type})`,
            value: `Prix cible: ${alert.targetPrice} USD\nCondition: ${alert.condition === 'above' ? '📈 Au-dessus' : '📉 En-dessous'}`,
            inline: true
          });
        });

        return await interaction.reply({ embeds: [embed], ephemeral: true });
      }
    }
    // ----------------------
    // /analyse - Technical Analysis
    // ----------------------
    if (interaction.isChatInputCommand() && interaction.commandName === 'analyse') {
      const type = interaction.options.getString('type');
      const symbol = interaction.options.getString('symbol').toLowerCase();

      await interaction.deferReply();

      try {
        let hist;
        if (type === 'crypto') {
          hist = await cryptoModule.fetchCryptoHistory(symbol, 30);
        } else {
          hist = await stockModule.fetchStockHistory(symbol, ALPHA_KEY, 30);
        }

        const analysis = technicalAnalysis.analyze(hist.prices);
        
        const embed = new EmbedBuilder()
          .setTitle(`📊 Analyse technique - ${symbol.toUpperCase()}`)
          .addFields(
            { name: '📈 SMA (20)', value: `${analysis.sma20.toFixed(2)} USD`, inline: true },
            { name: '📉 EMA (12)', value: `${analysis.ema12.toFixed(2)} USD`, inline: true },
            { name: '💪 RSI (14)', value: `${analysis.rsi.toFixed(2)}`, inline: true },
            { name: '🎯 Tendance', value: analysis.trend, inline: true },
            { name: '⚡ Signal', value: analysis.signal, inline: true },
            { name: '📊 Volatilité', value: `${analysis.volatility.toFixed(2)}%`, inline: true }
          )
          .setDescription(analysis.recommendation)
          .setColor(analysis.signal === 'ACHAT' ? 0x2ecc71 : analysis.signal === 'VENTE' ? 0xe74c3c : 0xf39c12)
          .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
      } catch (err) {
        await interaction.editReply({
          embeds: [new EmbedBuilder()
            .setTitle('❌ Erreur')
            .setDescription('Impossible d\'effectuer l\'analyse technique')
            .setColor(0xe74c3c)
          ]
        });
      }
    }

    // ----------------------
    // /comparer - Compare Assets
    // ----------------------
    if (interaction.isChatInputCommand() && interaction.commandName === 'comparer') {
      const symbol1 = interaction.options.getString('symbole1').toLowerCase();
      const symbol2 = interaction.options.getString('symbole2').toLowerCase();
      const type = interaction.options.getString('type');

      await interaction.deferReply();

      try {
        let data1, data2;
        if (type === 'crypto') {
          data1 = await cryptoModule.fetchCrypto(symbol1);
          data2 = await cryptoModule.fetchCrypto(symbol2);
        } else {
          data1 = await stockModule.fetchStock(symbol1, ALPHA_KEY);
          data2 = await stockModule.fetchStock(symbol2, ALPHA_KEY);
        }

        const embed = new EmbedBuilder()
          .setTitle('⚖️ Comparaison d\'actifs')
          .addFields(
            { name: `${symbol1.toUpperCase()} - Prix`, value: `${data1.price.toFixed(2)} USD`, inline: true },
            { name: `${symbol2.toUpperCase()} - Prix`, value: `${data2.price.toFixed(2)} USD`, inline: true },
            { name: '\u200B', value: '\u200B', inline: true },
            { name: `${symbol1.toUpperCase()} - Variation 24h`, value: `${(data1.change24h ?? data1.change ?? 0).toFixed(2)}%`, inline: true },
            { name: `${symbol2.toUpperCase()} - Variation 24h`, value: `${(data2.change24h ?? data2.change ?? 0).toFixed(2)}%`, inline: true },
            { name: '\u200B', value: '\u200B', inline: true }
          )
          .setColor(0x9b59b6)
          .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
      } catch (err) {
        await interaction.editReply({
          embeds: [new EmbedBuilder()
            .setTitle('❌ Erreur')
            .setDescription('Impossible de comparer ces actifs')
            .setColor(0xe74c3c)
          ]
        });
      }
    }

    // ----------------------
    // /notifs - Notifications (kept from original)
    // ----------------------
    if (interaction.isChatInputCommand() && interaction.commandName === 'notifs') {
      const embed = new EmbedBuilder()
        .setTitle('🔔 Système de notifications')
        .setDescription('Utilisez `/alerte` pour créer des alertes de prix personnalisées')
        .addFields(
          { name: 'Créer une alerte', value: '`/alerte action:creer`' },
          { name: 'Voir vos alertes', value: '`/alerte action:liste`' }
        )
        .setColor(0xf39c12);
      return await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // ----------------------
    // /investissement - Investment Guide
    // ----------------------
    if (interaction.isChatInputCommand() && interaction.commandName === 'investissement') {
      const embed = new EmbedBuilder()
        .setTitle('📚 Guide d\'investissement')
        .setDescription('Principes fondamentaux pour investir intelligemment')
        .addFields(
          { name: '1️⃣ Commencer progressivement', value: 'Investissez régulièrement de petites sommes (DCA)' },
          { name: '2️⃣ Diversifier', value: 'Ne mettez pas tous vos œufs dans le même panier' },
          { name: '3️⃣ Vision long terme', value: 'Ne paniquez pas face aux fluctuations court terme' },
          { name: '4️⃣ Se former', value: 'Suivez des sources fiables et continuez d\'apprendre' },
          { name: '5️⃣ Gérer les risques', value: 'N\'investissez que ce que vous pouvez vous permettre de perdre' },
          { name: '6️⃣ Utiliser les outils', value: 'Alertes, analyse technique, portfolio tracking' }
        )
        .setColor(0x2ecc71)
        .setFooter({ text: 'Ces informations sont fournies à titre éducatif et ne constituent pas un conseil en investissement' });
      return await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // ----------------------
    // /calcul - Value Calculator
    // ----------------------
    if (interaction.isChatInputCommand() && interaction.commandName === 'calcul') {
      const type = interaction.options.getString('type');
      const symbol = interaction.options.getString('symbol').toLowerCase();
      const quantite = interaction.options.getNumber('quantite');
      const devise = interaction.options.getString('devise').toUpperCase();

      let data;
      try {
        if (type === 'crypto') data = await cryptoModule.fetchCrypto(symbol);
        else data = await stockModule.fetchStock(symbol, ALPHA_KEY);
      } catch {
        return await interaction.reply({ 
          embeds: [new EmbedBuilder()
            .setTitle('❌ Erreur')
            .setDescription('Impossible de récupérer le prix')
            .setColor(0xe74c3c)
          ], 
          ephemeral: true 
        });
      }
      const price = data.price;
      const totalUSD = price * quantite;
      const total = devise === 'EUR' ? (totalUSD * 0.93).toFixed(2) : totalUSD.toFixed(2);
      const changePercent = (data.change24h ?? data.change ?? 0).toFixed(2);

      const embed = new EmbedBuilder()
        .setTitle('💰 Calculateur de valeur')
        .addFields(
          { name: 'Actif', value: symbol.toUpperCase(), inline: true },
          { name: 'Quantité', value: quantite.toString(), inline: true },
          { name: 'Prix unitaire', value: `${price.toFixed(2)} USD`, inline: true },
          { name: 'Valeur totale', value: `**${total} ${devise}**`, inline: false },
          { name: 'Variation 24h', value: `${changePercent}%`, inline: true }
        )
        .setColor(0x3498db)
        .setTimestamp();

      return await interaction.reply({ embeds: [embed], ephemeral: true });
    }
    // ----------------------
    // String Select Menus (Market Selection)
    // ----------------------
    if (interaction.isStringSelectMenu()) {
      const val = interaction.values[0];

      // Market selection
      if (interaction.customId === 'select_market') {
        const embed = new EmbedBuilder()
          .setTitle('🔍 Sélection détaillée')
          .setDescription('Choisissez un actif spécifique')
          .setColor(0x2b6cb0);

        let menu = new StringSelectMenuBuilder()
          .setCustomId('select_sub')
          .setPlaceholder('Sélectionnez un actif...');

        if (val === 'crypto') {
          menu.addOptions(cryptoModule.cryptoList.map(c => ({ 
            label: c.toUpperCase(), 
            value: `crypto_${c}`,
            emoji: '🪙'
          })));
        }
        if (val === 'stocks') {
          menu.addOptions(stockModule.stockList.map(s => ({ 
            label: s.toUpperCase(), 
            value: `stock_${s}`,
            emoji: '📈'
          })));
        }
        if (val === 'indices') {
          menu.addOptions([
            { label: 'S&P 500', value: 'index_sp500', emoji: '🇺🇸' },
            { label: 'CAC 40', value: 'index_cac40', emoji: '🇫🇷' },
            { label: 'DAX', value: 'index_dax', emoji: '🇩🇪' }
          ]);
        }
        return await interaction.update({ 
          embeds: [embed], 
          components: [new ActionRowBuilder().addComponents(menu)] 
        });
      }
      // Subcategory selection (Asset details)
      if (interaction.customId === 'select_sub') {
        const loading = new EmbedBuilder()
          .setTitle('⏳ Chargement...')
          .setDescription('Récupération des données du marché...')
          .setColor(0xf1c40f);
        await interaction.update({ embeds: [loading], components: [] });
        let data, hist, chartUrl, embed, symbol;
        try {
          if (val.startsWith('crypto_')) {
            symbol = val.split('_')[1];
            data = await cryptoModule.fetchCrypto(symbol);
            hist = await cryptoModule.fetchCryptoHistory(symbol);
            chartUrl = cryptoModule.generateChart(hist.labels, hist.prices, `${symbol.toUpperCase()} - 7 jours`);
          } else if (val.startsWith('stock_') || val.startsWith('index_')) {
            symbol = val.split('_')[1] || val;
            data = await stockModule.fetchStock(symbol, ALPHA_KEY);
            hist = await stockModule.fetchStockHistory(symbol, ALPHA_KEY);
            chartUrl = stockModule.generateChart(hist.labels, hist.prices, `${symbol.toUpperCase()} - 7 jours`);
          }
          const changePercent = (data.change24h ?? data.change ?? 0);
          const changeEmoji = changePercent >= 0 ? '📈' : '📉';
          const changeColor = changePercent >= 0 ? 0x2ecc71 : 0xe74c3c;

          embed = new EmbedBuilder()
            .setTitle(`${changeEmoji} ${symbol.toUpperCase()}`)
            .addFields(
              { name: '💵 Prix actuel', value: `**${data.price.toFixed(2)} USD**`, inline: true },
              { name: '📊 Variation 24h', value: `${changePercent.toFixed(2)}%`, inline: true },
              { name: '🕐 Mis à jour', value: 'À l\'instant', inline: true }
            )
            .setColor(changeColor)
            .setTimestamp();
          if (chartUrl) embed.setImage(chartUrl);
          const btnRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId('page_info')
              .setLabel('📋 Infos')
              .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
              .setCustomId('page_chart')
              .setLabel('📊 Graphique')
              .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
              .setCustomId('page_analysis')
              .setLabel('🔬 Analyse')
              .setStyle(ButtonStyle.Success)
          );
          const message = await interaction.editReply({ 
            embeds: [embed], 
            components: [btnRow] 
          });
          // Button collector for pagination
          const collector = message.createMessageComponentCollector({ 
            componentType: ComponentType.Button, 
            time: 180000 
          });

          collector.on('collect', async i => {
            if (i.user.id !== interaction.user.id) {
              return i.reply({ 
                content: "❌ Ces boutons ne sont pas pour vous !", 
                ephemeral: true 
              });
            }

            if (i.customId === 'page_info') {
              const infoEmbed = new EmbedBuilder()
                .setTitle(`📋 ${symbol.toUpperCase()} - Informations détaillées`)
                .addFields(
                  { name: '💵 Prix', value: `${data.price.toFixed(2)} USD` },
                  { name: '📊 Variation 24h', value: `${changePercent.toFixed(2)}%` },
                  { name: '📈 Type', value: val.startsWith('crypto') ? 'Crypto-monnaie' : 'Action/Indice' },
                  { name: '🔄 Mise à jour', value: 'Temps réel' }
                )
                .setColor(changeColor)
                .setTimestamp();
              
              await i.update({ embeds: [infoEmbed], components: [btnRow] });
            }

            if (i.customId === 'page_chart') {
              const chartEmbed = new EmbedBuilder()
                .setTitle(`📊 ${symbol.toUpperCase()} - Graphique 7 jours`)
                .setImage(chartUrl)
                .setColor(changeColor)
                .setTimestamp();
              
              await i.update({ embeds: [chartEmbed], components: [btnRow] });
            }

            if (i.customId === 'page_analysis') {
              try {
                const analysis = technicalAnalysis.analyze(hist.prices);
                const analysisEmbed = new EmbedBuilder()
                  .setTitle(`🔬 ${symbol.toUpperCase()} - Analyse technique`)
                  .addFields(
                    { name: '📈 SMA (20)', value: `${analysis.sma20.toFixed(2)} USD`, inline: true },
                    { name: '📉 EMA (12)', value: `${analysis.ema12.toFixed(2)} USD`, inline: true },
                    { name: '💪 RSI (14)', value: `${analysis.rsi.toFixed(2)}`, inline: true },
                    { name: '🎯 Tendance', value: analysis.trend, inline: true },
                    { name: '⚡ Signal', value: analysis.signal, inline: true },
                    { name: '📊 Volatilité', value: `${analysis.volatility.toFixed(2)}%`, inline: true }
                  )
                  .setDescription(analysis.recommendation)
                  .setColor(analysis.signal === 'ACHAT' ? 0x2ecc71 : analysis.signal === 'VENTE' ? 0xe74c3c : 0xf39c12)
                  .setTimestamp();
                
                await i.update({ embeds: [analysisEmbed], components: [btnRow] });
              } catch {
                await i.reply({ 
                  content: '❌ Impossible d\'effectuer l\'analyse technique', 
                  ephemeral: true 
                });
              }
            }
          });

          collector.on('end', () => {
            interaction.editReply({ components: [] }).catch(() => {});
          });

        } catch (err) {
          console.error('Erreur récupération données:', err);
          embed = new EmbedBuilder()
            .setTitle('❌ Erreur')
            .setDescription('Impossible de récupérer les données du marché')
            .setColor(0xe74c3c);
          
          await interaction.editReply({ embeds: [embed], components: [] });
        }
      }
    }

  } catch (err) {
    console.error('❌ Erreur interaction:', err);
    const errorEmbed = new EmbedBuilder()
      .setTitle('❌ Erreur')
      .setDescription('Une erreur inattendue s\'est produite')
      .setColor(0xe74c3c);

    if (interaction.replied || interaction.deferred) {
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    } else {
      await interaction.reply({ embeds: [errorEmbed], ephemeral: true }).catch(() => {});
    }
  }
});

// ----------------------
// Error Handling
// ----------------------
process.on('unhandledRejection', err => {
  console.error('❌ Unhandled promise rejection:', err);
});

client.login(TOKEN);