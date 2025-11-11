// ==== LOAD ENVIRONMENT VARIABLES ====
require('dotenv').config();
const { 
  Client, 
  GatewayIntentBits, 
  SlashCommandBuilder, 
  Collection, 
  REST, 
  Routes, 
  PermissionFlagsBits 
} = require('discord.js');
const fs = require('fs');
const http = require('http');

// ==== CONFIGURATION ====
const TOKEN = process.env.TOKEN || "YOUR_BOT_TOKEN_HERE";
const CLIENT_ID = process.env.CLIENT_ID || "YOUR_CLIENT_ID_HERE";
const GUILD_ID = process.env.GUILD_ID || "YOUR_GUILD_ID_HERE";
const PORT = process.env.PORT || 3000;

// ==== CREATE CLIENT ====
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ],
});

client.commands = new Collection();

// ==== DEFINE /autorole COMMAND ====
const autoroleCommand = {
  data: new SlashCommandBuilder()
    .setName('autorole')
    .setDescription('Set the role to automatically assign to new members.')
    .addRoleOption(option =>
      option.setName('role')
        .setDescription('The role to assign automatically.')
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

  async execute(interaction) {
    const role = interaction.options.getRole('role');
    fs.writeFileSync('autorole.json', JSON.stringify({ roleId: role.id }, null, 2));
    await interaction.reply(`✅ Auto-role has been set to **${role.name}**!`);
  }
};

client.commands.set(autoroleCommand.data.name, autoroleCommand);
const commands = [autoroleCommand.data.toJSON()];

// ==== REGISTER SLASH COMMAND ====
const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
  try {
    console.log('🔄 Registering (/) commands...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands }
    );
    console.log('✅ Slash command registered!');
  } catch (error) {
    console.error(error);
  }
})();

// ==== HANDLE INTERACTIONS ====
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(error);
    await interaction.reply({ content: '❌ There was an error executing that command.', ephemeral: true });
  }
});

// ==== AUTO-ASSIGN ROLE ON JOIN ====
client.on('guildMemberAdd', member => {
  if (!fs.existsSync('autorole.json')) return;
  const data = JSON.parse(fs.readFileSync('autorole.json', 'utf8'));
  const role = member.guild.roles.cache.get(data.roleId);
  if (!role) return;

  member.roles.add(role)
    .then(() => console.log(`✅ Assigned ${role.name} to ${member.user.tag}`))
    .catch(console.error);
});

// ==== BOT READY ====
client.once('ready', () => {
  console.log(`🤖 Logged in as ${client.user.tag}`);
});

// ==== KEEP ALIVE SERVER FOR RENDER ====
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Bot is alive and running!');
}).listen(PORT, () => console.log(`🌐 Server listening on port ${PORT}`));

// ==== LOGIN ====
client.login(TOKEN);
