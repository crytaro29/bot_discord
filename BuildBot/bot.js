// =======================
// IMPORTS
// =======================
const {
  Client,
  GatewayIntentBits,
  PermissionsBitField,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  SlashCommandBuilder,
  EmbedBuilder,
  REST,
  Routes
} = require("discord.js");

const { createCanvas } = require("canvas");
const Chart = require("chart.js/auto");

// =======================
// CLIENT
// =======================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages
  ]
});

const TOKEN = "TOKEN";
const CLIENT_ID = "CLIENT_ID";

// =======================
// CONSTANTES
// =======================
const ROLES = [
  "🏯 Direction",
  "📜 Surveillant",
  "🎓 Ancien",
  "🧑‍🎓 Interne",
  "🚪 Visiteur",
  "⛓ Isolé"
];

const EMPTY_PHRASES = [
  "jsp", "ok", "lol", "mdr", "osef", "pk", "bah", "je sais pas"
];

const CURFEW_START = 0;
const CURFEW_END = 6;

const CITATIONS = [
  "La clarté est la politesse de l'esprit. — Joubert",
  "Ce qui se conçoit bien s'énonce clairement. — Boileau",
  "Penser contre soi-même est la première liberté. — Camus",
  "L'éducation est l'arme la plus puissante pour changer le monde. — Mandela",
  "Le savoir est la seule richesse que l'on peut partager sans l'appauvrir. — Proverbe"
];

// =======================
// STOCKAGE MÉMOIRE
// =======================
const reputationData = {};
const infractions = {};
const warnings = {};
const dailyActivity = {};

// =======================
// COMMANDES SLASH
// =======================
const commands = [
  new SlashCommandBuilder()
    .setName("setup")
    .setDescription("Configure l'Internat (Admin seulement)"),
  
  new SlashCommandBuilder()
    .setName("reputation")
    .setDescription("Affiche la réputation d'un membre")
    .addUserOption(option =>
      option.setName("membre")
        .setDescription("Le membre à consulter (vous par défaut)")
        .setRequired(false)
    ),
  
  new SlashCommandBuilder()
    .setName("profil")
    .setDescription("Affiche le profil complet d'un membre")
    .addUserOption(option =>
      option.setName("membre")
        .setDescription("Le membre à consulter")
        .setRequired(false)
    ),
  
  new SlashCommandBuilder()
    .setName("infractions")
    .setDescription("Affiche les infractions d'un membre")
    .addUserOption(option =>
      option.setName("membre")
        .setDescription("Le membre à consulter")
        .setRequired(false)
    ),
  
  new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Avertir un membre (Surveillant+)")
    .addUserOption(option =>
      option.setName("membre")
        .setDescription("Le membre à avertir")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("raison")
        .setDescription("Raison de l'avertissement")
        .setRequired(true)
    ),
  
  new SlashCommandBuilder()
    .setName("pardon")
    .setDescription("Réinitialise les infractions d'un membre (Surveillant+)")
    .addUserOption(option =>
      option.setName("membre")
        .setDescription("Le membre à gracier")
        .setRequired(true)
    ),
  
  new SlashCommandBuilder()
    .setName("promouvoir")
    .setDescription("Promouvoir un Interne au rang d'Ancien (Direction)")
    .addUserOption(option =>
      option.setName("membre")
        .setDescription("Le membre à promouvoir")
        .setRequired(true)
    ),
  
  new SlashCommandBuilder()
    .setName("classement")
    .setDescription("Affiche le classement de réputation"),
  
  new SlashCommandBuilder()
    .setName("stats")
    .setDescription("Statistiques du serveur"),
  
  new SlashCommandBuilder()
    .setName("citation")
    .setDescription("Affiche une citation aléatoire")
].map(command => command.toJSON());

// =======================
// ENREGISTREMENT DES COMMANDES
// =======================
async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(TOKEN);
  
  try {
    console.log('📝 Enregistrement des commandes slash...');
    
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: commands }
    );
    
    console.log('✅ Commandes enregistrées avec succès !');
  } catch (error) {
    console.error('❌ Erreur lors de l\'enregistrement des commandes:', error);
  }
}

// =======================
// UTILITAIRES
// =======================
function addReputation(userId, amount, reason) {
  if (!reputationData[userId]) {
    reputationData[userId] = { reputation: 0, history: [] };
  }
  reputationData[userId].reputation += amount;
  reputationData[userId].history.push({
    date: new Date().toISOString().split("T")[0],
    value: amount,
    reason
  });
}

