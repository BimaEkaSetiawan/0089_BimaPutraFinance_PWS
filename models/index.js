const Sequelize = require('sequelize');
const sequelize = require('../config/db');

const User = require('./user')(sequelize);
const Petani = require('./petani')(sequelize);
const Pelanggan = require('./pelanggan')(sequelize);
const Produk = require('./produk')(sequelize);
const Pembelian = require('./pembelian')(sequelize);
const Penjualan = require('./penjualan')(sequelize);
const Pengeluaran = require('./pengeluaran')(sequelize);
const ChatMessage = require('./chatMessage')(sequelize);

// Asosiasi relasi inti bisnis sesuai database/schema.sql (ON DELETE RESTRICT)
Petani.hasMany(Pembelian, { foreignKey: 'petani_id', as: 'pembelian', onDelete: 'RESTRICT' });
Pembelian.belongsTo(Petani, { foreignKey: 'petani_id', as: 'petani' });

Produk.hasMany(Pembelian, { foreignKey: 'produk_id', as: 'pembelian', onDelete: 'RESTRICT' });
Pembelian.belongsTo(Produk, { foreignKey: 'produk_id', as: 'produk' });

Pelanggan.hasMany(Penjualan, { foreignKey: 'pelanggan_id', as: 'penjualan', onDelete: 'RESTRICT' });
Penjualan.belongsTo(Pelanggan, { foreignKey: 'pelanggan_id', as: 'pelanggan' });

Produk.hasMany(Penjualan, { foreignKey: 'produk_id', as: 'penjualan', onDelete: 'RESTRICT' });
Penjualan.belongsTo(Produk, { foreignKey: 'produk_id', as: 'produk' });

// Asosiasi relasi bonus chatbot sesuai database/schema.sql (ON DELETE CASCADE)
User.hasMany(ChatMessage, { foreignKey: 'user_id', as: 'chatMessages', onDelete: 'CASCADE' });
ChatMessage.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

module.exports = {
  sequelize,
  Sequelize,
  User,
  Petani,
  Pelanggan,
  Produk,
  Pembelian,
  Penjualan,
  Pengeluaran,
  ChatMessage,
};