function addInfraction(member, reason = "Règle stylistique") {
  const id = member.id;
  infractions[id] = (infractions[id] || 0) + 1;

  if (infractions[id] === 3) {
    const iso = member.guild.roles.cache.find(r => r.name === "⛓ Isolé");
    if (iso) {
      member.roles.add(iso);
      member.send(`⛓ Vous avez été isolé après 3 infractions. Respectez le règlement pour être réintégré.`).catch(() => {});
    }
  } else {
    member.send(`⚠️ Infraction ${infractions[id]}/3 : ${reason}`).catch(() => {});
  }
  
  addReputation(id, -1, reason);
}

function hasRole(member, roleName) {
  return member.roles.cache.some(r => r.name === roleName);
}

function isStaff(member) {
  return hasRole(member, "🏯 Direction") || hasRole(member, "📜 Surveillant");
}

// =======================
// READY
// =======================
client.once("ready", async () => {
  console.log(`🏯 Internat actif : ${client.user.tag}`);
  await registerCommands();
});

// =======================
// SETUP COMPLET
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "setup") return;

  if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    return interaction.reply({ content: "❌ Accès refusé. Administrateur requis.", ephemeral: true });
  }

  const g = interaction.guild;
  await interaction.reply("🏗 Construction de l'Internat...");

  // RÔLES
  for (const name of ROLES.reverse()) {
    if (!g.roles.cache.find(r => r.name === name)) {
      await g.roles.create({ name });
    }
  }

  // CATÉGORIES
  const mkCat = n => g.channels.create({ name: n, type: ChannelType.GuildCategory });
  const mkTxt = (n, p, perms=[]) => g.channels.create({
    name: n,
    type: ChannelType.GuildText,
    parent: p,
    permissionOverwrites: perms
  });

  const admissions = await mkCat("🚪 ADMISSIONS");
  await mkTxt("📜-reglement", admissions, [
    { id: g.roles.everyone, deny: [PermissionsBitField.Flags.SendMessages], allow: [PermissionsBitField.Flags.ViewChannel] }
  ]);

  const accept = await mkTxt("✍️-acceptation", admissions);
  await mkTxt("📖-presentations", admissions);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("accept_rules")
      .setLabel("J'accepte le règlement")
      .setStyle(ButtonStyle.Success)
  );

  await accept.send({ content: "**📜 Règlement de l'Internat**\n\nPour accéder à l'établissement, vous devez accepter le règlement.", components: [row] });

  const etudes = await mkCat("📚 ÉTUDES");
  await mkTxt("📚-philosophie", etudes);
  await mkTxt("📜-litterature", etudes);
  await mkTxt("🌍-histoire", etudes);
  await mkTxt("🧠-debats", etudes);

  const archives = await mkCat("🕯 ARCHIVES");
  await mkTxt("📜-citations", archives);

  await interaction.followUp("✅ Internat opérationnel.");
});

// =======================
// ACCEPTATION
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isButton()) return;
  if (interaction.customId !== "accept_rules") return;

  const m = interaction.member;
  const interne = m.guild.roles.cache.find(r => r.name === "🧑‍🎓 Interne");
  const visiteur = m.guild.roles.cache.find(r => r.name === "🚪 Visiteur");

  await m.roles.add(interne);
  if (visiteur) await m.roles.remove(visiteur);

  addReputation(m.id, 5, "Admission à l'Internat");
  await interaction.reply({ content: "✅ Bienvenue à l'Internat, **Interne** !", ephemeral: true });
});

// =======================
// MODÉRATION STYLISTIQUE
// =======================
client.on("messageCreate", message => {
  if (message.author.bot || !message.guild) return;

  const member = message.member;
  const content = message.content.toLowerCase();

  // Couvre-feu
  const hour = new Date().getHours();
  const exempt = isStaff(member) || hasRole(member, "🎓 Ancien");

  if (hour >= CURFEW_START && hour < CURFEW_END && !exempt) {
    message.delete();
    member.send("🌙 Couvre-feu en vigueur (00h-06h). Repos obligatoire.").catch(() => {});
    return;
  }

  // Ignore les messages des staffs pour la modération stylistique
  if (isStaff(member)) return;

  // Trop court
  if (content.length < 25) {
    addInfraction(member, "Message trop court (< 25 caractères)");
    return;
  }

  // Vide sémantique
  if (EMPTY_PHRASES.some(p => content.includes(p))) {
    addInfraction(member, "Contenu vide ou inapproprié");
    return;
  }

  // Ponctuation pauvre
  if (!/[.,;:!?]/.test(content)) {
    addInfraction(member, "Absence de ponctuation");
    return;
  }

  // Récompense messages structurés
  if (content.length > 200 && /[.,;:!?]/.test(content)) {
    addReputation(member.id, 2, "Message structuré et argumenté");
  }

  // Suivi activité quotidienne
  const today = new Date().toISOString().split("T")[0];
  if (!dailyActivity[member.id]) dailyActivity[member.id] = {};
  dailyActivity[member.id][today] = (dailyActivity[member.id][today] || 0) + 1;
});

// =======================
// CITATION QUOTIDIENNE
// =======================
setInterval(() => {
  const ch = client.channels.cache.find(c => c.name === "📜-citations");
  if (!ch) return;
  const c = CITATIONS[Math.floor(Math.random() * CITATIONS.length)];
  
  const embed = new EmbedBuilder()
    .setTitle("📜 Citation du jour")
    .setDescription(`> ${c}`)
    .setColor("#D4AF37")
    .setTimestamp();
  
  ch.send({ embeds: [embed] });
}, 86400000);

// =======================
// GRAPHE DE RÉPUTATION
// =======================
async function generateGraph(userId, username) {
  const data = reputationData[userId];
  if (!data || data.history.length === 0) return null;

  let cum = 0;
  const labels = [];
  const values = [];

  data.history.forEach(h => {
    cum += h.value;
    labels.push(h.date);
    values.push(cum);
  });

  const canvas = createCanvas(800, 400);
  const ctx = canvas.getContext("2d");

  new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: `Réputation — ${username}`,
          data: values,
          tension: 0.3,
          borderColor: "#D4AF37",
          backgroundColor: "rgba(212, 175, 55, 0.1)"
        },
        {
          label: "Palier Ancien (15)",
          data: labels.map(() => 15),
          borderDash: [5,5],
          borderColor: "#8B4513"
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: "Évolution de la réputation"
        }
      }
    }
  });

  return canvas.toBuffer();
}

// =======================
// COMMANDE /reputation
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "reputation") return;

  const target = interaction.options.getUser("membre") || interaction.user;
  const data = reputationData[target.id];

  if (!data) {
    return interaction.reply({ content: "❌ Aucune donnée de réputation pour ce membre.", ephemeral: true });
  }

  const buf = await generateGraph(target.id, target.username);

  const embed = new EmbedBuilder()
    .setTitle(`📊 Réputation de ${target.username}`)
    .setDescription(`**Score actuel :** ${data.reputation} points`)
    .setColor("#D4AF37")
    .setThumbnail(target.displayAvatarURL())
    .setTimestamp();

  if (buf) {
    await interaction.reply({
      embeds: [embed],
      files: [{ attachment: buf, name: "reputation.png" }]
    });
  } else {
    await interaction.reply({ embeds: [embed] });
  }
});

// =======================
// COMMANDE /profil
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "profil") return;

  const target = interaction.options.getUser("membre") || interaction.user;
  const member = interaction.guild.members.cache.get(target.id);
  
  const rep = reputationData[target.id]?.reputation || 0;
  const inf = infractions[target.id] || 0;
  const warn = warnings[target.id] || 0;

  const roles = member.roles.cache
    .filter(r => r.name !== "@everyone")
    .map(r => r.name)
    .join(", ") || "Aucun";

  const embed = new EmbedBuilder()
    .setTitle(`👤 Profil de ${target.username}`)
    .setThumbnail(target.displayAvatarURL())
    .addFields(
      { name: "📊 Réputation", value: `${rep} points`, inline: true },
      { name: "⚠️ Infractions", value: `${inf}/3`, inline: true },
      { name: "📋 Avertissements", value: `${warn}`, inline: true },
      { name: "🎭 Rôles", value: roles }
    )
    .setColor("#5865F2")
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
});

// =======================
// COMMANDE /infractions
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "infractions") return;

  const target = interaction.options.getUser("membre") || interaction.user;
  const inf = infractions[target.id] || 0;

  const embed = new EmbedBuilder()
    .setTitle(`⚠️ Infractions de ${target.username}`)
    .setDescription(`**${inf}/3** infractions enregistrées`)
    .setColor(inf >= 3 ? "#ED4245" : inf >= 2 ? "#FEE75C" : "#57F287")
    .setThumbnail(target.displayAvatarURL());

  if (inf >= 3) {
    embed.addFields({ name: "⛓ Statut", value: "Membre isolé" });
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
});

// =======================
// COMMANDE /warn
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "warn") return;

  if (!isStaff(interaction.member)) {
    return interaction.reply({ content: "❌ Réservé aux Surveillants et Direction.", ephemeral: true });
  }

  const target = interaction.options.getUser("membre");
  const raison = interaction.options.getString("raison");
  const member = interaction.guild.members.cache.get(target.id);

  warnings[target.id] = (warnings[target.id] || 0) + 1;
  addReputation(target.id, -3, `Avertissement : ${raison}`);

  const embed = new EmbedBuilder()
    .setTitle("⚠️ Avertissement")
    .setDescription(`${target} a reçu un avertissement`)
    .addFields(
      { name: "Raison", value: raison },
      { name: "Modérateur", value: interaction.user.username }
    )
    .setColor("#FEE75C")
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
  
  member.send(`⚠️ Vous avez reçu un avertissement.\n**Raison :** ${raison}\n**Modérateur :** ${interaction.user.username}`).catch(() => {});
});

// =======================
// COMMANDE /pardon
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "pardon") return;

  if (!isStaff(interaction.member)) {
    return interaction.reply({ content: "❌ Réservé aux Surveillants et Direction.", ephemeral: true });
  }

  const target = interaction.options.getUser("membre");
  const member = interaction.guild.members.cache.get(target.id);

  infractions[target.id] = 0;
  
  const iso = member.guild.roles.cache.find(r => r.name === "⛓ Isolé");
  if (iso && member.roles.cache.has(iso.id)) {
    await member.roles.remove(iso);
  }

  addReputation(target.id, 5, "Rédemption");

  await interaction.reply(`✅ ${target} a été gracié. Infractions réinitialisées.`);
  member.send("🕊️ Vos infractions ont été pardonnées. Nouvelle chance !").catch(() => {});
});

// =======================
// COMMANDE /promouvoir
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "promouvoir") return;

  if (!hasRole(interaction.member, "🏯 Direction")) {
    return interaction.reply({ content: "❌ Réservé à la Direction.", ephemeral: true });
  }

  const target = interaction.options.getUser("membre");
  const member = interaction.guild.members.cache.get(target.id);
  
  const rep = reputationData[target.id]?.reputation || 0;
  
  if (rep < 15) {
    return interaction.reply({ content: `❌ ${target.username} n'a que ${rep}/15 points de réputation requis.`, ephemeral: true });
  }

  const ancien = member.guild.roles.cache.find(r => r.name === "🎓 Ancien");
  const interne = member.guild.roles.cache.find(r => r.name === "🧑‍🎓 Interne");

  if (ancien) await member.roles.add(ancien);
  if (interne) await member.roles.remove(interne);

  const embed = new EmbedBuilder()
    .setTitle("🎓 Promotion")
    .setDescription(`${target} est promu au rang d'**Ancien** !`)
    .setColor("#D4AF37")
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
  member.send("🎓 Félicitations ! Vous êtes promu au rang d'Ancien.").catch(() => {});
});

// =======================
// COMMANDE /classement
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "classement") return;

  const sorted = Object.entries(reputationData)
    .sort((a, b) => b[1].reputation - a[1].reputation)
    .slice(0, 10);

  if (sorted.length === 0) {
    return interaction.reply("❌ Aucune donnée de réputation.");
  }

  let desc = "";
  for (let i = 0; i < sorted.length; i++) {
    const [userId, data] = sorted[i];
    const user = await client.users.fetch(userId).catch(() => null);
    const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`;
    desc += `${medal} **${user?.username || "Inconnu"}** — ${data.reputation} pts\n`;
  }

  const embed = new EmbedBuilder()
    .setTitle("🏆 Classement de réputation")
    .setDescription(desc)
    .setColor("#D4AF37")
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
});

// =======================
// COMMANDE /stats
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "stats") return;

  const totalMembers = interaction.guild.memberCount;
  const totalRep = Object.values(reputationData).reduce((sum, d) => sum + d.reputation, 0);
  const totalInf = Object.values(infractions).reduce((sum, n) => sum + n, 0);

  const embed = new EmbedBuilder()
    .setTitle("📊 Statistiques de l'Internat")
    .addFields(
      { name: "👥 Membres", value: `${totalMembers}`, inline: true },
      { name: "📈 Réputation totale", value: `${totalRep}`, inline: true },
      { name: "⚠️ Infractions totales", value: `${totalInf}`, inline: true }
    )
    .setColor("#5865F2")
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
});

// =======================
// COMMANDE /citation
// =======================
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "citation") return;

  const c = CITATIONS[Math.floor(Math.random() * CITATIONS.length)];

  const embed = new EmbedBuilder()
    .setTitle("📜 Citation")
    .setDescription(`> ${c}`)
    .setColor("#D4AF37")
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
});

// =======================
client.login(TOKEN);